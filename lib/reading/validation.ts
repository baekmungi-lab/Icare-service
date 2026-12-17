export const MIN_REFLECTION_CHARS = 20;
export const MAX_REFLECTION_CHARS = 5000;

/** Returns a message to show when the reflection can't be submitted, else null. */
export function validateReflectionBody(body: string): string | null {
  const visible = body.replace(/\s/g, "").length;
  if (visible < MIN_REFLECTION_CHARS) {
    return `소감을 조금 더 써 주세요. 띄어쓰기를 빼고 ${MIN_REFLECTION_CHARS}자 이상이어야 해요.`;
  }
  if (body.length > MAX_REFLECTION_CHARS) {
    return `소감은 ${MAX_REFLECTION_CHARS}자까지 쓸 수 있어요.`;
  }
  return null;
}

/** Total chapters a parent types in: a whole number from 1 to 200. */
export function parseTotalChapters(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return n >= 1 && n <= 200 ? n : null;
}
