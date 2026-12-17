import Link from 'next/link'

import { WriteForm } from '@/app/write/write-form'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { loadReadingBook, requireFamily } from '@/lib/reading/context'
import { nextChapter } from '@/lib/reading/points'
import { loadReflections } from '@/lib/reading/reflections'

// The comprehension check searches the web and can take a while.
export const maxDuration = 120

export default async function WritePage() {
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

  const { reading, books } = await loadReadingBook(ctx)
  if (!reading) {
    const finished = books.some((b) => b.status === 'completed')
    return (
      <Shell
        title="소감 쓰기"
        description={finished ? '책을 다 읽었어요! 부모님이 다음 책을 고르면 다시 쓸 수 있어요.' : '부모님이 아직 책을 고르지 않았어요.'}
      >
        <WriteForm chapter={null} />
      </Shell>
    )
  }

  const rows = await loadReflections(ctx, reading.id)
  const chapter = nextChapter(
    rows.filter((r) => r.result === 'pass').map((r) => r.chapter),
    reading.total_chapters
  )

  return (
    <Shell
      title={reading.title}
      description={`${[reading.author, reading.publisher].filter(Boolean).join(' · ')} · 전체 ${reading.total_chapters}챕터`}
    >
      <WriteForm chapter={chapter} />
      <Link href="/book" className="text-sm underline underline-offset-4">
        지금까지 쓴 소감 보기
      </Link>
    </Shell>
  )
}

function Shell({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col p-6 md:p-10">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl font-semibold tracking-normal">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">{children}</CardContent>
      </Card>
    </main>
  )
}
