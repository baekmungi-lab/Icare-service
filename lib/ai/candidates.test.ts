import { describe, expect, test } from "vitest";

import { parseCandidates, parseChapterCount } from "@/lib/ai/candidates";

describe("chapter count from Claude", () => {
  test("keeps whole numbers from 1 to 200, as number or string", () => {
    expect(parseChapterCount(12)).toBe(12);
    expect(parseChapterCount("8")).toBe(8);
    expect(parseChapterCount(200)).toBe(200);
  });
  test("drops missing, fractional, out-of-range, or worded values", () => {
    for (const v of [null, undefined, 0, -3, 201, 7.5, "약 10", "", "null"]) {
      expect(parseChapterCount(v)).toBeNull();
    }
  });
  test("candidates carry the parsed count and skip untitled entries", () => {
    const books = parseCandidates({
      books: [
        { title: "가", author: "a", publisher: "p", reason: "r", chapters: 10 },
        { title: "나", author: "b", publisher: "p", reason: "r", chapters: null },
        { title: "", author: "c", publisher: "p", reason: "r", chapters: 3 },
      ],
    });
    expect(books.map((b) => [b.title, b.chapterCount])).toEqual([
      ["가", 10],
      ["나", null],
    ]);
  });
  test("a reply without a books array gives no candidates", () => {
    expect(parseCandidates({})).toEqual([]);
    expect(parseCandidates(null)).toEqual([]);
  });
});
