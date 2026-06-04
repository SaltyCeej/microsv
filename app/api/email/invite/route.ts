import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { Resend } from 'resend'
import { genWire } from '@/lib/documents'

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await request.json()) as { lp_id?: string }
  if (!body.lp_id) return Response.json({ error: 'lp_id is required' }, { status: 400 })

  const { data: lp } = await supabase
    .from('lps').select('*').eq('id', body.lp_id).single()
  if (!lp) return Response.json({ error: 'LP not found' }, { status: 404 })

  const { data: spv } = await supabase
    .from('spvs').select('*').eq('id', lp.spv_id).eq('user_id', user.id).single()
  if (!spv) return Response.json({ error: 'SPV not found' }, { status: 404 })

  const bank = {
    bankName: process.env.SPV_BANK_NAME,
    bankAddress: process.env.SPV_BANK_ADDRESS,
    accountNumber: process.env.SPV_BANK_ACCOUNT_NUMBER,
    routingNumber: process.env.SPV_BANK_ROUTING_NUMBER,
    swift: process.env.SPV_BANK_SWIFT,
    leadEmail: process.env.RESEND_FROM_EMAIL,
  }
  const wireText = genWire(spv, lp, bank)
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

  const htmlBody = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #09090b; color: #e4e4e7; margin: 0; padding: 0; }
  .container { max-width: 600px; margin: 40px auto; padding: 0 24px; }
  .header { border-bottom: 1px solid #27272a; padding-bottom: 24px; margin-bottom: 24px; }
  .logo { display: inline-flex; align-items: center; gap: 8px; text-decoration: none; }
  .logo-icon { width: 28px; height: 28px; background: #10b981; border-radius: 6px; display: inline-block; }
  .logo-text { color: #fff; font-weight: 700; font-size: 16px; }
  h1 { color: #fff; font-size: 22px; font-weight: 700; margin: 0 0 8px; }
  .subtitle { color: #71717a; font-size: 14px; margin: 0; }
  .card { background: #18181b; border: 1px solid #27272a; border-radius: 12px; padding: 20px; margin: 20px 0; }
  .amount { font-size: 28px; font-weight: 800; color: #10b981; margin: 0; }
  .label { font-size: 12px; color: #71717a; margin: 2px 0 0; }
  .wire-box { background: #09090b; border: 1px solid #3f3f46; border-radius: 8px; padding: 16px; font-family: monospace; font-size: 12px; color: #a1a1aa; white-space: pre-wrap; margin: 16px 0; }
  .note { font-size: 13px; color: #71717a; line-height: 1.6; }
  .footer { border-top: 1px solid #27272a; padding-top: 20px; margin-top: 32px; font-size: 11px; color: #52525b; }
</style></head>
<body>
<div class="container">
  <div class="header">
    <div class="logo">
      <div class="logo-icon"></div>
      <span class="logo-text">MicroSV</span>
    </div>
  </div>
  <h1>You have been invited to join ${esc(spv.name)}</h1>
  <p class="subtitle">${esc(spv.company)} · ${esc(spv.round)} · ${esc(spv.state)}</p>
  <div class="card">
    <p class="amount">$${lp.amount.toLocaleString()}</p>
    <p class="label">Your commitment amount</p>
  </div>
  <p class="note">
    <strong style="color:#e4e4e7">${esc(spv.lead_name)}</strong> from ${esc(spv.lead_entity)} has invited you to participate
    in this SPV. To complete your participation:
  </p>
  <ol class="note" style="padding-left:20px">
    <li>Review and sign your Subscription Agreement (sent separately)</li>
    <li>Send your wire transfer using the instructions below</li>
    <li>Reply to this email with your wire confirmation number</li>
  </ol>
  <h2 style="color:#e4e4e7;font-size:15px;margin:24px 0 8px">Wire Instructions</h2>
  <div class="wire-box">${esc(wireText)}</div>
  <p class="note">
    Questions? Reply to this email or contact ${esc(spv.lead_name)} directly.
  </p>
  <div class="footer">
    <p>This email was sent by MicroSV on behalf of ${esc(spv.lead_entity)}. This is a confidential communication intended solely for ${esc(lp.name)}.</p>
    <p><a href="${esc(appUrl)}" style="color:#10b981">MicroSV</a> · Sub-$250K SPV management</p>
  </div>
</div>
</body>
</html>`

  const fromEmail = process.env.RESEND_FROM_EMAIL ?? 'onboarding@resend.dev'
  const resend = new Resend(process.env.RESEND_API_KEY)
  const { error: emailError } = await resend.emails.send({
    from: `MicroSV <${fromEmail}>`,
    to: lp.email,
    subject: `You have been invited to join ${spv.name}`,
    html: htmlBody,
  })

  if (emailError) return Response.json({ error: emailError.message }, { status: 500 })

  return Response.json({ success: true })
}
