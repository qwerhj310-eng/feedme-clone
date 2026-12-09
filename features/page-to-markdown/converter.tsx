"use client";

import { useRef, useState } from "react";
import { ClipboardCopyIcon, DownloadIcon, ExternalLinkIcon, InfoIcon, TriangleAlertIcon, XIcon } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import type { ConvertErrorCode, PageMarkdown } from "./convert";
import { markdownFilename } from "./filename";
import { buildHandoff, type Target } from "./handoff";
import { parseHttpUrl } from "./url";

const PRESETS = ["요약해줘", "한국어로 번역해줘", "쉽게 설명해줘"] as const;
const CUSTOM = "__custom";
const TARGET_NAME: Record<Target, string> = { chatgpt: "ChatGPT", claude: "Claude" };
const IDLE_HELP = "웹 페이지 주소를 붙여넣으면 본문만 Markdown으로 바꿔 드립니다.";
const INVALID_HELP = "http:// 또는 https://로 시작하는 올바른 주소를 입력해 주세요.";

const ERROR_COPY: Record<Exclude<ConvertErrorCode, "invalid">, { title: string; message: string }> = {
  fetch: {
    title: "페이지를 가져오지 못했습니다",
    message: "서버가 응답하지 않았거나 접근이 막혀 있습니다. 주소를 확인하고 다시 시도해 보세요.",
  },
  empty: {
    title: "이 페이지에서 본문을 찾지 못했습니다",
    message: "자바스크립트로 화면을 그리는 페이지는 본문을 읽을 수 없습니다. 다른 주소로 다시 시도해 보세요.",
  },
};

type View =
  | { kind: "idle" }
  | { kind: "invalid" }
  | { kind: "loading" }
  | { kind: "error"; code: Exclude<ConvertErrorCode, "invalid"> }
  | { kind: "result"; page: PageMarkdown };

const pressed = "data-pressed:bg-primary data-pressed:text-primary-foreground data-pressed:border-primary";

export function Converter() {
  const [url, setUrl] = useState("");
  const [view, setView] = useState<View>({ kind: "idle" });
  const [prompt, setPrompt] = useState<string | null>(null);
  const [customText, setCustomText] = useState("");
  const [notice, setNotice] = useState<Target | null>(null);

  const request = useRef(0); // clear()·재변환 뒤 늦게 도착한 응답을 버리기 위한 번호
  const loading = view.kind === "loading";

  function clear() {
    request.current++;
    setUrl("");
    setView({ kind: "idle" });
    setPrompt(null);
    setCustomText("");
    setNotice(null);
  }

  async function convert() {
    if (!parseHttpUrl(url)) {
      setView({ kind: "invalid" });
      return;
    }
    setNotice(null);
    setView({ kind: "loading" });
    const id = ++request.current;
    try {
      const res = await fetch("/api/convert", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      if (res.ok) {
        const page = (await res.json()) as PageMarkdown;
        if (id === request.current) setView({ kind: "result", page });
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { code?: ConvertErrorCode };
      if (id === request.current) setView({ kind: "error", code: body.code === "empty" ? "empty" : "fetch" });
    } catch {
      if (id === request.current) setView({ kind: "error", code: "fetch" });
    }
  }

  const promptText = prompt === CUSTOM ? customText.trim() : (prompt ?? "");

  async function copy(text: string, message: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(message);
    } catch {
      toast.error("복사하지 못했습니다. 브라우저의 클립보드 권한을 확인해 주세요.");
    }
  }

  function download(page: PageMarkdown) {
    const href = URL.createObjectURL(new Blob([page.markdown], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = href;
    a.download = markdownFilename(page.title);
    a.click();
    URL.revokeObjectURL(href);
    toast.success(`${a.download} 파일을 내려받았습니다`);
  }

  function openIn(target: Target, page: PageMarkdown) {
    const handoff = buildHandoff({ target, markdown: page.markdown, prompt: promptText });
    if (handoff.kind === "clipboard") {
      void copy(handoff.text, "프롬프트와 본문 전체를 복사했습니다");
      setNotice(target);
    } else {
      setNotice(null);
    }
    window.open(handoff.url, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="flex flex-col gap-5">
      <section>
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!loading && url.trim()) void convert();
          }}
        >
          <div className="relative min-w-0 flex-1 basis-60">
            <Input
              aria-label="변환할 URL"
              aria-invalid={view.kind === "invalid" || undefined}
              className="h-10 pr-10"
              inputMode="url"
              autoComplete="off"
              placeholder="https://example.com/article 주소를 붙여넣으세요"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (view.kind === "invalid") setView({ kind: "idle" });
              }}
            />
            {url && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="absolute top-1 right-1"
                aria-label="지우기"
                onClick={clear}
              >
                <XIcon />
              </Button>
            )}
          </div>
          <Button type="submit" size="lg" className="h-10 flex-1 basis-24 sm:flex-none" disabled={loading || !url.trim()}>
            {loading ? "변환 중…" : "변환"}
          </Button>
        </form>
        <p
          className={view.kind === "invalid" ? "mt-2 px-0.5 text-sm text-destructive" : "mt-2 px-0.5 text-sm text-muted-foreground"}
        >
          {view.kind === "invalid" ? INVALID_HELP : IDLE_HELP}
        </p>
      </section>

      {loading && (
        <Card aria-busy="true">
          <CardContent className="flex flex-col gap-3">
            <Skeleton className="h-6 w-3/5" />
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-3/4" />
          </CardContent>
        </Card>
      )}

      {view.kind === "error" && (
        <Alert variant="destructive" role="alert">
          <TriangleAlertIcon />
          <AlertTitle>{ERROR_COPY[view.code].title}</AlertTitle>
          <AlertDescription>{ERROR_COPY[view.code].message}</AlertDescription>
          <div className="col-start-2 mt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => void convert()}>
              다시 시도
            </Button>
          </div>
        </Alert>
      )}

      {view.kind === "result" && (
        <>
          <article>
            <Card className="gap-0 py-0">
              <header className="flex flex-col gap-1.5 border-b p-5">
                <h1 className="font-heading text-xl font-semibold tracking-tight text-balance sm:text-2xl">
                  {view.page.title}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {[
                    view.page.author,
                    view.page.site === view.page.author ? "" : view.page.site,
                    `${view.page.wordCount.toLocaleString("ko-KR")}단어`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </header>
              <div className="markdown max-h-[26rem] overflow-y-auto p-5 text-[15px] leading-7 break-words">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    a: ({ node, ...props }) => {
                      void node;
                      return <a {...props} target="_blank" rel="noopener noreferrer" />;
                    },
                  }}
                >
                  {view.page.markdown}
                </ReactMarkdown>
              </div>
            </Card>
          </article>

          <section aria-label="내보내기">
            <Card className="gap-0 py-0">
              <div className="flex flex-col gap-3 border-b p-5">
                <div>
                  <h2 className="text-[15px] font-semibold">Markdown 가져가기</h2>
                  <p className="text-sm text-muted-foreground">프롬프트 없이 본문만 내보냅니다.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    className="h-10 flex-1 basis-40"
                    onClick={() => void copy(view.page.markdown, "Markdown 전체를 복사했습니다")}
                  >
                    <ClipboardCopyIcon data-icon="inline-start" />
                    복사하기
                  </Button>
                  <Button variant="outline" className="h-10 flex-1 basis-40" onClick={() => download(view.page)}>
                    <DownloadIcon data-icon="inline-start" />
                    .md 다운로드
                  </Button>
                </div>
              </div>

              <div className="flex flex-col gap-3 p-5">
                <div>
                  <h2 className="text-[15px] font-semibold">LLM으로 보내기</h2>
                  <p className="text-sm text-muted-foreground">
                    프롬프트를 고르면 본문 앞에 붙습니다. 고르지 않으면 본문만 넘어갑니다.
                  </p>
                </div>
                <ToggleGroup
                  variant="outline"
                  className="flex-wrap"
                  aria-label="프롬프트"
                  value={prompt ? [prompt] : []}
                  onValueChange={(values) => {
                    setPrompt(values[0] ?? null);
                    setNotice(null);
                  }}
                >
                  {PRESETS.map((p) => (
                    <ToggleGroupItem key={p} value={p} className={pressed}>
                      {p}
                    </ToggleGroupItem>
                  ))}
                  <ToggleGroupItem value={CUSTOM} className={pressed}>
                    직접 입력
                  </ToggleGroupItem>
                </ToggleGroup>
                {prompt === CUSTOM && (
                  <div className="flex flex-col gap-1.5">
                    <Textarea
                      aria-label="직접 입력 프롬프트"
                      placeholder="예: 핵심만 세 줄로 정리하고, 실행할 일을 따로 뽑아줘"
                      value={customText}
                      onChange={(e) => setCustomText(e.target.value)}
                    />
                    <p className="text-sm text-muted-foreground">이번 한 번만 쓰이고 저장되지 않습니다.</p>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {(["chatgpt", "claude"] as const).map((target) => (
                    <Button
                      key={target}
                      className="h-10 flex-1 basis-40"
                      onClick={() => openIn(target, view.page)}
                    >
                      {TARGET_NAME[target]}로 열기
                      <ExternalLinkIcon data-icon="inline-end" />
                    </Button>
                  ))}
                </div>
                {notice && (
                  <Alert>
                    <InfoIcon />
                    <AlertTitle>{TARGET_NAME[notice]} 탭을 열었습니다. 붙여넣기만 하면 됩니다</AlertTitle>
                    <AlertDescription>
                      본문이 길어 링크에 담을 수 없습니다. 프롬프트와 본문 전체를 복사해 두었으니, 열린 탭의 입력창에서
                      Ctrl+V로 붙여넣으세요.
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            </Card>
          </section>
        </>
      )}
    </div>
  );
}
