import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ArticleResult } from "@/features/page-to-markdown/article-result";
import { DeleteArticleButton } from "@/features/saved-articles/delete-button";
import { getSavedArticle } from "@/features/saved-articles/queries";
import { createClient } from "@/lib/supabase/server";

const siteOf = (url: string) => {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
};

export default async function SavedArticlePage({ params }: PageProps<"/articles/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect(`/auth/login?next=/articles/${encodeURIComponent(id)}`);

  const article = await getSavedArticle(id);
  if (!article) notFound();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/articles" />}>
          <ArrowLeftIcon data-icon="inline-start" />내 글 목록
        </Button>
        <DeleteArticleButton id={article.id} title={article.title} redirectTo="/articles" />
      </div>
      <ArticleResult
        page={{ title: article.title, author: article.author, site: siteOf(article.url), markdown: article.markdown }}
        actions={
          <p className="px-0.5 text-sm break-all text-muted-foreground">
            원본:{" "}
            <a href={article.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
              {article.url}
            </a>
          </p>
        }
      />
    </main>
  );
}
