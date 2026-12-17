import { describe, expect, test, vi } from "vitest";

import { pickCover } from "@/lib/books/cover";

const doc = (title: string, authors: string[], thumbnail: string) => ({ title, authors, thumbnail });

describe("pickCover", () => {
  test("prefers the result whose author matches", () => {
    const docs = [
      doc("마당을 나온 암탉", ["다른 사람"], "https://search1.kakaocdn.net/thumb/a"),
      doc("마당을 나온 암탉", ["황선미"], "https://search1.kakaocdn.net/thumb/b"),
    ];
    expect(pickCover(docs, "황선미")).toBe("https://search1.kakaocdn.net/thumb/b");
  });

  test("matches translated author names loosely", () => {
    const docs = [doc("샬롯의 거미줄", ["E. B. 화이트", "가스 윌리엄즈"], "https://search1.kakaocdn.net/thumb/c")];
    expect(pickCover(docs, "E.B. 화이트")).toBe("https://search1.kakaocdn.net/thumb/c");
  });

  test("falls back to the first result with a thumbnail", () => {
    const docs = [doc("몽실 언니", ["권정생"], ""), doc("몽실 언니", ["권정생"], "https://search1.kakaocdn.net/thumb/d")];
    expect(pickCover(docs, "다른 저자")).toBe("https://search1.kakaocdn.net/thumb/d");
  });

  test("returns null without usable thumbnails or for non-https urls", () => {
    expect(pickCover([], "황선미")).toBeNull();
    expect(pickCover([doc("x", ["y"], "http://insecure.example/x.jpg")], "y")).toBeNull();
  });
});

describe("covers of chosen books", () => {
  test("keeps only Kakao thumbnail URLs sent back from the form", async () => {
    const { acceptCoverUrl } = await import("@/lib/books/cover");
    expect(acceptCoverUrl("https://search1.kakaocdn.net/thumb/R120x174/?fname=x")).toBe(
      "https://search1.kakaocdn.net/thumb/R120x174/?fname=x"
    );
    for (const v of [null, "", "http://search1.kakaocdn.net/x", "https://evil.example/x.png", "https://search1.kakaocdn.net.evil.example/x", "https://search1.kakaocdn.net/" + "a".repeat(1000)]) {
      expect(acceptCoverUrl(v)).toBeNull();
    }
  });

  test("uses the stored cover, then a sample cover, then nothing without a key", async () => {
    vi.stubEnv("KAKAO_REST_API_KEY", "");
    const { coverForBook } = await import("@/lib/books/cover");
    expect(await coverForBook({ cover_url: "https://search1.kakaocdn.net/a", title: "무엇이든", author: null })).toBe(
      "https://search1.kakaocdn.net/a"
    );
    expect(await coverForBook({ cover_url: null, title: "몽실 언니", author: "권정생" })).toMatch(/^https:\/\/search1\.kakaocdn\.net\//);
    expect(await coverForBook({ cover_url: null, title: "처음 보는 책", author: "누군가" })).toBeNull();
    vi.unstubAllEnvs();
  });
});
