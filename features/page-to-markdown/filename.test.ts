import { expect, test } from "vitest";

import { markdownFilename } from "./filename";

test("다운로드 파일명은 페이지 제목에 .md를 붙인다 (수용 기준 7)", () => {
  expect(markdownFilename("Use the saw, fear the saw")).toBe("Use the saw, fear the saw.md");
});

test("한글 제목은 그대로 둔다", () => {
  expect(markdownFilename("톱을 두려워하라")).toBe("톱을 두려워하라.md");
});

test("파일명에 쓸 수 없는 문자는 하이픈으로 바꾼다", () => {
  expect(markdownFilename("a/b:c")).toBe("a-b-c.md");
});

test("제목이 비면 기본 이름을 쓴다", () => {
  expect(markdownFilename("  ")).toBe("page.md");
});
