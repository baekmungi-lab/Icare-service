import Anthropic from "@anthropic-ai/sdk";

import { sampleCheck, SAMPLE_BOOKS } from "@/lib/ai/sample";
import type { AiMode, BookCandidate, ComprehensionCheck } from "@/lib/ai/types";

// Server-only module: it reads ANTHROPIC_API_KEY, which must never reach the
// browser. Import it only from Server Actions or Server Components.

const MODEL = "claude-opus-5-5";
const MAX_PAUSE_CONTINUATIONS = 3;

/**
 * Sample answers stand in for Claude only during local development. A
 * production deploy without a key must not award points by guesswork.
 */
export function aiMode(): AiMode | "unavailable" {
  if (process.env.ANTHROPIC_API_KEY) return "claude";
  return process.env.NODE_ENV === "production" ? "unavailable" : "sample";
}

function requireClaude() {
  if (aiMode() === "unavailable") throw new Error("ai_key_missing");
}

type Beta = Anthropic.Beta.Messages.BetaMessageParam;

/**
 * One request with server-side web search. Handles `pause_turn` (the server
 * search loop hit its limit) and refusals, then returns the final text.
 */
async function askWithWebSearch(system: string, prompt: string): Promise<string> {
  const client = new Anthropic();
  const messages: Beta[] = [{ role: "user", content: prompt }];

  for (let attempt = 0; attempt <= MAX_PAUSE_CONTINUATIONS; attempt++) {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 8000,
      system,
      output_config: { effort: "medium" },
      // Re-run on a fallback model if the request is declined by a classifier.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 5 }],
      messages,
    });

    if (response.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: response.content });
      continue;
    }
    if (response.stop_reason === "refusal") {
      throw new Error("ai_refused");
    }
    if (response.stop_reason === "max_tokens") {
      throw new Error("ai_truncated");
    }
    const text = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("");
    return text;
  }
  throw new Error("ai_paused_too_long");
}

/** Pulls the last JSON object out of a reply that may carry prose around it. */
function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/g);
  const candidate = fenced ? fenced[fenced.length - 1].replace(/```(?:json)?|```/g, "") : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("ai_bad_json");
  return JSON.parse(candidate.slice(start, end + 1));
}

const str = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

export async function recommendBooks(): Promise<{ books: BookCandidate[]; mode: AiMode }> {
  if (aiMode() === "sample") return { books: SAMPLE_BOOKS, mode: "sample" };
  requireClaude();

  const system =
    "너는 한국 초등학생 부모를 돕는 도서 추천 도우미다. 반드시 웹 검색으로 확인한 실제 책만 추천한다.";
  const prompt = `웹 검색으로 한국에서 초등 5~6학년에게 추천되는 책(교육청·도서관·출판사 추천 목록 등)과 최근 1~2년 사이 이 나이대에서 인기 있는 신간을 찾아, 서로 다른 책 5권을 골라 줘.
각 책마다 제목, 저자, 출판사, 부모에게 보여 줄 추천 이유 한 문장(60자 이내)을 적어.
마지막에 아래 형식의 JSON만 출력해.
{"books":[{"title":"","author":"","publisher":"","reason":""}]}`;

  const parsed = extractJson(await askWithWebSearch(system, prompt)) as { books?: unknown };
  const books = (Array.isArray(parsed.books) ? parsed.books : [])
    .map((b: Record<string, unknown>) => ({
      title: str(b?.title, 300),
      author: str(b?.author, 200),
      publisher: str(b?.publisher, 200),
      reason: str(b?.reason, 500),
    }))
    .filter((b) => b.title)
    .slice(0, 5);
  if (books.length === 0) throw new Error("ai_no_books");
  return { books, mode: "claude" };
}

export async function checkReflection(input: {
  title: string;
  author: string | null;
  chapter: number;
  totalChapters: number;
  body: string;
}): Promise<ComprehensionCheck & { mode: AiMode }> {
  if (aiMode() === "sample") return { ...sampleCheck(input.body), mode: "sample" };
  requireClaude();

  const system = `너는 초등 5학년 아이의 독서 소감을 읽고, 아이가 그 챕터를 대략 이해했는지 점검하는 도우미다.
정답 채점이 아니라 대략적인 이해 점검이다. 맞춤법이나 문장 실력은 판정에 쓰지 않는다.
- pass: 챕터의 등장인물, 사건, 흐름 중 적어도 하나를 책 내용과 어긋나지 않게 자기 말로 설명했다.
- retry: 내용이 거의 없거나, 책과 맞지 않거나, 제목·표지만 보고 쓸 수 있는 수준이다.
웹에서 챕터별 내용을 찾지 못하면 책 전체 줄거리와 비교해 그럴듯한지만 본다.
feedback은 아이에게 보여 준다. 다정한 반말 대신 존댓말 해요체로, 실패라는 말 없이 2문장 이내로 쓴다. retry일 때는 무엇을 더 써 보면 좋을지 알려 주되 책 내용을 미리 알려 주지 않는다.
summary는 부모에게 보여 준다. 아이가 무엇을 이해한 것으로 보이는지 3문장 이내로 쓴다.`;
  const prompt = `책: ${input.title}${input.author ? ` (${input.author})` : ""}
챕터: ${input.chapter} / ${input.totalChapters}
아이의 소감:
"""
${input.body}
"""
웹 검색으로 이 책의 줄거리와 해당 챕터 내용을 확인한 뒤 판정해.
마지막에 아래 형식의 JSON만 출력해.
{"result":"pass 또는 retry","feedback":"","summary":""}`;

  const parsed = extractJson(await askWithWebSearch(system, prompt)) as Record<string, unknown>;
  const result = parsed.result === "pass" ? "pass" : parsed.result === "retry" ? "retry" : null;
  if (!result) throw new Error("ai_bad_result");
  return {
    result,
    feedback: str(parsed.feedback, 1000),
    summary: str(parsed.summary, 2000),
    mode: "claude",
  };
}
