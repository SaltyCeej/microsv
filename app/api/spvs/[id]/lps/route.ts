import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { CreateLPInput } from '@/lib/types'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify SPV belongs to user
  const { data: spv } = await supabase
    .from('spvs').select('id').eq('id', id).eq('user_id', user.id).single()
  if (!spv) return Response.json({ error: 'Not found' }, { status: 404 })

  const { data, error } = await supabase
    .from('lps')
    .select('*')
    .eq('spv_id', id)
    .order('created_at', { ascending: true })

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json(data)
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify SPV belongs to user
  const { data: spv } = await supabase
    .from('spvs').select('id').eq('id', id).eq('user_id', user.id).single()
  if (!spv) return Response.json({ error: 'Not found' }, { status: 404 })

  const body = (await request.json()) as Partial<CreateLPInput>
  if (!body.name || !body.email || body.amount === undefined) {
    return Response.json({ error: 'name, email, and amount are required' }, { status: 400 })
  }
  if (Number(body.amount) <= 0) {
    return Response.json({ error: 'amount must be a positive number' }, { status: 400 })
  }

  const { data: lp, error } = await supabase
    .from('lps')
    .insert({
      spv_id: id,
      name: body.name,
      email: body.email,
      amount: Number(body.amount),
      status: 'pending',
      wired: false,
    })
    .select()
    .single()

  if (error) return Response.json({ error: error.message }, { status: 500 })

  // Recalculate committed (only signed LPs count)
  const { data: allLPs } = await supabase
    .from('lps').select('amount, status').eq('spv_id', id)
  const committed = (allLPs ?? [])
    .filter((l) => l.status === 'signed')
    .reduce((sum, l) => sum + l.amount, 0)
  await supabase.from('spvs').update({ committed }).eq('id', id)

  return Response.json(lp, { status: 201 })
}
