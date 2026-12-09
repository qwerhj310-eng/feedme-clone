import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import Home from "@/app/page";

vi.mock("next-themes", () => ({ useTheme: () => ({ resolvedTheme: "light", setTheme: vi.fn() }) }));

test("홈 화면은 URL 입력창과 다크모드 토글을 보여준다", () => {
  render(<Home />);

  expect(screen.getByLabelText("변환할 URL")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "변환" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "다크모드 전환" })).toBeInTheDocument();
});
