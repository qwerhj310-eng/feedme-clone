export type Target = "chatgpt" | "claude";

export type Handoff =
  | { kind: "link"; url: string }
  | { kind: "clipboard"; text: string; url: string };

/** 인코딩된 딥링크 URL 길이 상한. 실측 한계가 아니라 보수적인 시작값이다. */
const MAX_LINK_LENGTH = 8000;

const ENDPOINTS: Record<Target, { prefill: string; blank: string }> = {
  chatgpt: { prefill: "https://chatgpt.com/?q=", blank: "https://chatgpt.com/" },
  claude: { prefill: "https://claude.ai/new?q=", blank: "https://claude.ai/new" },
};

/**
 * 프롬프트와 본문을 합쳐 LLM으로 넘기는 방법을 정한다.
 * 딥링크 URL이 상한 이하이면 링크로, 넘으면 전체 텍스트를 클립보드에 복사한 뒤 빈 새 대화를 연다.
 */
export function buildHandoff(input: { target: Target; markdown: string; prompt: string }): Handoff {
  const text = input.prompt ? `${input.prompt}\n\n${input.markdown}` : input.markdown;
  const { prefill, blank } = ENDPOINTS[input.target];
  const url = prefill + encodeURIComponent(text);
  if (url.length <= MAX_LINK_LENGTH) return { kind: "link", url };
  return { kind: "clipboard", text, url: blank };
}
