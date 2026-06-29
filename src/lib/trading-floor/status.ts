import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

export const tradingRepo =
  process.env.ZEUS_TRADING_REPO || '/Users/danielarmstrong/clawd/topstep-bot'

type CommandResult<T> = {
  ok: boolean
  data: T | null
  error: string | null
  durationMs: number
}

const operatorActions = {
  'broker-status': {
    label: 'Broker Status',
    args: ['broker_connection_status.py', '--check-topstep-login'],
    timeout: 22000,
    parseJson: true,
  },
  'demo-readiness': {
    label: 'Demo Readiness',
    args: ['demo_trading_readiness.py'],
    timeout: 22000,
    parseJson: true,
  },
  'topstep-diagnostics': {
    label: 'Topstep Diagnostics',
    args: ['topstep_auth_diagnostics.py'],
    timeout: 22000,
    parseJson: true,
  },
  'mt5-verify': {
    label: 'MT5 Verify',
    args: ['mt5_bridge_verify.py', '--bridge-url', 'http://127.0.0.1:8765'],
    timeout: 22000,
    parseJson: true,
  },
  'paper-session': {
    label: 'Paper Session Proof',
    args: ['paper_session.py', '--symbol', 'US30', '--side', 'buy', '--quantity', '0.01'],
    timeout: 22000,
    parseJson: true,
  },
  'mt5-volatility-scan': {
    label: 'MT5 Volatility Scan',
    args: ['mt5_volatility_scanner.py', '--once', '--symbols', 'GBPUSD'],
    timeout: 22000,
    parseJson: false,
  },
  'unit-tests': {
    label: 'Trading Unit Tests',
    args: ['-m', 'unittest', 'tests.test_trading_platform', '-q'],
    timeout: 45000,
    parseJson: false,
  },
} as const

export type TradingFloorActionId = keyof typeof operatorActions

function redactSecrets(value: string) {
  return value
    .replace(/("apiKey"\s*:\s*")([^"]+)(")/gi, '$1[redacted]$3')
    .replace(/("token"\s*:\s*")([^"]+)(")/gi, '$1[redacted]$3')
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi, '$1[redacted]')
}

async function runCommand(args: string[], timeout = 18000): Promise<CommandResult<string>> {
  const started = Date.now()
  try {
    const { stdout, stderr } = await execFileAsync('python3', args, {
      cwd: tradingRepo,
      timeout,
      maxBuffer: 1024 * 1024 * 4,
      env: {
        ...process.env,
        PYTHONUNBUFFERED: '1',
      },
    })

    return {
      ok: true,
      data: redactSecrets(stdout || stderr || ''),
      error: null,
      durationMs: Date.now() - started,
    }
  } catch (error: any) {
    return {
      ok: false,
      data: null,
      error: redactSecrets(error?.stderr || error?.stdout || error?.message || 'command_failed'),
      durationMs: Date.now() - started,
    }
  }
}

async function runJson<T>(args: string[], timeout = 18000): Promise<CommandResult<T>> {
  const result = await runCommand(args, timeout)
  if (!result.ok || !result.data) return { ...result, data: null }

  try {
    return {
      ok: true,
      data: JSON.parse(result.data) as T,
      error: null,
      durationMs: result.durationMs,
    }
  } catch (error: any) {
    return {
      ok: false,
      data: null,
      error: error?.message || 'json_parse_failed',
      durationMs: result.durationMs,
    }
  }
}

async function readJsonFile<T>(relativePath: string): Promise<T | null> {
  try {
    const raw = await readFile(path.join(tradingRepo, relativePath), 'utf8')
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

async function readJsonLines<T>(relativePath: string, limit = 20): Promise<T[]> {
  try {
    const raw = await readFile(path.join(tradingRepo, relativePath), 'utf8')
    return raw
      .trim()
      .split('\n')
      .filter(Boolean)
      .slice(-limit)
      .map(line => JSON.parse(line) as T)
  } catch {
    return []
  }
}

export async function getTradingFloorStatus() {
  const [broker, readiness, authDiagnostics, paperReport, paperAudit] = await Promise.all([
    runJson<Record<string, any>>(['broker_connection_status.py', '--check-topstep-login'], 22000),
    runJson<Record<string, any>>(['demo_trading_readiness.py'], 22000),
    runJson<Record<string, any>>(['topstep_auth_diagnostics.py'], 22000),
    readJsonFile<Record<string, any>>('runtime/paper-session-report.json'),
    readJsonLines<Record<string, any>>('runtime/paper-session-audit.jsonl', 25),
  ])

  const brokerHealthy = broker.ok && broker.data?.ok !== false
  const readinessHealthy = readiness.ok && readiness.data?.ok !== false

  return {
    ok: brokerHealthy && readinessHealthy,
    generatedAt: new Date().toISOString(),
    repo: tradingRepo,
    broker,
    readiness,
    authDiagnostics,
    paperReport,
    paperAudit,
    operatorCommands: [
      ...Object.entries(operatorActions).map(([id, action]) => ({
        id,
        label: action.label,
        command: `cd ${tradingRepo} && python3 ${action.args.join(' ')}`,
      })),
    ],
  }
}

export async function runTradingFloorAction(actionId: string) {
  if (!(actionId in operatorActions)) {
    return {
      ok: false,
      actionId,
      label: 'Unknown action',
      error: 'Unsupported trading-floor action.',
      generatedAt: new Date().toISOString(),
    }
  }

  const action = operatorActions[actionId as TradingFloorActionId]
  const result = action.parseJson
    ? await runJson<Record<string, any>>([...action.args], action.timeout)
    : await runCommand([...action.args], action.timeout)

  return {
    ok: result.ok,
    actionId,
    label: action.label,
    result,
    generatedAt: new Date().toISOString(),
    liveOrdersAttempted: false,
  }
}
