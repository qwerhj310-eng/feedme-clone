import { createClient } from "@/lib/supabase/server";

export type SavedArticle = {
  id: string;
  url: string;
  title: string;
  author: string;
  markdown: string;
  savedAt: string;
};

type Row = { id: string; url: string; title: string; author: string; markdown: string; saved_at: string };
const toArticle = (r: Row): SavedArticle => ({
  id: r.id,
  url: r.url,
  title: r.title,
  author: r.author,
  markdown: r.markdown,
  savedAt: r.saved_at,
});

/** 목록에는 본문이 필요 없어 제외한다. 실패하면 던진다(호출 쪽 error 경계가 처리). */
export async function listSavedArticles(): Promise<Omit<SavedArticle, "markdown">[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("saved_articles")
    .select("id, url, title, author, saved_at")
    .order("saved_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({
    id: r.id,
    url: r.url,
    title: r.title,
    author: r.author,
    savedAt: r.saved_at,
  }));
}

/** RLS 때문에 남의 글이나 없는 id는 모두 null이다. */
export async function getSavedArticle(id: string): Promise<SavedArticle | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("saved_articles").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toArticle(data as Row) : null;
}
