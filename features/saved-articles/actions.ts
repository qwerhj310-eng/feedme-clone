"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

export type SaveArticleInput = { url: string; title: string; author: string; markdown: string };
export type ActionResult = { ok: boolean };

/** 로그인한 사용자가 명시적으로 누른 저장만 받는다. 같은 URL은 갱신하고 목록 맨 위로 올린다. */
export async function saveArticle(input: SaveArticleInput): Promise<ActionResult> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { ok: false };
  if (!input.url || !input.title || !input.markdown) return { ok: false };

  const { error } = await supabase.from("saved_articles").upsert(
    {
      user_id: data.claims.sub,
      url: input.url,
      title: input.title,
      author: input.author ?? "",
      markdown: input.markdown,
      saved_at: new Date().toISOString(),
    },
    { onConflict: "user_id,url" },
  );
  if (error) return { ok: false };

  revalidatePath("/articles");
  return { ok: true };
}

export async function deleteArticle(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { ok: false };

  const { error } = await supabase.from("saved_articles").delete().eq("id", id).eq("user_id", data.claims.sub);
  if (error) return { ok: false };

  revalidatePath("/articles");
  return { ok: true };
}
