import { expect, test } from "vitest";

import { friendlyError } from "@/lib/reading/errors";

test("maps database error codes to Korean messages", () => {
  expect(friendlyError("invalid_code")).toMatch(/초대 코드/);
  expect(friendlyError("family_full")).toMatch(/자리가 없/);
  expect(friendlyError("already_in_family")).toMatch(/이미/);
  expect(friendlyError("wrong_chapter")).toMatch(/챕터/);
  expect(friendlyError("something else")).toMatch(/다시/);
});
