-- Owner-only snapshots of converted articles. One row per (user, url).
create table public.saved_articles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  url text not null,
  title text not null,
  author text not null default '',
  markdown text not null,
  saved_at timestamptz not null default now(),
  unique (user_id, url)
);

create index saved_articles_user_saved_at_idx
  on public.saved_articles (user_id, saved_at desc);

alter table public.saved_articles enable row level security;

-- Signed-in users read, save, re-save and delete only their own rows.
revoke all on public.saved_articles from anon, authenticated;
grant select, insert, delete on public.saved_articles to authenticated;
grant update (title, author, markdown, saved_at) on public.saved_articles to authenticated;

create policy "Select own saved articles"
  on public.saved_articles for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Insert own saved articles"
  on public.saved_articles for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Update own saved articles"
  on public.saved_articles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Delete own saved articles"
  on public.saved_articles for delete to authenticated
  using ((select auth.uid()) = user_id);
