import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { Landing } from "@/components/landing";

test("signed-out home invites the family to sign up or sign in", () => {
  render(<Landing />);

  expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "가족과 시작하기" })).toHaveAttribute("href", "/auth/sign-up");
  expect(screen.getByRole("link", { name: "로그인" })).toHaveAttribute("href", "/auth/login");
});
