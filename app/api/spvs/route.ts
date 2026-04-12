import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { CreateSPVInput } from '@/lib/types'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('spvs')
    .select('*, lps(id, amount, status, wired)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) return Response.json({ error: error.message }, { status: 500 })

  // Compute derived fields from LP data, then strip lps from the response
  const spvs = (data ?? []).map((spv) => {
    const lps = (spv.lps ?? []) as { id: string; amount: number; status: string; wired: boolean }[]
    return {
      ...spv,
      lp_count: lps.length,
      committed: lps.filter((l) => l.status === 'signed').reduce((sum, l) => sum + l.amount, 0),
      wired_total: lps.filter((l) => l.wired).reduce((sum, l) => sum + l.amount, 0),
      lps: undefined,
    }
  })

  return Response.json(spvs)
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await request.json()) as Partial<CreateSPVInput>

  const required: (keyof CreateSPVInput)[] = [
    'name', 'company', 'state', 'round', 'series_label',
    'target', 'price_per_share', 'close_date', 'lead_name', 'lead_entity',
  ]
  for (const field of required) {
    if (body[field] === undefined || body[field] === '') {
      return Response.json({ error: `Missing required field: ${field}` }, { status: 400 })
    }
  }
  if (Number(body.target) <= 0) {
    return Response.json({ error: 'target must be a positive number' }, { status: 400 })
  }
  if (Number(body.price_per_share) <= 0) {
    return Response.json({ error: 'price_per_share must be a positive number' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('spvs')
    .insert({
      user_id: user.id,
      name: body.name!,
      company: body.company!,
      state: body.state!,
      round: body.round!,
      series_label: body.series_label!,
      target: Number(body.target),
      price_per_share: Number(body.price_per_share),
      close_date: body.close_date!,
      lead_name: body.lead_name!,
      lead_entity: body.lead_entity!,
      committed: 0,
      status: 'draft',
    })
    .select()
    .single()

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json(data, { status: 201 })
}
