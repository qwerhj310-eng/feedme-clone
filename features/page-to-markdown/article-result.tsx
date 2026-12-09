"use client";

import { useState, type ReactNode } from "react";
import { ClipboardCopyIcon, DownloadIcon, ExternalLinkIcon, InfoIcon } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Textarea } from "@/components/ui/textarea";

import { markdownFilename } from "./filename";
import { buildHandoff, type Target } from "./handoff";

export type ArticleView = {
  title: string;
  author: string;
  site: string;
  markdown: string;
  wordCount?: number;
};

const PRESETS = ["요약해줘", "한국어로 번역해줘", "쉽게 설명해줘"] as const;
const CUSTOM = "__custom";
const TARGET_NAME: Record<Target, string> = { chatgpt: "ChatGPT", claude: "Claude" };
const pressed = "data-pressed:bg-primary data-pressed:text-primary-foreground data-pressed:border-primary";

/** 본문 카드와 내보내기 카드. 변환 결과와 저장한 글 상세가 같은 모양으로 쓴다. */
export function ArticleResult({ page, actions }: { page: ArticleView; actions?: ReactNode }) {
  const [prompt, setPrompt] = useState<string | null>(null);
  const [customText, setCustomText] = useState("");
  const [notice, setNotice] = useState<Target | null>(null);

  const promptText = prompt === CUSTOM ? customText.trim() : (prompt ?? "");

  async function copy(text: string, message: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(message);
    } catch {
      toast.error("복사하지 못했습니다. 브라우저의 클립보드 권한을 확인해 주세요.");
    }
  }

  function download() {
    const href = URL.createObjectURL(new Blob([page.markdown], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = href;
    a.download = markdownFilename(page.title);
    a.click();
    URL.revokeObjectURL(href);
    toast.success(`${a.download} 파일을 내려받았습니다`);
  }

  function openIn(target: Target) {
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
    <>
      <article>
        <Card className="gap-0 py-0">
          <header className="flex flex-col gap-1.5 border-b p-5">
            <h1 className="font-heading text-xl font-semibold tracking-tight text-balance sm:text-2xl">
              {page.title}
            </h1>
            <p className="text-sm text-muted-foreground">
              {[
                page.author,
                page.site === page.author ? "" : page.site,
                page.wordCount === undefined ? "" : `${page.wordCount.toLocaleString("ko-KR")}단어`,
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
              {page.markdown}
            </ReactMarkdown>
          </div>
        </Card>
      </article>

      {actions}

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
                onClick={() => void copy(page.markdown, "Markdown 전체를 복사했습니다")}
              >
                <ClipboardCopyIcon data-icon="inline-start" />
                복사하기
              </Button>
              <Button variant="outline" className="h-10 flex-1 basis-40" onClick={download}>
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
                <Button key={target} className="h-10 flex-1 basis-40" onClick={() => openIn(target)}>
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
  );
}
