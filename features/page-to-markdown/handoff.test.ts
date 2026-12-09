import { describe, expect, test } from "vitest";

import { buildHandoff } from "./handoff";

const short = "# 제목\n\n짧은 본문";
const long = "가".repeat(5000); // 인코딩하면 URL이 8,000자를 크게 넘는다

describe("buildHandoff (수용 기준 8, 9)", () => {
  test("짧은 글은 ChatGPT 딥링크로 열고 본문만 담는다", () => {
    expect(buildHandoff({ target: "chatgpt", markdown: short, prompt: "" })).toEqual({
      kind: "link",
      url: `https://chatgpt.com/?q=${encodeURIComponent(short)}`,
    });
  });

  test("Claude 딥링크 형식", () => {
    expect(buildHandoff({ target: "claude", markdown: short, prompt: "" })).toEqual({
      kind: "link",
      url: `https://claude.ai/new?q=${encodeURIComponent(short)}`,
    });
  });

  test("프롬프트는 빈 줄 하나를 두고 본문 앞에 붙는다", () => {
    expect(buildHandoff({ target: "claude", markdown: short, prompt: "요약해줘" })).toEqual({
      kind: "link",
      url: `https://claude.ai/new?q=${encodeURIComponent("요약해줘\n\n" + short)}`,
    });
  });

  test("인코딩된 URL이 8,000자를 넘으면 클립보드 경로로 바꾸고 전체 텍스트를 보존한다", () => {
    expect(buildHandoff({ target: "chatgpt", markdown: long, prompt: "한국어로 번역해줘" })).toEqual({
      kind: "clipboard",
      text: "한국어로 번역해줘\n\n" + long,
      url: "https://chatgpt.com/",
    });
  });

  test("Claude 클립보드 경로는 새 대화 주소를 연다", () => {
    expect(buildHandoff({ target: "claude", markdown: long, prompt: "" })).toEqual({
      kind: "clipboard",
      text: long,
      url: "https://claude.ai/new",
    });
  });

  test("딥링크 URL 길이가 정확히 8,000자면 링크, 1자 넘으면 클립보드", () => {
    const base = "https://chatgpt.com/?q=".length;
    const fit = "a".repeat(8000 - base);
    expect(buildHandoff({ target: "chatgpt", markdown: fit, prompt: "" }).kind).toBe("link");
    expect(buildHandoff({ target: "chatgpt", markdown: fit + "a", prompt: "" }).kind).toBe("clipboard");
  });
});
