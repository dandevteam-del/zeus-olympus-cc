'use client'

import { useState } from 'react'

const PLATFORMS: Record<string, { name: string; icon: string; color: string; fields: { key: string; label: string; placeholder: string; type?: string }[] }> = {
  ghl: {
    name: 'GoHighLevel',
    icon: '\u26A1',
    color: '#4CAF50',
    fields: [
      { key: 'apiKey', label: 'API Key', placeholder: 'eyJhbGciOi...', type: 'password' },
      { key: 'locationId', label: 'Location ID', placeholder: 'abc123...' },
    ],
  },
  hubspot: {
    name: 'HubSpot',
    icon: '\uD83E\uDDE1',
    color: '#FF7A59',
    fields: [
      { key: 'accessToken', label: 'Access Token', placeholder: 'pat-na1-...', type: 'password' },
    ],
  },
  salesforce: {
    name: 'Salesforce',
    icon: '\u2601\uFE0F',
    color: '#00A1E0',
    fields: [
      { key: 'instanceUrl', label: 'Instance URL', placeholder: 'https://yourorg.my.salesforce.com' },
      { key: 'accessToken', label: 'Access Token', placeholder: '00D...', type: 'password' },
    ],
  },
  zoho: {
    name: 'Zoho CRM',
    icon: '\uD83D\uDCCA',
    color: '#E42527',
    fields: [
      { key: 'accessToken', label: 'Access Token', placeholder: '1000.abc...', type: 'password' },
    ],
  },
  pipedrive: {
    name: 'Pipedrive',
    icon: '\uD83D\uDD27',
    color: '#017737',
    fields: [
      { key: 'apiToken', label: 'API Token', placeholder: 'abc123def...', type: 'password' },
    ],
  },
  mailchimp: {
    name: 'Mailchimp',
    icon: '\uD83D\uDCE7',
    color: '#FFE01B',
    fields: [
      { key: 'apiKey', label: 'API Key', placeholder: 'abc123-us21', type: 'password' },
    ],
  },
  activecampaign: {
    name: 'ActiveCampaign',
    icon: '\uD83D\uDE80',
    color: '#356AE6',
    fields: [
      { key: 'baseUrl', label: 'Account URL', placeholder: 'https://youraccountname.api-us1.com' },
      { key: 'apiKey', label: 'API Key', placeholder: 'abc123...', type: 'password' },
    ],
  },
}

type Step = 'source' | 'credentials' | 'destination' | 'dest-credentials' | 'running' | 'done'
type Mode = 'extract' | 'migrate'

export default function ExodusPage() {
  const [mode, setMode] = useState<Mode | null>(null)
  const [step, setStep] = useState<Step>('source')
  const [source, setSource] = useState('')
  const [destination, setDestination] = useState('')
  const [sourceCreds, setSourceCreds] = useState<Record<string, string>>({})
  const [destCreds, setDestCreds] = useState<Record<string, string>>({})
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; error?: string; accountName?: string } | null>(null)
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState('')

  const reset = () => {
    setMode(null); setStep('source'); setSource(''); setDestination('')
    setSourceCreds({}); setDestCreds({}); setTesting(false); setTestResult(null)
    setRunning(false); setResult(null); setError('')
  }

  const testConnection = async (platform: string, creds: Record<string, string>, direction: string) => {
    setTesting(true); setTestResult(null); setError('')
    try {
      const res = await fetch('/api/exodus/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform, credentials: creds, direction }),
      })
      const data = await res.json()
      setTestResult(data)
    } catch (e: any) {
      setTestResult({ ok: false, error: e.message })
    }
    setTesting(false)
  }

  const runExtract = async () => {
    setRunning(true); setError(''); setStep('running')
    try {
      const res = await fetch('/api/exodus/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform: source, credentials: sourceCreds }),
      })
      const data = await res.json()
      if (data.success) {
        setResult(data.package)
        setStep('done')
      } else {
        setError(data.error || 'Export failed')
        setStep('credentials')
      }
    } catch (e: any) {
      setError(e.message)
      setStep('credentials')
    }
    setRunning(false)
  }

  const runMigrate = async () => {
    setRunning(true); setError(''); setStep('running')
    try {
      const res = await fetch('/api/exodus/migrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: { platform: source, credentials: sourceCreds },
          destination: { platform: destination, credentials: destCreds },
        }),
      })
      const data = await res.json()
      if (data.success) {
        setResult(data.migration)
        setStep('done')
      } else {
        setError(data.error || 'Migration failed')
        setStep('dest-credentials')
      }
    } catch (e: any) {
      setError(e.message)
      setStep('dest-credentials')
    }
    setRunning(false)
  }

  const downloadPackage = () => {
    if (!result) return
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `exodus-${source}-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#e5e5e5] p-6">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-3xl">{'\uD83D\uDEAA'}</span>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-lime-400 to-emerald-400 bg-clip-text text-transparent">
              EXODUS
            </h1>
          </div>
          <p className="text-[#888] text-sm">Zero switching cost. Extract your data from any platform. Migrate anywhere. One click.</p>
        </div>

        {/* Mode Selection */}
        {!mode && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button onClick={() => { setMode('extract'); setStep('source') }}
              className="group p-6 rounded-xl border border-[#1e1e1e] bg-[#111] hover:border-lime-500/50 hover:bg-[#151515] transition-all text-left">
              <div className="text-2xl mb-3">{'\uD83D\uDCE6'}</div>
              <h3 className="font-semibold text-lg mb-1 group-hover:text-lime-400 transition-colors">Extract Data</h3>
              <p className="text-sm text-[#888]">Pull all your data out of a platform into a portable Exodus package. Your data, your terms.</p>
            </button>
            <button onClick={() => { setMode('migrate'); setStep('source') }}
              className="group p-6 rounded-xl border border-[#1e1e1e] bg-[#111] hover:border-blue-500/50 hover:bg-[#151515] transition-all text-left">
              <div className="text-2xl mb-3">{'\uD83D\uDD04'}</div>
              <h3 className="font-semibold text-lg mb-1 group-hover:text-blue-400 transition-colors">Migrate Data</h3>
              <p className="text-sm text-[#888]">One-click migration from one platform to another. Contacts, deals, pipelines — everything.</p>
            </button>
          </div>
        )}

        {/* Source Platform Selection */}
        {mode && step === 'source' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">
                {mode === 'extract' ? 'Where is your data?' : 'Migrate FROM'}
              </h2>
              <button onClick={reset} className="text-xs text-[#888] hover:text-[#e5e5e5]">{'\u2190'} Back</button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {Object.entries(PLATFORMS).map(([key, p]) => (
                <button key={key} onClick={() => { setSource(key); setStep('credentials') }}
                  className="group p-4 rounded-xl border border-[#1e1e1e] bg-[#111] hover:border-[#444] transition-all text-center">
                  <div className="text-2xl mb-2">{p.icon}</div>
                  <div className="text-sm font-medium group-hover:text-white transition-colors">{p.name}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Source Credentials */}
        {mode && step === 'credentials' && source && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">
                Connect to {PLATFORMS[source].name} <span className="ml-1">{PLATFORMS[source].icon}</span>
              </h2>
              <button onClick={() => { setStep('source'); setTestResult(null); setError('') }} className="text-xs text-[#888] hover:text-[#e5e5e5]">{'\u2190'} Back</button>
            </div>

            <div className="space-y-4 p-5 rounded-xl border border-[#1e1e1e] bg-[#111]">
              {PLATFORMS[source].fields.map(f => (
                <div key={f.key}>
                  <label className="text-xs text-[#888] block mb-1">{f.label}</label>
                  <input
                    type={f.type || 'text'}
                    placeholder={f.placeholder}
                    value={sourceCreds[f.key] || ''}
                    onChange={e => setSourceCreds({ ...sourceCreds, [f.key]: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#1e1e1e] text-sm text-[#e5e5e5] placeholder-[#555] focus:outline-none focus:border-lime-500/50"
                  />
                </div>
              ))}

              {error && <div className="text-sm text-red-400 bg-red-900/20 border border-red-500/30 rounded-lg p-3">{error}</div>}

              {testResult && (
                <div className={`text-sm rounded-lg p-3 border ${testResult.ok
                  ? 'text-lime-400 bg-lime-900/20 border-lime-500/30'
                  : 'text-red-400 bg-red-900/20 border-red-500/30'}`}>
                  {testResult.ok
                    ? `Connected: ${testResult.accountName || 'Success'}`
                    : `Failed: ${testResult.error}`}
                </div>
              )}

              <div className="flex gap-3">
                <button onClick={() => testConnection(source, sourceCreds, 'source')}
                  disabled={testing}
                  className="px-4 py-2 text-sm rounded-lg border border-[#333] bg-[#1a1a1a] hover:bg-[#222] disabled:opacity-50 transition-colors">
                  {testing ? 'Testing...' : 'Test Connection'}
                </button>

                {mode === 'extract' && (
                  <button onClick={runExtract}
                    disabled={!testResult?.ok}
                    className="px-6 py-2 text-sm font-semibold rounded-lg bg-lime-600 hover:bg-lime-500 text-black disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                    Extract All Data
                  </button>
                )}

                {mode === 'migrate' && (
                  <button onClick={() => { setStep('destination'); setTestResult(null) }}
                    disabled={!testResult?.ok}
                    className="px-6 py-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                    Next: Choose Destination
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Destination Platform Selection */}
        {mode === 'migrate' && step === 'destination' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Migrate TO (from {PLATFORMS[source]?.name})</h2>
              <button onClick={() => { setStep('credentials'); setTestResult(null) }} className="text-xs text-[#888] hover:text-[#e5e5e5]">{'\u2190'} Back</button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {Object.entries(PLATFORMS).filter(([k]) => k !== source).map(([key, p]) => (
                <button key={key} onClick={() => { setDestination(key); setStep('dest-credentials') }}
                  className="group p-4 rounded-xl border border-[#1e1e1e] bg-[#111] hover:border-[#444] transition-all text-center">
                  <div className="text-2xl mb-2">{p.icon}</div>
                  <div className="text-sm font-medium group-hover:text-white transition-colors">{p.name}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Destination Credentials */}
        {mode === 'migrate' && step === 'dest-credentials' && destination && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">
                Connect to {PLATFORMS[destination].name} <span className="ml-1">{PLATFORMS[destination].icon}</span>
              </h2>
              <button onClick={() => { setStep('destination'); setTestResult(null); setError('') }} className="text-xs text-[#888] hover:text-[#e5e5e5]">{'\u2190'} Back</button>
            </div>

            <div className="mb-4 p-3 rounded-lg bg-[#111] border border-[#1e1e1e] text-sm text-[#888]">
              {PLATFORMS[source].icon} {PLATFORMS[source].name} {'\u2192'} {PLATFORMS[destination].icon} {PLATFORMS[destination].name}
            </div>

            <div className="space-y-4 p-5 rounded-xl border border-[#1e1e1e] bg-[#111]">
              {PLATFORMS[destination].fields.map(f => (
                <div key={f.key}>
                  <label className="text-xs text-[#888] block mb-1">{f.label}</label>
                  <input
                    type={f.type || 'text'}
                    placeholder={f.placeholder}
                    value={destCreds[f.key] || ''}
                    onChange={e => setDestCreds({ ...destCreds, [f.key]: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#0a0a0a] border border-[#1e1e1e] text-sm text-[#e5e5e5] placeholder-[#555] focus:outline-none focus:border-blue-500/50"
                  />
                </div>
              ))}

              {error && <div className="text-sm text-red-400 bg-red-900/20 border border-red-500/30 rounded-lg p-3">{error}</div>}

              {testResult && (
                <div className={`text-sm rounded-lg p-3 border ${testResult.ok
                  ? 'text-lime-400 bg-lime-900/20 border-lime-500/30'
                  : 'text-red-400 bg-red-900/20 border-red-500/30'}`}>
                  {testResult.ok
                    ? `Connected: ${testResult.accountName || 'Success'}`
                    : `Failed: ${testResult.error}`}
                </div>
              )}

              <div className="flex gap-3">
                <button onClick={() => testConnection(destination, destCreds, 'destination')}
                  disabled={testing}
                  className="px-4 py-2 text-sm rounded-lg border border-[#333] bg-[#1a1a1a] hover:bg-[#222] disabled:opacity-50 transition-colors">
                  {testing ? 'Testing...' : 'Test Connection'}
                </button>

                <button onClick={runMigrate}
                  disabled={!testResult?.ok}
                  className="px-6 py-2 text-sm font-semibold rounded-lg bg-gradient-to-r from-lime-600 to-blue-600 hover:from-lime-500 hover:to-blue-500 text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all">
                  Migrate Now
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Running */}
        {step === 'running' && (
          <div className="text-center py-16">
            <div className="inline-block animate-spin text-4xl mb-4">{'\u2699\uFE0F'}</div>
            <h2 className="text-lg font-semibold mb-2">
              {mode === 'extract' ? 'Extracting your data...' : 'Migrating your data...'}
            </h2>
            <p className="text-sm text-[#888]">
              {mode === 'extract'
                ? `Pulling all records from ${PLATFORMS[source]?.name}. This may take a few minutes for large accounts.`
                : `Moving data from ${PLATFORMS[source]?.name} to ${PLATFORMS[destination]?.name}. Please wait...`}
            </p>
          </div>
        )}

        {/* Results */}
        {step === 'done' && result && (
          <div>
            <div className="text-center mb-6">
              <div className="text-4xl mb-3">{'\u2705'}</div>
              <h2 className="text-xl font-bold text-lime-400">
                {mode === 'extract' ? 'Data Extracted!' : 'Migration Complete!'}
              </h2>
            </div>

            {mode === 'extract' && result.stats && (
              <div className="p-5 rounded-xl border border-[#1e1e1e] bg-[#111] mb-4">
                <h3 className="text-sm font-semibold text-[#888] uppercase mb-3">Extraction Summary</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {Object.entries(result.stats.byEntity as Record<string, number>).filter(([, v]) => v > 0).map(([entity, count]) => (
                    <div key={entity} className="p-3 rounded-lg bg-[#0a0a0a] border border-[#1e1e1e]">
                      <div className="text-lg font-bold text-lime-400">{count as number}</div>
                      <div className="text-xs text-[#888] capitalize">{entity}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 text-xs text-[#888]">
                  Total: {result.stats.totalRecords} records in {(result.stats.extractionDurationMs / 1000).toFixed(1)}s
                </div>
              </div>
            )}

            {mode === 'migrate' && result.extraction && (
              <div className="p-5 rounded-xl border border-[#1e1e1e] bg-[#111] mb-4">
                <h3 className="text-sm font-semibold text-[#888] uppercase mb-3">Migration Summary</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-[#888]">Records extracted</span><span className="font-mono">{result.extraction.totalRecords}</span></div>
                  <div className="flex justify-between"><span className="text-[#888]">Records loaded</span><span className="font-mono text-lime-400">{result.loading?.totalLoaded || 0}</span></div>
                  <div className="flex justify-between"><span className="text-[#888]">Skipped (duplicates)</span><span className="font-mono text-yellow-400">{result.loading?.totalSkipped || 0}</span></div>
                  <div className="flex justify-between"><span className="text-[#888]">Failed</span><span className="font-mono text-red-400">{result.loading?.totalFailed || 0}</span></div>
                </div>
              </div>
            )}

            <div className="flex gap-3">
              {mode === 'extract' && (
                <button onClick={downloadPackage}
                  className="px-6 py-2 text-sm font-semibold rounded-lg bg-lime-600 hover:bg-lime-500 text-black transition-colors">
                  Download Exodus Package
                </button>
              )}
              <button onClick={reset}
                className="px-6 py-2 text-sm rounded-lg border border-[#333] bg-[#1a1a1a] hover:bg-[#222] transition-colors">
                Start Over
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
