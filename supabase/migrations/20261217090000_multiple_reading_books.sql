-- A family may read several books at once. The parent adds books from
-- recommendations at any time; the child picks which book a reflection is for.
--
-- The old one-reading-book index also stopped a double-clicked "choose" from
-- adding the same book twice, so keep that guard per title instead.

drop index if exists public.books_one_reading_per_family;

create unique index books_one_reading_title_per_family
  on public.books (family_id, title) where status = 'reading';
