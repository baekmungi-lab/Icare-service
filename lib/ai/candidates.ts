import type { BookCandidate } from "@/lib/ai/types";
import { parseTotalChapters } from "@/lib/reading/validation";

const str = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

/** A chapter count Claude reported, kept only when it is a whole number from 1 to 200. */
export function parseChapterCount(v: unknown): number | null {
  if (typeof v === "number") return Number.isInteger(v) ? parseTotalChapters(String(v)) : null;
  if (typeof v === "string") return parseTotalChapters(v);
  return null;
}

/** Turns Claude's `{"books":[...]}` reply into at most five usable candidates. */
export function parseCandidates(parsed: unknown): BookCandidate[] {
  const raw = (parsed as { books?: unknown } | null)?.books;
  return (Array.isArray(raw) ? raw : [])
    .map((b: Record<string, unknown>) => ({
      title: str(b?.title, 300),
      author: str(b?.author, 200),
      publisher: str(b?.publisher, 200),
      reason: str(b?.reason, 500),
      chapterCount: parseChapterCount(b?.chapters),
    }))
    .filter((b) => b.title)
    .slice(0, 5);
}
