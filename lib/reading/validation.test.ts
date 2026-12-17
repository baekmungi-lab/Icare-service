import { describe, expect, test } from "vitest";

import {
  parseTotalChapters,
  validateReflectionBody,
} from "@/lib/reading/validation";

describe("validateReflectionBody", () => {
  test("rejects empty and short text, ignoring whitespace", () => {
    expect(validateReflectionBody("   ")).not.toBeNull();
    expect(validateReflectionBody("짧은 글 입니다")).not.toBeNull();
    expect(validateReflectionBody("가".repeat(19) + "   ")).not.toBeNull();
  });
  test("accepts 20 or more non-space characters", () => {
    expect(validateReflectionBody("가 ".repeat(20))).toBeNull();
  });
  test("rejects text over 5000 characters", () => {
    expect(validateReflectionBody("가".repeat(5001))).not.toBeNull();
  });
});

describe("parseTotalChapters", () => {
  test("accepts whole numbers from 1 to 200", () => {
    expect(parseTotalChapters("12")).toBe(12);
    expect(parseTotalChapters(" 1 ")).toBe(1);
  });
  test("rejects empty, zero, negative, fractional and huge values", () => {
    for (const v of ["", "0", "-3", "2.5", "abc", "201"]) {
      expect(parseTotalChapters(v)).toBeNull();
    }
  });
});
