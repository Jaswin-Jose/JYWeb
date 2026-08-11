-- ============================================================================
-- Books uploaded from the admin area.
--
-- Run this in the Supabase SQL Editor after schema.sql. Idempotent.
--
-- The three original books are compiled into the site from Books/*.pdf via
-- scripts/build-books.sh and are NOT in this table — that pipeline still
-- works. Anything an admin uploads through /admin/books lands here, and the
-- reader merges both sources.
--
-- Page images are rendered in the admin's own browser and uploaded to the
-- existing jy-media bucket under books/<slug>/. Only the resulting URLs are
-- stored here; the source PDF is never uploaded.
-- ============================================================================

create table if not exists public.books (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  title       text not null check (char_length(title) between 1 and 200),
  subtitle    text,
  description text,
  author      text,
  -- Reading order. Built-in books occupy 1–3, so uploads default after them.
  order_index integer not null default 100,
  pages       integer not null check (pages > 0),
  -- width / height of a single page, so the reader can size itself before
  -- any image has loaded.
  aspect      numeric not null default 0.7071 check (aspect > 0),
  page_urls   text[] not null check (cardinality(page_urls) > 0),
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists books_order_idx on public.books (order_index, title);

drop trigger if exists books_updated_at on public.books;
create trigger books_updated_at before update on public.books
  for each row execute function public.set_updated_at();

alter table public.books enable row level security;

drop policy if exists books_read      on public.books;
drop policy if exists books_admin_all on public.books;

-- Public reads, admin writes — same shape as the other curated content.
create policy books_read on public.books
  for select using (true);
create policy books_admin_all on public.books
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
