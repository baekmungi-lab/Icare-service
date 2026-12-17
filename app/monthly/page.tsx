import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { requireFamily } from '@/lib/reading/context'
import { computeMonthlyTally, seoulMonthRange } from '@/lib/reading/points'

export default async function MonthlyPage() {
  const ctx = await requireFamily('/monthly')
  const now = new Date()

  const [{ data: books, error: booksError }, { data: reflections, error: reflError }] = await Promise.all([
    ctx.supabase.from('books').select('id, title, status, completed_at, created_at').eq('family_id', ctx.familyId).order('created_at'),
    ctx.supabase.from('reflections').select('book_id, result, created_at').eq('family_id', ctx.familyId).order('created_at'),
  ])
  if (booksError || reflError) throw new Error('Could not load the monthly tally')

  const tally = computeMonthlyTally({ books: books ?? [], reflections: reflections ?? [], now })
  const { label } = seoulMonthRange(now)
  const stats = [
    { name: '완독한 책', value: `${tally.completedBooks}권`, id: 'completed-books' },
    { name: '통과한 챕터', value: `${tally.passedChapters}개`, id: 'passed-chapters' },
    { name: '이번 달 포인트', value: `${tally.monthPoints}점`, id: 'month-points' },
    { name: '누적 포인트', value: `${tally.totalPoints}점`, id: 'total-points' },
  ]

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-6 md:p-10">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold">{label} 독서 집계</h1>
        <p className="text-sm text-muted-foreground">한국 시간 기준 이번 달이에요. 챕터 통과 10점, 완독 50점.</p>
      </div>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.id} size="sm">
            <CardHeader>
              <CardDescription>
                <dt>{s.name}</dt>
              </CardDescription>
              <CardTitle className="text-2xl font-semibold tracking-normal">
                <dd data-testid={s.id}>{s.value}</dd>
              </CardTitle>
            </CardHeader>
          </Card>
        ))}
      </dl>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">이번 달 읽은 책</h2>
        {tally.perBook.length === 0 ? (
          <p className="text-sm text-muted-foreground">이번 달에는 아직 쓴 소감이 없어요.</p>
        ) : (
          <ul className="grid gap-3" aria-label="책별 집계">
            {tally.perBook.map((b) => (
              <li key={b.bookId}>
                <Card size="sm">
                  <CardContent className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-medium">
                      {b.title}
                      {b.completed && <Badge>완독</Badge>}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      통과 챕터 {b.passedChapters}개 · {b.points}점
                    </span>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
