'use client'

import { useActionState } from 'react'

import { updateDisplayName, type UpdateDisplayNameState } from '@/app/settings/actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const initialState: UpdateDisplayNameState = { error: null, saved: false }

export function DisplayNameForm({ displayName }: { displayName: string }) {
  const [state, formAction, isPending] = useActionState(updateDisplayName, initialState)

  return (
    <form action={formAction} className="grid gap-2">
      <Label htmlFor="display_name">Display name</Label>
      <div className="flex gap-2">
        <Input id="display_name" name="display_name" defaultValue={displayName} maxLength={100} />
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Saving...' : 'Save'}
        </Button>
      </div>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state.saved && !isPending && <p className="text-sm text-muted-foreground">Saved.</p>}
    </form>
  )
}
