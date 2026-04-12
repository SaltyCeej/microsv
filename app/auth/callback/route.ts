import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/'

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error && data.user) {
      // Upsert users row — safe against race conditions on concurrent first logins
      await supabase.from('users').upsert({
        id: data.user.id,
        email: data.user.email ?? '',
        name: data.user.email?.split('@')[0] ?? 'User',
        entity_name: 'MicroSV GP LLC',
      }, { onConflict: 'id', ignoreDuplicates: true })

      redirect(`${origin}${next}`)
    }
  }

  redirect(`${origin}/login?error=auth_callback_failed`)
}
