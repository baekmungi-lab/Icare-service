import Link from 'next/link'
import { redirect } from 'next/navigation'

import { Landing } from '@/components/landing'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { getReadingContext, loadReadingBook } from '@/lib/reading/context'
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
    loadReadingBook(family),
    ctx.supabase.from('reflections').select('book_id, chapter, result, created_at').eq('family_id', family.familyId),
  ])
  const tally = computeMonthlyTally({ books, reflections: reflections ?? [], now: new Date() })
  const passed = reading
    ? (reflections ?? []).filter((r) => r.book_id === reading.id && r.result === 'pass').map((r) => r.chapter)
    : []
  const chapter = reading ? nextChapter(passed, reading.total_chapters) : null

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-6 md:p-10">
      <Card>
        <CardHeader>
          <CardDescription>지금 읽는 책</CardDescription>
          <CardTitle className="text-xl font-semibold tracking-normal">
            {reading ? reading.title : '아직 없어요'}
          </CardTitle>
          {reading && (
            <CardDescription>
              통과한 챕터 {passed.length} / {reading.total_chapters}
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {ctx.role === 'child' && reading && chapter && (
            <Link href="/write" className={buttonVariants()}>
              {chapter}챕터 소감 쓰기
            </Link>
          )}
          {ctx.role === 'parent' && !reading && (
            <Link href="/book" className={buttonVariants()}>
              추천 도서에서 책 고르기
            </Link>
          )}
          <Link href="/book" className={buttonVariants({ variant: 'outline' })}>
            {ctx.role === 'parent' ? '아이의 소감 읽기' : '내 소감 보기'}
          </Link>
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
