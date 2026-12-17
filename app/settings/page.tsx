import { redirect } from 'next/navigation'

import { DisplayNameForm } from '@/app/settings/display-name-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/server'

export default async function SettingsPage() {
  const supabase = await createClient()
  // getClaims verifies the session token on the server before we trust it.
  const { data } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub
  if (!userId) redirect('/auth/login?next=/settings')

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('email, display_name, created_at, updated_at')
    .eq('id', userId)
    .single()
  if (error) throw new Error(`Could not load profile: ${error.message}`)

  return (
    <main className="flex w-full flex-1 justify-center p-6 md:p-10">
      <Card className="w-full max-w-md self-start">
        <CardHeader>
          <CardTitle className="font-medium text-lg tracking-normal">Settings</CardTitle>
          <CardDescription>Your profile</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" value={profile.email ?? ''} readOnly disabled />
          </div>
          <DisplayNameForm displayName={profile.display_name ?? ''} />
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <dt>Created</dt>
            <dd data-testid="profile-created-at">{profile.created_at}</dd>
            <dt>Last updated</dt>
            <dd data-testid="profile-updated-at">{profile.updated_at}</dd>
          </dl>
        </CardContent>
      </Card>
    </main>
  )
}
