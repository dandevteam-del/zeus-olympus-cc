import Link from 'next/link'
import { clsx } from 'clsx'

export function Button(props: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' }) {
  const { className, variant = 'primary', ...rest } = props
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center rounded-md px-3 py-2 text-sm font-medium transition',
        variant === 'primary' ? 'ob-gradient-bg text-white hover:opacity-90' : 'bg-[#1a1a1a] text-[#e5e5e5] ring-1 ring-[#2a2a2a] hover:bg-[#222]',
        className
      )}
      {...rest}
    />
  )
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { className, ...rest } = props
  return (
    <input
      className={clsx('w-full rounded-md border border-[#1e1e1e] bg-[#111] px-3 py-2 text-sm text-[#e5e5e5] placeholder:text-[#555] outline-none focus:ring-2 focus:ring-blue-500/30', className)}
      {...rest}
    />
  )
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className, ...rest } = props
  return (
    <textarea
      className={clsx('w-full rounded-md border border-[#1e1e1e] bg-[#111] px-3 py-2 text-sm text-[#e5e5e5] placeholder:text-[#555] outline-none focus:ring-2 focus:ring-blue-500/30', className)}
      {...rest}
    />
  )
}

export function Badge({ children, tone = 'gray' }: { children: React.ReactNode; tone?: 'gray' | 'green' | 'yellow' | 'red' | 'blue' }) {
  const tones: Record<string, string> = {
    gray: 'bg-[#222] text-[#888]',
    green: 'bg-green-900/40 text-green-400',
    yellow: 'bg-yellow-900/40 text-yellow-400',
    red: 'bg-red-900/40 text-red-400',
    blue: 'bg-blue-900/40 text-blue-400'
  }
  return <span className={clsx('inline-flex rounded-full px-2 py-0.5 text-xs font-medium', tones[tone])}>{children}</span>
}

export function A(props: React.ComponentProps<typeof Link>) {
  const { className, ...rest } = props
  return <Link className={clsx('text-blue-400 hover:text-blue-300 hover:underline', className)} {...rest} />
}

export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  return (
    <Button
      variant="secondary"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
        } catch {}
      }}
    >
      {label}
    </Button>
  )
}
