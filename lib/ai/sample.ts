import type { BookCandidate, ComprehensionCheck } from "@/lib/ai/types";

// Fixed list used only when no ANTHROPIC_API_KEY is configured, so the
// reading loop can be tried end to end before the key is added. Chapter
// counts here are illustrative (one is null to show the not-found state).
// Cover URLs are fixed Kakao thumbnails so covers show even without
// KAKAO_REST_API_KEY.
export const SAMPLE_BOOKS: BookCandidate[] = [
  { title: "마당을 나온 암탉", author: "황선미", publisher: "사계절", reason: "꿈을 포기하지 않는 잎싹의 이야기로 고학년 필독서로 자주 꼽혀요.", chapterCount: 10, coverUrl: "https://search1.kakaocdn.net/thumb/R120x174.q85/?fname=http%3A%2F%2Ft1.daumcdn.net%2Flbook%2Fimage%2F992873%3Ftimestamp%3D20260421110857" },
  { title: "샬롯의 거미줄", author: "E. B. 화이트", publisher: "시공주니어", reason: "우정과 생명의 소중함을 따뜻하게 그린 세계 명작이에요.", chapterCount: 22, coverUrl: "https://search1.kakaocdn.net/thumb/R120x174.q85/?fname=http%3A%2F%2Ft1.daumcdn.net%2Flbook%2Fimage%2F3938431%3Ftimestamp%3D20260510113333" },
  { title: "몽실 언니", author: "권정생", publisher: "창비", reason: "전쟁 시기를 꿋꿋하게 살아가는 아이의 모습을 통해 역사를 느낄 수 있어요.", chapterCount: 12, coverUrl: "https://search1.kakaocdn.net/thumb/R120x174.q85/?fname=http%3A%2F%2Ft1.daumcdn.net%2Flbook%2Fimage%2F532433%3Ftimestamp%3D20260123110903" },
  { title: "갈매기에게 나는 법을 가르쳐 준 고양이", author: "루이스 세풀베다", publisher: "바다출판사", reason: "약속과 배려를 다룬 짧고 재미있는 이야기예요.", chapterCount: null, coverUrl: "https://search1.kakaocdn.net/thumb/R120x174.q85/?fname=http%3A%2F%2Ft1.daumcdn.net%2Flbook%2Fimage%2F5879253%3Ftimestamp%3D20261018120402" },
  { title: "나쁜 어린이 표", author: "황선미", publisher: "이마주", reason: "학교생활 속 공정함을 생각하게 하는 초등학생 이야기예요.", chapterCount: 8, coverUrl: "https://search1.kakaocdn.net/thumb/R120x174.q85/?fname=http%3A%2F%2Ft1.daumcdn.net%2Flbook%2Fimage%2F6551176%3Ftimestamp%3D20260516121619" },
];

const PASS_THRESHOLD = 60; // non-space characters

export function sampleCheck(body: string): ComprehensionCheck {
  const visible = body.replace(/\s/g, "");
  const summary = body.trim().slice(0, 120) + (body.trim().length > 120 ? "…" : "");
  if (visible.length >= PASS_THRESHOLD) {
    return {
      result: "pass",
      feedback: "잘 읽었어요! 다음 챕터도 기대할게요.",
      summary: `(예시 판정) 아이가 쓴 내용: ${summary}`,
    };
  }
  return {
    result: "retry",
    feedback: "조금만 더 써 볼까요? 이 챕터에서 누가 무엇을 했는지, 왜 그런 일이 생겼는지 한두 문장 더 적어 보세요.",
    summary: `(예시 판정) 내용이 짧아 이해했는지 판단하기 어려워요: ${summary}`,
  };
}
