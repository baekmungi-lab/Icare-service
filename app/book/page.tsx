import Link from 'next/link'

import { RecommendPanel } from '@/app/book/recommend-panel'
import { BookCover } from '@/components/book-cover'
import { ReflectionHistory } from '@/components/reflection-history'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardTitle } from '@/components/ui/card'
import { coverForBook } from '@/lib/books/cover'
import { type FamilyBook, loadBooks, loadPassedChapters, pickBook, requireFamily, type Role } from '@/lib/reading/context'
import { nextChapter } from '@/lib/reading/points'
import { loadReflections } from '@/lib/reading/reflections'

// Recommendations search the web and can take a while.
export const maxDuration = 120

export default async function BookPage({ searchParams }: { searchParams: Promise<{ book?: string | string[] }> }) {
  const ctx = await requireFamily('/book')
  const [{ book: requested }, { books, reading, completed }, passedByBook] = await Promise.all([
    searchParams,
    loadBooks(ctx),
    loadPassedChapters(ctx),
  ])
  const selected = pickBook(books, requested, reading[0] ?? completed[0] ?? null)
  const [rows, covers] = await Promise.all([
    selected ? loadReflections(ctx, selected.id) : Promise.resolve([]),
    Promise.all(reading.map(coverForBook)),
  ])

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 p-6 md:p-10">
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">읽는 책</h2>
        {reading.length > 0 ? (
          <ul className="grid gap-3" aria-label="읽는 책">
            {reading.map((book, i) => (
              <li key={book.id}>
                <BookSummary
                  book={book}
                  cover={covers[i]}
                  passed={passedByBook[book.id] ?? []}
                  role={ctx.role}
                  selected={book.id === selected?.id}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            {ctx.role === 'parent'
              ? '지금 읽는 책이 없어요. 아래에서 추천을 받아 골라 보세요.'
              : '지금 읽는 책이 없어요. 부모님이 책을 고르면 소감을 쓸 수 있어요.'}
          </p>
        )}
      </section>

      {ctx.role === 'parent' && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">{reading.length > 0 ? '책 더 고르기' : '책 고르기'}</h2>
          <p className="text-sm text-muted-foreground">
            언제든 추천을 받아 책을 더할 수 있어요. 여러 권을 함께 읽고, 아이는 소감을 쓸 때 책을 골라요. 책은 앱 밖에서 구매해요.
          </p>
          <RecommendPanel />
        </section>
      )}

      {selected && (
        <section className="flex flex-col gap-3" aria-label="챕터별 소감">
          <h2 className="text-lg font-semibold">「{selected.title}」 챕터별 소감</h2>
          <ReflectionHistory rows={rows} viewer={ctx.role} />
        </section>
      )}

      {completed.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">다 읽은 책</h2>
          <ul className="grid gap-2" aria-label="다 읽은 책">
            {completed.map((book) => (
              <li key={book.id} className="flex flex-wrap items-center gap-2 text-sm">
                <Badge>완독</Badge>
                <Link href={`/book?book=${book.id}`} className="underline-offset-4 hover:underline">
                  {book.title}
                </Link>
                <span className="text-muted-foreground">{book.total_chapters}챕터</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}

function BookSummary({
  book,
  cover,
  passed,
  role,
  selected,
}: {
  book: FamilyBook
  cover: string | null
  passed: number[]
  role: Role
  selected: boolean
}) {
  const chapter = nextChapter(passed, book.total_chapters)
  return (
    <Card size="sm" aria-current={selected ? 'true' : undefined} className={selected ? 'ring-2 ring-primary' : undefined}>
      <CardContent className="flex gap-4">
        <BookCover src={cover} title={book.title} />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <CardTitle className="font-semibold tracking-normal">{book.title}</CardTitle>
          <CardDescription>{[book.author, book.publisher].filter(Boolean).join(' · ')}</CardDescription>
          <p className="text-sm" data-testid="book-progress">
            통과한 챕터 {passed.length} / {book.total_chapters}
          </p>
          <div className="mt-auto flex flex-wrap gap-2">
            {role === 'child' && chapter && (
              <Link href={`/write?book=${book.id}`} className={buttonVariants({ size: 'sm' })}>
                {chapter}챕터 소감 쓰기
              </Link>
            )}
            {!selected && (
              <Link href={`/book?book=${book.id}`} className={buttonVariants({ size: 'sm', variant: 'outline' })}>
                소감 보기
              </Link>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
