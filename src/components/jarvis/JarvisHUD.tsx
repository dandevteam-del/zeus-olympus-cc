'use client'

export default function JarvisHUD() {
  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {/* Top gradient line */}
      <div className="absolute top-0 left-0 right-0 h-[1px]"
        style={{ background: 'linear-gradient(90deg, transparent 0%, rgba(0,240,255,0.3) 30%, rgba(0,240,255,0.5) 50%, rgba(0,240,255,0.3) 70%, transparent 100%)' }}
      />

      {/* Bottom gradient line */}
      <div className="absolute bottom-14 left-0 right-0 h-[1px]"
        style={{ background: 'linear-gradient(90deg, transparent 0%, rgba(0,240,255,0.15) 30%, rgba(0,240,255,0.25) 50%, rgba(0,240,255,0.15) 70%, transparent 100%)' }}
      />

      {/* Corner brackets */}
      {/* Top-left */}
      <div className="absolute top-3 left-3">
        <div className="w-10 h-[2px] bg-cyan-400/40 animate-[jarvis-bracket-glow_4s_ease-in-out_infinite]" />
        <div className="w-[2px] h-10 bg-cyan-400/40 animate-[jarvis-bracket-glow_4s_ease-in-out_infinite]" />
      </div>

      {/* Top-right */}
      <div className="absolute top-3 right-3 flex flex-col items-end">
        <div className="w-10 h-[2px] bg-cyan-400/40 animate-[jarvis-bracket-glow_4s_ease-in-out_infinite_0.5s]" />
        <div className="w-[2px] h-10 bg-cyan-400/40 animate-[jarvis-bracket-glow_4s_ease-in-out_infinite_0.5s] self-end" />
      </div>

      {/* Bottom-left */}
      <div className="absolute bottom-16 left-3 flex flex-col justify-end">
        <div className="w-[2px] h-10 bg-cyan-400/30 animate-[jarvis-bracket-glow_4s_ease-in-out_infinite_1s]" />
        <div className="w-10 h-[2px] bg-cyan-400/30 animate-[jarvis-bracket-glow_4s_ease-in-out_infinite_1s]" />
      </div>

      {/* Bottom-right */}
      <div className="absolute bottom-16 right-3 flex flex-col items-end justify-end">
        <div className="w-[2px] h-10 bg-cyan-400/30 animate-[jarvis-bracket-glow_4s_ease-in-out_infinite_1.5s] self-end" />
        <div className="w-10 h-[2px] bg-cyan-400/30 animate-[jarvis-bracket-glow_4s_ease-in-out_infinite_1.5s]" />
      </div>

      {/* Scan line */}
      <div
        className="absolute left-0 right-0 h-[1px] opacity-0"
        style={{
          background: 'linear-gradient(90deg, transparent 0%, rgba(0,240,255,0.4) 20%, rgba(0,240,255,0.6) 50%, rgba(0,240,255,0.4) 80%, transparent 100%)',
          animation: 'jarvis-scan 8s linear infinite',
        }}
      />

      {/* Side accent lines */}
      <div className="absolute left-0 top-1/4 bottom-1/4 w-[1px]"
        style={{ background: 'linear-gradient(180deg, transparent, rgba(0,240,255,0.1) 30%, rgba(0,240,255,0.15) 50%, rgba(0,240,255,0.1) 70%, transparent)' }}
      />
      <div className="absolute right-0 top-1/4 bottom-1/4 w-[1px]"
        style={{ background: 'linear-gradient(180deg, transparent, rgba(0,240,255,0.1) 30%, rgba(0,240,255,0.15) 50%, rgba(0,240,255,0.1) 70%, transparent)' }}
      />
    </div>
  )
}
