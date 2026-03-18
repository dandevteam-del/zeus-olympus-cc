import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

const ZEUS_URL = process.env.ZEUS_URL || 'http://localhost:3000'

export async function GET() {
  try {
    const res = await fetch(`${ZEUS_URL}/health`, { signal: AbortSignal.timeout(10000) })
    const h = await res.json()

    // Extract metrics from Zeus /health endpoint
    const skills = h.subsystems?.skillGenerator ?? {}
    const aioc = h.subsystems?.aioc_runtime ?? {}
    const revenue = h.subsystems?.revenue ?? {}
    const campaigns = h.subsystems?.campaigns ?? 0
    const billing = h.subsystems?.billing ?? {}
    const jarvis = h.subsystems?.jarvis ?? {}
    const enhancements = h.enhancements ?? {}
    const hw = h.hardware?.metrics ?? {}

    // Count skills from skills path
    const skillsTotal = enhancements?.skillGenerator?.generationCount ?? 0
    const adapters = h.adapters ?? []

    // Derive skill categories from subsystems
    const categories: string[] = []
    if (h.subsystems?.lead_intelligence) categories.push('lead-intelligence')
    if (h.subsystems?.social_engine) categories.push('social-media')
    if (h.subsystems?.mailer) categories.push('email')
    if (h.subsystems?.voice_pipeline) categories.push('voice')
    if (h.subsystems?.browser_automation) categories.push('browser-automation')
    if (h.subsystems?.vps_orchestrator) categories.push('infrastructure')
    if (revenue) categories.push('revenue')
    if (h.subsystems?.debugger_stats) categories.push('debugging')
    if (h.subsystems?.auto_learner) categories.push('self-learning')

    return NextResponse.json({
      zeus_engine: {
        running: h.status === 'healthy',
        provider: h.active_provider ?? 'anthropic',
        model: h.active_model ?? 'unknown',
        skills_active: campaigns,
        uptime_seconds: Math.floor(h.uptime ?? 0),
      },
      features: {
        skills: {
          total: campaigns + categories.length,
          active: campaigns,
          categories,
        },
        aioc: {
          departments: aioc.departments ?? 12,
          agents: aioc.agents ?? 0,
        },
        revenue: {
          engines: jarvis?.total_capabilities ?? 0,
          mrr: 0,
          arr: 0,
          customers: 0,
        },
      },
      agencies: {
        total: 0,
        active: 0,
        list: [],
      },
      providers: h.providers ?? [],
      adapters,
      subsystems: {
        kb_documents: h.subsystems?.kb_documents ?? 0,
        search_providers: h.search_providers ?? [],
        voice_ready: h.subsystems?.voice_pipeline?.available?.ready ?? false,
        social_platforms: (h.subsystems?.social_engine?.platforms ?? [])
          .filter((p: any) => p.configured)
          .map((p: any) => p.platform),
        mailer_providers: (h.subsystems?.mailer?.providers ?? [])
          .filter((p: any) => p.available)
          .map((p: any) => p.name),
        llm_providers: (enhancements?.llmGateway?.providers ?? [])
          .map((p: any) => ({ name: p.name, available: p.available, models: p.models?.length ?? 0 })),
        endpoint_health: h.endpoint_health ?? {},
      },
      hardware: {
        cpu: { cores: hw.cpu?.cores ?? 0, load: Math.round(hw.cpu?.load ?? 0) },
        memory: { total: hw.memory?.total ?? 0, used: hw.memory?.used ?? 0, percent: Math.round(hw.memory?.usedPercent ?? 0) },
        disk: { total: hw.disk?.total ?? 0, used: hw.disk?.used ?? 0 },
        gpu: hw.gpu?.hasGPU ? { model: hw.gpu.controllers?.[0]?.model ?? 'Unknown' } : null,
      },
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 502 })
  }
}
