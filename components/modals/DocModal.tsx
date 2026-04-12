'use client'

import { useState, useRef, useEffect } from 'react'
import type { DocType, SPV, LP } from '@/lib/types'
import { genSubscription, genSideLetter, genWire } from '@/lib/documents'

interface Props {
  spv: SPV
  lp: LP
  type: DocType
  onClose: () => void
}

const TITLES: Record<DocType, string> = {
  subscription: 'Subscription Agreement',
  sideletter: 'Side Letter — Management & Info Rights',
  wire: 'Wire Instructions',
}

export function DocModal({ spv, lp, type, onClose }: Props) {
  const [copied, setCopied] = useState(false)
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current)
    }
  }, [onClose])

  const content =
    type === 'subscription' ? genSubscription(spv, lp)
    : type === 'sideletter' ? genSideLetter(spv, lp)
    : genWire(spv, lp)

  function copy() {
    navigator.clipboard.writeText(content)
      .then(() => {
        if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current)
        setCopied(true)
        copiedTimerRef.current = setTimeout(() => setCopied(false), 2000)
      })
      .catch(() => { /* clipboard access denied */ })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm">
      <div
        className="bg-zinc-900 border border-zinc-700 rounded-t-2xl sm:rounded-2xl w-full sm:max-w-2xl sm:mx-4 shadow-2xl flex flex-col"
        style={{ maxHeight: '92vh' }}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800 flex-shrink-0">
          <div>
            <div className="text-white font-bold text-sm">{TITLES[type]}</div>
            <div className="text-zinc-500 text-xs mt-0.5">{spv.name} · {lp.name}</div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={copy}
              className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${copied ? 'bg-emerald-500 text-black' : 'bg-zinc-700 text-zinc-300 hover:bg-zinc-600'}`}
            >
              {copied ? '✓ Copied' : 'Copy'}
            </button>
            <button onClick={onClose} className="text-zinc-500 hover:text-white text-xl w-7 h-7 flex items-center justify-center">×</button>
          </div>
        </div>
        <div className="overflow-y-auto flex-1 p-5">
          <pre className="text-zinc-300 text-xs leading-relaxed whitespace-pre-wrap font-mono">{content}</pre>
        </div>
        <div className="px-5 py-3 border-t border-zinc-800 flex-shrink-0">
          <p className="text-zinc-700 text-xs">Draft only. Not legal advice. Review with qualified counsel. Based on NVCA model documents (2020 / October 2025).</p>
        </div>
      </div>
    </div>
  )
}
