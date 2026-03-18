'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Button, Badge } from '@/components/ui'

// ─── Types ──────────────────────────────────────────────────────────────────

interface Template {
  id: string
  name: string
  description: string
  icon: string
  category: string
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  files?: Record<string, string>
  timestamp: number
}

type ViewMode = 'preview' | 'code' | 'split'
type Viewport = 'desktop' | 'tablet' | 'mobile'
type GenerationMode = 'website' | 'fullstack'

interface VersionEntry {
  id: string
  timestamp: string
  label: string
  fileCount: number
  files: string[]
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
}

interface ExistingSite {
  id: string
  name: string
  vercelProject?: string
}

// ─── File type icons ────────────────────────────────────────────────────────

function fileIcon(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || ''
  const map: Record<string, string> = {
    html: '🌐', htm: '🌐',
    css: '🎨', scss: '🎨', sass: '🎨',
    js: '⚡', jsx: '⚡', ts: '🔷', tsx: '🔷',
    json: '📋', md: '📝',
    png: '🖼️', jpg: '🖼️', jpeg: '🖼️', svg: '🖼️', gif: '🖼️', webp: '🖼️',
    prisma: '🗃️', sql: '🗃️',
    env: '🔒',
  }
  return map[ext] || '📄'
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function PlatformPage() {
  const [step, setStep] = useState<'templates' | 'builder'>('templates')
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null)
  const [templates, setTemplates] = useState<Template[]>([])
  const [existingSites, setExistingSites] = useState<ExistingSite[]>([])
  const [preloadedFiles, setPreloadedFiles] = useState<Record<string, string> | null>(null)
  const [activeSiteId, setActiveSiteId] = useState<string | null>(null)
  const [generationMode, setGenerationMode] = useState<GenerationMode>('website')

  useEffect(() => {
    fetch('/api/builder/templates').then(r => r.json()).then(setTemplates).catch(() => {})
    fetch('/api/builder/load-site').then(r => r.json()).then(d => setExistingSites(d.sites || [])).catch(() => {})
  }, [])

  const handleLoadSite = async (siteId: string) => {
    const res = await fetch(`/api/builder/load-site?site=${siteId}`)
    if (!res.ok) { alert('Failed to load site'); return }
    const data = await res.json()
    setPreloadedFiles(data.files)
    setActiveSiteId(siteId)
    setSelectedTemplate(null)
    setStep('builder')
  }

  if (step === 'templates') {
    return (
      <TemplatePicker
        templates={templates}
        existingSites={existingSites}
        generationMode={generationMode}
        onModeChange={setGenerationMode}
        onSelect={(id) => {
          setSelectedTemplate(id === 'blank' ? null : id)
          setPreloadedFiles(null)
          setActiveSiteId(null)
          setStep('builder')
        }}
        onLoadSite={handleLoadSite}
      />
    )
  }

  return (
    <BuilderWorkspace
      template={selectedTemplate}
      initialFiles={preloadedFiles}
      siteId={activeSiteId}
      generationMode={generationMode}
      onBack={() => { setStep('templates'); setPreloadedFiles(null); setActiveSiteId(null) }}
    />
  )
}

// ─── Template Picker ────────────────────────────────────────────────────────

function TemplatePicker({
  templates, existingSites, generationMode, onModeChange, onSelect, onLoadSite,
}: {
  templates: Template[]
  existingSites: ExistingSite[]
  generationMode: GenerationMode
  onModeChange: (mode: GenerationMode) => void
  onSelect: (id: string) => void
  onLoadSite: (siteId: string) => void
}) {
  const [loadingSite, setLoadingSite] = useState<string | null>(null)
  const [cloneUrl, setCloneUrl] = useState('')
  const [cloning, setCloning] = useState(false)

  const handleClone = async () => {
    if (!cloneUrl.trim()) return
    setCloning(true)
    try {
      const res = await fetch('/api/builder/clone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: cloneUrl.trim() }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Clone failed' }))
        throw new Error(err.error || 'Clone failed')
      }
      // Clone returns files — pass directly to builder
      const data = await res.json()
      if (data.files && Object.keys(data.files).length > 0) {
        onSelect('blank') // trigger builder with cloned files
      }
    } catch (err: any) {
      alert(`Clone failed: ${err.message}`)
    } finally {
      setCloning(false)
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold ob-gradient-text">Zeus App Builder</h1>
          <p className="mt-1 text-sm text-[#888]">Build, clone, or iterate on any website or full-stack app.</p>
        </div>
        {/* Generation Mode Toggle */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#666]">Mode:</span>
          <div className="flex rounded-lg border border-[#1e1e1e] text-xs">
            <button
              onClick={() => onModeChange('website')}
              className={`px-3 py-1.5 rounded-l-lg transition ${generationMode === 'website' ? 'ob-gradient-bg text-white' : 'text-[#888] hover:bg-[#1a1a1a]'}`}
            >
              Website
            </button>
            <button
              onClick={() => onModeChange('fullstack')}
              className={`px-3 py-1.5 rounded-r-lg transition ${generationMode === 'fullstack' ? 'bg-purple-600 text-white' : 'text-[#888] hover:bg-[#1a1a1a]'}`}
            >
              Full-Stack App
            </button>
          </div>
        </div>
      </div>

      {/* Clone Site */}
      <div className="rounded-xl border border-[#1e1e1e] bg-[#111] p-5">
        <h2 className="text-sm font-semibold text-[#888] mb-3 uppercase tracking-wider">Clone Any Website</h2>
        <div className="flex gap-2">
          <input
            value={cloneUrl}
            onChange={e => setCloneUrl(e.target.value)}
            placeholder="https://example.com"
            className="flex-1 rounded-lg border border-[#1e1e1e] bg-[#0a0a0a] px-3 py-2 text-sm text-[#e5e5e5] placeholder:text-[#555] outline-none focus:ring-2 focus:ring-blue-500/30"
            onKeyDown={e => e.key === 'Enter' && handleClone()}
          />
          <Button variant="secondary" onClick={handleClone} disabled={cloning || !cloneUrl.trim()}>
            {cloning ? 'Cloning...' : 'Clone & Edit'}
          </Button>
        </div>
        <p className="mt-2 text-xs text-[#555]">Paste any URL to clone its design, assets, and code into the builder.</p>
      </div>

      {/* Screenshot to Code */}
      <div className="rounded-xl border border-[#1e1e1e] bg-[#111] p-5">
        <h2 className="text-sm font-semibold text-[#888] mb-3 uppercase tracking-wider">Screenshot to Code</h2>
        <ScreenshotUploader onSelect={onSelect} />
      </div>

      {/* Existing Sites */}
      {existingSites.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-[#888] mb-3 uppercase tracking-wider">Your Sites</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {existingSites.map(s => (
              <button
                key={s.id}
                onClick={async () => {
                  setLoadingSite(s.id)
                  await onLoadSite(s.id)
                  setLoadingSite(null)
                }}
                disabled={loadingSite !== null}
                className="group rounded-xl border border-[#1e1e1e] bg-[#111] p-5 text-left transition hover:border-[#3d7eff] hover:shadow-lg hover:shadow-blue-500/10 disabled:opacity-50"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg ob-gradient-bg text-white text-lg font-bold">
                    {s.name.charAt(0)}
                  </div>
                  <div>
                    <div className="font-semibold text-[#e5e5e5]">{s.name}</div>
                    <div className="text-xs text-[#3d7eff]">{loadingSite === s.id ? 'Loading...' : 'Click to edit'}</div>
                  </div>
                </div>
                <div className="mt-2">
                  <Badge tone="blue">Live Site</Badge>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Templates */}
      <div>
        <h2 className="text-sm font-semibold text-[#888] mb-3 uppercase tracking-wider">Start New</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {templates.map(t => (
            <button
              key={t.id}
              onClick={() => onSelect(t.id)}
              className="group rounded-xl border border-[#1e1e1e] bg-[#111] p-5 text-left transition hover:border-[#7c3aed] hover:shadow-lg hover:shadow-purple-500/10"
            >
              <div className="text-3xl mb-3">{t.icon}</div>
              <div className="font-semibold text-[#e5e5e5]">{t.name}</div>
              <div className="mt-1 text-xs text-[#888]">{t.description}</div>
              <div className="mt-3">
                <Badge tone="gray">{t.category}</Badge>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Generation Mode Info */}
      {generationMode === 'fullstack' && (
        <div className="rounded-xl border border-purple-800/50 bg-purple-900/20 p-5">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">🚀</span>
            <span className="text-sm font-semibold text-purple-300">Full-Stack Mode Active</span>
          </div>
          <p className="text-xs text-purple-400/80">
            Your prompt will generate a complete Next.js application: Prisma schema, auth, API routes, frontend pages, and configuration — all in one shot.
          </p>
        </div>
      )}
    </div>
  )
}

// ─── Screenshot Uploader ────────────────────────────────────────────────────

function ScreenshotUploader({ onSelect }: { onSelect: (id: string) => void }) {
  const [dragging, setDragging] = useState(false)
  const [converting, setConverting] = useState(false)
  const [screenshotUrl, setScreenshotUrl] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFile = async (file: File) => {
    setConverting(true)
    try {
      const formData = new FormData()
      formData.append('image', file)
      formData.append('stream', 'false')
      formData.append('mode', 'convert')

      const res = await fetch('/api/builder/screenshot-to-code', {
        method: 'POST',
        body: formData,
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Conversion failed' }))
        throw new Error(err.error)
      }

      onSelect('blank')
    } catch (err: any) {
      alert(`Screenshot conversion failed: ${err.message}`)
    } finally {
      setConverting(false)
    }
  }

  const handleUrlConvert = async () => {
    if (!screenshotUrl.trim()) return
    setConverting(true)
    try {
      const res = await fetch('/api/builder/screenshot-to-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetUrl: screenshotUrl.trim(), mode: 'convert' }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Conversion failed' }))
        throw new Error(err.error)
      }

      onSelect('blank')
    } catch (err: any) {
      alert(`Screenshot conversion failed: ${err.message}`)
    } finally {
      setConverting(false)
    }
  }

  return (
    <div className="space-y-3">
      <div
        className={`relative rounded-lg border-2 border-dashed p-6 text-center transition cursor-pointer ${
          dragging ? 'border-blue-500 bg-blue-900/20' : 'border-[#2a2a2a] hover:border-[#3d7eff] hover:bg-[#0e0e0e]'
        }`}
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => {
          e.preventDefault()
          setDragging(false)
          const file = e.dataTransfer.files[0]
          if (file && file.type.startsWith('image/')) handleFile(file)
        }}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={e => {
            const file = e.target.files?.[0]
            if (file) handleFile(file)
          }}
        />
        {converting ? (
          <div className="text-sm text-blue-400">Converting screenshot to code...</div>
        ) : (
          <>
            <div className="text-2xl mb-2">📸</div>
            <div className="text-sm text-[#888]">Drop a screenshot or click to upload</div>
            <div className="text-xs text-[#555] mt-1">PNG, JPG, WebP — max 20MB</div>
          </>
        )}
      </div>
      <div className="flex gap-2">
        <input
          value={screenshotUrl}
          onChange={e => setScreenshotUrl(e.target.value)}
          placeholder="Or paste a URL to screenshot..."
          className="flex-1 rounded-lg border border-[#1e1e1e] bg-[#0a0a0a] px-3 py-2 text-sm text-[#e5e5e5] placeholder:text-[#555] outline-none"
          onKeyDown={e => e.key === 'Enter' && handleUrlConvert()}
        />
        <Button variant="secondary" onClick={handleUrlConvert} disabled={converting || !screenshotUrl.trim()} className="text-xs">
          {converting ? '...' : 'Convert'}
        </Button>
      </div>
    </div>
  )
}

// ─── Builder Workspace ──────────────────────────────────────────────────────

function BuilderWorkspace({ template, initialFiles, siteId, generationMode, onBack }: {
  template: string | null
  initialFiles?: Record<string, string> | null
  siteId?: string | null
  generationMode: GenerationMode
  onBack: () => void
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [generating, setGenerating] = useState(false)
  const [files, setFiles] = useState<Record<string, string>>(initialFiles || {})
  const [activeFile, setActiveFile] = useState<string | null>(initialFiles ? Object.keys(initialFiles)[0] || null : null)
  const [viewMode, setViewMode] = useState<ViewMode>(initialFiles ? 'split' : 'split')
  const [viewport, setViewport] = useState<Viewport>('desktop')
  const [deploying, setDeploying] = useState(false)
  const [deployUrl, setDeployUrl] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveStatus, setSaveStatus] = useState<string | null>(null)
  const [showDomainPanel, setShowDomainPanel] = useState(false)
  const [showVersionPanel, setShowVersionPanel] = useState(false)
  const [domainInput, setDomainInput] = useState('')
  const [domains, setDomains] = useState<any[]>([])
  const [loadingDomains, setLoadingDomains] = useState(false)
  const [versions, setVersions] = useState<VersionEntry[]>([])
  const [loadingVersions, setLoadingVersions] = useState(false)
  const [streamBuffer, setStreamBuffer] = useState('')
  const [tokenCount, setTokenCount] = useState<{ prompt: number; completion: number } | null>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const scrollToBottom = useCallback(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => { scrollToBottom() }, [messages, streamBuffer, scrollToBottom])
  useEffect(() => { inputRef.current?.focus() }, [])

  // Auto-save version on every generation
  const saveVersion = useCallback(async (currentFiles: Record<string, string>, label?: string) => {
    if (Object.keys(currentFiles).length === 0) return
    try {
      await fetch('/api/builder/versions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteId: siteId || 'scratch', files: currentFiles, label }),
      })
    } catch { /* best effort */ }
  }, [siteId])

  const loadVersions = useCallback(async () => {
    setLoadingVersions(true)
    try {
      const res = await fetch(`/api/builder/versions?siteId=${siteId || 'scratch'}`)
      const data = await res.json()
      setVersions(data.versions || [])
    } catch { /* ignore */ }
    setLoadingVersions(false)
  }, [siteId])

  const restoreVersion = async (versionId: string) => {
    try {
      const res = await fetch(`/api/builder/versions?siteId=${siteId || 'scratch'}&versionId=${versionId}`)
      const data = await res.json()
      if (data.files) {
        setFiles(data.files)
        setActiveFile(Object.keys(data.files)[0] || null)
      }
    } catch (err: any) {
      alert(`Failed to restore version: ${err.message}`)
    }
  }

  const handleSend = async () => {
    const text = input.trim()
    if (!text || generating) return

    const userMsg: ChatMessage = { id: uid(), role: 'user', content: text, timestamp: Date.now() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setGenerating(true)
    setStreamBuffer('')

    try {
      const endpoint = generationMode === 'fullstack' ? '/api/builder/fullstack' : '/api/builder/generate'
      const conversationHistory = messages.map(m => ({ role: m.role, content: m.content }))

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: text,
          template,
          existingFiles: Object.keys(files).length > 0 ? files : undefined,
          conversationHistory,
          stream: true,
        }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Unknown error' }))
        throw new Error(err.error || `HTTP ${res.status}`)
      }

      const reader = res.body?.getReader()
      if (!reader) throw new Error('No response body')

      const decoder = new TextDecoder()
      let fullText = ''
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6).trim()
          if (data === '[DONE]') continue

          try {
            const evt = JSON.parse(data)
            if (evt.text) {
              fullText += evt.text
              setStreamBuffer(fullText)
            }
            if (evt.error) throw new Error(evt.error)
          } catch (e: any) {
            if (e.message && !e.message.includes('JSON')) throw e
          }
        }
      }

      // Parse artifacts from full response
      const parsedFiles = extractFilesFromResponse(fullText)
      if (Object.keys(parsedFiles).length > 0) {
        const newFiles = { ...files, ...parsedFiles }
        setFiles(newFiles)
        if (!activeFile) setActiveFile(Object.keys(parsedFiles)[0])
        // Auto-save version
        saveVersion(newFiles, `Gen: ${text.substring(0, 40)}`)
      }

      const assistantMsg: ChatMessage = {
        id: uid(),
        role: 'assistant',
        content: fullText,
        files: Object.keys(parsedFiles).length > 0 ? parsedFiles : undefined,
        timestamp: Date.now(),
      }
      setMessages(prev => [...prev, assistantMsg])
      setStreamBuffer('')
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: uid(),
        role: 'assistant',
        content: `Error: ${err.message}`,
        timestamp: Date.now(),
      }
      setMessages(prev => [...prev, errorMsg])
      setStreamBuffer('')
    } finally {
      setGenerating(false)
    }
  }

  const handleDeploy = async (production = false) => {
    if (Object.keys(files).length === 0) return
    setDeploying(true)
    setDeployUrl(null)

    try {
      if (siteId) {
        await fetch('/api/builder/save-site', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ siteId, files }),
        })
      }

      const res = await fetch('/api/builder/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteId: siteId || undefined, files: siteId ? undefined : files, production }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Deploy failed' }))
        throw new Error(err.error || err.details)
      }

      const data = await res.json()
      setDeployUrl(data.deployUrl || data.url)
    } catch (err: any) {
      alert(`Deploy failed: ${err.message}`)
    } finally {
      setDeploying(false)
    }
  }

  const loadDomains = async () => {
    setLoadingDomains(true)
    try {
      const res = await fetch('/api/builder/domains')
      const data = await res.json()
      setDomains(data.domains || [])
    } catch { /* ignore */ }
    setLoadingDomains(false)
  }

  const addDomain = async () => {
    if (!domainInput.trim()) return
    try {
      const res = await fetch('/api/builder/domains', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: domainInput.trim(), projectName: siteId }),
      })
      if (res.ok) {
        setDomainInput('')
        loadDomains()
      } else {
        const err = await res.json()
        alert(err.error || 'Failed to add domain')
      }
    } catch (err: any) {
      alert(err.message)
    }
  }

  const handleSaveToDisk = async () => {
    if (!siteId || Object.keys(files).length === 0) return
    setSaving(true)
    setSaveStatus(null)

    try {
      const res = await fetch('/api/builder/save-site', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteId, files }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Save failed' }))
        throw new Error(err.error)
      }

      const data = await res.json()
      setSaveStatus(`Saved ${data.count} files to disk`)
      setTimeout(() => setSaveStatus(null), 4000)
    } catch (err: any) {
      alert(`Save failed: ${err.message}`)
    } finally {
      setSaving(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const fileList = Object.keys(files).sort((a, b) => {
    // Sort by directory depth, then alphabetically
    const aDepth = a.split('/').length
    const bDepth = b.split('/').length
    if (aDepth !== bDepth) return aDepth - bDepth
    return a.localeCompare(b)
  })

  // Find best preview file
  const previewHtml = files['index.html'] || files['src/app/page.tsx'] || files['app/page.tsx'] || ''

  // Viewport widths
  const viewportWidths: Record<Viewport, string> = {
    desktop: '100%',
    tablet: '768px',
    mobile: '375px',
  }

  return (
    <div className="flex h-[calc(100vh-48px)] flex-col">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-[#1e1e1e] bg-[#111] px-4 py-2">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="text-sm text-[#888] hover:text-[#e5e5e5] transition">
            &larr; Back
          </button>
          <span className="text-sm font-semibold text-[#e5e5e5]">
            {siteId ? `Editing: ${siteId}` : template ? `Template: ${template}` : 'Blank Project'}
          </span>
          {generationMode === 'fullstack' && <Badge tone="purple">Full-Stack</Badge>}
          {generating && <Badge tone="blue">Generating...</Badge>}
          {saveStatus && <Badge tone="green">{saveStatus}</Badge>}
        </div>
        <div className="flex items-center gap-2">
          {/* Viewport Toggle */}
          <div className="flex rounded-lg border border-[#1e1e1e] text-xs">
            {([
              { key: 'desktop' as Viewport, icon: '🖥️', label: 'Desktop' },
              { key: 'tablet' as Viewport, icon: '📱', label: 'Tablet' },
              { key: 'mobile' as Viewport, icon: '📲', label: 'Mobile' },
            ]).map(v => (
              <button
                key={v.key}
                onClick={() => setViewport(v.key)}
                title={v.label}
                className={`px-2 py-1.5 transition ${viewport === v.key ? 'bg-[#1e1e1e] text-[#e5e5e5]' : 'text-[#666] hover:text-[#888]'} ${v.key === 'desktop' ? 'rounded-l-lg' : v.key === 'mobile' ? 'rounded-r-lg' : ''}`}
              >
                {v.icon}
              </button>
            ))}
          </div>

          {/* View Mode Toggle */}
          <div className="flex rounded-lg border border-[#1e1e1e] text-xs">
            {(['preview', 'code', 'split'] as ViewMode[]).map(mode => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1.5 capitalize transition ${viewMode === mode ? 'ob-gradient-bg text-white' : 'text-[#888] hover:bg-[#1a1a1a]'} ${mode === 'preview' ? 'rounded-l-lg' : mode === 'split' ? 'rounded-r-lg' : ''}`}
              >
                {mode}
              </button>
            ))}
          </div>

          {/* Version History */}
          <Button
            variant="secondary"
            onClick={() => { setShowVersionPanel(!showVersionPanel); if (!showVersionPanel) loadVersions() }}
            className="text-xs"
          >
            History
          </Button>

          {siteId && (
            <Button
              variant="secondary"
              onClick={handleSaveToDisk}
              disabled={saving || Object.keys(files).length === 0}
              className="text-xs"
            >
              {saving ? 'Saving...' : 'Save'}
            </Button>
          )}
          <Button
            variant="secondary"
            onClick={() => { setShowDomainPanel(!showDomainPanel); if (!showDomainPanel) loadDomains() }}
            className="text-xs"
          >
            Domains
          </Button>
          <Button
            variant="secondary"
            onClick={() => handleDeploy(false)}
            disabled={deploying || Object.keys(files).length === 0}
            className="text-xs"
          >
            {deploying ? 'Deploying...' : 'Preview'}
          </Button>
          <Button
            onClick={() => handleDeploy(true)}
            disabled={deploying || Object.keys(files).length === 0}
            className="text-xs"
          >
            {deploying ? 'Deploying...' : 'Deploy'}
          </Button>
        </div>
      </div>

      {/* Deploy success banner */}
      {deployUrl && (
        <div className="flex items-center justify-between bg-green-900/30 border-b border-green-800/50 px-4 py-2">
          <span className="text-sm text-green-400">
            Deployed!{' '}
            <a href={deployUrl} target="_blank" rel="noopener noreferrer" className="font-medium underline text-green-300">
              {deployUrl}
            </a>
          </span>
          <button onClick={() => setDeployUrl(null)} className="text-green-500 hover:text-green-300 text-sm">&times;</button>
        </div>
      )}

      {/* Domain Management Panel */}
      {showDomainPanel && (
        <div className="border-b border-[#1e1e1e] bg-[#0e0e0e] px-4 py-3">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-sm font-semibold text-[#e5e5e5]">Domain Management</span>
            <button onClick={() => setShowDomainPanel(false)} className="text-[#666] hover:text-[#e5e5e5] text-sm">&times;</button>
          </div>
          <div className="flex gap-2 mb-2">
            <input
              value={domainInput}
              onChange={e => setDomainInput(e.target.value)}
              placeholder="yourdomain.com"
              className="w-64 rounded-lg border border-[#1e1e1e] bg-[#111] px-3 py-1.5 text-sm text-[#e5e5e5] placeholder:text-[#555] outline-none"
              onKeyDown={e => e.key === 'Enter' && addDomain()}
            />
            <Button variant="secondary" onClick={addDomain} className="text-xs">Add Domain</Button>
            <Button variant="secondary" onClick={loadDomains} className="text-xs">{loadingDomains ? '...' : 'Refresh'}</Button>
          </div>
          {domains.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {domains.map((d: any, i: number) => (
                <span key={i} className="inline-flex items-center gap-1 rounded-full bg-[#1a1a1a] border border-[#2a2a2a] px-3 py-1 text-xs text-[#e5e5e5]">
                  {d.domain || d}
                  <Badge tone={d.status === 'valid' ? 'green' : 'yellow'}>{d.status || 'pending'}</Badge>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Version History Panel */}
      {showVersionPanel && (
        <div className="border-b border-[#1e1e1e] bg-[#0e0e0e] px-4 py-3 max-h-48 overflow-y-auto">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-sm font-semibold text-[#e5e5e5]">Version History</span>
            <button onClick={() => setShowVersionPanel(false)} className="text-[#666] hover:text-[#e5e5e5] text-sm">&times;</button>
            <Button variant="secondary" onClick={loadVersions} className="text-xs ml-auto">{loadingVersions ? '...' : 'Refresh'}</Button>
          </div>
          {versions.length === 0 ? (
            <div className="text-xs text-[#555]">No versions saved yet. Versions are auto-saved on each generation.</div>
          ) : (
            <div className="space-y-1">
              {versions.map(v => (
                <div key={v.id} className="flex items-center justify-between rounded-lg bg-[#111] border border-[#1e1e1e] px-3 py-2">
                  <div>
                    <div className="text-xs text-[#e5e5e5]">{v.label}</div>
                    <div className="text-xs text-[#555]">
                      {new Date(v.timestamp).toLocaleString()} · {v.fileCount} files
                    </div>
                  </div>
                  <Button variant="secondary" onClick={() => restoreVersion(v.id)} className="text-xs">
                    Restore
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main workspace */}
      <div className="flex flex-1 overflow-hidden">
        {/* Chat Panel */}
        <div className={`flex flex-col border-r border-[#1e1e1e] bg-[#0e0e0e] ${viewMode === 'preview' ? 'w-80' : viewMode === 'split' ? 'w-96' : 'flex-1'}`}>
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && !streamBuffer && (
              <div className="text-center py-12">
                <div className="text-4xl mb-4 ob-gradient-text">Zeus</div>
                <p className="text-sm text-[#888]">
                  {generationMode === 'fullstack'
                    ? 'Describe the full-stack app you want to build.\nIncludes: DB schema, auth, API, frontend.'
                    : 'Describe the website you want to build.\nBe specific about sections, colors, and content.'}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  {(generationMode === 'fullstack' ? FULLSTACK_PROMPTS : QUICK_PROMPTS).map(p => (
                    <button
                      key={p}
                      onClick={() => { setInput(p); inputRef.current?.focus() }}
                      className="rounded-full border border-[#1e1e1e] bg-[#111] px-3 py-1.5 text-xs text-[#888] hover:border-[#3d7eff] hover:text-[#3d7eff] transition"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map(msg => (
              <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[90%] rounded-xl px-4 py-3 text-sm ${
                    msg.role === 'user'
                      ? 'ob-gradient-bg text-white'
                      : 'bg-[#161616] border border-[#1e1e1e] text-[#e5e5e5]'
                  }`}
                >
                  <MessageContent content={msg.content} />
                  {msg.files && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {Object.keys(msg.files).map(f => (
                        <button
                          key={f}
                          onClick={() => { setActiveFile(f); if (viewMode === 'preview') setViewMode('split') }}
                          className="rounded bg-[#1e1e1e] px-2 py-0.5 text-xs text-[#3d7eff] hover:bg-[#252525] flex items-center gap-1"
                        >
                          <span>{fileIcon(f)}</span>
                          {f}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {streamBuffer && (
              <div className="flex justify-start">
                <div className="max-w-[90%] rounded-xl bg-[#161616] border border-[#1e1e1e] px-4 py-3 text-sm text-[#e5e5e5]">
                  <MessageContent content={streamBuffer} />
                  <span className="inline-block w-2 h-4 ml-1 bg-[#3d7eff] animate-pulse rounded-sm" />
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input */}
          <div className="border-t border-[#1e1e1e] bg-[#111] p-3">
            <div className="flex gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={generationMode === 'fullstack' ? 'Describe your full-stack app...' : 'Describe your website...'}
                rows={2}
                className="flex-1 resize-none rounded-lg border border-[#1e1e1e] bg-[#0a0a0a] text-[#e5e5e5] px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500/30 placeholder:text-[#555]"
              />
              <Button onClick={handleSend} disabled={generating || !input.trim()}>
                {generating ? '...' : 'Send'}
              </Button>
            </div>
            {/* File count indicator */}
            {Object.keys(files).length > 0 && (
              <div className="mt-1 text-xs text-[#555]">
                {Object.keys(files).length} files · {(JSON.stringify(files).length / 1024).toFixed(1)}KB
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: File Explorer + Preview/Code */}
        {viewMode !== 'code' || fileList.length > 0 ? (
          <div className="flex flex-1 overflow-hidden">
            {/* File tree */}
            {fileList.length > 0 && (viewMode === 'code' || viewMode === 'split') && (
              <div className="w-52 border-r border-[#1e1e1e] bg-[#0e0e0e] overflow-y-auto">
                <div className="px-3 py-2 text-xs font-semibold text-[#666] uppercase tracking-wide flex items-center justify-between">
                  <span>Files ({fileList.length})</span>
                </div>
                {fileList.map(f => {
                  const indent = (f.split('/').length - 1) * 12
                  const displayName = f.split('/').pop() || f
                  return (
                    <button
                      key={f}
                      onClick={() => setActiveFile(f)}
                      className={`flex items-center gap-1.5 w-full text-left px-3 py-1.5 text-xs font-mono truncate transition ${
                        activeFile === f ? 'bg-[#1a1a1a] text-[#3d7eff]' : 'text-[#888] hover:bg-[#161616]'
                      }`}
                      style={{ paddingLeft: `${12 + indent}px` }}
                    >
                      <span className="text-[10px] shrink-0">{fileIcon(f)}</span>
                      <span className="truncate">{displayName}</span>
                    </button>
                  )
                })}
              </div>
            )}

            {/* Content area */}
            <div className="flex flex-1 flex-col overflow-hidden">
              {viewMode === 'split' ? (
                <div className="flex flex-1 overflow-hidden">
                  {/* Code */}
                  <div className="flex-1 border-r border-[#1e1e1e] overflow-auto bg-[#0a0a0a] p-4">
                    <CodeViewer
                      code={activeFile ? files[activeFile] || '' : ''}
                      filename={activeFile}
                      onEdit={(newCode) => {
                        if (activeFile) {
                          setFiles(prev => ({ ...prev, [activeFile]: newCode }))
                        }
                      }}
                    />
                  </div>
                  {/* Preview */}
                  <div className="flex-1 overflow-hidden bg-[#1a1a1a] flex items-start justify-center">
                    <div
                      className="h-full transition-all duration-300"
                      style={{ width: viewportWidths[viewport], maxWidth: '100%' }}
                    >
                      <PreviewFrame html={previewHtml} />
                    </div>
                  </div>
                </div>
              ) : viewMode === 'preview' ? (
                <div className="flex-1 overflow-hidden bg-[#1a1a1a] flex items-start justify-center">
                  <div
                    className="h-full transition-all duration-300"
                    style={{ width: viewportWidths[viewport], maxWidth: '100%' }}
                  >
                    <PreviewFrame html={previewHtml} />
                  </div>
                </div>
              ) : (
                <div className="flex-1 overflow-auto bg-[#0a0a0a] p-4">
                  <CodeViewer
                    code={activeFile ? files[activeFile] || '' : ''}
                    filename={activeFile}
                    onEdit={(newCode) => {
                      if (activeFile) {
                        setFiles(prev => ({ ...prev, [activeFile]: newCode }))
                      }
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center text-[#555] text-sm">
            Generated code will appear here
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Sub-components ─────────────────────────────────────────────────────────

function MessageContent({ content }: { content: string }) {
  const cleaned = content
    .replace(/<boltArtifact[^>]*>[\s\S]*?<\/boltArtifact>/g, '')
    .replace(/<boltArtifact[^>]*>[\s\S]*/g, '')
    .replace(/<boltAction[^>]*>[\s\S]*?<\/boltAction>/g, '')
    .replace(/<boltAction[^>]*>[\s\S]*/g, '')
    .trim()

  if (!cleaned) return <span className="text-[#555] italic">Generating code...</span>

  return <div className="whitespace-pre-wrap break-words">{cleaned}</div>
}

function CodeViewer({ code, filename, onEdit }: { code: string; filename: string | null; onEdit?: (code: string) => void }) {
  const [editing, setEditing] = useState(false)
  const [editValue, setEditValue] = useState(code)

  useEffect(() => { setEditValue(code); setEditing(false) }, [code])

  if (!code) {
    return <div className="text-[#555] text-sm text-center pt-12">Select a file to view</div>
  }

  return (
    <div>
      {filename && (
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-mono text-[#666]">
            <span>{fileIcon(filename)}</span>
            <span>{filename}</span>
          </div>
          <div className="flex items-center gap-2">
            {editing ? (
              <>
                <button
                  onClick={() => { onEdit?.(editValue); setEditing(false) }}
                  className="text-xs text-green-400 hover:text-green-300"
                >
                  Save
                </button>
                <button
                  onClick={() => { setEditValue(code); setEditing(false) }}
                  className="text-xs text-[#666] hover:text-[#888]"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                onClick={() => setEditing(true)}
                className="text-xs text-[#555] hover:text-[#888]"
              >
                Edit
              </button>
            )}
            <button
              onClick={() => navigator.clipboard.writeText(code)}
              className="text-xs text-[#555] hover:text-[#888]"
            >
              Copy
            </button>
          </div>
        </div>
      )}
      {editing ? (
        <textarea
          value={editValue}
          onChange={e => setEditValue(e.target.value)}
          className="w-full h-[calc(100vh-200px)] resize-none bg-[#0a0a0a] text-sm text-[#c8c8c8] font-mono whitespace-pre p-2 border border-[#1e1e1e] rounded outline-none focus:border-blue-500/50"
          spellCheck={false}
        />
      ) : (
        <pre className="text-sm text-[#c8c8c8] font-mono whitespace-pre-wrap break-words leading-relaxed">
          {code}
        </pre>
      )}
    </div>
  )
}

function PreviewFrame({ html }: { html: string }) {
  if (!html) {
    return (
      <div className="flex h-full items-center justify-center text-[#555] text-sm bg-[#0a0a0a]">
        Preview will appear after generation
      </div>
    )
  }

  return (
    <iframe
      srcDoc={html}
      className="h-full w-full border-0"
      sandbox="allow-scripts allow-same-origin"
      title="Website Preview"
    />
  )
}

// ─── Utilities ──────────────────────────────────────────────────────────────

function extractFilesFromResponse(response: string): Record<string, string> {
  const files: Record<string, string> = {}
  const actionRegex = /<boltAction\s+type="file"\s+filePath="([^"]+)">([\s\S]*?)<\/boltAction>/g
  let match

  while ((match = actionRegex.exec(response)) !== null) {
    let content = match[2].trim()
    const mdMatch = content.match(/^\s*```\w*\n([\s\S]*?)\n\s*```\s*$/)
    if (mdMatch) content = mdMatch[1]
    content = content.replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    files[match[1]] = content + '\n'
  }

  return files
}

const QUICK_PROMPTS = [
  'Build a SaaS landing page for an AI tool',
  'Create a portfolio for a photographer',
  'Make a restaurant website with menu and reservations',
  'Build an agency site with case studies',
  'Create an e-commerce product page',
  'Make a modern blog layout',
]

const FULLSTACK_PROMPTS = [
  'Build a project management app with teams and tasks',
  'Create a CRM with contacts, deals, and pipeline',
  'Build an invoice system with clients and payments',
  'Create a booking platform with calendar and appointments',
  'Build a job board with listings and applications',
  'Make an inventory management system with categories',
]
