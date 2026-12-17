import { afterEach, expect, test, vi } from "vitest";

import { aiMode } from "@/lib/ai/reading-ai";

afterEach(() => vi.unstubAllEnvs());

test("uses Claude whenever a key is set", () => {
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  vi.stubEnv("NODE_ENV", "production");
  expect(aiMode()).toBe("claude");
});

test("falls back to sample answers without a key, in production too", () => {
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  for (const env of ["development", "production"]) {
    vi.stubEnv("NODE_ENV", env);
    expect(aiMode()).toBe("sample");
  }
});
