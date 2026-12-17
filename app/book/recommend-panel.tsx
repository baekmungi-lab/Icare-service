'use client'

import { useActionState, useId } from 'react'

import { chooseBook, getRecommendations, type RecommendState } from '@/app/book/actions'
import type { BookCandidate } from '@/lib/ai/types'
import { BookCover } from '@/components/book-cover'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const initial: RecommendState = { books: [], mode: null, error: null }

export function RecommendPanel() {
  const [state, action, pending] = useActionState(getRecommendations, initial)
  const hasBooks = state.books.length > 0

  return (
    <div className="flex flex-col gap-4">
      <form action={action}>
        <Button type="submit" disabled={pending}>
          {pending ? 'AI가 책을 찾는 중… (최대 1분)' : hasBooks ? '추천 다시 받기' : '추천 도서 받기'}
        </Button>
      </form>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state.mode === 'sample' && (
        <Alert>
          <AlertTitle>예시 목록이에요</AlertTitle>
          <AlertDescription>AI 키가 아직 없어서 미리 준비한 책을 보여 줘요. 키를 넣으면 AI가 웹에서 찾은 책으로 바뀌어요.</AlertDescription>
        </Alert>
      )}
      {hasBooks && (
        <ul className="grid gap-3" aria-label="추천 도서">
          {state.books.map((book) => (
            <li key={`${book.title}-${book.author}`}>
              <CandidateCard book={book} sample={state.mode === 'sample'} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function chapterHint(count: number | null | undefined, sample: boolean) {
  if (count == null) return '목차를 찾지 못했어요. 책 목차를 보고 입력해 주세요.'
  if (sample) return '예시 값이에요. 실제 책 목차와 다르면 고쳐 주세요.'
  return '웹에서 찾은 목차로 센 값이에요. 실제 책과 다르면 고쳐 주세요.'
}

function CandidateCard({ book, sample }: { book: BookCandidate; sample: boolean }) {
  const [state, action, pending] = useActionState(chooseBook, { error: null })
  const inputId = useId()
  const hintId = useId()
  return (
    <Card size="sm">
      <CardContent className="flex gap-4">
        <BookCover src={book.coverUrl} title={book.title} />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="grid gap-1">
            <h3 className="font-medium">{book.title}</h3>
            <p className="text-sm text-muted-foreground">{[book.author, book.publisher].filter(Boolean).join(' · ')}</p>
          </div>
          <p className="text-sm">{book.reason}</p>
          <form action={action} className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="title" value={book.title} />
            <input type="hidden" name="author" value={book.author} />
            <input type="hidden" name="publisher" value={book.publisher} />
            <input type="hidden" name="reason" value={book.reason} />
            <input type="hidden" name="cover_url" value={book.coverUrl ?? ''} />
            <div className="grid gap-2">
              <Label htmlFor={inputId}>총 챕터 수</Label>
              <Input
                id={inputId}
                name="total_chapters"
                type="number"
                min={1}
                max={200}
                required
                defaultValue={book.chapterCount ?? undefined}
                aria-describedby={hintId}
                className="w-28"
              />
            </div>
            <Button type="submit" variant="outline" disabled={pending}>
              {pending ? '정하는 중…' : '이 책으로 정하기'}
            </Button>
          </form>
          <p id={hintId} className="-mt-1 text-xs text-muted-foreground">
            {chapterHint(book.chapterCount, sample)}
          </p>
          {state.error && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
