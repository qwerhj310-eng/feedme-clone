"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { BookmarkPlusIcon, CheckIcon, TriangleAlertIcon, XIcon } from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

import { ArticleResult } from "./article-result";
import type { ConvertErrorCode, PageMarkdown } from "./convert";
import { parseHttpUrl } from "./url";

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

export type SaveResult = { ok: boolean };

function SaveButton({
  page,
  onSave,
}: {
  page: PageMarkdown;
  onSave: (page: PageMarkdown) => Promise<SaveResult>;
}) {
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");

  async function save() {
    setState("saving");
    try {
      const result = await onSave(page);
      if (!result.ok) throw new Error("save failed");
      setState("saved");
      toast.success("내 글 목록에 저장했습니다");
    } catch {
      setState("idle");
      toast.error("저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button className="h-10 flex-1 basis-40 sm:flex-none" disabled={state === "saving"} onClick={() => void save()}>
        {state === "saved" ? <CheckIcon data-icon="inline-start" /> : <BookmarkPlusIcon data-icon="inline-start" />}
        {state === "saving" ? "저장 중…" : state === "saved" ? "저장했습니다" : "저장"}
      </Button>
      {state === "saved" && (
        <Link href="/articles" className="text-sm font-medium underline underline-offset-4">
          내 글 목록 보기
        </Link>
      )}
    </div>
  );
}

export function Converter({
  signedIn = false,
  onSave,
}: {
  signedIn?: boolean;
  onSave?: (page: PageMarkdown) => Promise<SaveResult>;
}) {
  const [url, setUrl] = useState("");
  const [view, setView] = useState<View>({ kind: "idle" });

  const request = useRef(0); // clear()·재변환 뒤 늦게 도착한 응답을 버리기 위한 번호
  const loading = view.kind === "loading";

  function clear() {
    request.current++;
    setUrl("");
    setView({ kind: "idle" });
  }

  async function convert() {
    if (!parseHttpUrl(url)) {
      setView({ kind: "invalid" });
      return;
    }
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
        <ArticleResult
          page={view.page}
          actions={
            signedIn ? (
              onSave && <SaveButton key={view.page.url} page={view.page} onSave={onSave} />
            ) : (
              <p className="px-0.5 text-sm text-muted-foreground">
                <Link href="/auth/login" className="font-medium text-foreground underline underline-offset-4">
                  로그인
                </Link>
                하면 이 글을 저장해 두고 나중에 다시 볼 수 있습니다.
              </p>
            )
          }
        />
      )}
    </div>
  );
}
