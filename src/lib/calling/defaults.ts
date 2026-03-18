export const DEFAULT_SCRIPT_CONFIG = {
  greeting: 'Hello, this is Zeus calling from Opulent Bots.',
  pitch: 'We help businesses automate their outreach and follow-up with AI.',
  objectionHandling: 'I understand. Would you be open to a quick 10-minute demo?',
  closing: 'Great! I will send you a calendar invite right now.',
  voicemail: 'Hi, this is Zeus from Opulent Bots. Please call us back at your convenience.',
}

export const DEFAULT_VOICE_CONFIG = {
  provider: 'vapi',
  voiceId: 'alloy',
  stability: 0.7,
  similarityBoost: 0.8,
  speed: 1.0,
  language: 'en-US',
}

export const DEFAULT_PERSONA_CONFIG = {
  name: 'Zeus',
  role: 'AI Sales Representative',
  company: 'Opulent Bots',
  tone: 'professional',
  personality: 'friendly, confident, concise',
}

export const DEFAULT_CALL_CONFIG = {
  maxDuration: 300,
  recordCall: true,
  transcribeCall: true,
  detectVoicemail: true,
  retryOnBusy: true,
  maxRetries: 3,
  retryDelayMinutes: 60,
  timezone: 'America/Chicago',
  callWindowStart: '09:00',
  callWindowEnd: '20:00',
}
