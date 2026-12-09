import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { Converter } from "./converter";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), message: vi.fn() } }));

const page = {
  url: "https://stephango.com/saw",
  title: "톱을 쓰되, 톱을 두려워하라",
  author: "Steph Ango",
  site: "stephango.com",
  wordCount: 143,
  markdown: "목공 수업에서 배운 것.\n\n## 두려움은 기술입니다\n\n- 도구를 알기\n- 순서를 지키기",
};
const longPage = { ...page, title: "Markdown", markdown: "가".repeat(5000) };

function respond(status: number, body: unknown) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }));
}
function type(value: string) {
  fireEvent.change(screen.getByLabelText("변환할 URL"), { target: { value } });
}
async function convert(fetchMock: ReturnType<typeof vi.fn>, url = "https://stephango.com/saw") {
  vi.stubGlobal("fetch", fetchMock);
  type(url);
  fireEvent.click(screen.getByRole("button", { name: "변환" }));
}

const writeText = vi.fn(async () => {});
const open = vi.fn();

beforeEach(() => {
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  vi.stubGlobal("open", open);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  writeText.mockClear();
  open.mockClear();
});

describe("입력과 변환 (수용 기준 1~5)", () => {
  test("URL을 비워 두면 변환 버튼이 비활성이다", () => {
    render(<Converter />);
    expect(screen.getByRole("button", { name: "변환" })).toBeDisabled();
  });

  test("http/https가 아닌 입력은 요청 없이 안내 문구를 보여 준다 (3)", () => {
    const fetchMock = respond(200, page);
    render(<Converter />);
    vi.stubGlobal("fetch", fetchMock);
    type("example.com");
    fireEvent.click(screen.getByRole("button", { name: "변환" }));
    expect(screen.getByText(/http:\/\/ 또는 https:\/\/로 시작하는 올바른 주소/)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("변환하면 제목·저자 헤더와 렌더링된 Markdown이 나온다 (1)", async () => {
    render(<Converter />);
    await convert(respond(200, page));
    expect(await screen.findByRole("heading", { level: 1, name: page.title })).toBeInTheDocument();
    expect(screen.getByText(/Steph Ango/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "두려움은 기술입니다" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  test("저자가 없으면 저자 줄을 생략하고 사이트만 보여 준다 (1)", async () => {
    render(<Converter />);
    await convert(respond(200, { ...page, author: "" }));
    await screen.findByRole("heading", { level: 1, name: page.title });
    expect(screen.queryByText(/Steph Ango/)).not.toBeInTheDocument();
    expect(screen.getByText(/stephango\.com/)).toBeInTheDocument();
  });

  test("변환 중에는 변환 버튼을 비활성으로 두고 진행 상태를 보여 준다 (4)", async () => {
    render(<Converter />);
    let release: (r: Response) => void = () => {};
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((r) => (release = r))));
    type("https://stephango.com/saw");
    fireEvent.click(screen.getByRole("button", { name: "변환" }));
    const busy = await screen.findByRole("button", { name: /변환 중/ });
    expect(busy).toBeDisabled();
    release(new Response(JSON.stringify(page), { status: 200 }));
    await screen.findByRole("heading", { level: 1, name: page.title });
    expect(screen.getByRole("button", { name: "변환" })).toBeEnabled();
  });

  test("가져오기 실패는 오류 문구와 다시 시도 버튼을 보여 주고, 재시도로 성공한다 (5)", async () => {
    render(<Converter />);
    await convert(respond(502, { code: "fetch" }));
    expect(await screen.findByText("페이지를 가져오지 못했습니다")).toBeInTheDocument();
    vi.stubGlobal("fetch", respond(200, page));
    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    expect(await screen.findByRole("heading", { level: 1, name: page.title })).toBeInTheDocument();
    expect(screen.queryByText("페이지를 가져오지 못했습니다")).not.toBeInTheDocument();
  });

  test("본문이 비어 있으면 그 사유를 보여 준다 (5)", async () => {
    render(<Converter />);
    await convert(respond(422, { code: "empty" }), "https://app.example.com/spa");
    expect(await screen.findByText("이 페이지에서 본문을 찾지 못했습니다")).toBeInTheDocument();
  });
});

describe("지우기 (수용 기준 2)", () => {
  test("입력, 결과, 프롬프트 선택, 직접 입력 텍스트를 모두 비운다", async () => {
    render(<Converter />);
    await convert(respond(200, page));
    await screen.findByRole("heading", { level: 1, name: page.title });
    fireEvent.click(screen.getByRole("button", { name: "직접 입력" }));
    fireEvent.change(screen.getByLabelText("직접 입력 프롬프트"), { target: { value: "세 줄로" } });

    fireEvent.click(screen.getByRole("button", { name: "지우기" }));

    expect(screen.getByLabelText("변환할 URL")).toHaveValue("");
    expect(screen.queryByRole("heading", { level: 1, name: page.title })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "복사하기" })).not.toBeInTheDocument();
    // 같은 글을 다시 변환하면 프롬프트 선택이 남아 있지 않다
    await convert(respond(200, page));
    await screen.findByRole("heading", { level: 1, name: page.title });
    expect(screen.getByRole("button", { name: "직접 입력" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByLabelText("직접 입력 프롬프트")).not.toBeInTheDocument();
  });
});

test("변환 중에 지우기를 눌렀다면 늦게 온 응답이 결과를 되살리지 않는다 (2)", async () => {
  render(<Converter />);
  let release: (r: Response) => void = () => {};
  vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((r) => (release = r))));
  type("https://stephango.com/saw");
  fireEvent.click(screen.getByRole("button", { name: "변환" }));
  await screen.findByRole("button", { name: /변환 중/ });
  fireEvent.click(screen.getByRole("button", { name: "지우기" }));
  release(new Response(JSON.stringify(page), { status: 200 }));
  await new Promise((r) => setTimeout(r, 20));
  expect(screen.queryByRole("heading", { level: 1, name: page.title })).not.toBeInTheDocument();
  expect(screen.getByLabelText("변환할 URL")).toHaveValue("");
});

describe("내보내기 (수용 기준 6~9, 11)", () => {
  test("복사하기는 프롬프트를 고른 상태에서도 본문 전체만 복사한다 (6)", async () => {
    render(<Converter />);
    await convert(respond(200, page));
    await screen.findByRole("heading", { level: 1, name: page.title });
    fireEvent.click(screen.getByRole("button", { name: "요약해줘" }));
    fireEvent.click(screen.getByRole("button", { name: "복사하기" }));
    expect(writeText).toHaveBeenCalledWith(page.markdown);
  });

  test("다운로드는 제목으로 만든 .md 파일을 내려받는다 (7)", async () => {
    render(<Converter />);
    await convert(respond(200, page));
    await screen.findByRole("heading", { level: 1, name: page.title });
    const createObjectURL = vi.fn(() => "blob:x");
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    fireEvent.click(screen.getByRole("button", { name: ".md 다운로드" }));
    expect(click).toHaveBeenCalledOnce();
    const anchor = click.mock.contexts[0] as HTMLAnchorElement;
    expect(anchor.download).toBe("톱을 쓰되, 톱을 두려워하라.md");
    const blob = (createObjectURL.mock.calls as unknown as Blob[][])[0][0];
    expect(await blob.text()).toBe(page.markdown);
    click.mockRestore();
  });

  test("프롬프트를 고르지 않으면 본문만 넘긴다 (8)", async () => {
    render(<Converter />);
    await convert(respond(200, page));
    await screen.findByRole("heading", { level: 1, name: page.title });
    fireEvent.click(screen.getByRole("button", { name: "ChatGPT로 열기" }));
    expect(open).toHaveBeenCalledWith(
      `https://chatgpt.com/?q=${encodeURIComponent(page.markdown)}`,
      "_blank",
      "noopener,noreferrer",
    );
    expect(writeText).not.toHaveBeenCalled();
  });

  test("프리셋은 본문 앞에 붙고, 선택한 칩을 다시 누르면 해제된다 (8)", async () => {
    render(<Converter />);
    await convert(respond(200, page));
    await screen.findByRole("heading", { level: 1, name: page.title });
    const chip = screen.getByRole("button", { name: "한국어로 번역해줘" });
    fireEvent.click(chip);
    expect(chip).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Claude로 열기" }));
    expect(open).toHaveBeenLastCalledWith(
      `https://claude.ai/new?q=${encodeURIComponent("한국어로 번역해줘\n\n" + page.markdown)}`,
      "_blank",
      "noopener,noreferrer",
    );
    fireEvent.click(chip);
    expect(chip).toHaveAttribute("aria-pressed", "false");
  });

  test("직접 입력을 고르면 입력창이 나타나고 입력한 문장이 앞에 붙는다 (8)", async () => {
    render(<Converter />);
    await convert(respond(200, page));
    await screen.findByRole("heading", { level: 1, name: page.title });
    expect(screen.queryByLabelText("직접 입력 프롬프트")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "직접 입력" }));
    fireEvent.change(screen.getByLabelText("직접 입력 프롬프트"), { target: { value: "핵심만 세 줄로" } });
    fireEvent.click(screen.getByRole("button", { name: "ChatGPT로 열기" }));
    expect(open).toHaveBeenLastCalledWith(
      `https://chatgpt.com/?q=${encodeURIComponent("핵심만 세 줄로\n\n" + page.markdown)}`,
      "_blank",
      "noopener,noreferrer",
    );
  });

  test("긴 글은 프롬프트와 본문 전체를 복사하고 빈 새 대화를 열며 붙여넣기 안내를 띄운다 (9)", async () => {
    render(<Converter />);
    await convert(respond(200, longPage));
    await screen.findByRole("heading", { level: 1, name: "Markdown" });
    expect(screen.queryByText(/링크에 담을 수 없습니다/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "요약해줘" }));
    fireEvent.click(screen.getByRole("button", { name: "ChatGPT로 열기" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("요약해줘\n\n" + longPage.markdown));
    expect(open).toHaveBeenCalledWith("https://chatgpt.com/", "_blank", "noopener,noreferrer");
    expect(await screen.findByText(/링크에 담을 수 없습니다/)).toBeInTheDocument();
  });

  test("내보내기는 결과 아래 카드 하나에 모이고 결과 헤더에는 버튼이 없다 (11)", async () => {
    render(<Converter />);
    await convert(respond(200, page));
    await screen.findByRole("heading", { level: 1, name: page.title });
    const exportCard = screen.getByRole("region", { name: "내보내기" });
    for (const name of ["복사하기", ".md 다운로드", "ChatGPT로 열기", "Claude로 열기"]) {
      expect(exportCard).toContainElement(screen.getByRole("button", { name }));
    }
    expect(screen.getByRole("heading", { name: "Markdown 가져가기" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "LLM으로 보내기" })).toBeInTheDocument();
    expect(screen.getByRole("article").querySelector("header button")).toBeNull();
  });
});

describe("저장 동작 (저장 spec 수용 기준 1, 5, 9)", () => {
  async function convertAndWait(ui: React.ReactElement) {
    render(ui);
    await convert(respond(200, page));
    await screen.findByRole("heading", { name: page.title });
  }

  test("비로그인이면 저장 버튼 없이 로그인 안내가 보인다", async () => {
    await convertAndWait(<Converter />);
    expect(screen.queryByRole("button", { name: "저장" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "로그인" })).toHaveAttribute("href", "/auth/login");
  });

  test("로그인 상태에서 저장하면 변환 결과로 onSave가 호출되고 저장됨으로 바뀐다", async () => {
    const onSave = vi.fn(async () => ({ ok: true }));
    await convertAndWait(<Converter signedIn onSave={onSave} />);
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    await screen.findByRole("button", { name: "저장했습니다" });
    expect(onSave).toHaveBeenCalledWith(page);
  });

  test("저장이 실패하면 안내가 나오고 결과 카드는 그대로 남는다", async () => {
    const { toast } = await import("sonner");
    const onSave = vi.fn(async () => ({ ok: false }));
    await convertAndWait(<Converter signedIn onSave={onSave} />);
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(screen.getByRole("button", { name: "저장" })).toBeEnabled();
    expect(screen.getByRole("heading", { name: page.title })).toBeInTheDocument();
  });
});
