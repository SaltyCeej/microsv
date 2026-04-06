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

  if (lp.status !== 'signed') {
    return Response.json({ error: 'LP must be signed before marking as wired' }, { status: 400 })
  }

  const { data: updated, error } = await supabase
    .from('lps').update({ wired: !lp.wired }).eq('id', id).select().single()
  if (error) return Response.json({ error: error.message }, { status: 500 })

  return Response.json(updated)
}
