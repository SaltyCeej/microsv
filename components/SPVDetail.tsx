'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { SPV, LP, DocType } from '@/lib/types'
import { getLPs, createLP, deleteLP, toggleSigned, toggleWired, generateDoc, inviteLP } from '@/lib/api'
import { AddLPModal } from './modals/AddLPModal'
import { DocModal } from './modals/DocModal'

// ── UI Primitives ─────────────────────────────────────────────────────────────
function Bar({ value, max, color = '#22d3a0' }: { value: number; max: number; color?: string }) {
  const pct = Math.min(100, (value / (max || 1)) * 100)
  return (
    <div className="w-full bg-zinc-800 rounded-full h-1 overflow-hidden">
      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color, transition: 'width 0.5s ease' }}/>
    </div>
  )
}

function Badge({ status }: { status: string }) {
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

const fmt = (n: number) =>
  n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${(n / 1e3).toFixed(0)}K` : `$${n.toLocaleString()}`
const fmtFull = (n: number) => `$${n.toLocaleString()}`

// ── Toast ─────────────────────────────────────────────────────────────────────
function useToast() {
  const [message, setMessage] = useState<string | null>(null)
  function toast(msg: string) {
    setMessage(msg)
    setTimeout(() => setMessage(null), 3000)
  }
  return { message, toast }
}

// ── SPVDetail ─────────────────────────────────────────────────────────────────
interface Props {
  spv: SPV
  onBack: () => void
}

export function SPVDetail({ spv, onBack }: Props) {
  const queryClient = useQueryClient()
  const [showAddLP, setShowAddLP] = useState(false)
  const [doc, setDoc] = useState<{ lp: LP; type: DocType } | null>(null)
  const [tab, setTab] = useState<'lps' | 'docs' | 'checklist' | 'captable'>('lps')
  const [generatingDoc, setGeneratingDoc] = useState<string | null>(null)
  const [sentInvites, setSentInvites] = useState<Set<string>>(new Set())
  const { message: toastMsg, toast } = useToast()

  const { data: lps = [], isLoading: lpsLoading } = useQuery({
    queryKey: ['lps', spv.id],
    queryFn: () => getLPs(spv.id),
  })

  const committed = lps.filter((l) => l.status === 'signed').reduce((a, b) => a + b.amount, 0)
  const wired = lps.filter((l) => l.wired).reduce((a, b) => a + b.amount, 0)
  const signed = lps.filter((l) => l.status === 'signed')
  const pending = lps.filter((l) => l.status === 'pending')
  const pct = Math.round((committed / spv.target) * 100)

  const invalidateLPs = () => {
    queryClient.invalidateQueries({ queryKey: ['lps', spv.id] })
    queryClient.invalidateQueries({ queryKey: ['spvs'] })
  }

  const addLPMutation = useMutation({
    mutationFn: (input: Parameters<typeof createLP>[1]) => createLP(spv.id, input),
    onSuccess: () => { invalidateLPs(); setShowAddLP(false) },
    onError: (e: Error) => toast(e.message),
  })

  const deleteLPMutation = useMutation({
    mutationFn: deleteLP,
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['lps', spv.id] })
      const prev = queryClient.getQueryData<LP[]>(['lps', spv.id])
      queryClient.setQueryData<LP[]>(['lps', spv.id], (old) => old?.filter((l) => l.id !== id) ?? [])
      return { prev }
    },
    onError: (e: Error, _id, ctx) => {
      queryClient.setQueryData(['lps', spv.id], ctx?.prev)
      toast(e.message)
    },
    onSettled: invalidateLPs,
  })

  const toggleSignedMutation = useMutation({
    mutationFn: toggleSigned,
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['lps', spv.id] })
      const prev = queryClient.getQueryData<LP[]>(['lps', spv.id])
      queryClient.setQueryData<LP[]>(['lps', spv.id], (old) =>
        old?.map((l) => {
          if (l.id !== id) return l
          const newStatus = l.status === 'signed' ? 'pending' : 'signed'
          return { ...l, status: newStatus as LP['status'], wired: newStatus === 'pending' ? false : l.wired }
        }) ?? []
      )
      return { prev }
    },
    onError: (e: Error, _id, ctx) => {
      queryClient.setQueryData(['lps', spv.id], ctx?.prev)
      toast(e.message)
    },
    onSettled: invalidateLPs,
  })

  const toggleWiredMutation = useMutation({
    mutationFn: toggleWired,
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['lps', spv.id] })
      const prev = queryClient.getQueryData<LP[]>(['lps', spv.id])
      queryClient.setQueryData<LP[]>(['lps', spv.id], (old) =>
        old?.map((l) => l.id === id ? { ...l, wired: !l.wired } : l) ?? []
      )
      return { prev }
    },
    onError: (e: Error, _id, ctx) => {
      queryClient.setQueryData(['lps', spv.id], ctx?.prev)
      toast(e.message)
    },
    onSettled: invalidateLPs,
  })

  async function handleGenerateDoc(lp: LP, type: DocType) {
    const key = `${lp.id}-${type}`
    setGeneratingDoc(key)
    try {
      const { url } = await generateDoc({ spv_id: spv.id, lp_id: lp.id, doc_type: type })
      window.open(url, '_blank')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Document generation failed')
    } finally {
      setGeneratingDoc(null)
    }
  }

  const inviteLPMutation = useMutation({
    mutationFn: inviteLP,
    onSuccess: (_data, lpId) => {
      setSentInvites((s) => new Set([...s, lpId]))
      toast('Invite sent!')
    },
    onError: (e: Error) => toast(e.message),
  })

  const checklist = [
    { label: 'SPV entity formed', done: spv.status !== 'draft', note: 'Delaware LLC recommended' },
    { label: 'Term sheet / deal terms locked', done: committed > 0, note: `$${spv.price_per_share}/sh · Series ${spv.series_label}` },
    { label: 'Subscription agreements issued', done: signed.length > 0, note: `${signed.length} of ${lps.length} LPs` },
    { label: 'All LPs signed', done: pending.length === 0 && lps.length > 0, note: `${pending.length} pending` },
    { label: 'Side letters executed (VCOC/info rights)', done: signed.length > 0, note: 'Management rights for ERISA exemption' },
    { label: 'All wires confirmed', done: wired >= committed && committed > 0, note: `${fmtFull(wired)} of ${fmtFull(committed)} received` },
    { label: 'Wire sent to portfolio company', done: spv.status === 'closed', note: 'Single wire from SPV entity' },
    { label: 'Cap table updated — SPV as one line', done: spv.status === 'closed', note: 'Company sees SPV, not individual LPs' },
  ]

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {showAddLP && (
        <AddLPModal
          onClose={() => setShowAddLP(false)}
          onAdd={(input) => addLPMutation.mutate(input)}
          loading={addLPMutation.isPending}
        />
      )}
      {doc && (
        <DocModal spv={spv} lp={doc.lp} type={doc.type} onClose={() => setDoc(null)}/>
      )}

      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-zinc-800 border border-zinc-700 text-white text-sm px-4 py-2.5 rounded-xl shadow-xl">
          {toastMsg}
        </div>
      )}

      {/* Header */}
      <div className="border-b border-zinc-800 px-4 pt-4 pb-0 sticky top-0 bg-zinc-950/95 backdrop-blur z-10">
        <div className="flex items-center gap-3 mb-3">
          <button onClick={onBack} className="text-zinc-500 hover:text-white text-sm flex items-center gap-1">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M9 11L5 7l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Back
          </button>
          <div className="w-px h-4 bg-zinc-700"/>
          <div className="flex-1 min-w-0">
            <div className="text-white font-semibold text-sm truncate">{spv.name}</div>
            <div className="text-zinc-500 text-xs">{spv.company}</div>
          </div>
          <Badge status={spv.status}/>
        </div>
        <div className="grid grid-cols-4 gap-1 mb-2">
          {[
            { l: 'Filled', v: `${pct}%`, c: 'text-emerald-400' },
            { l: 'Committed', v: fmt(committed), c: 'text-white' },
            { l: 'Wired', v: fmt(wired), c: 'text-violet-400' },
            { l: 'Remaining', v: fmt(Math.max(0, spv.target - committed)), c: 'text-zinc-400' },
          ].map((s) => (
            <div key={s.l} className="text-center">
              <div className={`font-bold text-sm ${s.c}`}>{s.v}</div>
              <div className="text-zinc-600 text-xs">{s.l}</div>
            </div>
          ))}
        </div>
        <Bar value={committed} max={spv.target} color={pct >= 100 ? '#a78bfa' : '#22d3a0'}/>
        <div className="flex mt-3">
          {(['lps', 'docs', 'checklist', 'captable'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2.5 text-xs font-medium capitalize transition-colors ${tab === t ? 'text-white border-b-2 border-emerald-400' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              {t === 'lps' ? `LPs (${lps.length})` : t === 'docs' ? 'Docs' : t === 'captable' ? 'Cap Table' : 'Checklist'}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 max-w-2xl mx-auto">

        {/* LPs Tab */}
        {tab === 'lps' && (
          <div>
            <div className="flex justify-between items-center mb-3">
              <span className="text-zinc-500 text-xs">{signed.length} signed · {pending.length} pending</span>
              <button
                onClick={() => setShowAddLP(true)}
                className="text-emerald-400 text-xs font-medium hover:text-emerald-300 flex items-center gap-1"
              >
                <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
                  <path d="M5.5 1v9M1 5.5h9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
                Invite LP
              </button>
            </div>
            {lpsLoading ? (
              <div className="text-center py-16 text-zinc-600 text-sm">Loading…</div>
            ) : lps.length === 0 ? (
              <div className="text-center py-16 text-zinc-600 text-sm">No LPs yet.</div>
            ) : (
              <div className="space-y-2">
                {lps.map((lp) => (
                  <div key={lp.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 text-xs font-bold flex-shrink-0">
                        {lp.name.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-white text-sm font-medium">{lp.name}</div>
                        <div className="text-zinc-600 text-xs truncate">{lp.email}</div>
                      </div>
                      <div className="text-white font-bold text-sm">{fmtFull(lp.amount)}</div>
                      <button
                        onClick={() => deleteLPMutation.mutate(lp.id)}
                        disabled={deleteLPMutation.isPending}
                        className="text-zinc-700 hover:text-red-400 transition-colors"
                      >
                        <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
                          <path d="M1 1l9 9M10 1L1 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                        </svg>
                      </button>
                    </div>
                    <div className="grid grid-cols-6 gap-1.5 mt-2.5">
                      {[
                        {
                          label: lp.status === 'signed' ? '✓ Signed' : 'Pending',
                          action: () => toggleSignedMutation.mutate(lp.id),
                          active: lp.status === 'signed',
                          activeClass: 'bg-emerald-950 text-emerald-400 border-emerald-900',
                          loading: toggleSignedMutation.isPending && toggleSignedMutation.variables === lp.id,
                        },
                        {
                          label: lp.wired ? '✓ Wired' : 'Wire Pending',
                          action: () => toggleWiredMutation.mutate(lp.id),
                          active: lp.wired,
                          activeClass: 'bg-violet-950 text-violet-400 border-violet-900',
                          disabled: lp.status !== 'signed',
                          loading: toggleWiredMutation.isPending && toggleWiredMutation.variables === lp.id,
                        },
                        { label: 'Sub. Agmt', action: () => setDoc({ lp, type: 'subscription' }), active: false, activeClass: '' },
                        { label: 'Side Letter', action: () => setDoc({ lp, type: 'sideletter' }), active: false, activeClass: '' },
                        { label: 'Wire', action: () => setDoc({ lp, type: 'wire' }), active: false, activeClass: '' },
                        {
                          label: sentInvites.has(lp.id) ? '✓ Sent' : 'Invite',
                          action: () => inviteLPMutation.mutate(lp.id),
                          active: sentInvites.has(lp.id),
                          activeClass: 'bg-zinc-700 text-zinc-400 border-zinc-600',
                          disabled: sentInvites.has(lp.id) || (inviteLPMutation.isPending && inviteLPMutation.variables === lp.id),
                          loading: inviteLPMutation.isPending && inviteLPMutation.variables === lp.id,
                        },
                      ].map((btn, i) => (
                        <button
                          key={i}
                          onClick={btn.action}
                          disabled={btn.disabled ?? false}
                          className={`py-1 rounded text-xs font-medium border transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${
                            btn.active
                              ? btn.activeClass
                              : 'bg-zinc-800 text-zinc-400 border-zinc-700 hover:border-zinc-500 hover:text-zinc-200'
                          }`}
                        >
                          {btn.loading ? '…' : btn.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Docs Tab */}
        {tab === 'docs' && (
          <div className="space-y-3">
            <p className="text-zinc-500 text-xs mb-2">Generated from NVCA model documents. Select an LP to produce a personalized draft.</p>
            {lps.length === 0 ? (
              <div className="text-center py-16 text-zinc-600 text-sm">Add LPs to generate documents.</div>
            ) : (
              lps.map((lp) => (
                <div key={lp.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-7 h-7 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 text-xs font-bold">
                      {lp.name.charAt(0)}
                    </div>
                    <div>
                      <div className="text-white text-sm font-medium">{lp.name}</div>
                      <div className="text-zinc-500 text-xs">{fmtFull(lp.amount)} · {lp.status}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {([
                      { type: 'subscription' as DocType, label: 'Subscription\nAgreement' },
                      { type: 'sideletter' as DocType, label: 'Side Letter\n(VCOC / Info)' },
                      { type: 'wire' as DocType, label: 'Wire\nInstructions' },
                    ]).map((d) => {
                      const key = `${lp.id}-${d.type}`
                      return (
                        <button
                          key={d.type}
                          onClick={() => handleGenerateDoc(lp, d.type)}
                          disabled={generatingDoc === key}
                          className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 hover:border-emerald-500/50 rounded-lg p-3 text-center transition-all disabled:opacity-50"
                        >
                          <div className="text-zinc-300 text-xs font-medium whitespace-pre-line leading-relaxed">
                            {generatingDoc === key ? 'Generating…' : d.label}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))
            )}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4">
              <div className="text-zinc-600 text-xs font-medium mb-2 uppercase tracking-wider">Source Documents</div>
              {[
                'NVCA Model SPA (10/28/2025)', 'NVCA Model IRA (10/1/2025)',
                'NVCA Model ROFRA (10/1/2025)', 'NVCA Model Voting Agreement (10/1/2025)',
                'NVCA Indemnification Agreement (2020)', 'NVCA Management Rights Letter (2020)',
                'NVCA LPA Insert — CFIUS (2020)',
              ].map((d) => (
                <div key={d} className="flex items-center gap-2 py-1.5 border-b border-zinc-800/50 last:border-0">
                  <div className="w-1 h-1 rounded-full bg-zinc-700 flex-shrink-0"/>
                  <span className="text-zinc-500 text-xs">{d}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Checklist Tab */}
        {tab === 'checklist' && (
          <div className="space-y-2">
            {checklist.map((item, i) => (
              <div
                key={i}
                className={`flex items-start gap-3 p-3 rounded-xl border ${item.done ? 'bg-emerald-950/20 border-emerald-900/30' : 'bg-zinc-900 border-zinc-800'}`}
              >
                <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${item.done ? 'bg-emerald-500' : 'border border-zinc-700'}`}>
                  {item.done && (
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                      <path d="M1.5 4l2 2 3-3" stroke="black" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </div>
                <div>
                  <div className={`text-sm font-medium ${item.done ? 'text-zinc-500 line-through' : 'text-white'}`}>{item.label}</div>
                  <div className="text-zinc-600 text-xs mt-0.5">{item.note}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Cap Table Tab */}
        {tab === 'captable' && (
          <div className="space-y-3">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-zinc-800">
                <div className="text-white text-sm font-semibold">Company Cap Table View</div>
                <div className="text-zinc-500 text-xs mt-0.5">SPV appears as a single investor</div>
              </div>
              <div className="p-4">
                <div className="bg-zinc-800/50 border border-zinc-700 rounded-lg p-3 flex items-center justify-between">
                  <div>
                    <div className="text-white text-sm font-semibold">{spv.lead_entity}</div>
                    <div className="text-zinc-500 text-xs">Series {spv.series_label} Preferred</div>
                  </div>
                  <div className="text-right">
                    <div className="text-white font-bold">{fmtFull(committed)}</div>
                    <div className="text-zinc-500 text-xs">{Math.floor(committed / spv.price_per_share).toLocaleString()} shares</div>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-zinc-800">
                <div className="text-white text-sm font-semibold">Internal LP Ownership</div>
                <div className="text-zinc-500 text-xs mt-0.5">Beneficial interests within the SPV</div>
              </div>
              {signed.length === 0 ? (
                <div className="p-4 text-zinc-600 text-sm text-center">No signed LPs yet.</div>
              ) : (
                <>
                  <div className="divide-y divide-zinc-800/60">
                    {signed.map((lp) => {
                      const shares = Math.floor(lp.amount / spv.price_per_share)
                      const pctLP = committed > 0 ? ((lp.amount / committed) * 100).toFixed(1) : '0'
                      return (
                        <div key={lp.id} className="px-4 py-3">
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-500 text-xs font-bold">
                                {lp.name.charAt(0)}
                              </div>
                              <span className="text-white text-sm">{lp.name}</span>
                            </div>
                            <div className="text-right">
                              <span className="text-indigo-400 text-sm font-semibold">{pctLP}%</span>
                              <span className="text-zinc-600 text-xs ml-2">{shares.toLocaleString()} sh</span>
                            </div>
                          </div>
                          <Bar value={lp.amount} max={committed || 1} color="#6366f1"/>
                          <div className="flex justify-between mt-1">
                            <span className="text-zinc-600 text-xs">{fmtFull(lp.amount)}</span>
                            <span className={`text-xs ${lp.wired ? 'text-violet-400' : 'text-zinc-700'}`}>
                              {lp.wired ? 'wired' : 'pending wire'}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  <div className="px-4 py-3 bg-zinc-800/30 border-t border-zinc-800 flex justify-between">
                    <span className="text-zinc-400 text-xs font-medium">Total — {signed.length} LPs</span>
                    <span className="text-white text-xs font-bold">
                      {fmtFull(committed)} · {Math.floor(committed / spv.price_per_share).toLocaleString()} sh
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
