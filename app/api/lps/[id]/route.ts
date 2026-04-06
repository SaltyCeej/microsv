import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  // Fetch LP to get spv_id (RLS already enforces ownership via spvs)
  const { data: lp } = await supabase
    .from('lps').select('id, spv_id').eq('id', id).single()
  if (!lp) return Response.json({ error: 'Not found' }, { status: 404 })

  const { error } = await supabase.from('lps').delete().eq('id', id)
  if (error) return Response.json({ error: error.message }, { status: 500 })

  // Recalculate committed
  const { data: allLPs } = await supabase
    .from('lps').select('amount, status').eq('spv_id', lp.spv_id)
  const committed = (allLPs ?? [])
    .filter((l) => l.status === 'signed')
    .reduce((sum, l) => sum + l.amount, 0)
  await supabase.from('spvs').update({ committed }).eq('id', lp.spv_id)

  return new Response(null, { status: 204 })
}
