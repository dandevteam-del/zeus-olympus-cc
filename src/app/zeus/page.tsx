'use client';

import { useEffect, useState, useCallback } from 'react';
import { Badge, A, Button, Input } from '@/components/ui';

interface ZeusMetrics {
  timestamp: string;
  bridge_status: {
    priority_1_skills: { status: string; skills_loaded: number; completion_time: string; test_status: string };
    priority_2_aioc: { status: string; departments: number; roles: number; completion_time: string; test_status: string };
    priority_3_revenue: { status: string; revenue_skills: number; completion_time: string; test_status: string };
    priority_4_olympusos: { status: string; completion_percentage: number };
  };
  scores: {
    initial: { zeus: number; clawdbot_legacy: number; difference: number };
    current: { zeus: number; clawdbot_legacy: number; difference: number };
    projected: { zeus: number; clawdbot_legacy: number; difference: number };
  };
  system_mesh: {
    total_nodes: number;
    total_bridges: number;
    layers: Record<string, number>;
    validation: string;
  };
  zeus_engine: {
    running: boolean;
    provider: string;
    model: string;
    skills_active: number;
    aioc_departments: number;
    revenue_engines: number;
    uptime_seconds: number;
  };
  features: {
    skills: { total: number; active: number; categories: string[] };
    aioc: { departments: number; agents: number; tiers: string[] };
    revenue: { engines: number; mrr: number; arr: number; customers: number };
  };
  phase_completion: Record<string, string>;
  agencies: {
    total: number;
    active: number;
    list: Array<{
      id: string;
      name: string;
      department: string;
      status: string;
      agents: number;
      services: number;
      deployed_date: string;
    }>;
  };
}

interface OlympusStatus {
  zeus: {
    role: string;
    status: string;
    uptime: number;
    memoryUsage: number;
    memoryTotal: number;
    handlers: number;
    config: { provider: string; model: string };
  };
  poseidon: {
    connected: boolean;
    lastHeartbeat: string | null;
    clientCount: number;
    portalUrl: string | null;
  };
  hades: {
    connected: boolean;
    lastHeartbeat: string | null;
    agencyCount: number;
    revenue: { mrr: number; arr: number };
    engines: string[];
  };
}

interface VoiceData {
  recentCalls: Array<{
    id: string;
    phoneNumber: string;
    direction: string;
    status: string;
    duration: number;
    cost: number;
    timestamp: string;
    assistant: string;
  }>;
  stats: {
    totalCalls: number;
    totalDurationMinutes: number;
    totalCost: number;
    avgDurationSeconds: number;
  };
}

export default function ZeusPage() {
  const [metrics, setMetrics] = useState<ZeusMetrics | null>(null);
  const [olympus, setOlympus] = useState<OlympusStatus | null>(null);
  const [voice, setVoice] = useState<VoiceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [callNumber, setCallNumber] = useState('');
  const [callStatus, setCallStatus] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    try {
      const [metricsRes, olympusRes, voiceRes] = await Promise.allSettled([
        fetch('/api/zeus/metrics').then(r => r.json()),
        fetch('/api/olympus/status').then(r => r.json()),
        fetch('/api/voice/history').then(r => r.json()),
      ]);

      if (metricsRes.status === 'fulfilled') setMetrics(metricsRes.value);
      if (olympusRes.status === 'fulfilled') setOlympus(olympusRes.value);
      if (voiceRes.status === 'fulfilled') setVoice(voiceRes.value);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 30000);
    return () => clearInterval(interval);
  }, [fetchAll]);

  const handleMakeCall = async () => {
    if (!callNumber.trim()) return;
    setCallStatus('Initiating call...');
    try {
      const res = await fetch('/api/calling/calls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber: callNumber.trim() }),
      });
      if (res.ok) {
        setCallStatus('Call initiated');
        setCallNumber('');
        setTimeout(() => setCallStatus(null), 3000);
      } else {
        const data = await res.json().catch(() => ({}));
        setCallStatus(`Failed: ${data.error || res.statusText}`);
      }
    } catch (err: any) {
      setCallStatus(`Error: ${err.message}`);
    }
  };

  const formatUptime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-sm text-[#888]">Loading Zeus metrics...</div>
      </div>
    );
  }

  if (error && !metrics) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-sm text-red-400">Error: {error}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold ob-gradient-text">Olympus Command</h1>
          <p className="text-sm text-[#888] mt-1">Zeus Engine, Olympus hierarchy, voice system, and development activity.</p>
        </div>
        <A href="/dashboard">Back to Dashboard</A>
      </div>

      {/* ================================================================== */}
      {/* OLYMPUS THREE-TIER HIERARCHY                                       */}
      {/* ================================================================== */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Olympus Hierarchy</h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Zeus */}
          <div className="ob-glass rounded-xl p-5 ob-glow">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="text-xl">&#9889;</span>
                <span className="font-bold ob-gradient-text">ZEUS</span>
              </div>
              <Badge tone={olympus?.zeus.status === 'active' ? 'green' : 'red'}>
                {olympus?.zeus.status?.toUpperCase() || 'UNKNOWN'}
              </Badge>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#888]">Role</span>
                <span className="text-[#e5e5e5]">{olympus?.zeus.role || '--'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#888]">Uptime</span>
                <span className="font-mono text-[#e5e5e5]">{olympus ? formatUptime(olympus.zeus.uptime) : '--'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#888]">Memory</span>
                <span className="font-mono text-[#e5e5e5]">
                  {olympus ? `${formatBytes(olympus.zeus.memoryUsage)} / ${formatBytes(olympus.zeus.memoryTotal)}` : '--'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#888]">Handlers</span>
                <span className="font-mono text-[#e5e5e5]">{olympus?.zeus.handlers ?? '--'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#888]">LLM</span>
                <span className="font-mono text-[#e5e5e5]">
                  {olympus ? `${olympus.zeus.config.provider} / ${olympus.zeus.config.model}` : '--'}
                </span>
              </div>
            </div>
          </div>

          {/* Poseidon */}
          <div className="ob-glass rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="text-xl">&#127754;</span>
                <span className="font-bold text-blue-400">POSEIDON</span>
              </div>
              <Badge tone={olympus?.poseidon.connected ? 'green' : 'yellow'}>
                {olympus?.poseidon.connected ? 'CONNECTED' : 'DISCONNECTED'}
              </Badge>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#888]">Role</span>
                <span className="text-[#e5e5e5]">Client Portal Gateway</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#888]">Last Heartbeat</span>
                <span className="font-mono text-[#e5e5e5]">
                  {olympus?.poseidon.lastHeartbeat
                    ? new Date(olympus.poseidon.lastHeartbeat).toLocaleTimeString()
                    : '--'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#888]">Client Count</span>
                <span className="font-mono text-[#e5e5e5]">{olympus?.poseidon.clientCount ?? '--'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#888]">Portal URL</span>
                {olympus?.poseidon.portalUrl ? (
                  <a href={olympus.poseidon.portalUrl} className="text-blue-400 hover:underline font-mono">
                    {olympus.poseidon.portalUrl}
                  </a>
                ) : (
                  <span className="font-mono text-[#555]">--</span>
                )}
              </div>
            </div>
          </div>

          {/* Hades */}
          <div className="ob-glass rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="text-xl">&#128293;</span>
                <span className="font-bold text-orange-400">HADES</span>
              </div>
              <Badge tone={olympus?.hades.connected ? 'green' : 'yellow'}>
                {olympus?.hades.connected ? 'CONNECTED' : 'DISCONNECTED'}
              </Badge>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#888]">Role</span>
                <span className="text-[#e5e5e5]">Empire & Revenue Engine</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#888]">Last Heartbeat</span>
                <span className="font-mono text-[#e5e5e5]">
                  {olympus?.hades.lastHeartbeat
                    ? new Date(olympus.hades.lastHeartbeat).toLocaleTimeString()
                    : '--'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#888]">Agencies</span>
                <span className="font-mono text-[#e5e5e5]">{olympus?.hades.agencyCount ?? '--'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#888]">MRR / ARR</span>
                <span className="font-mono text-[#e5e5e5]">
                  {olympus ? `$${olympus.hades.revenue.mrr} / $${olympus.hades.revenue.arr}` : '--'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#888]">Revenue Engines</span>
                <span className="font-mono text-[#e5e5e5]">{olympus?.hades.engines.length ?? '--'}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/* VOICE SYSTEM PANEL                                                 */}
      {/* ================================================================== */}
      <section>
        <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Voice System (VAPI + Twilio)</h2>
        <div className="ob-glass rounded-xl p-5">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
            <div>
              <div className="text-[10px] text-[#888] uppercase">Total Calls</div>
              <div className="text-xl font-bold text-[#e5e5e5]">{voice?.stats.totalCalls ?? '--'}</div>
            </div>
            <div>
              <div className="text-[10px] text-[#888] uppercase">Total Duration</div>
              <div className="text-xl font-bold text-[#e5e5e5]">{voice?.stats.totalDurationMinutes ?? '--'} min</div>
            </div>
            <div>
              <div className="text-[10px] text-[#888] uppercase">Total Cost</div>
              <div className="text-xl font-bold text-[#e5e5e5]">${voice?.stats.totalCost ?? '--'}</div>
            </div>
            <div>
              <div className="text-[10px] text-[#888] uppercase">Avg Duration</div>
              <div className="text-xl font-bold text-[#e5e5e5]">{voice?.stats.avgDurationSeconds ?? '--'}s</div>
            </div>
            <div>
              <div className="text-[10px] text-[#888] uppercase mb-1">Quick Call</div>
              <div className="flex gap-1">
                <Input
                  value={callNumber}
                  onChange={e => setCallNumber(e.target.value)}
                  placeholder="+1..."
                  className="text-xs py-1"
                  onKeyDown={e => e.key === 'Enter' && handleMakeCall()}
                />
                <Button variant="primary" onClick={handleMakeCall} className="text-xs px-2 py-1 whitespace-nowrap">
                  Call
                </Button>
              </div>
              {callStatus && <div className="text-[10px] text-[#888] mt-1">{callStatus}</div>}
            </div>
          </div>

          {/* Recent calls table */}
          {(voice?.recentCalls ?? []).length > 0 && (
            <div className="overflow-auto">
              <table className="w-full text-xs">
                <thead className="text-left text-[#888]">
                  <tr>
                    <th className="p-2">Direction</th>
                    <th className="p-2">Number</th>
                    <th className="p-2">Status</th>
                    <th className="p-2">Duration</th>
                    <th className="p-2">Cost</th>
                    <th className="p-2">Assistant</th>
                    <th className="p-2">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {(voice?.recentCalls ?? []).slice(0, 10).map(call => (
                    <tr key={call.id} className="border-t border-[#1e1e1e]">
                      <td className="p-2">
                        <span className={call.direction === 'inbound' ? 'text-green-400' : 'text-blue-400'}>
                          {call.direction === 'inbound' ? '\u2199 In' : '\u2197 Out'}
                        </span>
                      </td>
                      <td className="p-2 font-mono text-[#e5e5e5]">{call.phoneNumber}</td>
                      <td className="p-2">
                        <Badge tone={call.status === 'completed' ? 'green' : call.status === 'failed' ? 'red' : 'yellow'}>
                          {call.status}
                        </Badge>
                      </td>
                      <td className="p-2 font-mono text-[#e5e5e5]">{call.duration}s</td>
                      <td className="p-2 font-mono text-[#e5e5e5]">${call.cost.toFixed(2)}</td>
                      <td className="p-2 text-[#888]">{call.assistant}</td>
                      <td className="p-2 text-[#888]">{new Date(call.timestamp).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {(voice?.recentCalls ?? []).length === 0 && (
            <div className="text-xs text-[#555] text-center py-4">No calls recorded yet. Use the quick call button or the Calling page.</div>
          )}
        </div>
      </section>

      {/* ================================================================== */}
      {/* ENGINE STATUS                                                      */}
      {/* ================================================================== */}
      {metrics && (
        <>
          <section>
            <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Engine Status</h2>
            <div className="ob-glass rounded-xl p-5">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <div className="text-[10px] text-[#888] uppercase">Status</div>
                  <div className={`text-lg font-bold ${metrics.zeus_engine.running ? 'text-green-400' : 'text-red-400'}`}>
                    {metrics.zeus_engine.running ? 'Running' : 'Stopped'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#888] uppercase">LLM Provider</div>
                  <div className="text-lg font-bold text-[#e5e5e5]">{metrics.zeus_engine.provider}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#888] uppercase">Model</div>
                  <div className="text-sm font-mono text-[#e5e5e5]">{metrics.zeus_engine.model}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#888] uppercase">Uptime</div>
                  <div className="text-lg font-bold text-[#e5e5e5]">{Math.floor(metrics.zeus_engine.uptime_seconds / 60)} min</div>
                </div>
              </div>
            </div>
          </section>

          {/* Bridge Plan Progress */}
          <section>
            <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Bridge Plan Progress</h2>
            <div className="ob-glass rounded-xl p-5 space-y-4">
              <div className="border-l-2 border-green-500 pl-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-sm text-[#e5e5e5]">Priority 1: Skills Integration</h3>
                  <Badge tone="green">{metrics.bridge_status.priority_1_skills.status.toUpperCase()}</Badge>
                </div>
                <div className="text-xs text-[#888] mt-1">
                  {metrics.bridge_status.priority_1_skills.skills_loaded} skills loaded |
                  {metrics.bridge_status.priority_1_skills.completion_time} |
                  Test: {metrics.bridge_status.priority_1_skills.test_status}
                </div>
              </div>

              <div className="border-l-2 border-green-500 pl-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-sm text-[#e5e5e5]">Priority 2: AIOC Runtime</h3>
                  <Badge tone="green">{metrics.bridge_status.priority_2_aioc.status.toUpperCase()}</Badge>
                </div>
                <div className="text-xs text-[#888] mt-1">
                  {metrics.bridge_status.priority_2_aioc.departments} departments |
                  {metrics.bridge_status.priority_2_aioc.roles} roles |
                  {metrics.bridge_status.priority_2_aioc.completion_time}
                </div>
              </div>

              <div className="border-l-2 border-green-500 pl-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-sm text-[#e5e5e5]">Priority 3: Revenue Engines</h3>
                  <Badge tone="green">{metrics.bridge_status.priority_3_revenue.status.toUpperCase()}</Badge>
                </div>
                <div className="text-xs text-[#888] mt-1">
                  {metrics.bridge_status.priority_3_revenue.revenue_skills} revenue skills |
                  {metrics.bridge_status.priority_3_revenue.completion_time}
                </div>
              </div>

              <div className="border-l-2 border-yellow-500 pl-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-sm text-[#e5e5e5]">Priority 4: OlympusOS Dashboard</h3>
                  <Badge tone="yellow">{metrics.bridge_status.priority_4_olympusos.status.toUpperCase()}</Badge>
                </div>
                <div className="text-xs text-[#888] mt-1">
                  Progress: {metrics.bridge_status.priority_4_olympusos.completion_percentage}%
                </div>
                <div className="mt-2 w-full bg-[#1e1e1e] rounded-full h-1.5">
                  <div
                    className="bg-yellow-500 h-1.5 rounded-full transition-all"
                    style={{ width: `${metrics.bridge_status.priority_4_olympusos.completion_percentage}%` }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Scores */}
          <section>
            <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">A/B Test Scores</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(['initial', 'current', 'projected'] as const).map(phase => (
                <div key={phase} className="ob-glass rounded-xl p-5">
                  <h3 className="font-semibold text-sm text-[#888] uppercase mb-3">{phase}</h3>
                  <div className="text-2xl font-bold ob-gradient-text">Zeus {metrics.scores[phase].zeus}</div>
                  <div className="text-sm text-[#888]">Clawdbot (legacy) {metrics.scores[phase].clawdbot_legacy}</div>
                  <div className="text-xs text-green-400 mt-1">+{metrics.scores[phase].difference} advantage</div>
                </div>
              ))}
            </div>
          </section>

          {/* System Mesh */}
          <section>
            <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">System Mesh (A+B+C+D+E)</h2>
            <div className="ob-glass rounded-xl p-5">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div>
                  <div className="text-[10px] text-[#888] uppercase">Total Nodes</div>
                  <div className="text-xl font-bold text-[#e5e5e5]">{metrics.system_mesh.total_nodes}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#888] uppercase">Total Bridges</div>
                  <div className="text-xl font-bold text-[#e5e5e5]">{metrics.system_mesh.total_bridges}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#888] uppercase">Validation</div>
                  <Badge tone="green">{metrics.system_mesh.validation}</Badge>
                </div>
                <div>
                  <div className="text-[10px] text-[#888] uppercase">Avg Connections</div>
                  <div className="text-xl font-bold text-[#e5e5e5]">{(metrics.system_mesh.total_bridges / metrics.system_mesh.total_nodes).toFixed(1)}</div>
                </div>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {Object.entries(metrics.system_mesh.layers).map(([layer, count]) => (
                  <div key={layer} className="text-center p-2 bg-[#1a1a1a] rounded-lg border border-[#1e1e1e]">
                    <div className="text-[10px] text-[#888]">{layer.split('_')[0]}</div>
                    <div className="text-lg font-bold text-[#e5e5e5]">{count}</div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Features */}
          <section>
            <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">Platform Features</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="ob-glass rounded-xl p-5">
                <h3 className="font-semibold text-sm text-[#e5e5e5] mb-3">Skills</h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#888]">Total</span>
                    <span className="font-bold text-[#e5e5e5]">{metrics.features.skills.total}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#888]">Active</span>
                    <span className="font-bold text-green-400">{metrics.features.skills.active}</span>
                  </div>
                  <div className="text-[10px] text-[#555] mt-2">
                    Categories: {metrics.features.skills.categories.join(', ')}
                  </div>
                </div>
              </div>

              <div className="ob-glass rounded-xl p-5">
                <h3 className="font-semibold text-sm text-[#e5e5e5] mb-3">AIOC</h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#888]">Departments</span>
                    <span className="font-bold text-[#e5e5e5]">{metrics.features.aioc.departments}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#888]">Agents</span>
                    <span className="font-bold text-[#e5e5e5]">{metrics.features.aioc.agents}</span>
                  </div>
                  <div className="text-[10px] text-[#555] mt-2">
                    Tiers: {metrics.features.aioc.tiers.join(', ')}
                  </div>
                </div>
              </div>

              <div className="ob-glass rounded-xl p-5">
                <h3 className="font-semibold text-sm text-[#e5e5e5] mb-3">Revenue</h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#888]">Engines</span>
                    <span className="font-bold text-[#e5e5e5]">{metrics.features.revenue.engines}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#888]">MRR</span>
                    <span className="font-bold text-[#e5e5e5]">${metrics.features.revenue.mrr.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#888]">Customers</span>
                    <span className="font-bold text-[#e5e5e5]">{metrics.features.revenue.customers}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Agencies */}
          {metrics.agencies && metrics.agencies.total > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-[#888] uppercase tracking-wider mb-3">
                Deployed Agencies ({metrics.agencies.total})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {metrics.agencies.list.map((agency) => (
                  <div key={agency.id} className="ob-glass rounded-xl p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold text-sm text-[#e5e5e5]">{agency.name}</h3>
                      <Badge tone={agency.status === 'active' ? 'green' : 'yellow'}>
                        {agency.status}
                      </Badge>
                    </div>
                    <div className="text-xs text-[#888] space-y-1">
                      <div>Department: {agency.department}</div>
                      <div>Agents: {agency.agents}</div>
                      <div>Services: {agency.services}</div>
                      <div className="text-[10px] text-[#555] mt-2">
                        Deployed: {new Date(agency.deployed_date).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Last Updated */}
      <div className="text-center text-[10px] text-[#555]">
        Last updated: {metrics ? new Date(metrics.timestamp).toLocaleString() : '--'}
      </div>
    </div>
  );
}
