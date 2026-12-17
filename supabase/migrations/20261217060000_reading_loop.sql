-- Reading loop: families, roles, the book a family is reading, and chapter
-- reflections with their comprehension-check result.
-- See docs/specs/reading-loop-first-pass/spec.md and
-- docs/decisions/family-accounts.md.

-- ---------------------------------------------------------------------------
-- Families
-- ---------------------------------------------------------------------------
create table public.families (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique check (invite_code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now()
);

alter table public.profiles
  add column role text check (role in ('parent', 'child')),
  add column family_id uuid references public.families on delete set null;

create index profiles_family_id_idx on public.profiles (family_id);

-- ---------------------------------------------------------------------------
-- Private helpers used by RLS policies. They only ever describe the caller.
-- ---------------------------------------------------------------------------
create schema if not exists private;
grant usage on schema private to authenticated;

create function private.my_family_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select family_id from public.profiles where id = (select auth.uid());
$$;

create function private.my_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid());
$$;

revoke execute on function private.my_family_id() from public, anon;
revoke execute on function private.my_role() from public, anon;
grant execute on function private.my_family_id() to authenticated;
grant execute on function private.my_role() to authenticated;

-- ---------------------------------------------------------------------------
-- Profiles: family members can see each other; role comes from sign-up.
-- ---------------------------------------------------------------------------
create policy "Family members can view each other"
on public.profiles for select
to authenticated
using ( family_id is not null and family_id = (select private.my_family_id()) );

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text := new.raw_user_meta_data ->> 'role';
begin
  insert into public.profiles (id, email, role)
  values (
    new.id,
    new.email,
    case when requested_role in ('parent', 'child') then requested_role end
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Families RLS and membership RPCs
-- ---------------------------------------------------------------------------
alter table public.families enable row level security;
revoke all on public.families from anon, authenticated;
grant select on public.families to authenticated;

create policy "Members can view their family"
on public.families for select
to authenticated
using ( id = (select private.my_family_id()) );

-- Accounts created before roles existed pick a role once.
create function public.set_my_role(p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if p_role not in ('parent', 'child') then
    raise exception 'invalid_role';
  end if;
  update public.profiles set role = p_role where id = uid and role is null;
  if not found then
    raise exception 'role_already_set';
  end if;
end;
$$;

create function public.create_family()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  me public.profiles%rowtype;
  code text;
  new_family_id uuid;
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  select * into me from public.profiles where id = uid for update;
  if me.role is distinct from 'parent' then
    raise exception 'parent_only';
  end if;
  if me.family_id is not null then
    raise exception 'already_in_family';
  end if;

  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    begin
      insert into public.families (invite_code, created_by)
      values (code, uid)
      returning id into new_family_id;
      exit;
    exception when unique_violation then
      -- try another code
    end;
  end loop;

  update public.profiles set family_id = new_family_id where id = uid;
  return code;
end;
$$;

create function public.join_family(p_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  me public.profiles%rowtype;
  target_id uuid;
  same_role_count int;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  select * into me from public.profiles where id = uid for update;
  if me.role is null then
    raise exception 'role_required';
  end if;
  if me.family_id is not null then
    raise exception 'already_in_family';
  end if;

  select id into target_id
  from public.families
  where invite_code = upper(btrim(coalesce(p_code, '')))
  for update;
  if target_id is null then
    raise exception 'invalid_code';
  end if;

  select count(*) into same_role_count
  from public.profiles
  where family_id = target_id and role = me.role;

  if (me.role = 'parent' and same_role_count >= 2)
     or (me.role = 'child' and same_role_count >= 1) then
    raise exception 'family_full';
  end if;

  update public.profiles set family_id = target_id where id = uid;
end;
$$;

revoke execute on function public.set_my_role(text) from public, anon;
revoke execute on function public.create_family() from public, anon;
revoke execute on function public.join_family(text) from public, anon;
grant execute on function public.set_my_role(text) to authenticated;
grant execute on function public.create_family() to authenticated;
grant execute on function public.join_family(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Books: the one book a family is reading (and the ones it finished)
-- ---------------------------------------------------------------------------
create table public.books (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families on delete cascade,
  title text not null check (char_length(title) between 1 and 300),
  author text check (char_length(author) <= 200),
  publisher text check (char_length(publisher) <= 200),
  reason text check (char_length(reason) <= 500),
  total_chapters int not null check (total_chapters between 1 and 200),
  chosen_by uuid references auth.users on delete set null,
  status text not null default 'reading' check (status in ('reading', 'completed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create unique index books_one_reading_per_family
  on public.books (family_id) where status = 'reading';
create index books_family_id_idx on public.books (family_id);

alter table public.books enable row level security;
revoke all on public.books from anon, authenticated;
grant select on public.books to authenticated;
grant insert (family_id, title, author, publisher, reason, total_chapters, chosen_by)
  on public.books to authenticated;

create policy "Members can view their family's books"
on public.books for select
to authenticated
using ( family_id = (select private.my_family_id()) );

create policy "Parents choose the family's book"
on public.books for insert
to authenticated
with check (
  family_id = (select private.my_family_id())
  and (select private.my_role()) = 'parent'
  and chosen_by = (select auth.uid())
);

-- ---------------------------------------------------------------------------
-- Reflections: one row per submitted chapter reflection and its check result
-- ---------------------------------------------------------------------------
create table public.reflections (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books on delete cascade,
  family_id uuid not null references public.families on delete cascade,
  author_id uuid not null references auth.users on delete cascade,
  chapter int not null check (chapter >= 1),
  body text not null check (char_length(body) between 1 and 5000),
  result text not null check (result in ('pass', 'retry')),
  feedback text check (char_length(feedback) <= 1000),
  summary text check (char_length(summary) <= 2000),
  created_at timestamptz not null default now()
);

-- A chapter is passed at most once, so its points can only be earned once.
create unique index reflections_one_pass_per_chapter
  on public.reflections (book_id, chapter) where result = 'pass';
create index reflections_book_chapter_idx on public.reflections (book_id, chapter);
create index reflections_family_created_idx on public.reflections (family_id, created_at);

alter table public.reflections enable row level security;
revoke all on public.reflections from anon, authenticated;
grant select on public.reflections to authenticated;
grant insert (book_id, family_id, author_id, chapter, body, result, feedback, summary)
  on public.reflections to authenticated;

create policy "Members can view their family's reflections"
on public.reflections for select
to authenticated
using ( family_id = (select private.my_family_id()) );

create policy "Children write reflections"
on public.reflections for insert
to authenticated
with check (
  family_id = (select private.my_family_id())
  and (select private.my_role()) = 'child'
  and author_id = (select auth.uid())
);

-- Chapters go in order and only on the book the family is reading.
create function private.check_reflection_chapter()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.books%rowtype;
  last_passed int;
begin
  select * into b from public.books where id = new.book_id for update;
  if b.id is null or b.family_id <> new.family_id then
    raise exception 'book_not_found';
  end if;
  if b.status <> 'reading' then
    raise exception 'book_not_reading';
  end if;

  select coalesce(max(chapter), 0) into last_passed
  from public.reflections
  where book_id = new.book_id and result = 'pass';

  if new.chapter <> last_passed + 1 or new.chapter > b.total_chapters then
    raise exception 'wrong_chapter';
  end if;
  return new;
end;
$$;

create function private.complete_book_on_last_chapter()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.result = 'pass' then
    update public.books
    set status = 'completed', completed_at = new.created_at
    where id = new.book_id and status = 'reading' and total_chapters = new.chapter;
  end if;
  return new;
end;
$$;

create trigger reflections_check_chapter
  before insert on public.reflections
  for each row execute procedure private.check_reflection_chapter();

create trigger reflections_complete_book
  after insert on public.reflections
  for each row execute procedure private.complete_book_on_last_chapter();

revoke execute on function private.check_reflection_chapter() from public, anon, authenticated;
revoke execute on function private.complete_book_on_last_chapter() from public, anon, authenticated;
