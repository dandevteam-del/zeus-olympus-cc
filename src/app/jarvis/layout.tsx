import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Z.E.U.S — Command Interface',
  description: 'Zeus AI Operating System — JARVIS-class command interface',
}

export default function JarvisLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="jarvis-root min-h-screen bg-[#020617] text-white overflow-x-hidden">
      {children}
    </div>
  )
}
