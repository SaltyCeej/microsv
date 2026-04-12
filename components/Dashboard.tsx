'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { SPV, SPVStatus } from '@/lib/types'
import { getSPVs, createSPV, deleteSPV, updateSPV } from '@/lib/api'
import { CreateModal } from './modals/CreateModal'
import { SPVDetail } from './SPVDetail'
import { Ring, Bar, Badge } from './ui'

const NEXT_STATUS: Partial<Record<SPVStatus, SPVStatus>> = { draft: 'open', open: 'closed' }

const fmt = (n: number) =>
  n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${(n / 1e3).toFixed(0)}K` : `$${n.toLocaleString()}`
const fmtFull = (n: number) => `$${n.toLocaleString()}`
const daysUntil = (d: string) => {
  const [y, m, day] = d.split('-').map(Number)
  return Math.max(0, Math.ceil((new Date(y, m - 1, day).getTime() - Date.now()) / 86400000))
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
export function Dashboard() {
  const queryClient = useQueryClient()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [filter, setFilter] = useState<'all' | 'open' | 'closed' | 'draft'>('all')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const { data: spvs = [], isLoading, isError } = useQuery({
    queryKey: ['spvs'],
    queryFn: getSPVs,
  })

  const createMutation = useMutation({
    mutationFn: createSPV,
    onSuccess: (newSPV) => {
      queryClient.invalidateQueries({ queryKey: ['spvs'] })
      setShowCreate(false)
      setSelectedId(newSPV.id)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteSPV,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['spvs'] })
      setConfirmDeleteId(null)
    },
  })

  const advanceStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: SPVStatus }) =>
      updateSPV(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['spvs'] })
    },
  })

  const selected = selectedId ? spvs.find((s) => s.id === selectedId) : null

  if (selected) {
    return (
      <SPVDetail
        spv={selected}
        onBack={() => setSelectedId(null)}
      />
    )
  }

  const filtered = filter === 'all' ? spvs : spvs.filter((s) => s.status === filter)
  const totalCommitted = spvs.reduce((a, b) => a + b.committed, 0)
  const totalDeployed = spvs.filter((s) => s.status === 'closed').reduce((a, b) => a + b.target, 0)
  const openCount = spvs.filter((s) => s.status === 'open').length

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {showCreate && (
        <CreateModal
          onClose={() => setShowCreate(false)}
          onCreate={(input) => createMutation.mutate(input)}
          loading={createMutation.isPending}
        />
      )}

      {/* Nav */}
      <div className="border-b border-zinc-800 px-4 py-4 flex items-center justify-between sticky top-0 bg-zinc-950/95 backdrop-blur z-10">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-emerald-500 rounded-lg flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <rect x="1" y="1" width="5" height="5" rx="1" fill="black"/>
              <rect x="8" y="1" width="5" height="5" rx="1" fill="black" opacity="0.6"/>
              <rect x="1" y="8" width="5" height="5" rx="1" fill="black" opacity="0.6"/>
              <rect x="8" y="8" width="5" height="5" rx="1" fill="black" opacity="0.3"/>
            </svg>
          </div>
          <span className="text-white font-bold text-base tracking-tight">MicroSV</span>
          <span className="text-zinc-700 text-xs hidden sm:inline">Sub-$250K SPVs</span>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-sm px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5"
        >
          <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
            <path d="M5.5 1v9M1 5.5h9" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          New SPV
        </button>
      </div>

      <div className="px-4 py-5 max-w-2xl mx-auto space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { l: 'Open', v: openCount, c: 'text-emerald-400' },
            { l: 'Committed', v: fmt(totalCommitted), c: 'text-white' },
            { l: 'Deployed', v: fmt(totalDeployed), c: 'text-violet-400' },
          ].map((s) => (
            <div key={s.l} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-center">
              <div className={`font-bold text-xl ${s.c}`}>{s.v}</div>
              <div className="text-zinc-600 text-xs mt-0.5">{s.l}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex gap-1 bg-zinc-900 border border-zinc-800 rounded-xl p-1">
          {(['all', 'open', 'closed', 'draft'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${filter === f ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              {f === 'all'
                ? `All (${spvs.length})`
                : `${f[0].toUpperCase()}${f.slice(1)} (${spvs.filter((s) => s.status === f).length})`
              }
            </button>
          ))}
        </div>

        {/* List */}
        {isLoading ? (
          <div className="text-center py-16 text-zinc-600 text-sm">Loading…</div>
        ) : isError ? (
          <div className="text-center py-16 text-red-400 text-sm">Failed to load SPVs. Please refresh.</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-zinc-600">
            <div className="text-3xl mb-3">◻</div>
            <div className="text-sm">No SPVs here yet.</div>
          </div>
        ) : (
          filtered.map((spv) => {
            const pct = spv.target > 0 ? Math.round((spv.committed / spv.target) * 100) : 0
            const wired = spv.wired_total ?? 0
            const nextStatus = NEXT_STATUS[spv.status]
            return (
              <div
                key={spv.id}
                onClick={() => { setConfirmDeleteId(null); setSelectedId(spv.id) }}
                className="w-full text-left bg-zinc-900 border border-zinc-800 rounded-2xl p-4 hover:border-zinc-600 hover:bg-zinc-800/50 transition-all duration-200 cursor-pointer"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="relative w-[52px] h-[52px] flex-shrink-0">
                      <Ring pct={pct}/>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-white text-xs font-bold">{pct}%</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-white font-semibold text-sm">{spv.name}</div>
                      <div className="text-zinc-500 text-xs">{spv.company}</div>
                      <div className="text-zinc-600 text-xs">{spv.round}</div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <Badge status={spv.status}/>
                    {spv.status === 'open' && (
                      <span className="text-zinc-600 text-xs">{daysUntil(spv.close_date)}d left</span>
                    )}
                  </div>
                </div>
                <Bar value={spv.committed} max={spv.target} color={pct >= 100 ? '#a78bfa' : '#22d3a0'}/>
                <div className="flex items-end justify-between mt-2.5">
                  <div>
                    <span className="text-white font-bold">{fmtFull(spv.committed)}</span>
                    <span className="text-zinc-600 text-xs ml-1.5">of {fmtFull(spv.target)}</span>
                  </div>
                  <div className="flex gap-4">
                    <div className="text-right">
                      <div className="text-zinc-300 text-sm">{fmtFull(wired)}</div>
                      <div className="text-zinc-600 text-xs">wired</div>
                    </div>
                    <div className="text-right">
                      <div className="text-zinc-300 text-sm">{spv.lp_count ?? 0}</div>
                      <div className="text-zinc-600 text-xs">LPs</div>
                    </div>
                  </div>
                </div>
                {/* Card action bar */}
                <div
                  className="flex items-center justify-between mt-3 pt-2.5 border-t border-zinc-800/60"
                  onClick={(e) => e.stopPropagation()}
                >
                  {nextStatus ? (
                    <button
                      onClick={() => advanceStatusMutation.mutate({ id: spv.id, status: nextStatus })}
                      disabled={advanceStatusMutation.isPending && advanceStatusMutation.variables?.id === spv.id}
                      className="text-xs text-zinc-500 hover:text-emerald-400 transition-colors disabled:opacity-30 capitalize"
                    >
                      {advanceStatusMutation.isPending && advanceStatusMutation.variables?.id === spv.id
                        ? '…' : `Mark ${nextStatus}`}
                    </button>
                  ) : (
                    <span/>
                  )}
                  {confirmDeleteId === spv.id ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-red-400">Delete?</span>
                      <button
                        onClick={() => deleteMutation.mutate(spv.id)}
                        disabled={deleteMutation.isPending}
                        className="text-xs text-red-400 font-semibold hover:text-red-300 disabled:opacity-30"
                      >
                        {deleteMutation.isPending ? '…' : 'Confirm'}
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-xs text-zinc-500 hover:text-zinc-300"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDeleteId(spv.id)}
                      className="text-xs text-zinc-700 hover:text-red-400 transition-colors"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            )
          })
        )}

        <div className="text-center text-zinc-800 text-xs pb-4 pt-2">
          MicroSV · Built for syndicates AngelList does not serve
        </div>
      </div>
    </div>
  )
}
