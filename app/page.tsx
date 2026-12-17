import Link from 'next/link'
import { redirect } from 'next/navigation'

import { BookCover } from '@/components/book-cover'
import { Landing } from '@/components/landing'
import { coverForBook } from '@/lib/books/cover'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { getReadingContext, loadBooks } from '@/lib/reading/context'
import { computeMonthlyTally, nextChapter } from '@/lib/reading/points'
import { createClient } from '@/lib/supabase/server'

export default async function Home() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) return <Landing />

  const ctx = await getReadingContext('/')
  if (!ctx.role || !ctx.familyId) redirect('/family')
  const family = ctx as typeof ctx & { familyId: string }

  const [{ reading, books }, { data: reflections }] = await Promise.all([
    loadBooks(family),
    ctx.supabase.from('reflections').select('book_id, chapter, result, created_at').eq('family_id', family.familyId),
  ])
  const covers = await Promise.all(reading.map(coverForBook))
  const tally = computeMonthlyTally({ books, reflections: reflections ?? [], now: new Date() })
  const passedFor = (bookId: string) =>
    (reflections ?? []).filter((r) => r.book_id === bookId && r.result === 'pass').map((r) => r.chapter)

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-6 md:p-10">
      <Card>
        <CardHeader>
          <CardDescription>지금 읽는 책</CardDescription>
          {reading.length === 0 && (
            <CardTitle className="text-xl font-semibold tracking-normal">아직 없어요</CardTitle>
          )}
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {reading.length > 0 && (
            <ul className="grid gap-3" aria-label="지금 읽는 책">
              {reading.map((book, i) => {
                const passed = passedFor(book.id)
                const chapter = nextChapter(passed, book.total_chapters)
                return (
                  <li key={book.id} className="flex flex-wrap items-center gap-3">
                    <BookCover src={covers[i]} title={book.title} className="w-12" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{book.title}</p>
                      <p className="text-sm text-muted-foreground">
                        통과한 챕터 {passed.length} / {book.total_chapters}
                      </p>
                    </div>
                    {ctx.role === 'child' && chapter && (
                      <Link href={`/write?book=${book.id}`} className={buttonVariants({ size: 'sm' })}>
                        {chapter}챕터 소감 쓰기
                      </Link>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
          <div className="flex flex-wrap gap-3">
            {ctx.role === 'parent' && (
              <Link href="/book" className={buttonVariants({ variant: reading.length ? 'outline' : 'default' })}>
                {reading.length ? '추천 도서에서 책 더 고르기' : '추천 도서에서 책 고르기'}
              </Link>
            )}
            <Link href="/book" className={buttonVariants({ variant: 'outline' })}>
              {ctx.role === 'parent' ? '아이의 소감 읽기' : '내 소감 보기'}
            </Link>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardDescription>이번 달 포인트 · 누적 포인트</CardDescription>
          <CardTitle className="text-xl font-semibold tracking-normal" data-testid="home-points">
            {tally.monthPoints}점 · {tally.totalPoints}점
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Link href="/monthly" className={buttonVariants({ variant: 'outline' })}>
            월간 집계 보기
          </Link>
        </CardContent>
      </Card>
    </main>
  )
}
