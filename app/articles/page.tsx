import { redirect } from "next/navigation";

import { SavedArticleList } from "@/features/saved-articles/article-list";
import { listSavedArticles } from "@/features/saved-articles/queries";
import { createClient } from "@/lib/supabase/server";

export default async function ArticlesPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/auth/login?next=/articles");

  const articles = await listSavedArticles();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="text-xl font-semibold tracking-tight">내 글 목록</h1>
      <SavedArticleList articles={articles} />
    </main>
  );
}
