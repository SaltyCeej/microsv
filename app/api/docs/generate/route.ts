import { NextRequest } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { generateDocument } from '@/lib/documents'
import type { GenerateDocInput } from '@/lib/types'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await request.json()) as Partial<GenerateDocInput>
  if (!body.spv_id || !body.lp_id || !body.doc_type) {
    return Response.json({ error: 'spv_id, lp_id, and doc_type are required' }, { status: 400 })
  }
  const VALID_DOC_TYPES: GenerateDocInput['doc_type'][] = ['subscription', 'sideletter', 'wire']
  if (!VALID_DOC_TYPES.includes(body.doc_type)) {
    return Response.json({ error: 'doc_type must be subscription, sideletter, or wire' }, { status: 400 })
  }

  // Fetch SPV (RLS ensures ownership)
  const { data: spv } = await supabase
    .from('spvs').select('*').eq('id', body.spv_id).eq('user_id', user.id).single()
  if (!spv) return Response.json({ error: 'SPV not found' }, { status: 404 })

  // Fetch LP
  const { data: lp } = await supabase
    .from('lps').select('*').eq('id', body.lp_id).eq('spv_id', body.spv_id).single()
  if (!lp) return Response.json({ error: 'LP not found' }, { status: 404 })

  // Generate document text
  const bank = {
    bankName: process.env.SPV_BANK_NAME,
    bankAddress: process.env.SPV_BANK_ADDRESS,
    accountNumber: process.env.SPV_BANK_ACCOUNT_NUMBER,
    routingNumber: process.env.SPV_BANK_ROUTING_NUMBER,
    swift: process.env.SPV_BANK_SWIFT,
    leadEmail: process.env.RESEND_FROM_EMAIL,
  }
  const content = generateDocument(body.doc_type, spv, lp, bank)
  const storagePath = `${user.id}/${body.spv_id}/${body.lp_id}/${body.doc_type}.txt`

  // Upload to Supabase Storage using service client (bypasses RLS for storage)
  const serviceClient = await createServiceClient()
  const { error: uploadError } = await serviceClient.storage
    .from('documents')
    .upload(storagePath, new Blob([content], { type: 'text/plain' }), { upsert: true })

  if (uploadError) {
    return Response.json({ error: uploadError.message }, { status: 500 })
  }

  // Upsert document record
  const { error: upsertError } = await supabase.from('documents').upsert({
    spv_id: body.spv_id,
    lp_id: body.lp_id,
    type: body.doc_type,
    storage_path: storagePath,
  }, { onConflict: 'spv_id,lp_id,type' })

  if (upsertError) {
    // Non-fatal: storage upload succeeded; log for debugging
    console.error('[docs/generate] document record upsert failed:', upsertError.message)
  }

  // Generate signed URL (60 minutes)
  const { data: urlData, error: urlError } = await serviceClient.storage
    .from('documents')
    .createSignedUrl(storagePath, 3600)

  if (urlError) return Response.json({ error: urlError.message }, { status: 500 })

  return Response.json({ url: urlData.signedUrl })
}
