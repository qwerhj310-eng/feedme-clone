-- Default privileges on public may have granted broad table access already.
-- Reset to the minimum: signed-in users read their row and edit only display_name.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;
