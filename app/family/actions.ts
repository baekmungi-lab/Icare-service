'use server'

import { refresh } from 'next/cache'
import { redirect } from 'next/navigation'

import { friendlyError } from '@/lib/reading/errors'
import { createClient } from '@/lib/supabase/server'

export type FamilyActionState = { error: string | null }

async function signedInClient() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims?.sub) redirect('/auth/login?next=/family')
  return supabase
}

export async function chooseRole(_prev: FamilyActionState, formData: FormData): Promise<FamilyActionState> {
  const supabase = await signedInClient()
  const role = formData.get('role')
  if (role !== 'parent' && role !== 'child') return { error: '역할을 골라 주세요.' }
  const { error } = await supabase.rpc('set_my_role', { p_role: role })
  if (error) return { error: friendlyError(error.message) }
  refresh()
  return { error: null }
}

export async function createFamily(): Promise<FamilyActionState> {
  const supabase = await signedInClient()
  const { error } = await supabase.rpc('create_family')
  if (error) return { error: friendlyError(error.message) }
  refresh()
  return { error: null }
}

export async function joinFamily(_prev: FamilyActionState, formData: FormData): Promise<FamilyActionState> {
  const supabase = await signedInClient()
  const raw = formData.get('code')
  const code = typeof raw === 'string' ? raw.trim() : ''
  if (!code) return { error: '초대 코드를 입력해 주세요.' }
  const { error } = await supabase.rpc('join_family', { p_code: code })
  if (error) return { error: friendlyError(error.message) }
  refresh()
  return { error: null }
}
