import { describe, expect, test } from "vitest";

import {
  CHAPTER_POINTS,
  COMPLETION_POINTS,
  computeMonthlyTally,
  nextChapter,
  seoulMonthRange,
  totalPoints,
} from "@/lib/reading/points";

describe("seoulMonthRange", () => {
  test("uses the Korean calendar month, not UTC", () => {
    // 2026-11-30 16:30 UTC is already 2026-12-01 01:30 in Seoul.
    const range = seoulMonthRange(new Date("2026-11-30T16:30:00Z"));
    expect(range.start.toISOString()).toBe("2026-11-30T15:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-12-31T15:00:00.000Z");
    expect(range.label).toBe("2026년 12월");
  });
});

describe("nextChapter", () => {
  test("is one past the last passed chapter", () => {
    expect(nextChapter([1, 2], 5)).toBe(3);
    expect(nextChapter([], 5)).toBe(1);
  });
  test("is null once every chapter is passed", () => {
    expect(nextChapter([1, 2, 3], 3)).toBeNull();
  });
});

describe("points", () => {
  test("chapter 10 and completion 50", () => {
    expect(CHAPTER_POINTS).toBe(10);
    expect(COMPLETION_POINTS).toBe(50);
    expect(totalPoints({ passedChapters: 3, completedBooks: 1 })).toBe(80);
  });
});

describe("computeMonthlyTally", () => {
  const now = new Date("2026-12-17T03:00:00Z");
  const books = [
    { id: "a", title: "책 A", status: "completed", completed_at: "2026-12-10T01:00:00Z" },
    { id: "b", title: "책 B", status: "reading", completed_at: null },
    { id: "old", title: "지난 책", status: "completed", completed_at: "2026-11-20T01:00:00Z" },
  ];
  const reflections = [
    // last month: counts only toward the running total
    { book_id: "old", result: "pass", created_at: "2026-11-15T01:00:00Z" },
    { book_id: "old", result: "pass", created_at: "2026-11-20T01:00:00Z" },
    // 00:30 on Dec 1 in Seoul is still Nov 30 in UTC
    { book_id: "a", result: "pass", created_at: "2026-11-30T15:30:00Z" },
    { book_id: "a", result: "retry", created_at: "2026-12-09T01:00:00Z" },
    { book_id: "a", result: "pass", created_at: "2026-12-10T01:00:00Z" },
    { book_id: "b", result: "retry", created_at: "2026-12-16T01:00:00Z" },
  ];

  test("counts this month's numbers and keeps earlier ones in the total", () => {
    const tally = computeMonthlyTally({ books, reflections, now });
    expect(tally.completedBooks).toBe(1);
    expect(tally.passedChapters).toBe(2);
    expect(tally.monthPoints).toBe(2 * 10 + 50);
    expect(tally.totalPoints).toBe(4 * 10 + 2 * 50);
  });

  test("lists every book reflected on this month, even with no pass", () => {
    const tally = computeMonthlyTally({ books, reflections, now });
    expect(tally.perBook).toEqual([
      { bookId: "a", title: "책 A", passedChapters: 2, points: 70, completed: true },
      { bookId: "b", title: "책 B", passedChapters: 0, points: 0, completed: false },
    ]);
  });
});
