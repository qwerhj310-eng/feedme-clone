import { Converter } from "@/features/page-to-markdown/converter";
import { saveArticle } from "@/features/saved-articles/actions";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 sm:py-10">
      <Converter signedIn={Boolean(data?.claims)} onSave={saveArticle} />
    </main>
  );
}
