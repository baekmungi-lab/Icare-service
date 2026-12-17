import Link from 'next/link'

import { RecommendPanel } from '@/app/book/recommend-panel'
import { ReflectionHistory } from '@/components/reflection-history'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { loadReadingBook, requireFamily } from '@/lib/reading/context'
import { nextChapter } from '@/lib/reading/points'
import { loadReflections } from '@/lib/reading/reflections'

// Recommendations search the web and can take a while.
export const maxDuration = 120

export default async function BookPage() {
  const ctx = await requireFamily('/book')
  const { reading, books } = await loadReadingBook(ctx)
  const latestCompleted = books.find((b) => b.status === 'completed') ?? null
  const shown = reading ?? latestCompleted
  const rows = shown ? await loadReflections(ctx, shown.id) : []
  const passed = rows.filter((r) => r.result === 'pass').map((r) => r.chapter)

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-6 md:p-10">
      {shown ? (
        <Card>
          <CardHeader>
            <CardDescription>{reading ? '지금 읽는 책' : '마지막으로 다 읽은 책'}</CardDescription>
            <CardTitle className="flex flex-wrap items-center gap-2 text-xl font-semibold tracking-normal">
              {shown.title}
              {!reading && <Badge>완독</Badge>}
            </CardTitle>
            <CardDescription>{[shown.author, shown.publisher].filter(Boolean).join(' · ')}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="text-sm" data-testid="book-progress">
              통과한 챕터 {passed.length} / {shown.total_chapters}
            </p>
            {reading && ctx.role === 'child' && nextChapter(passed, reading.total_chapters) && (
              <Link href="/write" className={buttonVariants({ className: 'self-start' })}>
                {nextChapter(passed, reading.total_chapters)}챕터 소감 쓰기
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <p className="text-sm text-muted-foreground">
          {ctx.role === 'parent' ? '아직 고른 책이 없어요. 아래에서 추천을 받아 보세요.' : '부모님이 아직 책을 고르지 않았어요.'}
        </p>
      )}

      {!reading && ctx.role === 'parent' && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">{shown ? '다음 책 고르기' : '책 고르기'}</h2>
          <p className="text-sm text-muted-foreground">
            마음에 드는 책을 고르고, 목차를 보고 총 챕터 수를 입력하세요. 책은 앱 밖에서 구매해요.
          </p>
          <RecommendPanel />
        </section>
      )}

      {shown && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">챕터별 소감</h2>
          <ReflectionHistory rows={rows} viewer={ctx.role} />
        </section>
      )}
    </main>
  )
}
