import { afterEach, expect, test, vi } from "vitest";

import { aiMode } from "@/lib/ai/reading-ai";

afterEach(() => vi.unstubAllEnvs());

test("uses Claude whenever a key is set", () => {
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  vi.stubEnv("NODE_ENV", "production");
  expect(aiMode()).toBe("claude");
});

test("falls back to sample answers only outside production", () => {
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  vi.stubEnv("NODE_ENV", "development");
  expect(aiMode()).toBe("sample");
});

test("refuses to run without a key in production", () => {
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  vi.stubEnv("NODE_ENV", "production");
  expect(aiMode()).toBe("unavailable");
});
