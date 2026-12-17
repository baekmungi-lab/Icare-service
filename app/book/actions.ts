'use server'

import { refresh } from 'next/cache'

import { recommendBooks } from '@/lib/ai/reading-ai'
import { acceptCoverUrl, findCover } from '@/lib/books/cover'
import type { AiMode, BookCandidate } from '@/lib/ai/types'
import { getReadingContext } from '@/lib/reading/context'
import { friendlyError } from '@/lib/reading/errors'
import { parseTotalChapters } from '@/lib/reading/validation'

export type RecommendState = { books: BookCandidate[]; mode: AiMode | null; error: string | null }

async function requireParent() {
  const ctx = await getReadingContext('/book')
  if (ctx.role !== 'parent' || !ctx.familyId) return null
  return ctx as typeof ctx & { familyId: string }
}

export async function getRecommendations(): Promise<RecommendState> {
  const ctx = await requireParent()
  if (!ctx) return { books: [], mode: null, error: friendlyError('parent_only') }
  try {
    const { books, mode } = await recommendBooks()
    // Covers are a nice-to-have: a failed lookup just leaves the placeholder.
    const withCovers = await Promise.all(
      books.map(async (b) => ({ ...b, coverUrl: b.coverUrl ?? (await findCover(b.title, b.author)) }))
    )
    return { books: withCovers, mode, error: null }
  } catch (e) {
    console.error('recommendBooks failed', e)
    return { books: [], mode: null, error: '추천 도서를 가져오지 못했어요. 잠시 뒤 다시 받아 주세요.' }
  }
}

export type ChooseState = { error: string | null }

export async function chooseBook(_prev: ChooseState, formData: FormData): Promise<ChooseState> {
  const ctx = await requireParent()
  if (!ctx) return { error: friendlyError('parent_only') }

  const field = (name: string, max: number) => {
    const v = formData.get(name)
    return typeof v === 'string' ? v.trim().slice(0, max) : ''
  }
  const title = field('title', 300)
  if (!title) return { error: '책 제목이 없어요.' }
  const totalRaw = formData.get('total_chapters')
  const total = parseTotalChapters(typeof totalRaw === 'string' ? totalRaw : '')
  if (total === null) return { error: '총 챕터 수를 1부터 200 사이의 숫자로 입력해 주세요.' }

  const { error } = await ctx.supabase.from('books').insert({
    family_id: ctx.familyId,
    title,
    author: field('author', 200) || null,
    publisher: field('publisher', 200) || null,
    reason: field('reason', 500) || null,
    total_chapters: total,
    chosen_by: ctx.userId,
    // A missing or foreign cover URL just leaves the placeholder.
    cover_url: acceptCoverUrl(formData.get('cover_url')),
  })
  if (error) {
    // books_one_reading_title_per_family: this title is already being read.
    if (error.code === '23505') return { error: friendlyError('already_reading') }
    return { error: friendlyError(error.message) }
  }
  refresh()
  return { error: null }
}
