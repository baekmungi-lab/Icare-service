import { expect, test, vi } from "vitest";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

import { pickBook } from "@/lib/reading/context";

const a = { id: "a" };
const b = { id: "b" };

test("picks the requested book when it is in the list", () => {
  expect(pickBook([a, b], "b", a)).toBe(b);
});

test("falls back for a missing, unknown, or repeated ?book= value", () => {
  expect(pickBook([a, b], undefined, a)).toBe(a);
  expect(pickBook([a, b], "other-family-book", null)).toBeNull();
  expect(pickBook([a, b], ["a", "b"], b)).toBe(b);
});
