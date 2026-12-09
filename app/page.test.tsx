import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import Home from "@/app/page";

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getClaims: async () => ({ data: { claims: null } }) } }),
}));
vi.mock("@/features/saved-articles/actions", () => ({ saveArticle: vi.fn() }));

test("홈 화면은 URL 입력창과 변환 버튼을 보여준다", async () => {
  render(await Home());

  expect(screen.getByLabelText("변환할 URL")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "변환" })).toBeDisabled();
});
