import Link from "next/link";
import { BookmarkIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

import { DeleteArticleButton } from "./delete-button";
import type { SavedArticle } from "./queries";

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeZone: "Asia/Seoul" }).format(new Date(iso));

export function SavedArticleList({ articles }: { articles: Omit<SavedArticle, "markdown">[] }) {
  if (articles.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <BookmarkIcon />
          </EmptyMedia>
          <EmptyTitle>저장한 글이 없습니다</EmptyTitle>
          <EmptyDescription>글을 변환한 뒤 &quot;저장&quot;을 누르면 여기에 모입니다.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button nativeButton={false} render={<Link href="/" />}>
            변환하러 가기
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {articles.map((a) => (
        <li key={a.id}>
          <Card className="flex-row flex-wrap items-center gap-3 p-4">
            <div className="flex min-w-0 flex-1 basis-60 flex-col gap-1">
              <Link
                href={`/articles/${a.id}`}
                className="font-heading font-semibold tracking-tight break-words underline-offset-4 hover:underline"
              >
                {a.title}
              </Link>
              <p className="text-sm break-all text-muted-foreground">
                {[a.author, a.url, formatDate(a.savedAt)].filter(Boolean).join(" · ")}
              </p>
            </div>
            <DeleteArticleButton id={a.id} title={a.title} />
          </Card>
        </li>
      ))}
    </ul>
  );
}
