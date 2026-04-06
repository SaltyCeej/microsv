import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: lp } = await supabase
    .from('lps').select('*').eq('id', id).single()
  if (!lp) return Response.json({ error: 'Not found' }, { status: 404 })

  const newStatus = lp.status === 'signed' ? 'pending' : 'signed'
  // If toggling back to pending, also clear wired
  const updates = newStatus === 'pending'
    ? { status: newStatus, wired: false }
    : { status: newStatus }

  const { data: updated, error } = await supabase
    .from('lps').update(updates).eq('id', id).select().single()
  if (error) return Response.json({ error: error.message }, { status: 500 })

  // Recalculate committed on parent SPV
  const { data: allLPs } = await supabase
    .from('lps').select('amount, status').eq('spv_id', lp.spv_id)
  const committed = (allLPs ?? [])
    .filter((l) => l.status === 'signed')
    .reduce((sum, l) => sum + l.amount, 0)
  await supabase.from('spvs').update({ committed }).eq('id', lp.spv_id)

  return Response.json(updated)
}
