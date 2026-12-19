import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { IconButton } from './primitives'

export function Screen({ title, right, back, glow, children, noNav }: {
  title: string; right?: ReactNode; back?: boolean; glow?: string; children: ReactNode; noNav?: boolean
}) {
  const nav = useNavigate()
  return (
    <div className="screen-in relative flex min-h-0 flex-1 flex-col" style={glow ? ({ '--glow': glow } as React.CSSProperties) : undefined}>
      <div className="atmos" />
      <header className="relative z-10 flex h-14 shrink-0 items-center justify-between px-4" style={{ marginTop: 'var(--sat)' }}>
        <div className="flex min-w-0 items-center gap-1">
          {back && (
            <IconButton label="Back" className="-ml-2" onClick={() => (window.history.length > 1 ? nav(-1) : nav('/skills'))}>
              <ArrowLeft size={22} />
            </IconButton>
          )}
          <h1 className="truncate text-[1.25rem] font-bold leading-tight">{title}</h1>
        </div>
        <div className="flex items-center">{right}</div>
      </header>
      <main className="scroll-area relative z-10 min-h-0 flex-1 px-4 sm:px-5" style={{ paddingBottom: noNav ? 'var(--sab)' : 'calc(var(--sab) + 104px)' }}>
        {children}
      </main>
    </div>
  )
}
