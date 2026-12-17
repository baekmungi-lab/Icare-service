'use server'

import { refresh } from 'next/cache'
import { redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase/server'

export type UpdateDisplayNameState = { error: string | null; saved: boolean }

const MAX_DISPLAY_NAME_LENGTH = 100

export async function updateDisplayName(
  _prev: UpdateDisplayNameState,
  formData: FormData
): Promise<UpdateDisplayNameState> {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub
  if (!userId) redirect('/auth/login?next=/settings')

  const raw = formData.get('display_name')
  const displayName = typeof raw === 'string' ? raw.trim() : ''
  if (displayName.length > MAX_DISPLAY_NAME_LENGTH) {
    return { error: `Display name must be ${MAX_DISPLAY_NAME_LENGTH} characters or fewer.`, saved: false }
  }

  // RLS limits this to the caller's own row; the database sets updated_at.
  const { error } = await supabase
    .from('profiles')
    .update({ display_name: displayName || null })
    .eq('id', userId)
  if (error) return { error: error.message, saved: false }

  refresh()
  return { error: null, saved: true }
}
