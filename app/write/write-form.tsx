'use client'

import { useActionState } from 'react'

import { submitReflection, type WriteState } from '@/app/write/actions'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const initial: WriteState = { error: null, body: '', outcome: null }

export function WriteForm({ bookId, chapter }: { bookId: string | null; chapter: number | null }) {
  const [state, action, pending] = useActionState(submitReflection, initial)
  const outcome = state.outcome

  return (
    <div className="flex flex-col gap-4">
      {outcome && (
        <Alert data-testid="check-outcome">
          <AlertTitle>
            {outcome.result === 'pass'
              ? outcome.completed
                ? `${outcome.chapter}챕터 통과! 책을 다 읽었어요. +${outcome.points}점`
                : `${outcome.chapter}챕터 통과! +${outcome.points}점`
              : `${outcome.chapter}챕터, 한 번 더 써 볼까요?`}
          </AlertTitle>
          <AlertDescription>
            {outcome.feedback}
            {outcome.mode === 'sample' && ' (AI 키가 없어 예시 판정으로 점검했어요.)'}
          </AlertDescription>
        </Alert>
      )}

      {bookId && chapter !== null && (
        <form action={action} className="flex flex-col gap-3">
          <input type="hidden" name="book_id" value={bookId} />
          <input type="hidden" name="chapter" value={chapter} />
          <Label htmlFor="body">{chapter}챕터를 읽고 이해한 내용과 느낀 점을 써 주세요</Label>
          <Textarea
            key={`${chapter}-${outcome?.result ?? 'new'}-${state.body.length}`}
            id="body"
            name="body"
            defaultValue={state.body}
            rows={8}
            placeholder="누가 나왔는지, 어떤 일이 있었는지, 그리고 내 생각은 어땠는지 적어 보세요."
            disabled={pending}
          />
          {state.error && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          <Button type="submit" disabled={pending} className="self-start">
            {pending ? 'AI가 읽어 보는 중… (최대 1분)' : '제출하고 점검받기'}
          </Button>
        </form>
      )}
    </div>
  )
}
