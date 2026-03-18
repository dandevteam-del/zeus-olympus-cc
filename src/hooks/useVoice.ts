'use client'

import { useState, useRef, useCallback, useEffect } from 'react'

export type VoiceState = 'idle' | 'listening' | 'thinking' | 'speaking'

interface UseVoiceOptions {
  onStateChange?: (state: VoiceState) => void
  onTranscript?: (text: string) => void
  onResponse?: (text: string) => void
  onError?: (error: string) => void
  useElevenLabs?: boolean
}

interface UseVoiceReturn {
  voiceState: VoiceState
  transcript: string
  response: string
  startListening: () => void
  stopListening: () => void
  toggle: () => void
  speak: (text: string) => void
  isSupported: boolean
}

export function useVoice(options: UseVoiceOptions = {}): UseVoiceReturn {
  const [voiceState, setVoiceState] = useState<VoiceState>('idle')
  const [transcript, setTranscript] = useState('')
  const [response, setResponse] = useState('')
  const recognitionRef = useRef<any>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const stateRef = useRef<VoiceState>('idle')

  const isSupported = typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)

  const updateState = useCallback((newState: VoiceState) => {
    stateRef.current = newState
    setVoiceState(newState)
    options.onStateChange?.(newState)
  }, [options])

  // Initialize SpeechRecognition
  useEffect(() => {
    if (!isSupported) return

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    const recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = true
    recognition.lang = 'en-US'
    recognition.maxAlternatives = 1

    recognition.onresult = (event: any) => {
      const result = event.results[event.results.length - 1]
      const text = result[0].transcript
      setTranscript(text)
      options.onTranscript?.(text)

      // When result is final, send to Zeus
      if (result.isFinal) {
        sendToZeus(text)
      }
    }

    recognition.onerror = (event: any) => {
      if (event.error !== 'aborted') {
        options.onError?.(`Speech recognition error: ${event.error}`)
      }
      updateState('idle')
    }

    recognition.onend = () => {
      // If we're still in listening state (didn't get a final result), reset
      if (stateRef.current === 'listening') {
        updateState('idle')
      }
    }

    recognitionRef.current = recognition

    return () => {
      try { recognition.abort() } catch {}
    }
  }, [isSupported])

  // Send transcript to Zeus engine via API
  const sendToZeus = useCallback(async (text: string) => {
    updateState('thinking')

    try {
      const res = await fetch('/api/jarvis/voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: text }),
      })

      if (!res.ok) throw new Error(`API error: ${res.status}`)

      const data = await res.json()
      const responseText = data.response || 'No response received.'
      setResponse(responseText)
      options.onResponse?.(responseText)

      // Speak the response via ElevenLabs (falls back to browser TTS)
      speakWithElevenLabs(responseText)
    } catch (err: any) {
      options.onError?.(err.message)
      setResponse('Connection to Zeus engine failed.')
      updateState('idle')
    }
  }, [options, updateState])

  // Browser TTS
  const speakWithSynthesis = useCallback((text: string) => {
    updateState('speaking')

    if ('speechSynthesis' in window) {
      // Cancel any ongoing speech
      speechSynthesis.cancel()

      const utterance = new SpeechSynthesisUtterance(text)
      utterance.rate = 1.0
      utterance.pitch = 0.85 // slightly deeper for JARVIS feel
      utterance.volume = 0.9

      // Try to use a good voice
      const voices = speechSynthesis.getVoices()
      const preferred = voices.find(v =>
        v.name.includes('Daniel') || v.name.includes('Google UK English Male') ||
        v.name.includes('Alex') || v.name.includes('Samantha')
      )
      if (preferred) utterance.voice = preferred

      utterance.onend = () => updateState('idle')
      utterance.onerror = () => updateState('idle')

      speechSynthesis.speak(utterance)
    } else {
      // No TTS support, just show text
      setTimeout(() => updateState('idle'), 2000)
    }
  }, [updateState])

  // ElevenLabs TTS via internal voice pipeline — falls back to browser TTS
  const speakWithElevenLabs = useCallback(async (text: string) => {
    updateState('speaking')

    try {
      const res = await fetch('/api/jarvis/speak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      })

      if (!res.ok) throw new Error('ElevenLabs unavailable')

      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const audio = new Audio(url)
      audioRef.current = audio
      audio.onended = () => {
        URL.revokeObjectURL(url)
        updateState('idle')
      }
      audio.onerror = () => {
        URL.revokeObjectURL(url)
        speakWithSynthesis(text)
      }
      await audio.play()
    } catch {
      // Fallback to browser TTS
      speakWithSynthesis(text)
    }
  }, [updateState, speakWithSynthesis])

  const startListening = useCallback(() => {
    if (!recognitionRef.current || stateRef.current !== 'idle') return

    setTranscript('')
    setResponse('')
    updateState('listening')

    try {
      recognitionRef.current.start()
    } catch {
      updateState('idle')
    }
  }, [updateState])

  const stopListening = useCallback(() => {
    if (recognitionRef.current && stateRef.current === 'listening') {
      recognitionRef.current.stop()
    }
  }, [])

  const toggle = useCallback(() => {
    if (stateRef.current === 'listening') {
      stopListening()
    } else if (stateRef.current === 'idle') {
      startListening()
    }
  }, [startListening, stopListening])

  const speak = useCallback((text: string) => {
    setResponse(text)
    speakWithSynthesis(text)
  }, [speakWithSynthesis])

  return {
    voiceState,
    transcript,
    response,
    startListening,
    stopListening,
    toggle,
    speak,
    isSupported,
  }
}
