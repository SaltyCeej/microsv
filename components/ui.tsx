'use client'

export function Ring({ pct, size = 52, stroke = 4 }: { pct: number; size?: number; stroke?: number }) {
  const safePct = Math.max(0, Math.min(100, isNaN(pct) ? 0 : pct))
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const offset = circ - (safePct / 100) * circ
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#27272a" strokeWidth={stroke}/>
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={safePct >= 100 ? '#a78bfa' : '#22d3a0'}
        strokeWidth={stroke} strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round" style={{ transition: 'stroke-dashoffset 0.6s ease' }}
      />
    </svg>
  )
}

export function Bar({ value, max, color = '#22d3a0' }: { value: number; max: number; color?: string }) {
  const pct = Math.min(100, (value / (max || 1)) * 100)
  return (
    <div className="w-full bg-zinc-800 rounded-full h-1 overflow-hidden">
      <div
        className="h-full rounded-full"
        style={{ width: `${pct}%`, backgroundColor: color, transition: 'width 0.5s ease' }}
      />
    </div>
  )
}

export function Badge({ status }: { status: string }) {
  const s: Record<string, string> = {
    open: 'bg-emerald-950 text-emerald-400 border-emerald-900',
    closed: 'bg-zinc-800 text-zinc-400 border-zinc-700',
    draft: 'bg-amber-950 text-amber-400 border-amber-900',
  }
  const labels: Record<string, string> = { open: 'Open', closed: 'Closed', draft: 'Draft' }
  return (
    <span className={`text-xs px-2 py-0.5 rounded-md border font-medium ${s[status] ?? s.draft}`}>
      {labels[status] ?? 'Draft'}
    </span>
  )
}
