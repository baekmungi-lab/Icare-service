const MESSAGES: Record<string, string> = {
  not_authenticated: "로그인이 필요해요.",
  invalid_role: "역할을 다시 골라 주세요.",
  role_already_set: "이미 역할이 정해져 있어요.",
  role_required: "먼저 역할을 골라 주세요.",
  parent_only: "부모 계정만 할 수 있어요.",
  already_in_family: "이미 가족에 들어가 있어요.",
  invalid_code: "초대 코드가 맞지 않아요. 다시 확인해 주세요.",
  family_full: "이 가족에는 더 들어갈 자리가 없어요. (부모 2명, 아이 1명까지)",
  book_not_found: "읽는 책을 찾지 못했어요.",
  book_not_reading: "이 책은 이미 다 읽었어요.",
  wrong_chapter: "지금 쓸 챕터가 아니에요. 화면을 새로고침해 주세요.",
  already_reading: "지금 읽는 책을 다 읽은 뒤에 새 책을 고를 수 있어요.",
  already_passed: "이 챕터는 이미 통과했어요.",
};

/** Turns an error code raised by the database (or our own) into a message. */
export function friendlyError(code: string | undefined | null): string {
  if (code) {
    for (const [key, message] of Object.entries(MESSAGES)) {
      if (code === key || code.includes(key)) return message;
    }
  }
  return "문제가 생겼어요. 잠시 뒤 다시 해 주세요.";
}
