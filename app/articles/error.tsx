"use client";

import { TriangleAlertIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function ArticlesError({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="text-xl font-semibold tracking-tight">내 글 목록</h1>
      <Alert variant="destructive" role="alert">
        <TriangleAlertIcon />
        <AlertTitle>저장한 글을 불러오지 못했습니다</AlertTitle>
        <AlertDescription>잠시 뒤 다시 시도해 주세요.</AlertDescription>
        <div className="col-start-2 mt-2">
          <Button type="button" variant="outline" size="sm" onClick={() => retry()}>
            다시 시도
          </Button>
        </div>
      </Alert>
    </main>
  );
}
