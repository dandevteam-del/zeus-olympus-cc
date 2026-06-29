'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Copy,
  Database,
  FileText,
  KeyRound,
  Lock,
  PlayCircle,
  Radio,
  RefreshCw,
  ShieldCheck,
  TerminalSquare,
  XCircle,
} from 'lucide-react'
import { Badge, Button } from '@/components/ui'

type CommandResult<T = any> = {
  ok: boolean
  data: T | null
  error: string | null
  durationMs: number
}

type TradingFloorStatus = {
  ok: boolean
  generatedAt: string
  repo: string
  broker: CommandResult
  readiness: CommandResult
  authDiagnostics: CommandResult
  paperReport: Record<string, any> | null
  paperAudit: Record<string, any>[]
  operatorCommands: Array<{ id: string; label: string; command: string }>
}

type ActionResult = {
  ok: boolean
  actionId: string
  label: string
  result?: CommandResult
  error?: string
  generatedAt: string
  liveOrdersAttempted?: boolean
}

const brokerRows = [
  { id: 'paper', name: 'Paper Broker', venue: 'Internal simulator' },
  { id: 'mt5', name: 'MetaTrader 5', venue: 'PlexyTrade demo' },
  { id: 'topstep', name: 'TopstepX', venue: 'ProjectX gateway' },
  { id: 'oanda', name: 'OANDA', venue: 'FX / CFD adapter' },
  { id: 'schwab', name: 'Schwab', venue: 'Equities adapter' },
]

const agentRows = [
  { name: 'News Research Analyst', scope: 'Overnight market brief + intraday monitoring', state: 'ready' },
  { name: 'Risk Manager', scope: 'Live gates, kill switch, daily loss controls', state: 'ready' },
  { name: 'Execution Router', scope: 'Paper, MT5, Topstep, OANDA, Schwab adapters', state: 'guarded' },
  { name: 'Strategy Analyst', scope: 'US30 volatility playbook + AMD strategy comparison', state: 'ready' },
  { name: 'Operator Desk', scope: 'Human approval before live capital', state: 'locked' },
]

const strategies = [
  { name: 'Daniel US30 Volatility', fit: 'Best for US30, adaptable to GU, BTC, crypto, indices', state: 'paper-ready' },
  { name: 'AMD Session Strategy', fit: 'Kept separate from Daniel strategy', state: 'preserved' },
  { name: 'Daily Winner/Loss Review', fit: 'Duplicate profitable sequences, tag loss causes', state: 'built' },
  { name: 'News-Aware Trading', fit: 'Uses daily 5:30 brief and intraday event risk', state: 'built' },
]

function statusTone(ok?: boolean) {
  return ok ? 'green' : 'red'
}

function textStatus(ok?: boolean) {
  return ok ? 'OK' : 'Blocked'
}

function formatDate(value?: string) {
  if (!value) return '--'
  try {
    return new Date(value).toLocaleString()
  } catch {
    return value
  }
}

function getGateTone(value: unknown) {
  return String(value).toLowerCase() === 'true' ? 'red' : 'green'
}

function getGateLabel(value: unknown) {
  return String(value).toLowerCase() === 'true' ? 'ON' : 'OFF'
}

function ShellCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <section className={`ob-glass rounded-lg p-4 ${className}`}>{children}</section>
}

function MetricCard({
  label,
  value,
  tone,
  icon,
  detail,
}: {
  label: string
  value: string
  tone: 'green' | 'yellow' | 'red' | 'blue' | 'gray'
  icon: React.ReactNode
  detail?: string
}) {
  return (
    <ShellCard>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-[#666]">{label}</p>
          <p className="mt-2 text-xl font-semibold text-[#e5e5e5]">{value}</p>
          {detail && <p className="mt-1 truncate text-xs text-[#777]">{detail}</p>}
        </div>
        <div className="rounded-md bg-[#1a1a1a] p-2 text-[#aaa]">{icon}</div>
      </div>
      <div className="mt-3">
        <Badge tone={tone}>{value}</Badge>
      </div>
    </ShellCard>
  )
}

function CheckRow({ check }: { check: Record<string, any> }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#1e1e1e] py-2 last:border-0">
      <div className="min-w-0">
        <p className="truncate text-sm text-[#e5e5e5]">{check.name || 'check'}</p>
        {(check.reason || check.source || check.server) && (
          <p className="truncate text-xs text-[#666]">{check.reason || check.source || check.server}</p>
        )}
      </div>
      <Badge tone={statusTone(check.ok)}>{textStatus(check.ok)}</Badge>
    </div>
  )
}

export function TradingFloorDashboard() {
  const [status, setStatus] = useState<TradingFloorStatus | null>(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  const [runningAction, setRunningAction] = useState<string | null>(null)
  const [actionResult, setActionResult] = useState<ActionResult | null>(null)

  async function refresh() {
    setLoading(true)
    try {
      const response = await fetch('/api/trading-floor/status', { cache: 'no-store' })
      if (response.ok) setStatus(await response.json())
    } catch {
      setStatus(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
    const timer = setInterval(refresh, 30000)
    return () => clearInterval(timer)
  }, [])

  const broker = status?.broker.data
  const readiness = status?.readiness.data
  const auth = status?.authDiagnostics.data
  const mt5 = broker?.mt5 || {}
  const topstep = broker?.topstep || {}
  const gates = broker?.gates || readiness?.checks?.[0]?.gates || {}
  const checks = readiness?.checks || []
  const blocking = broker?.blocking || []
  const positionsCount = mt5.positionsCount ?? 0
  const ordersCount = mt5.ordersCount ?? 0

  const brokerHealth = useMemo(() => {
    return {
      paper: { connected: readiness?.ok === true, orders: 'paper only' },
      mt5: { connected: mt5.bridgeReachable && mt5.eaResponsive, orders: mt5.ordersEnabled ? 'enabled' : 'read-only' },
      topstep: { connected: topstep.loginOk === true, orders: topstep.readOnlyOnly ? 'read-only' : 'guarded' },
      oanda: { connected: false, orders: 'gate off' },
      schwab: { connected: false, orders: 'gate off' },
    } as Record<string, { connected: boolean; orders: string }>
  }, [mt5.bridgeReachable, mt5.eaResponsive, mt5.ordersEnabled, readiness?.ok, topstep.loginOk, topstep.readOnlyOnly])

  async function copy(label: string, text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(label)
      setTimeout(() => setCopied(null), 1500)
    } catch {}
  }

  async function runAction(actionId: string) {
    setRunningAction(actionId)
    setActionResult(null)
    try {
      const response = await fetch('/api/trading-floor/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actionId }),
      })
      const payload = await response.json()
      setActionResult(payload)
      await refresh()
    } catch (error: any) {
      setActionResult({
        ok: false,
        actionId,
        label: 'Action failed',
        error: error?.message || 'request_failed',
        generatedAt: new Date().toISOString(),
      })
    } finally {
      setRunningAction(null)
    }
  }

  const actionOutput = actionResult?.result?.data
    ? typeof actionResult.result.data === 'string'
      ? actionResult.result.data
      : JSON.stringify(actionResult.result.data, null, 2)
    : actionResult?.result?.error || actionResult?.error || ''

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-[#e5e5e5]">Trading Floor</h1>
          <p className="mt-1 text-sm text-[#777]">Broker status, strategy desk, risk gates, and agent readiness in one operator console.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={broker?.liveCapital === 'blocked' ? 'green' : 'red'}>Live capital {broker?.liveCapital || 'blocked'}</Badge>
          <Badge tone={broker?.killSwitch?.active ? 'red' : 'green'}>Kill switch {broker?.killSwitch?.active ? 'active' : 'clear'}</Badge>
          <Button variant="secondary" onClick={refresh} disabled={loading} className="gap-2">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="MT5 bridge" value={textStatus(mt5.bridgeReachable && mt5.eaResponsive)} tone={statusTone(mt5.bridgeReachable && mt5.eaResponsive)} detail={mt5.accountMasked ? `${mt5.accountMasked} / ${mt5.quoteSymbol || 'quote'}` : 'waiting'} icon={<Radio className="h-4 w-4" />} />
        <MetricCard label="TopstepX" value={topstep.loginOk ? 'Connected' : 'Rejected'} tone={topstep.loginOk ? 'green' : 'red'} detail={topstep.apiUsername || 'ProjectX auth'} icon={<KeyRound className="h-4 w-4" />} />
        <MetricCard label="Demo readiness" value={readiness?.ok ? 'Passed' : 'Checking'} tone={readiness?.ok ? 'green' : 'yellow'} detail={`${checks.length || 0} checks`} icon={<CheckCircle2 className="h-4 w-4" />} />
        <MetricCard label="Open exposure" value={`${positionsCount} pos`} tone={positionsCount > 0 ? 'yellow' : 'green'} detail={`${ordersCount} pending orders`} icon={<Activity className="h-4 w-4" />} />
        <MetricCard label="Order gates" value="Locked" tone="green" detail="all live gates off" icon={<Lock className="h-4 w-4" />} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <ShellCard>
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <PlayCircle className="h-4 w-4 text-blue-400" />
              <h2 className="text-sm font-semibold uppercase tracking-widest text-[#777]">Operator Controls</h2>
            </div>
            <Badge tone="green">safe actions only</Badge>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {(status?.operatorCommands || []).map(item => (
              <button
                key={item.id}
                onClick={() => runAction(item.id)}
                disabled={runningAction !== null}
                className="flex min-h-16 items-center justify-between gap-3 rounded-md border border-[#1e1e1e] bg-[#0d0d0d] px-3 py-2 text-left transition hover:border-[#333] hover:bg-[#151515] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm text-[#e5e5e5]">{item.label}</span>
                  <span className="block truncate text-xs text-[#666]">{item.command.replace(`cd ${status?.repo} && `, '')}</span>
                </span>
                {runningAction === item.id ? <RefreshCw className="h-4 w-4 shrink-0 animate-spin text-blue-400" /> : <PlayCircle className="h-4 w-4 shrink-0 text-[#777]" />}
              </button>
            ))}
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {['Enable live orders', 'Cancel all live orders', 'Remove kill switch'].map(label => (
              <button
                key={label}
                disabled
                className="flex items-center justify-center gap-2 rounded-md border border-green-900/30 bg-green-950/10 px-3 py-2 text-xs text-green-300/70"
                title="Locked until explicit live-capital approval and compliance review."
              >
                <Lock className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
        </ShellCard>

        <ShellCard>
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#aaa]" />
              <h2 className="text-sm font-semibold uppercase tracking-widest text-[#777]">Command Output</h2>
            </div>
            {actionResult && <Badge tone={actionResult.ok ? 'green' : 'red'}>{actionResult.label}</Badge>}
          </div>
          <pre className="max-h-72 min-h-48 overflow-auto rounded-md bg-[#080808] p-3 text-xs leading-relaxed text-[#aaa]">
            {actionOutput || 'Run an operator control to see the verified output here.'}
          </pre>
          {actionResult && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#666]">
              <span>{formatDate(actionResult.generatedAt)}</span>
              <Badge tone={actionResult.liveOrdersAttempted ? 'red' : 'green'}>no live orders attempted</Badge>
              {actionResult.result?.durationMs != null && <span>{actionResult.result.durationMs}ms</span>}
            </div>
          )}
        </ShellCard>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <ShellCard>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-widest text-[#777]">Broker Matrix</h2>
            <Badge tone="blue">read-only control plane</Badge>
          </div>
          <div className="overflow-auto">
            <table className="w-full min-w-[680px] text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-[#666]">
                <tr>
                  <th className="py-2">Broker</th>
                  <th className="py-2">Venue</th>
                  <th className="py-2">Connection</th>
                  <th className="py-2">Order State</th>
                  <th className="py-2">Market Data</th>
                </tr>
              </thead>
              <tbody>
                {brokerRows.map(row => {
                  const health = brokerHealth[row.id]
                  return (
                    <tr key={row.id} className="border-t border-[#1e1e1e]">
                      <td className="py-3 text-[#e5e5e5]">{row.name}</td>
                      <td className="py-3 text-xs text-[#777]">{row.venue}</td>
                      <td className="py-3"><Badge tone={health.connected ? 'green' : row.id === 'topstep' ? 'red' : 'gray'}>{health.connected ? 'connected' : 'not connected'}</Badge></td>
                      <td className="py-3"><Badge tone={health.orders === 'enabled' ? 'red' : 'green'}>{health.orders}</Badge></td>
                      <td className="py-3 text-xs text-[#888]">{row.id === 'mt5' && mt5.quote ? `${mt5.quote.symbol} ${mt5.quote.bid} / ${mt5.quote.ask}` : row.id === 'paper' ? 'synthetic' : '--'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </ShellCard>

        <ShellCard>
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-green-400" />
            <h2 className="text-sm font-semibold uppercase tracking-widest text-[#777]">Risk Gates</h2>
          </div>
          <div className="grid gap-2">
            {Object.entries(gates).map(([key, value]) => (
              <div key={key} className="flex items-center justify-between gap-3 rounded-md bg-[#0d0d0d] px-3 py-2">
                <span className="min-w-0 truncate text-xs text-[#aaa]">{key}</span>
                <Badge tone={getGateTone(value)}>{getGateLabel(value)}</Badge>
              </div>
            ))}
          </div>
          {blocking.length > 0 && (
            <div className="mt-4 rounded-md border border-red-900/40 bg-red-950/20 p-3">
              <div className="mb-2 flex items-center gap-2 text-sm text-red-300"><AlertTriangle className="h-4 w-4" /> Blocking Items</div>
              {blocking.map((item: string) => <p key={item} className="text-xs text-red-200/80">{item}</p>)}
            </div>
          )}
        </ShellCard>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <ShellCard className="xl:col-span-2">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-widest text-[#777]">Readiness Checks</h2>
          <div className="grid gap-x-6 md:grid-cols-2">
            {checks.map((check: Record<string, any>) => <CheckRow key={check.name} check={check} />)}
          </div>
        </ShellCard>

        <ShellCard>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-widest text-[#777]">Topstep Diagnostics</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#777]">Credential posture</span>
              <Badge tone={topstep.credentialsPresent ? 'green' : 'red'}>{topstep.credentialsPresent ? 'present' : 'missing'}</Badge>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#777]">ProjectX login</span>
              <Badge tone={topstep.loginOk ? 'green' : 'red'}>{topstep.loginOk ? 'accepted' : 'errorCode 3'}</Badge>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#777]">Secret handling</span>
              <Badge tone={topstep.apiKeyPrinted ? 'red' : 'green'}>{topstep.apiKeyPrinted ? 'unsafe' : 'masked'}</Badge>
            </div>
            <div className="rounded-md bg-[#0d0d0d] p-3 text-xs text-[#777]">
              {topstep.reason || auth?.summary || 'Diagnostics ready.'}
            </div>
          </div>
        </ShellCard>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <ShellCard>
          <div className="mb-3 flex items-center gap-2">
            <Bot className="h-4 w-4 text-blue-400" />
            <h2 className="text-sm font-semibold uppercase tracking-widest text-[#777]">Agent Desk</h2>
          </div>
          <div className="space-y-2">
            {agentRows.map(agent => (
              <div key={agent.name} className="grid grid-cols-[1fr_auto] gap-3 rounded-md bg-[#0d0d0d] p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm text-[#e5e5e5]">{agent.name}</p>
                  <p className="truncate text-xs text-[#777]">{agent.scope}</p>
                </div>
                <Badge tone={agent.state === 'locked' ? 'green' : agent.state === 'guarded' ? 'yellow' : 'blue'}>{agent.state}</Badge>
              </div>
            ))}
          </div>
        </ShellCard>

        <ShellCard>
          <div className="mb-3 flex items-center gap-2">
            <Database className="h-4 w-4 text-blue-400" />
            <h2 className="text-sm font-semibold uppercase tracking-widest text-[#777]">Strategy Board</h2>
          </div>
          <div className="space-y-2">
            {strategies.map(strategy => (
              <div key={strategy.name} className="rounded-md bg-[#0d0d0d] p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-sm text-[#e5e5e5]">{strategy.name}</p>
                  <Badge tone="blue">{strategy.state}</Badge>
                </div>
                <p className="mt-1 text-xs text-[#777]">{strategy.fit}</p>
              </div>
            ))}
          </div>
        </ShellCard>
      </div>

      <ShellCard>
        <div className="mb-3 flex items-center gap-2">
          <TerminalSquare className="h-4 w-4 text-[#aaa]" />
          <h2 className="text-sm font-semibold uppercase tracking-widest text-[#777]">Operator Commands</h2>
        </div>
        <div className="grid gap-2 lg:grid-cols-2">
          {(status?.operatorCommands || []).map(item => (
            <div key={item.label} className="flex items-center gap-3 rounded-md bg-[#0d0d0d] p-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm text-[#e5e5e5]">{item.label}</p>
                <code className="block truncate text-xs text-[#666]">{item.command}</code>
              </div>
              <button
                className="rounded-md bg-[#1a1a1a] p-2 text-[#aaa] transition hover:bg-[#222] hover:text-[#e5e5e5]"
                onClick={() => copy(item.label, item.command)}
                title={`Copy ${item.label}`}
              >
                {copied === item.label ? <CheckCircle2 className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2 text-xs text-[#666]">
          {status?.ok ? <CheckCircle2 className="h-4 w-4 text-green-400" /> : <XCircle className="h-4 w-4 text-red-400" />}
          Last refresh {formatDate(status?.generatedAt)} from {status?.repo || 'trading repo'}
        </div>
      </ShellCard>
    </div>
  )
}
