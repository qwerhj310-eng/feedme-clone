-- supabase-js upsert lists every payload column in ON CONFLICT DO UPDATE SET,
-- so those columns need update privilege. The RLS with-check still pins user_id to the caller.
grant update (user_id, url) on public.saved_articles to authenticated;
