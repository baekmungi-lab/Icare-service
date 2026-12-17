-- Supabase's default privileges give anon and authenticated full table rights
-- on new public tables, which made the column-level grant in
-- create_profiles ineffective (clients could edit email). Reset to least
-- privilege: signed-in users may read their row and edit only display_name.
revoke all on public.profiles from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;
