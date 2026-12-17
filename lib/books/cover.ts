// Book cover thumbnails from the Kakao Book Search API. Server-only: it reads
// KAKAO_REST_API_KEY, which must never reach the browser.
// See docs/decisions/ai-provider.md.

type KakaoDoc = { title: string; authors: string[]; thumbnail: string };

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
