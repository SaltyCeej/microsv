'use client'

import { useState, useEffect } from 'react'
import type { CreateSPVInput } from '@/lib/types'

const ROUNDS = ['Pre-Seed', 'Seed', 'Series A', 'Series B', 'Bridge', 'SAFE', 'Convertible Note']

interface Props {
  onClose: () => void
  onCreate: (input: CreateSPVInput) => void
  loading: boolean
}

function Input({
  label, name, value, onChange, type = 'text', placeholder, className = '',
}: {
  label: string
  name: string
  value: string
  onChange: (name: string, value: string) => void
  type?: string
  placeholder?: string
  className?: string
}) {
  return (
    <div className={className}>
      <label className="block text-zinc-400 text-xs mb-1.5">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(name, e.target.value)}
        placeholder={placeholder}
        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white text-sm placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
      />
    </div>
  )
}

export function CreateModal({ onClose, onCreate, loading }: Props) {
  const [f, setF] = useState({
    name: '', company: '', state: 'Delaware', round: 'Seed', series_label: 'Seed',
    target: '', price_per_share: '', close_date: '', lead_name: 'CJ Keller', lead_entity: 'MicroSV GP LLC',
  })
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }))
  const parsedTarget = Math.round(parseFloat(f.target))

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])
  const parsedPPS = parseFloat(f.price_per_share)
  const valid =
    f.name && f.company && f.close_date && f.lead_name && f.lead_entity &&
    parsedTarget > 0 && parsedPPS > 0

  function submit() {
    if (!valid) return
    onCreate({
      name: f.name,
      company: f.company,
      state: f.state,
      round: f.round,
      series_label: f.series_label,
      target: parsedTarget,
      price_per_share: parsedPPS,
      close_date: f.close_date,
      lead_name: f.lead_name,
      lead_entity: f.lead_entity,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
      <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-md p-6 shadow-2xl overflow-y-auto" style={{ maxHeight: '92vh' }}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="text-white font-bold text-lg">New SPV</div>
            <div className="text-zinc-500 text-xs mt-0.5">Sub-$250K syndicate vehicle</div>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-white text-xl">×</button>
        </div>
        <div className="space-y-4">
          <Input label="SPV Name" name="name" value={f.name} onChange={set} placeholder="Helix Bio Seed"/>
          <Input label="Portfolio Company (legal name)" name="company" value={f.company} onChange={set} placeholder="Acme Corp, Inc."/>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Price Per Share ($)" name="price_per_share" value={f.price_per_share} onChange={set} placeholder="1.25" type="number"/>
            <Input label="Allocation Target ($)" name="target" value={f.target} onChange={set} placeholder="150000" type="number"/>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-zinc-400 text-xs mb-1.5">Round</label>
              <select
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                value={f.round}
                onChange={(e) => set('round', e.target.value)}
              >
                {ROUNDS.map((r) => <option key={r}>{r}</option>)}
              </select>
            </div>
            <Input label="Series Label" name="series_label" value={f.series_label} onChange={set} placeholder="Seed"/>
            <Input label="Gov. State" name="state" value={f.state} onChange={set} placeholder="Delaware"/>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Lead Name" name="lead_name" value={f.lead_name} onChange={set} placeholder="CJ Keller"/>
            <Input label="Lead Entity" name="lead_entity" value={f.lead_entity} onChange={set} placeholder="MicroSV GP LLC"/>
          </div>
          <Input label="Target Close Date" name="close_date" value={f.close_date} onChange={set} type="date"/>
        </div>
        {parsedTarget > 250000 && (
          <div className="mt-3 text-amber-400 text-xs bg-amber-950/50 border border-amber-900 rounded-lg px-3 py-2">
            MicroSV is built for sub-$250K SPVs. For larger vehicles, consider AngelList.
          </div>
        )}
        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg py-2.5 text-sm transition-colors">Cancel</button>
          <button
            onClick={submit}
            disabled={!valid || loading}
            className="flex-1 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-30 text-black font-semibold rounded-lg py-2.5 text-sm transition-colors"
          >
            {loading ? 'Creating…' : 'Create SPV'}
          </button>
        </div>
      </div>
    </div>
  )
}
