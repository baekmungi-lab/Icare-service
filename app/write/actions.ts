'use server'

import { refresh } from 'next/cache'

import { checkReflection } from '@/lib/ai/reading-ai'
import type { AiMode } from '@/lib/ai/types'
import { getReadingContext, loadBooks } from '@/lib/reading/context'
import { friendlyError } from '@/lib/reading/errors'
import { CHAPTER_POINTS, COMPLETION_POINTS, nextChapter } from '@/lib/reading/points'
import { validateReflectionBody } from '@/lib/reading/validation'

export type WriteState = {
  error: string | null
  /** Text to keep in the box (after an error or a retry). */
  body: string
  outcome: null | {
    chapter: number
    result: 'pass' | 'retry'
    feedback: string
    points: number
    completed: boolean
    mode: AiMode
  }
}

export async function submitReflection(_prev: WriteState, formData: FormData): Promise<WriteState> {
  const raw = formData.get('body')
  const body = typeof raw === 'string' ? raw : ''
  const keep = (error: string): WriteState => ({ error, body, outcome: null })

  const ctx = await getReadingContext('/write')
  if (ctx.role !== 'child' || !ctx.familyId) return keep('아이 계정만 소감을 쓸 수 있어요.')

  const invalid = validateReflectionBody(body)
  if (invalid) return keep(invalid)

  // The child picks the book; it must be one of this family's books still being read.
  const bookId = formData.get('book_id')
  const { reading: readingBooks, completed: finishedBooks } = await loadBooks(ctx as typeof ctx & { familyId: string })
  const reading = readingBooks.find((b) => b.id === bookId)
  if (!reading) {
    return keep(friendlyError(finishedBooks.some((b) => b.id === bookId) ? 'book_not_reading' : 'book_not_found'))
  }

  const { data: passes, error: passError } = await ctx.supabase
    .from('reflections')
    .select('chapter')
    .eq('book_id', reading.id)
    .eq('result', 'pass')
  if (passError) return keep(friendlyError(passError.message))
  const chapter = nextChapter((passes ?? []).map((p) => p.chapter), reading.total_chapters)
  if (chapter === null) return keep(friendlyError('book_not_reading'))

  const submittedChapter = Number(formData.get('chapter'))
  if (submittedChapter !== chapter) return keep(friendlyError('wrong_chapter'))

  let check
  try {
    check = await checkReflection({
      title: reading.title,
      author: reading.author,
      chapter,
      totalChapters: reading.total_chapters,
      body: body.trim(),
    })
  } catch (e) {
    console.error('checkReflection failed', e)
    return keep('이해 점검을 하지 못했어요. 쓴 글은 그대로 있으니 잠시 뒤 다시 제출해 주세요.')
  }

  const { error } = await ctx.supabase.from('reflections').insert({
    book_id: reading.id,
    family_id: ctx.familyId,
    author_id: ctx.userId,
    chapter,
    body: body.trim(),
    result: check.result,
    feedback: check.feedback || null,
    summary: check.summary || null,
  })
  if (error) {
    // reflections_one_pass_per_chapter: this chapter was passed meanwhile.
    if (error.code === '23505') return keep(friendlyError('already_passed'))
    return keep(friendlyError(error.message))
  }

  const passed = check.result === 'pass'
  const completed = passed && chapter === reading.total_chapters
  refresh()
  return {
    error: null,
    body: passed ? '' : body,
    outcome: {
      chapter,
      result: check.result,
      feedback: check.feedback,
      points: passed ? CHAPTER_POINTS + (completed ? COMPLETION_POINTS : 0) : 0,
      completed,
      mode: check.mode,
    },
  }
}
