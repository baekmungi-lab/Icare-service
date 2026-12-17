-- Keep the cover shown in recommendations with the chosen book, so reading
-- books show the same cover. Only Kakao's thumbnail host is accepted: the
-- value comes from the parent's form and is rendered as an image.

alter table public.books
  add column cover_url text
  check (
    cover_url is null
    or (char_length(cover_url) <= 1000 and cover_url like 'https://search1.kakaocdn.net/%')
  );

grant insert (cover_url) on public.books to authenticated;
