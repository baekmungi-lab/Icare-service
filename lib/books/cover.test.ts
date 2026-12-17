import { describe, expect, test } from "vitest";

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
