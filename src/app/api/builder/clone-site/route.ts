import { NextRequest, NextResponse } from 'next/server'

export const maxDuration = 120

export async function POST(req: NextRequest) {
  try {
    const { url, includeAssets = true, includeScripts = false, inlineStyles = false } = await req.json()

    if (!url || typeof url !== 'string') {
      return NextResponse.json({ error: 'url is required' }, { status: 400 })
    }

    // Validate URL
    let parsedUrl: URL
    try {
      parsedUrl = new URL(url)
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        return NextResponse.json({ error: 'Only HTTP/HTTPS URLs are supported' }, { status: 400 })
      }
    } catch {
      return NextResponse.json({ error: 'Invalid URL' }, { status: 400 })
    }

    // Dynamic import to avoid bundling playwright in serverless
    // In production, this calls the zeus-browserd daemon via socket
    // @ts-ignore — playwright only available locally, not on Vercel
    const { chromium } = await import(/* webpackIgnore: true */ 'playwright')

    const browser = await chromium.launch({ headless: true })
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    })
    const page = await context.newPage()

    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 })

      // Get full HTML
      const html = await page.content()

      // Get metadata
      const metadata = await page.evaluate(() => ({
        title: document.title,
        description: document.querySelector('meta[name="description"]')?.getAttribute('content') || '',
        fonts: Array.from(new Set(
          Array.from(document.querySelectorAll('*')).map(el =>
            getComputedStyle(el).fontFamily.split(',')[0].trim().replace(/['"]/g, '')
          )
        )).filter(Boolean).slice(0, 20)
      }))

      // Download assets
      const assets: Record<string, string> = {}

      if (includeAssets) {
        // Get all image/CSS URLs
        const assetUrls = await page.evaluate(() => {
          const urls: string[] = []
          document.querySelectorAll('img[src]').forEach(el => urls.push((el as HTMLImageElement).src))
          document.querySelectorAll('link[rel="stylesheet"]').forEach(el => urls.push((el as HTMLLinkElement).href))
          return urls.filter(u => u.startsWith('http'))
        })

        for (const assetUrl of assetUrls.slice(0, 50)) { // Limit to 50 assets
          try {
            const resp = await context.request.get(assetUrl)
            const body = await resp.body()
            if (body.length < 5 * 1024 * 1024) { // 5MB limit
              const ct = resp.headers()['content-type'] || ''
              const ext = ct.includes('css') ? 'css'
                : ct.includes('svg') ? 'svg'
                : ct.includes('png') ? 'png'
                : ct.includes('jpg') || ct.includes('jpeg') ? 'jpg'
                : 'bin'
              const name = `asset_${Object.keys(assets).length}.${ext}`

              if (ext === 'css') {
                assets[name] = body.toString('utf8')
              } else {
                assets[name] = `data:${ct};base64,${body.toString('base64')}`
              }
            }
          } catch { /* skip failed downloads */ }
        }
      }

      // Collect all CSS (inline + external)
      const inlineCSS = await page.evaluate(() =>
        Array.from(document.querySelectorAll('style')).map(s => s.textContent).join('\n')
      )

      // Compute styles if requested
      let computedCSS = ''
      if (inlineStyles) {
        computedCSS = await page.evaluate(() => {
          const rules: string[] = []
          const seen = new Set()
          document.querySelectorAll('*').forEach(el => {
            const sel = el.tagName.toLowerCase() + (el.className ? '.' + Array.from(el.classList).join('.') : '')
            if (seen.has(sel)) return
            seen.add(sel)
            const s = getComputedStyle(el)
            const props = [
              'color', 'background-color', 'background', 'font-family', 'font-size', 'font-weight',
              'line-height', 'padding', 'margin', 'border', 'border-radius', 'display', 'gap', 'width',
              'max-width', 'height', 'text-align', 'box-shadow', 'position', 'flex-direction',
              'justify-content', 'align-items'
            ]
              .map(p => { const v = s.getPropertyValue(p); return v && v !== 'none' && v !== 'normal' && v !== 'auto' && v !== '0px' ? `${p}:${v}` : null })
              .filter(Boolean)
            if (props.length) rules.push(`${sel}{${props.join(';')}}`)
          })
          return rules.join('\n')
        })
      }

      // Screenshot
      const screenshot = (await page.screenshot({ fullPage: true, type: 'png' })).toString('base64')

      // Build files map compatible with builder UI
      const files: Record<string, string> = {
        'index.html': html,
        ...assets
      }

      if (inlineCSS) files['inline-styles.css'] = inlineCSS
      if (computedCSS) files['computed-styles.css'] = computedCSS

      return NextResponse.json({
        files,
        screenshot: `data:image/png;base64,${screenshot}`,
        metadata,
        cloned: true,
        sourceUrl: url
      })
    } finally {
      await browser.close()
    }
  } catch (err: any) {
    console.error('[builder/clone-site] Error:', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Clone failed' },
      { status: 500 }
    )
  }
}
