export const CHAPTER_POINTS = 10;
export const COMPLETION_POINTS = 50;

const SEOUL_OFFSET_MS = 9 * 60 * 60 * 1000; // Korea has no daylight saving time

/** The calendar month containing `now` in Korea, as UTC instants [start, end). */
export function seoulMonthRange(now: Date) {
  const seoul = new Date(now.getTime() + SEOUL_OFFSET_MS);
  const year = seoul.getUTCFullYear();
  const month = seoul.getUTCMonth();
  const start = new Date(Date.UTC(year, month, 1) - SEOUL_OFFSET_MS);
  const end = new Date(Date.UTC(year, month + 1, 1) - SEOUL_OFFSET_MS);
  return { start, end, label: `${year}년 ${month + 1}월` };
}

/** The chapter to write next, or null when every chapter has been passed. */
export function nextChapter(passedChapters: number[], totalChapters: number) {
  const last = passedChapters.length ? Math.max(...passedChapters) : 0;
  return last >= totalChapters ? null : last + 1;
}

export function totalPoints(counts: { passedChapters: number; completedBooks: number }) {
  return counts.passedChapters * CHAPTER_POINTS + counts.completedBooks * COMPLETION_POINTS;
}

type TallyBook = { id: string; title: string; status: string; completed_at: string | null };
type TallyReflection = { book_id: string; result: string; created_at: string };

export type MonthlyTally = {
  completedBooks: number;
  passedChapters: number;
  monthPoints: number;
  totalPoints: number;
  perBook: { bookId: string; title: string; passedChapters: number; points: number; completed: boolean }[];
};

export function computeMonthlyTally(input: {
  books: TallyBook[];
  reflections: TallyReflection[];
  now: Date;
}): MonthlyTally {
  const { start, end } = seoulMonthRange(input.now);
  const inMonth = (iso: string | null) => {
    if (!iso) return false;
    const t = new Date(iso).getTime();
    return t >= start.getTime() && t < end.getTime();
  };

  const passes = input.reflections.filter((r) => r.result === "pass");
  const completed = input.books.filter((b) => b.status === "completed");
  const monthPasses = passes.filter((r) => inMonth(r.created_at));
  const monthCompleted = completed.filter((b) => inMonth(b.completed_at));

  const bookOrder: string[] = [];
  for (const r of input.reflections) {
    if (inMonth(r.created_at) && !bookOrder.includes(r.book_id)) bookOrder.push(r.book_id);
  }
  const perBook = bookOrder.flatMap((bookId) => {
    const book = input.books.find((b) => b.id === bookId);
    if (!book) return [];
    const passed = monthPasses.filter((r) => r.book_id === bookId).length;
    const completedThisMonth = book.status === "completed" && inMonth(book.completed_at);
    return [
      {
        bookId,
        title: book.title,
        passedChapters: passed,
        points: totalPoints({ passedChapters: passed, completedBooks: completedThisMonth ? 1 : 0 }),
        completed: book.status === "completed",
      },
    ];
  });

  return {
    completedBooks: monthCompleted.length,
    passedChapters: monthPasses.length,
    monthPoints: totalPoints({ passedChapters: monthPasses.length, completedBooks: monthCompleted.length }),
    totalPoints: totalPoints({ passedChapters: passes.length, completedBooks: completed.length }),
    perBook,
  };
}
