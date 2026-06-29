import { NextRequest, NextResponse } from 'next/server'
import { requireSession } from '@/lib/auth'

export const maxDuration = 60

// ── Types ────────────────────────────────────────────────────────────────────

interface CloneRequestBody {
  url: string
  includeAssets?: boolean    // default true
  inlineStyles?: boolean     // default true
}

interface AssetEntry {
  localPath: string
  originalUrl: string
  type: 'image' | 'font' | 'css' | 'svg' | 'script' | 'other'
  size: number
}

interface CloneResponse {
  html: string
  assets: Record<string, string>   // localPath -> base64 encoded content
  metadata: {
    originalUrl: string
    title: string
    fonts: string[]
    stylesheets: string[]
    images: string[]
    totalAssetSize: number
    clonedAt: string
  }
}

// ── Constants ────────────────────────────────────────────────────────────────

const MAX_ASSET_SIZE = 5 * 1024 * 1024     // 5MB per asset
const FETCH_TIMEOUT = 15_000                // 15s per individual fetch
const TOTAL_TIMEOUT = 55_000                // 55s total (leave headroom for 60s maxDuration)
const CONCURRENCY = 6
const MAX_ASSETS = 200                      // cap total downloadable assets

const ALLOWED_PROTOCOLS = ['http:', 'https:']

// ── URL Validation ───────────────────────────────────────────────────────────

function isPrivateHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '') // strip IPv6 brackets
  if (
    h === 'localhost' ||
    h === '0.0.0.0' ||
    h.endsWith('.local') ||
    h.endsWith('.internal') ||
    h === '::1' ||
    h === '::' ||
    h.startsWith('fc') || h.startsWith('fd') || // IPv6 unique-local
    h.startsWith('fe80') // IPv6 link-local
  ) {
    return true
  }
  // IPv4 dotted-quad checks (incl. cloud metadata + full private ranges)
  const m = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])]
    if (a === 127) return true                        // loopback
    if (a === 10) return true                          // 10.0.0.0/8
    if (a === 192 && b === 168) return true            // 192.168.0.0/16
    if (a === 172 && b >= 16 && b <= 31) return true   // 172.16.0.0/12
    if (a === 169 && b === 254) return true            // link-local + 169.254.169.254 metadata
    if (a === 0) return true                           // 0.0.0.0/8
    if (a >= 224) return true                          // multicast/reserved
  }
  return false
}

function validateUrl(raw: string): URL | null {
  try {
    const url = new URL(raw)
    if (!ALLOWED_PROTOCOLS.includes(url.protocol)) return null
    if (isPrivateHost(url.hostname)) return null
    return url
  } catch {
    return null
  }
}

// ── URL Resolution ───────────────────────────────────────────────────────────

function resolveUrl(ref: string, base: string): string | null {
  try {
    if (!ref || ref.startsWith('data:') || ref.startsWith('blob:') || ref.startsWith('javascript:')) {
      return null
    }
    if (ref.startsWith('//')) {
      const baseUrl = new URL(base)
      return `${baseUrl.protocol}${ref}`
    }
    if (ref.startsWith('http://') || ref.startsWith('https://')) {
      return ref
    }
    return new URL(ref, base).href
  } catch {
    return null
  }
}

// ── Asset Classification ─────────────────────────────────────────────────────

function classifyAsset(url: string): AssetEntry['type'] {
  const lower = url.toLowerCase().split('?')[0].split('#')[0]
  if (lower.endsWith('.svg')) return 'svg'
  if (/\.(png|jpg|jpeg|gif|webp|avif|ico|bmp|tiff?)$/.test(lower)) return 'image'
  if (/\.(woff2?|ttf|otf|eot)$/.test(lower)) return 'font'
  if (lower.endsWith('.css')) return 'css'
  if (/\.(js|mjs)$/.test(lower)) return 'script'
  if (lower.includes('fonts.googleapis.com') || lower.includes('fonts.gstatic.com')) return 'font'
  return 'other'
}

// ── Generate local path ──────────────────────────────────────────────────────

function localPath(url: string, type: AssetEntry['type']): string {
  // Create a short hash-based filename
  let hash = 0
  for (let i = 0; i < url.length; i++) {
    hash = ((hash << 5) - hash + url.charCodeAt(i)) | 0
  }
  const hexHash = Math.abs(hash).toString(16).padStart(8, '0')

  let ext = ''
  try {
    const pathname = new URL(url).pathname
    const basename = pathname.split('/').pop() || ''
    const dotIdx = basename.lastIndexOf('.')
    if (dotIdx > 0) ext = basename.slice(dotIdx)
  } catch {}

  if (!ext) {
    switch (type) {
      case 'image': ext = '.png'; break
      case 'svg': ext = '.svg'; break
      case 'font': ext = '.woff2'; break
      case 'css': ext = '.css'; break
      case 'script': ext = '.js'; break
      default: ext = '.bin'; break
    }
  }

  const dir = type === 'font' ? 'assets/fonts'
    : type === 'css' ? 'assets/css'
    : type === 'script' ? 'assets/js'
    : 'assets/images'

  return `${dir}/${hexHash}${ext}`
}

// ── Fetch with timeout ───────────────────────────────────────────────────────

async function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
  // SSRF guard: validate the target, follow redirects manually, and re-validate
  // every hop so a public URL cannot redirect into private/metadata space.
  const MAX_REDIRECTS = 5
  let current = url
  const deadline = Date.now() + timeoutMs

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (!validateUrl(current)) {
      throw new Error('Blocked URL (private/loopback/metadata address)')
    }
    const controller = new AbortController()
    const remaining = Math.max(1, deadline - Date.now())
    const timer = setTimeout(() => controller.abort(), remaining)
    try {
      const res = await fetch(current, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': '*/*',
        },
        redirect: 'manual',
      })
      if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
        const next = new URL(res.headers.get('location')!, current).href
        current = next
        continue
      }
      return res
    } finally {
      clearTimeout(timer)
    }
  }
  throw new Error('Too many redirects')
}

// ── Extract asset URLs from HTML ─────────────────────────────────────────────

function extractAssetUrls(html: string, baseUrl: string): Map<string, { resolved: string; type: AssetEntry['type'] }> {
  const found = new Map<string, { resolved: string; type: AssetEntry['type'] }>()

  // img src
  const imgSrcRe = /<img\s[^>]*?src=["']([^"']+)["']/gi
  let m
  while ((m = imgSrcRe.exec(html)) !== null) {
    const resolved = resolveUrl(m[1], baseUrl)
    if (resolved) found.set(resolved, { resolved, type: classifyAsset(resolved) })
  }

  // link href (stylesheets, icons)
  const linkHrefRe = /<link\s[^>]*?href=["']([^"']+)["'][^>]*?>/gi
  while ((m = linkHrefRe.exec(html)) !== null) {
    const resolved = resolveUrl(m[1], baseUrl)
    if (resolved) {
      const fullTag = m[0].toLowerCase()
      const type: AssetEntry['type'] = fullTag.includes('stylesheet') ? 'css'
        : fullTag.includes('icon') ? 'image'
        : classifyAsset(resolved)
      found.set(resolved, { resolved, type })
    }
  }

  // script src
  const scriptSrcRe = /<script\s[^>]*?src=["']([^"']+)["']/gi
  while ((m = scriptSrcRe.exec(html)) !== null) {
    const resolved = resolveUrl(m[1], baseUrl)
    if (resolved) found.set(resolved, { resolved, type: 'script' })
  }

  // CSS url() in inline styles and style blocks
  const cssUrlRe = /url\(["']?([^"')]+)["']?\)/g
  while ((m = cssUrlRe.exec(html)) !== null) {
    if (m[1].startsWith('data:')) continue
    const resolved = resolveUrl(m[1], baseUrl)
    if (resolved) found.set(resolved, { resolved, type: classifyAsset(resolved) })
  }

  // srcset
  const srcsetRe = /srcset=["']([^"']+)["']/gi
  while ((m = srcsetRe.exec(html)) !== null) {
    m[1].split(',').forEach(entry => {
      const url = entry.trim().split(/\s+/)[0]
      if (url) {
        const resolved = resolveUrl(url, baseUrl)
        if (resolved) found.set(resolved, { resolved, type: 'image' })
      }
    })
  }

  // video poster
  const posterRe = /<video\s[^>]*?poster=["']([^"']+)["']/gi
  while ((m = posterRe.exec(html)) !== null) {
    const resolved = resolveUrl(m[1], baseUrl)
    if (resolved) found.set(resolved, { resolved, type: 'image' })
  }

  return found
}

// ── Rewrite HTML URLs to local paths ─────────────────────────────────────────

function rewriteHtml(
  html: string,
  baseUrl: string,
  urlToLocal: Map<string, string>,
): string {
  // Helper to look up a URL
  function lookup(urlVal: string): string | null {
    if (urlToLocal.has(urlVal)) return urlToLocal.get(urlVal)!
    const resolved = resolveUrl(urlVal, baseUrl)
    if (resolved && urlToLocal.has(resolved)) return urlToLocal.get(resolved)!
    return null
  }

  // Rewrite src attributes
  html = html.replace(
    /(<(?:img|script|source|video|audio|embed|input)\s[^>]*?)(src)(=["'])([^"']+)(["'])/gi,
    (_match, prefix, attr, eq, urlVal, quote) => {
      const local = lookup(urlVal)
      return local ? `${prefix}${attr}${eq}${local}${quote}` : `${prefix}${attr}${eq}${urlVal}${quote}`
    }
  )

  // Rewrite link href
  html = html.replace(
    /(<link\s[^>]*?)(href)(=["'])([^"']+)(["'])/gi,
    (_match, prefix, attr, eq, urlVal, quote) => {
      const local = lookup(urlVal)
      return local ? `${prefix}${attr}${eq}${local}${quote}` : `${prefix}${attr}${eq}${urlVal}${quote}`
    }
  )

  // Rewrite poster
  html = html.replace(
    /(<video\s[^>]*?)(poster)(=["'])([^"']+)(["'])/gi,
    (_match, prefix, attr, eq, urlVal, quote) => {
      const local = lookup(urlVal)
      return local ? `${prefix}${attr}${eq}${local}${quote}` : `${prefix}${attr}${eq}${urlVal}${quote}`
    }
  )

  // Rewrite srcset
  html = html.replace(
    /(srcset=["'])([^"']+)(["'])/gi,
    (_match, prefix, srcsetVal, suffix) => {
      const rewritten = srcsetVal.split(',').map((entry: string) => {
        const parts = entry.trim().split(/\s+/)
        if (parts.length >= 1) {
          const local = lookup(parts[0])
          if (local) parts[0] = local
        }
        return parts.join(' ')
      }).join(', ')
      return `${prefix}${rewritten}${suffix}`
    }
  )

  // Rewrite CSS url()
  html = html.replace(
    /url\(["']?([^"')]+)["']?\)/g,
    (_match, urlVal) => {
      if (urlVal.startsWith('data:')) return `url(${urlVal})`
      const local = lookup(urlVal)
      return local ? `url(${local})` : `url(${urlVal})`
    }
  )

  return html
}

// ── Extract CSS url() refs from downloaded CSS content ───────────────────────

function extractCssUrls(cssText: string, cssBaseUrl: string): Map<string, { resolved: string; type: AssetEntry['type'] }> {
  const found = new Map<string, { resolved: string; type: AssetEntry['type'] }>()
  const urlPattern = /url\(["']?([^"')]+)["']?\)/g
  let m
  while ((m = urlPattern.exec(cssText)) !== null) {
    if (m[1].startsWith('data:')) continue
    const resolved = resolveUrl(m[1], cssBaseUrl)
    if (resolved) found.set(resolved, { resolved, type: classifyAsset(resolved) })
  }
  return found
}

// ── Route Handler ────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const auth = await requireSession()
  if (auth instanceof NextResponse) return auth
  const startTime = Date.now()

  try {
    const body: CloneRequestBody = await req.json()
    const { url, includeAssets = true, inlineStyles = true } = body

    // ── Validate input ──
    if (!url || typeof url !== 'string') {
      return NextResponse.json({ error: 'url is required and must be a string' }, { status: 400 })
    }

    const parsedUrl = validateUrl(url)
    if (!parsedUrl) {
      return NextResponse.json(
        { error: 'Invalid URL. Must be http/https and not a local address.' },
        { status: 400 },
      )
    }

    // ── Fetch the page HTML ──
    let pageHtml: string
    let finalUrl: string
    try {
      const pageRes = await fetchWithTimeout(url, FETCH_TIMEOUT)
      if (!pageRes.ok) {
        return NextResponse.json(
          { error: `Failed to fetch page: ${pageRes.status} ${pageRes.statusText}` },
          { status: 502 },
        )
      }
      pageHtml = await pageRes.text()
      finalUrl = pageRes.url // may differ from input due to redirects
    } catch (err: any) {
      return NextResponse.json(
        { error: `Failed to fetch page: ${err.message}` },
        { status: 502 },
      )
    }

    // ── Extract metadata from HTML ──
    const titleMatch = pageHtml.match(/<title[^>]*>([^<]*)<\/title>/i)
    const title = titleMatch ? titleMatch[1].trim() : ''

    // ── Extract and download assets ──
    const assetsB64: Record<string, string> = {}
    const urlToLocal = new Map<string, string>()
    const metadata = {
      originalUrl: url,
      title,
      fonts: [] as string[],
      stylesheets: [] as string[],
      images: [] as string[],
      totalAssetSize: 0,
      clonedAt: new Date().toISOString(),
    }

    if (includeAssets) {
      const assetUrlMap = extractAssetUrls(pageHtml, finalUrl)

      // Cap assets
      const entries = Array.from(assetUrlMap.entries()).slice(0, MAX_ASSETS)

      // Download in batches
      for (let i = 0; i < entries.length; i += CONCURRENCY) {
        // Check total timeout
        if (Date.now() - startTime > TOTAL_TIMEOUT) break

        const batch = entries.slice(i, i + CONCURRENCY)
        const results = await Promise.allSettled(
          batch.map(async ([resolvedUrl, info]) => {
            const res = await fetchWithTimeout(resolvedUrl, FETCH_TIMEOUT)
            if (!res.ok) return null

            const contentLength = parseInt(res.headers.get('content-length') || '0', 10)
            if (contentLength > MAX_ASSET_SIZE) return null

            const arrayBuffer = await res.arrayBuffer()
            if (arrayBuffer.byteLength > MAX_ASSET_SIZE) return null

            return {
              resolvedUrl,
              type: info.type,
              buffer: Buffer.from(arrayBuffer),
            }
          })
        )

        for (const result of results) {
          if (result.status !== 'fulfilled' || !result.value) continue
          const { resolvedUrl, type, buffer } = result.value

          const lp = localPath(resolvedUrl, type)
          assetsB64[lp] = buffer.toString('base64')
          urlToLocal.set(resolvedUrl, lp)
          metadata.totalAssetSize += buffer.length

          switch (type) {
            case 'css': metadata.stylesheets.push(resolvedUrl); break
            case 'image': case 'svg': metadata.images.push(resolvedUrl); break
            case 'font': metadata.fonts.push(resolvedUrl); break
          }

          // For CSS files, parse for additional font/image URLs
          if (type === 'css') {
            const cssText = buffer.toString('utf-8')
            const cssUrls = extractCssUrls(cssText, resolvedUrl)
            for (const [cssAssetUrl, cssAssetInfo] of cssUrls) {
              if (!urlToLocal.has(cssAssetUrl) && entries.length < MAX_ASSETS) {
                entries.push([cssAssetUrl, cssAssetInfo])
              }
            }
          }
        }
      }
    }

    // ── Rewrite HTML URLs ──
    let clonedHtml = rewriteHtml(pageHtml, finalUrl, urlToLocal)

    // ── Inject clone comment ──
    const cloneComment = `\n<!-- Cloned from ${url} on ${metadata.clonedAt} by Zeus SiteCloner -->\n`
    clonedHtml = cloneComment + clonedHtml

    // Note about inlineStyles: full computed-style extraction requires Playwright.
    // This route performs fetch-based cloning. For pixel-perfect computed styles,
    // call browser_ops SiteCloner directly or via zeus-browserd daemon.
    if (inlineStyles) {
      const inlineNote = `\n<style id="clone-notice">/* Note: For full computed-style inlining, use the Playwright-based SiteCloner. This fetch-based clone preserves all original stylesheets. */</style>\n`
      if (clonedHtml.includes('</head>')) {
        clonedHtml = clonedHtml.replace('</head>', `${inlineNote}</head>`)
      }
    }

    // Deduplicate metadata arrays
    metadata.fonts = [...new Set(metadata.fonts)]
    metadata.stylesheets = [...new Set(metadata.stylesheets)]
    metadata.images = [...new Set(metadata.images)]

    const response: CloneResponse = {
      html: clonedHtml,
      assets: assetsB64,
      metadata,
    }

    return NextResponse.json(response)
  } catch (err: any) {
    console.error('[builder/clone] Error:', err)
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}
