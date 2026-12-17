import type { ReadingContext } from '@/lib/reading/context'

export type ReflectionRow = {
  id: string
  book_id: string
  chapter: number
  body: string
  result: 'pass' | 'retry'
  feedback: string | null
  summary: string | null
  created_at: string
}

export async function loadReflections(ctx: ReadingContext, bookId: string) {
  const { data, error } = await ctx.supabase
    .from('reflections')
    .select('id, book_id, chapter, body, result, feedback, summary, created_at')
    .eq('book_id', bookId)
    .order('chapter')
    .order('created_at')
  if (error) throw new Error(`Could not load reflections: ${error.message}`)
  return (data ?? []) as ReflectionRow[]
}

/** Groups attempts by chapter, oldest attempt first. */
export function groupByChapter(rows: ReflectionRow[]) {
  const map = new Map<number, ReflectionRow[]>()
  for (const r of rows) map.set(r.chapter, [...(map.get(r.chapter) ?? []), r])
  return [...map.entries()].sort((a, b) => a[0] - b[0])
}
