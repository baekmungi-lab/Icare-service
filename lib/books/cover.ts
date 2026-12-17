// Book cover thumbnails from the Kakao Book Search API. Server-only: it reads
// KAKAO_REST_API_KEY, which must never reach the browser.
// See docs/decisions/ai-provider.md.

import { SAMPLE_BOOKS } from "@/lib/ai/sample";

type KakaoDoc = { title: string; authors: string[]; thumbnail: string };

const KAKAO_THUMBNAIL_HOST = "https://search1.kakaocdn.net/";

/** A cover URL sent back from the browser, kept only when it is a Kakao thumbnail. */
export function acceptCoverUrl(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const url = v.trim();
  return url.length <= 1000 && url.startsWith(KAKAO_THUMBNAIL_HOST) ? url : null;
}

/**
 * Cover for a chosen book. Books chosen before covers were stored have none,
 * so try the fixed sample covers and then a Kakao lookup for those.
 */
export async function coverForBook(book: { cover_url: string | null; title: string; author: string | null }) {
  if (book.cover_url) return book.cover_url;
  const sample = SAMPLE_BOOKS.find((s) => s.title === book.title && s.author === book.author);
  return sample?.coverUrl ?? (await findCover(book.title, book.author));
}

const normalize = (s: string) => s.replace(/[\s.·]/g, "").toLowerCase();

/** Picks the thumbnail of the result whose author matches, else the first one. */
export function pickCover(docs: KakaoDoc[], author: string | null): string | null {
  const usable = docs.filter((d) => d.thumbnail?.startsWith("https://"));
  if (usable.length === 0) return null;
  if (author) {
    const wanted = normalize(author);
    const match = usable.find((d) =>
      d.authors.some((a) => {
        const name = normalize(a);
        return name && (name.includes(wanted) || wanted.includes(name));
      })
    );
    if (match) return match.thumbnail;
  }
  return usable[0].thumbnail;
}

/** Cover thumbnail URL for a book, or null when unavailable or unconfigured. */
export async function findCover(title: string, author: string | null): Promise<string | null> {
  const key = process.env.KAKAO_REST_API_KEY;
  if (!key || !title) return null;
  const url = new URL("https://dapi.kakao.com/v3/search/book");
  url.searchParams.set("query", title);
  url.searchParams.set("target", "title");
  url.searchParams.set("size", "10");
  try {
    const res = await fetch(url, {
      headers: { Authorization: `KakaoAK ${key}` },
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("Kakao book search failed", res.status);
      return null;
    }
    const body = (await res.json()) as { documents?: KakaoDoc[] };
    return pickCover(body.documents ?? [], author);
  } catch (e) {
    console.error("Kakao book search failed", e);
    return null;
  }
}
