'use client'

import { useState, useEffect } from 'react'
import type { CreateLPInput } from '@/lib/types'

interface Props {
  onClose: () => void
  onAdd: (input: CreateLPInput) => void
  loading: boolean
}

export function AddLPModal({ onClose, onAdd, loading }: Props) {
  const [f, setF] = useState({ name: '', email: '', amount: '' })
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }))

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])
  const parsedAmount = Math.round(parseFloat(f.amount))
  const valid = f.name && f.email && parsedAmount > 0

  function submit() {
    if (!valid) return
    onAdd({ name: f.name, email: f.email, amount: parsedAmount })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
      <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-sm p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <div className="text-white font-bold">Invite LP</div>
          <button onClick={onClose} className="text-zinc-500 hover:text-white text-xl">×</button>
        </div>
        <div className="space-y-3">
          {[
            { label: 'Name', name: 'name', placeholder: 'Full name', type: 'text' },
            { label: 'Email', name: 'email', placeholder: 'lp@email.com', type: 'email' },
            { label: 'Commitment ($)', name: 'amount', placeholder: '25000', type: 'number' },
          ].map((field) => (
            <div key={field.name}>
              <label className="block text-zinc-400 text-xs mb-1.5">{field.label}</label>
              <input
                type={field.type}
                value={f[field.name as keyof typeof f]}
                onChange={(e) => set(field.name, e.target.value)}
                placeholder={field.placeholder}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white text-sm placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
              />
            </div>
          ))}
        </div>
        <div className="flex gap-3 mt-5">
          <button onClick={onClose} className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg py-2.5 text-sm transition-colors">Cancel</button>
          <button
            onClick={submit}
            disabled={!valid || loading}
            className="flex-1 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-30 text-black font-semibold rounded-lg py-2.5 text-sm transition-colors"
          >
            {loading ? 'Adding…' : 'Add LP'}
          </button>
        </div>
      </div>
    </div>
  )
}
