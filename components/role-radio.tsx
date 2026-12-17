'use client'

import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'

export function RoleRadio({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <RadioGroup value={value} onValueChange={(v) => onChange(String(v))} aria-label="역할" className="grid gap-3">
      <Label className="flex items-center gap-3 font-normal">
        <RadioGroupItem value="parent" />
        부모: 책을 고르고 아이의 글을 읽어요
      </Label>
      <Label className="flex items-center gap-3 font-normal">
        <RadioGroupItem value="child" />
        아이: 책을 읽고 챕터마다 소감을 써요
      </Label>
    </RadioGroup>
  )
}
