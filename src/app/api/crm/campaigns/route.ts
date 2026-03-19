import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'

const ZEUS_URL = process.env.ZEUS_URL || 'http://178.156.254.59:3000'

// Industry verticals from the 50K playbook — always show in CRM
const INDUSTRY_CAMPAIGNS = [
  { id: 'ind_saas', name: 'SaaS — AI Automation Direct Sales', type: 'monetization', status: 'active', target_audience: 'SaaS companies', channels: ['cold_email', 'linkedin'], offer_price_min: 8000, offer_price_max: 12000, monthly_target: 20000, kpis: { email_daily: 50, linkedin_connections_weekly: 40, calls_booked_weekly: 4, deals_monthly: 4 } },
  { id: 'ind_plastic_surgery', name: 'Plastic Surgery — AI Receptionist + Leads', type: 'monetization', status: 'active', target_audience: 'Plastic surgery clinics', channels: ['cold_email', 'sms', 'ringless_voicemail'], offer_price_min: 5000, offer_price_max: 8000, monthly_target: 15000, kpis: { email_daily: 40, sms_daily: 20, calls_booked_weekly: 5, deals_monthly: 3 } },
  { id: 'ind_agency', name: 'Marketing Agency — White-Label Zeus OS', type: 'monetization', status: 'active', target_audience: 'Marketing agencies', channels: ['cold_email', 'linkedin'], offer_price_min: 5000, offer_price_max: 8000, monthly_target: 16000, kpis: { email_daily: 40, linkedin_connections_weekly: 50, calls_booked_weekly: 5, deals_monthly: 4 } },
  { id: 'ind_law_firm', name: 'Law Firm — AI Intake + Receptionist', type: 'monetization', status: 'active', target_audience: 'Law firms', channels: ['cold_email', 'sms', 'ringless_voicemail'], offer_price_min: 4000, offer_price_max: 6000, monthly_target: 12000, kpis: { email_daily: 35, sms_daily: 15, calls_booked_weekly: 4, deals_monthly: 3 } },
  { id: 'ind_dental', name: 'Dental — AI Appointment Booking + Follow-up', type: 'monetization', status: 'active', target_audience: 'Dental practices', channels: ['cold_email', 'sms'], offer_price_min: 3000, offer_price_max: 5000, monthly_target: 10000, kpis: { email_daily: 40, sms_daily: 20, calls_booked_weekly: 5, deals_monthly: 4 } },
  { id: 'ind_med_spa', name: 'Med Spa — AI Receptionist + Lead Nurture', type: 'monetization', status: 'active', target_audience: 'Med spas & aesthetics', channels: ['cold_email', 'sms', 'ringless_voicemail'], offer_price_min: 3000, offer_price_max: 5000, monthly_target: 10000, kpis: { email_daily: 35, sms_daily: 15, calls_booked_weekly: 4, deals_monthly: 3 } },
  { id: 'ind_auto_dealership', name: 'Auto Dealership — AI BDC + Missed Call Recovery', type: 'monetization', status: 'active', target_audience: 'Auto dealerships', channels: ['cold_email', 'sms'], offer_price_min: 3000, offer_price_max: 5000, monthly_target: 10000, kpis: { email_daily: 30, sms_daily: 20, calls_booked_weekly: 5, deals_monthly: 4 } },
  { id: 'ind_staffing', name: 'Staffing — AI Candidate Screening + Follow-up', type: 'monetization', status: 'active', target_audience: 'Staffing agencies', channels: ['cold_email', 'linkedin'], offer_price_min: 3000, offer_price_max: 5000, monthly_target: 10000, kpis: { email_daily: 40, linkedin_connections_weekly: 30, calls_booked_weekly: 4, deals_monthly: 3 } },
  { id: 'ind_real_estate', name: 'Real Estate — AI Lead Capture + Nurture', type: 'monetization', status: 'active', target_audience: 'Real estate brokerages', channels: ['cold_email', 'sms', 'ringless_voicemail'], offer_price_min: 2500, offer_price_max: 4000, monthly_target: 8000, kpis: { email_daily: 40, sms_daily: 20, calls_booked_weekly: 5, deals_monthly: 4 } },
  { id: 'ind_insurance', name: 'Insurance — AI Quote Follow-up + Receptionist', type: 'monetization', status: 'active', target_audience: 'Insurance agencies', channels: ['cold_email', 'sms'], offer_price_min: 2500, offer_price_max: 4000, monthly_target: 8000, kpis: { email_daily: 35, sms_daily: 15, calls_booked_weekly: 4, deals_monthly: 3 } },
  { id: 'ind_mortgage', name: 'Mortgage — AI Lead Qualification + Drip', type: 'monetization', status: 'active', target_audience: 'Mortgage brokers', channels: ['cold_email', 'sms', 'ringless_voicemail'], offer_price_min: 2500, offer_price_max: 4000, monthly_target: 8000, kpis: { email_daily: 35, sms_daily: 15, calls_booked_weekly: 3, deals_monthly: 3 } },
  { id: 'ind_roofing', name: 'Roofing — AI Dispatch + Missed Call Recovery', type: 'monetization', status: 'active', target_audience: 'Roofing contractors', channels: ['cold_email', 'sms', 'ringless_voicemail'], offer_price_min: 2000, offer_price_max: 3000, monthly_target: 6000, kpis: { email_daily: 30, sms_daily: 20, calls_booked_weekly: 5, deals_monthly: 4 } },
]

// Revenue stream campaigns from the 50K playbook
const STREAM_CAMPAIGNS = [
  { id: 'stream_direct_sales', name: 'Direct Sales — AI Automation to SMBs', type: 'omnichannel', status: 'active', target_audience: 'SMB owners across all verticals', channels: ['cold_email', 'sms', 'linkedin', 'ringless_voicemail'], offer_price_min: 3000, offer_price_max: 12000, monthly_target: 20000, kpis: { email_daily: 50, sms_daily: 25, linkedin_connections_weekly: 40, calls_booked_weekly: 8, deals_monthly: 4 } },
  { id: 'stream_reseller_leads', name: 'Reseller Leads — Qualified Lead Packages', type: 'lead-gen', status: 'active', target_audience: 'Industry clients needing qualified leads', channels: ['cold_email', 'sms', 'google_ads_local'], offer_price_min: 50, offer_price_max: 500, monthly_target: 10000, kpis: { email_daily: 60, sms_daily: 30, deals_monthly: 100 } },
  { id: 'stream_ai_receptionist', name: 'AI Receptionist — 24/7 Call Answering', type: 'monetization', status: 'active', target_audience: 'Service businesses missing calls', channels: ['cold_email', 'sms', 'ringless_voicemail'], offer_price_min: 297, offer_price_max: 597, monthly_target: 8740, kpis: { email_daily: 40, sms_daily: 20, calls_booked_weekly: 10, deals_monthly: 20 } },
  { id: 'stream_agency_os', name: 'Agency OS — White-Label Zeus Platform', type: 'monetization', status: 'active', target_audience: 'Marketing & digital agencies', channels: ['cold_email', 'linkedin'], offer_price_min: 497, offer_price_max: 1497, monthly_target: 4985, kpis: { email_daily: 30, linkedin_connections_weekly: 50, calls_booked_weekly: 5, deals_monthly: 5 } },
  { id: 'stream_digital_products', name: 'Digital Products — AI Playbooks & Lead Magnets', type: 'lead-gen', status: 'active', target_audience: 'Business owners researching AI automation', channels: ['cold_email', 'apollo'], offer_price_min: 27, offer_price_max: 97, monthly_target: 6700, kpis: { email_daily: 100, deals_monthly: 100 } },
]

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const res = await fetch(`${ZEUS_URL}/api/crm/campaigns`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    })
    const data = await res.json()
    return NextResponse.json(data, { status: res.status })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 503 })
  }
}

export async function GET() {
  try {
    // Fetch live campaigns from Zeus VPS
    let liveCampaigns: any[] = []
    try {
      const res = await fetch(`${ZEUS_URL}/api/crm/campaigns`, { signal: AbortSignal.timeout(10000) })
      const data = await res.json()
      if (data.success) liveCampaigns = data.campaigns || []
    } catch { /* VPS unavailable — continue with playbook campaigns */ }

    // Merge: live campaigns first, then industry + stream campaigns (skip duplicates)
    const seenIds = new Set(liveCampaigns.map((c: any) => c.id))
    const allCampaigns = [...liveCampaigns]

    for (const c of [...INDUSTRY_CAMPAIGNS, ...STREAM_CAMPAIGNS]) {
      if (!seenIds.has(c.id)) {
        allCampaigns.push({ ...c, enrolled: 0, contacted: 0, replied: 0, interested: 0, demo_booked: 0, closed_won: 0, closed_lost: 0, dnc: 0, created_at: '2026-03-01T00:00:00.000Z' })
        seenIds.add(c.id)
      }
    }

    return NextResponse.json({ success: true, campaigns: allCampaigns, total: allCampaigns.length })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 })
  }
}
