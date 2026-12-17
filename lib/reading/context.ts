import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type Role = "parent" | "child";

export type ReadingContext = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string;
  role: Role | null;
  familyId: string | null;
  displayName: string | null;
  email: string | null;
};

/** Server-verified caller plus their role and family. Redirects when signed out. */
export async function getReadingContext(nextPath: string): Promise<ReadingContext> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect(`/auth/login?next=${encodeURIComponent(nextPath)}`);

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role, family_id, display_name, email")
    .eq("id", userId)
    .single();
  if (error) throw new Error(`Could not load profile: ${error.message}`);

  return {
    supabase,
    userId,
    role: (profile.role as Role | null) ?? null,
    familyId: profile.family_id ?? null,
    displayName: profile.display_name ?? null,
    email: profile.email ?? null,
  };
}

/** Like getReadingContext, but sends people without a role or family to /family. */
export async function requireFamily(nextPath: string) {
  const ctx = await getReadingContext(nextPath);
  if (!ctx.role || !ctx.familyId) redirect("/family");
  return ctx as ReadingContext & { role: Role; familyId: string };
}

export function displayLabel(p: { display_name: string | null; email: string | null; role: string | null }) {
  const name = p.display_name || p.email?.split("@")[0] || "이름 없음";
  return `${name} (${p.role === "parent" ? "부모" : p.role === "child" ? "아이" : "역할 없음"})`;
}

export async function loadReadingBook(ctx: ReadingContext & { familyId: string }) {
  const { data, error } = await ctx.supabase
    .from("books")
    .select("id, title, author, publisher, reason, total_chapters, status, created_at, completed_at")
    .eq("family_id", ctx.familyId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Could not load books: ${error.message}`);
  const books = data ?? [];
  return { reading: books.find((b) => b.status === "reading") ?? null, books };
}
