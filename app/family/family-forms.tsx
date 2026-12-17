'use client'

import { useActionState, useState } from 'react'

import {
  chooseRole,
  createFamily,
  joinFamily,
  type FamilyActionState,
} from '@/app/family/actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RoleRadio } from '@/components/role-radio'

const initial: FamilyActionState = { error: null }

function ErrorText({ message }: { message: string | null }) {
  return message ? (
    <p role="alert" className="text-sm text-destructive">
      {message}
    </p>
  ) : null
}

export function RoleForm() {
  const [state, action, pending] = useActionState(chooseRole, initial)
  const [role, setRole] = useState('parent')
  return (
    <form action={action} className="flex flex-col gap-4">
      <RoleRadio value={role} onChange={setRole} />
      <input type="hidden" name="role" value={role} />
      <ErrorText message={state.error} />
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? '저장 중…' : '이 역할로 시작하기'}
      </Button>
    </form>
  )
}


export function CreateFamilyForm() {
  const [state, action, pending] = useActionState(createFamily, initial)
  return (
    <form action={action} className="flex flex-col gap-3">
      <ErrorText message={state.error} />
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? '만드는 중…' : '가족 만들기'}
      </Button>
    </form>
  )
}

export function JoinFamilyForm() {
  const [state, action, pending] = useActionState(joinFamily, initial)
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid gap-2">
        <Label htmlFor="code">초대 코드</Label>
        <Input id="code" name="code" placeholder="예: AB3D7K" autoComplete="off" className="max-w-48 uppercase" />
      </div>
      <ErrorText message={state.error} />
      <Button type="submit" variant="outline" disabled={pending} className="self-start">
        {pending ? '확인 중…' : '가족에 들어가기'}
      </Button>
    </form>
  )
}
