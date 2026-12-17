import { describe, expect, test } from "vitest";

import { sampleCheck, SAMPLE_BOOKS } from "@/lib/ai/sample";

describe("sample mode", () => {
  test("offers five candidates with every field filled", () => {
    expect(SAMPLE_BOOKS).toHaveLength(5);
    for (const b of SAMPLE_BOOKS) {
      expect(b.title && b.author && b.publisher && b.reason).toBeTruthy();
      expect(b.coverUrl).toMatch(/^https:\/\//);
    }
  });
  test("asks for a retry on a thin reflection and passes a fuller one", () => {
    expect(sampleCheck("주인공이 집을 나갔다. 재미있었다.").result).toBe("retry");
    const full =
      "잎싹은 양계장을 나와 마당과 저수지를 떠돌며 알을 품는다. 족제비를 피해 다니면서도 초록머리를 끝까지 지켜 내는 모습이 대단하다고 느꼈다. 나도 하고 싶은 일을 포기하지 않겠다.";
    const check = sampleCheck(full);
    expect(check.result).toBe("pass");
    expect(check.summary.length).toBeGreaterThan(0);
  });
});
