'use client'

import { useRef, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Mic } from 'lucide-react'

export type OrbState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'executing'

interface ZeusOrbProps {
  state: OrbState
  currentTask?: string
  onVoiceClick?: () => void
}

const STATE_CONFIG: Record<OrbState, { color: string; speed: number; glowIntensity: number; label: string }> = {
  idle:      { color: '#00f0ff', speed: 1,   glowIntensity: 0.15, label: 'STANDING BY' },
  listening: { color: '#00f0ff', speed: 1.5, glowIntensity: 0.3,  label: 'LISTENING' },
  thinking:  { color: '#7c3aed', speed: 2,   glowIntensity: 0.25, label: 'PROCESSING' },
  speaking:  { color: '#3d7eff', speed: 1.2, glowIntensity: 0.35, label: 'SPEAKING' },
  executing: { color: '#10b981', speed: 2.5, glowIntensity: 0.3,  label: 'EXECUTING' },
}

interface Particle {
  angle: number
  radius: number
  speed: number
  size: number
  opacity: number
  orbitTilt: number
}

export default function ZeusOrb({ state, currentTask, onVoiceClick }: ZeusOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const particlesRef = useRef<Particle[]>([])
  const animFrameRef = useRef<number>(0)
  const stateRef = useRef(state)
  stateRef.current = state

  const initParticles = useCallback(() => {
    const particles: Particle[] = []
    for (let i = 0; i < 90; i++) {
      particles.push({
        angle: Math.random() * Math.PI * 2,
        radius: 55 + Math.random() * 85,
        speed: 0.002 + Math.random() * 0.008,
        size: 0.6 + Math.random() * 2,
        opacity: 0.2 + Math.random() * 0.6,
        orbitTilt: -0.3 + Math.random() * 0.6,
      })
    }
    particlesRef.current = particles
  }, [])

  useEffect(() => {
    initParticles()
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const size = 400
    canvas.width = size * 2 // retina
    canvas.height = size * 2
    canvas.style.width = `${size}px`
    canvas.style.height = `${size}px`
    ctx.scale(2, 2)

    const cx = size / 2
    const cy = size / 2

    function draw() {
      if (!ctx) return
      const cfg = STATE_CONFIG[stateRef.current]
      const speedMult = cfg.speed

      ctx.clearRect(0, 0, size, size)

      // Core glow
      const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 75)
      coreGrad.addColorStop(0, cfg.color + '40')
      coreGrad.addColorStop(0.5, cfg.color + '15')
      coreGrad.addColorStop(1, 'transparent')
      ctx.fillStyle = coreGrad
      ctx.beginPath()
      ctx.arc(cx, cy, 75, 0, Math.PI * 2)
      ctx.fill()

      // Inner bright core
      const innerGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 22)
      innerGrad.addColorStop(0, '#ffffff90')
      innerGrad.addColorStop(0.5, cfg.color + '60')
      innerGrad.addColorStop(1, 'transparent')
      ctx.fillStyle = innerGrad
      ctx.beginPath()
      ctx.arc(cx, cy, 22, 0, Math.PI * 2)
      ctx.fill()

      // Particles
      const particles = particlesRef.current
      for (const p of particles) {
        p.angle += p.speed * speedMult
        const x = cx + Math.cos(p.angle) * p.radius
        const yBase = cy + Math.sin(p.angle) * p.radius * 0.4
        const y = yBase + Math.sin(p.angle * 2 + p.orbitTilt) * p.radius * 0.15

        ctx.globalAlpha = p.opacity * (0.5 + Math.sin(p.angle * 3) * 0.5)
        ctx.fillStyle = cfg.color
        ctx.beginPath()
        ctx.arc(x, y, p.size, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      // Connection lines between close particles
      ctx.strokeStyle = cfg.color + '12'
      ctx.lineWidth = 0.5
      for (let i = 0; i < particles.length; i++) {
        const pi = particles[i]
        const xi = cx + Math.cos(pi.angle) * pi.radius
        const yi = cy + Math.sin(pi.angle) * pi.radius * 0.4
        for (let j = i + 1; j < particles.length; j++) {
          const pj = particles[j]
          const xj = cx + Math.cos(pj.angle) * pj.radius
          const yj = cy + Math.sin(pj.angle) * pj.radius * 0.4
          const dist = Math.hypot(xi - xj, yi - yj)
          if (dist < 40) {
            ctx.globalAlpha = (1 - dist / 40) * 0.3
            ctx.beginPath()
            ctx.moveTo(xi, yi)
            ctx.lineTo(xj, yj)
            ctx.stroke()
          }
        }
      }
      ctx.globalAlpha = 1

      animFrameRef.current = requestAnimationFrame(draw)
    }

    draw()
    return () => cancelAnimationFrame(animFrameRef.current)
  }, [initParticles])

  const cfg = STATE_CONFIG[state]
  const ringBase = 'absolute rounded-full border'
  const pulseClass = state === 'idle' ? 'animate-[jarvis-pulse_4s_ease-in-out_infinite]' : 'animate-[jarvis-pulse-fast_1.5s_ease-in-out_infinite]'

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Z.E.U.S label */}
      <motion.div
        className="text-sm font-mono tracking-[0.5em] text-cyan-400/60 uppercase"
        animate={{ opacity: [0.4, 0.8, 0.4] }}
        transition={{ duration: 3, repeat: Infinity }}
      >
        Z.E.U.S
      </motion.div>

      {/* Orb container */}
      <div className="relative w-[400px] h-[400px] flex items-center justify-center">
        {/* Outer ambient glow */}
        <div
          className={`absolute inset-0 rounded-full ${pulseClass}`}
          style={{
            background: `radial-gradient(circle, ${cfg.color}${Math.round(cfg.glowIntensity * 255).toString(16).padStart(2, '0')} 0%, transparent 70%)`,
          }}
        />

        {/* Ring 1 — outermost */}
        <div
          className={`${ringBase} w-[380px] h-[380px] left-[10px] top-[10px]`}
          style={{
            borderColor: `${cfg.color}25`,
            animation: `jarvis-ring-1 ${12 / cfg.speed}s linear infinite`,
          }}
        />

        {/* Ring 2 — middle */}
        <div
          className={`${ringBase} w-[320px] h-[320px] left-[40px] top-[40px]`}
          style={{
            borderColor: `${cfg.color}35`,
            animation: `jarvis-ring-2 ${8 / cfg.speed}s linear infinite`,
          }}
        />

        {/* Ring 3 — inner */}
        <div
          className={`${ringBase} w-[260px] h-[260px] left-[70px] top-[70px]`}
          style={{
            borderColor: `${cfg.color}20`,
            animation: `jarvis-ring-3 ${15 / cfg.speed}s linear infinite`,
          }}
        />

        {/* Hexagon center accent */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <svg width="80" height="80" viewBox="0 0 60 60" className="opacity-20">
            <polygon
              points="30,2 55,16 55,44 30,58 5,44 5,16"
              fill="none"
              stroke={cfg.color}
              strokeWidth="1"
            />
          </svg>
        </div>

        {/* Corner brackets */}
        {[
          'top-3 left-3 border-t-2 border-l-2',
          'top-3 right-3 border-t-2 border-r-2',
          'bottom-3 left-3 border-b-2 border-l-2',
          'bottom-3 right-3 border-b-2 border-r-2',
        ].map((pos, i) => (
          <div
            key={i}
            className={`absolute w-7 h-7 ${pos} animate-[jarvis-bracket-glow_3s_ease-in-out_infinite]`}
            style={{ borderColor: `${cfg.color}50` }}
          />
        ))}

        {/* Canvas (particle system) */}
        <canvas ref={canvasRef} className="relative z-10" />
      </div>

      {/* Status indicator */}
      <div className="flex items-center gap-2.5">
        <span
          className="inline-block w-2.5 h-2.5 rounded-full jarvis-dot-pulse"
          style={{ backgroundColor: cfg.color }}
        />
        <span className="text-sm font-mono tracking-widest" style={{ color: cfg.color }}>
          {cfg.label}
        </span>
      </div>

      {/* Current task */}
      {currentTask && (
        <motion.p
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs text-white/40 font-mono max-w-[450px] text-center truncate"
        >
          {currentTask}
        </motion.p>
      )}

      {/* Voice button */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        onClick={onVoiceClick}
        className={`
          mt-2 w-14 h-14 rounded-full flex items-center justify-center
          transition-all duration-300 cursor-pointer
          ${state === 'listening'
            ? 'bg-cyan-500/20 border-2 border-cyan-400/60 shadow-[0_0_25px_rgba(0,240,255,0.4)]'
            : 'bg-white/5 border border-white/10 hover:border-cyan-500/30 hover:bg-cyan-500/10'
          }
        `}
        title="Voice Command"
      >
        <Mic className="w-6 h-6" style={{ color: state === 'listening' ? cfg.color : '#ffffff60' }} />
      </motion.button>
    </div>
  )
}
