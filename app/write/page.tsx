import Link from 'next/link'

import { WriteForm } from '@/app/write/write-form'
import { BookCover } from '@/components/book-cover'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { coverForBook } from '@/lib/books/cover'
import { loadBooks, loadPassedChapters, pickBook, requireFamily } from '@/lib/reading/context'
import { nextChapter } from '@/lib/reading/points'

// The comprehension check searches the web and can take a while.
export const maxDuration = 120

export default async function WritePage({ searchParams }: { searchParams: Promise<{ book?: string | string[] }> }) {
  const ctx = await requireFamily('/write')

  if (ctx.role !== 'child') {
    return (
      <Shell title="소감 쓰기" description="소감은 아이 계정에서 써요. 부모는 '책' 화면에서 아이의 글을 읽을 수 있어요.">
        <Link href="/book" className={buttonVariants({ className: 'self-start' })}>
          책 화면으로
        </Link>
      </Shell>
    )
  }

  const [{ book: requested }, { reading, completed }, passedByBook] = await Promise.all([
    searchParams,
    loadBooks(ctx),
    loadPassedChapters(ctx),
  ])

  if (reading.length === 0) {
    return (
      <Shell
        title="소감 쓰기"
        description={
          completed.length > 0
            ? '책을 다 읽었어요! 부모님이 다음 책을 고르면 다시 쓸 수 있어요.'
            : '부모님이 아직 책을 고르지 않았어요.'
        }
      >
        <WriteForm bookId={null} chapter={null} />
      </Shell>
    )
  }

  // With one book there is nothing to choose; with several, the child picks.
  const book = pickBook(reading, requested, reading.length === 1 ? reading[0] : null)
  if (!book) {
    const covers = await Promise.all(reading.map(coverForBook))
    return (
      <Shell title="소감 쓰기" description="어떤 책의 소감을 쓸까요?">
        <ul className="grid gap-2" aria-label="소감을 쓸 책">
          {reading.map((b, i) => {
            const chapter = nextChapter(passedByBook[b.id] ?? [], b.total_chapters)
            return (
              <li key={b.id}>
                <Link
                  href={`/write?book=${b.id}`}
                  className="flex items-center gap-3 rounded-2xl border p-3 transition-colors hover:bg-muted"
                >
                  <BookCover src={covers[i]} title={b.title} className="w-12" />
                  <span className="min-w-0 flex-1 truncate font-medium">{b.title}</span>
                  <span className="shrink-0 text-sm text-muted-foreground">{chapter}챕터 쓸 차례</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </Shell>
    )
  }

  const chapter = nextChapter(passedByBook[book.id] ?? [], book.total_chapters)
  const cover = await coverForBook(book)

  return (
    <Shell
      cover={<BookCover src={cover} title={book.title} className="w-16" />}
      title={book.title}
      description={[book.author, book.publisher, `전체 ${book.total_chapters}챕터`].filter(Boolean).join(' · ')}
    >
      <WriteForm key={book.id} bookId={book.id} chapter={chapter} />
      <div className="flex flex-wrap gap-4 text-sm">
        <Link href={`/book?book=${book.id}`} className="underline underline-offset-4">
          지금까지 쓴 소감 보기
        </Link>
        {reading.length > 1 && (
          <Link href="/write" className="underline underline-offset-4">
            다른 책 고르기
          </Link>
        )}
      </div>
    </Shell>
  )
}

function Shell({
  cover,
  title,
  description,
  children,
}: {
  cover?: React.ReactNode
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col p-6 md:p-10">
      <Card>
        <CardHeader className="flex items-center gap-4">
          {cover}
          <div className="grid min-w-0 gap-1">
            <CardTitle className="text-xl font-semibold tracking-normal">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">{children}</CardContent>
      </Card>
    </main>
  )
}
