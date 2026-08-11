-- ============================================================================
-- Jesus Youth · CET Campus — database schema
-- Run this once in the Supabase SQL Editor (Dashboard → SQL Editor → New query).
-- It is idempotent: safe to re-run.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Helpers
--
-- NOTE ON ORDERING: the two helpers that read `profiles` are defined *after*
-- that table, further down. A `language sql` body is parsed and validated at
-- CREATE time, so referencing a table that does not exist yet fails outright.
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles  (one row per auth user)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users on delete cascade,
  full_name   text not null default 'Friend',
  avatar_url  text,
  bio         text,
  batch       text,                       -- e.g. '2022–26'
  role        text not null default 'member' check (role in ('member','admin')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- --- the two role helpers, now that `profiles` exists ----------------------

-- SECURITY DEFINER so it can read profiles without tripping that table's own
-- RLS policies (which would otherwise recurse: policy -> is_admin -> profiles).
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Also SECURITY DEFINER, and for the same reason: it is called from a policy
-- ON profiles, so a plain subquery would be recursive RLS. Being `stable` it
-- reads the pre-UPDATE snapshot, which is what makes "you may not change your
-- own role" work.
create or replace function public.my_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Auto-create a profile whenever someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data->>'full_name', ''),
      nullif(new.raw_user_meta_data->>'name', ''),
      split_part(new.email, '@', 1)
    ),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- prayer_requests  — the ONE table the anonymous public may write to
-- ---------------------------------------------------------------------------
create table if not exists public.prayer_requests (
  id            uuid primary key default gen_random_uuid(),
  name          text,                     -- null / ignored when anonymous
  is_anonymous  boolean not null default false,
  intention     text not null check (char_length(intention) between 3 and 2000),
  category      text not null default 'general'
                check (category in ('general','healing','family','studies','vocation','thanksgiving')),
  author_id     uuid references public.profiles(id) on delete set null,
  status        text not null default 'approved'
                check (status in ('approved','hidden','answered')),
  pray_count    integer not null default 0,
  created_at    timestamptz not null default now()
);

create index if not exists prayer_requests_created_idx
  on public.prayer_requests (created_at desc);

-- ---------------------------------------------------------------------------
-- reflections  — posted by admin after each gathering
-- ---------------------------------------------------------------------------
create table if not exists public.reflections (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  gathering_date date not null,
  scripture_ref  text,                    -- e.g. 'John 15:1–8'
  scripture_text text,
  body           text not null,           -- the detailed reflection
  photo_urls     text[] not null default '{}',   -- optional gathering photos
  led_by         text,
  author_id      uuid references public.profiles(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists reflections_date_idx
  on public.reflections (gathering_date desc);

drop trigger if exists reflections_updated_at on public.reflections;
create trigger reflections_updated_at before update on public.reflections
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- daily_prayers  — Malayalam + English side by side (either may be null)
-- ---------------------------------------------------------------------------
create table if not exists public.daily_prayers (
  id         uuid primary key default gen_random_uuid(),
  slug       text unique not null,
  title_en   text,
  title_ml   text,
  body_en    text,
  body_ml    text,
  category   text not null default 'daily'
             check (category in ('daily','morning','night','marian','eucharistic','seasonal')),
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  constraint daily_prayers_has_a_title check (title_en is not null or title_ml is not null),
  constraint daily_prayers_has_a_body  check (body_en  is not null or body_ml  is not null)
);

-- ---------------------------------------------------------------------------
-- notices  — mostly posters, admin pins the important ones
-- ---------------------------------------------------------------------------
create table if not exists public.notices (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  description  text,
  poster_url   text,                      -- the poster image
  link_url     text,
  is_pinned    boolean not null default false,
  published_at timestamptz not null default now(),
  expires_at   timestamptz,
  author_id    uuid references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now()
);

create index if not exists notices_pinned_idx
  on public.notices (is_pinned desc, published_at desc);

-- ---------------------------------------------------------------------------
-- alumni  — former JYCET members now serving in other ministries
-- ---------------------------------------------------------------------------
create table if not exists public.alumni (
  id          uuid primary key default gen_random_uuid(),
  full_name   text not null,
  photo_url   text,
  batch       text,                       -- e.g. '2016–20'
  branch      text,                       -- e.g. 'Civil Engineering'
  ministry    text not null,              -- e.g. 'JY MEST', 'JY Campus Kerala'
  ministry_role text,                     -- e.g. 'Campus Animator'
  location    text,
  testimony   text,
  links       jsonb not null default '{}'::jsonb,
  sort_order  integer not null default 100,
  created_at  timestamptz not null default now()
);

create index if not exists alumni_ministry_idx on public.alumni (ministry);

-- ---------------------------------------------------------------------------
-- core teams  — current and previous
-- ---------------------------------------------------------------------------
create table if not exists public.core_teams (
  id            uuid primary key default gen_random_uuid(),
  academic_year text unique not null,     -- e.g. '2025–26'
  is_current    boolean not null default false,
  theme         text,                     -- the year's theme / verse
  description   text,
  group_photo_url text,
  created_at    timestamptz not null default now()
);

create table if not exists public.core_team_members (
  id         uuid primary key default gen_random_uuid(),
  team_id    uuid not null references public.core_teams(id) on delete cascade,
  full_name  text not null,
  position   text not null,               -- Coordinator, Animator, Treasurer...
  photo_url  text,
  branch     text,
  sort_order integer not null default 100
);

create index if not exists core_team_members_team_idx
  on public.core_team_members (team_id, sort_order);

-- Only one team may be flagged current.
create unique index if not exists core_teams_one_current_idx
  on public.core_teams (is_current) where is_current;

-- ---------------------------------------------------------------------------
-- blogs + votes + comments
-- ---------------------------------------------------------------------------
create table if not exists public.blogs (
  id            uuid primary key default gen_random_uuid(),
  author_id     uuid not null references public.profiles(id) on delete cascade,
  title         text not null check (char_length(title) between 3 and 200),
  slug          text unique not null,
  excerpt       text,
  body          text,                     -- the write-up (optional for pure media posts)
  media_type    text not null default 'text'
                check (media_type in ('text','image','video','audio')),
  media_url     text,                     -- image / video / audio file
  cover_url     text,
  tags          text[] not null default '{}',
  status        text not null default 'published'
                check (status in ('published','draft','hidden')),
  upvote_count  integer not null default 0,
  comment_count integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  -- a non-text post must actually carry its media
  constraint blogs_media_present check (media_type = 'text' or media_url is not null),
  -- a text post must actually say something
  constraint blogs_body_present  check (media_type <> 'text' or coalesce(body, '') <> '')
);

create index if not exists blogs_feed_idx on public.blogs (created_at desc);

drop trigger if exists blogs_updated_at on public.blogs;
create trigger blogs_updated_at before update on public.blogs
  for each row execute function public.set_updated_at();

create table if not exists public.blog_votes (
  blog_id    uuid not null references public.blogs(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blog_id, user_id)
);

create table if not exists public.blog_comments (
  id         uuid primary key default gen_random_uuid(),
  blog_id    uuid not null references public.blogs(id) on delete cascade,
  author_id  uuid not null references public.profiles(id) on delete cascade,
  parent_id  uuid references public.blog_comments(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index if not exists blog_comments_blog_idx
  on public.blog_comments (blog_id, created_at);

-- Keep the cached counters honest.
create or replace function public.sync_blog_upvotes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.blogs set upvote_count = upvote_count + 1 where id = new.blog_id;
  elsif tg_op = 'DELETE' then
    update public.blogs set upvote_count = greatest(upvote_count - 1, 0) where id = old.blog_id;
  end if;
  return null;
end;
$$;

drop trigger if exists blog_votes_sync on public.blog_votes;
create trigger blog_votes_sync
  after insert or delete on public.blog_votes
  for each row execute function public.sync_blog_upvotes();

create or replace function public.sync_blog_comments()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.blogs set comment_count = comment_count + 1 where id = new.blog_id;
  elsif tg_op = 'DELETE' then
    update public.blogs set comment_count = greatest(comment_count - 1, 0) where id = old.blog_id;
  end if;
  return null;
end;
$$;

drop trigger if exists blog_comments_sync on public.blog_comments;
create trigger blog_comments_sync
  after insert or delete on public.blog_comments
  for each row execute function public.sync_blog_comments();

-- ---------------------------------------------------------------------------
-- chat
-- ---------------------------------------------------------------------------
create table if not exists public.chat_messages (
  id         uuid primary key default gen_random_uuid(),
  room       text not null default 'general',
  user_id    uuid not null references public.profiles(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_room_idx
  on public.chat_messages (room, created_at desc);

-- ---------------------------------------------------------------------------
-- RPC: bump a prayer's "I prayed for this" counter without granting a
-- blanket UPDATE on the table.
-- ---------------------------------------------------------------------------
create or replace function public.pray_for(request_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_count integer;
begin
  update public.prayer_requests
     set pray_count = pray_count + 1
   where id = request_id and status <> 'hidden'
   returning pray_count into new_count;
  return new_count;
end;
$$;

-- ============================================================================
-- Row Level Security
--   Public (anon): may READ everything except chat, and may INSERT prayers.
--   Members: may write blogs, comments, votes, chat; edit their own things.
--   Admins:  may write the curated content and moderate anything.
-- ============================================================================

alter table public.profiles          enable row level security;
alter table public.prayer_requests   enable row level security;
alter table public.reflections       enable row level security;
alter table public.daily_prayers     enable row level security;
alter table public.notices           enable row level security;
alter table public.alumni            enable row level security;
alter table public.core_teams        enable row level security;
alter table public.core_team_members enable row level security;
alter table public.blogs             enable row level security;
alter table public.blog_votes        enable row level security;
alter table public.blog_comments     enable row level security;
alter table public.chat_messages     enable row level security;

-- profiles -------------------------------------------------------------------
drop policy if exists profiles_read      on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
drop policy if exists profiles_admin_all on public.profiles;

create policy profiles_read on public.profiles
  for select using (true);
-- A member may edit their own profile but may NOT promote themselves: the
-- WITH CHECK re-reads the stored role and demands it stay put.
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and role = public.my_role());
create policy profiles_admin_all on public.profiles
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- prayer_requests ------------------------------------------------------------
drop policy if exists prayers_read       on public.prayer_requests;
drop policy if exists prayers_insert_any on public.prayer_requests;
drop policy if exists prayers_admin_all  on public.prayer_requests;

create policy prayers_read on public.prayer_requests
  for select using (status <> 'hidden' or public.is_admin());
-- The public ask: anyone at all may lift up an intention.
create policy prayers_insert_any on public.prayer_requests
  for insert to anon, authenticated
  with check (
    status = 'approved'
    and pray_count = 0
    and (author_id is null or author_id = auth.uid())
  );
create policy prayers_admin_all on public.prayer_requests
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- admin-curated content: public reads, admin writes ---------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'reflections','daily_prayers','notices','alumni','core_teams','core_team_members'
  ] loop
    execute format('drop policy if exists %I_read on public.%I', t, t);
    execute format('drop policy if exists %I_admin_all on public.%I', t, t);
    execute format('create policy %I_read on public.%I for select using (true)', t, t);
    execute format(
      'create policy %I_admin_all on public.%I for all to authenticated
         using (public.is_admin()) with check (public.is_admin())', t, t);
  end loop;
end $$;

-- blogs ----------------------------------------------------------------------
drop policy if exists blogs_read       on public.blogs;
drop policy if exists blogs_insert_own on public.blogs;
drop policy if exists blogs_update_own on public.blogs;
drop policy if exists blogs_delete_own on public.blogs;
drop policy if exists blogs_admin_all  on public.blogs;

create policy blogs_read on public.blogs
  for select using (status = 'published' or author_id = auth.uid() or public.is_admin());
create policy blogs_insert_own on public.blogs
  for insert to authenticated
  with check (author_id = auth.uid() and upvote_count = 0 and comment_count = 0);
create policy blogs_update_own on public.blogs
  for update to authenticated
  using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy blogs_delete_own on public.blogs
  for delete to authenticated using (author_id = auth.uid());
create policy blogs_admin_all on public.blogs
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- votes ----------------------------------------------------------------------
drop policy if exists votes_read       on public.blog_votes;
drop policy if exists votes_insert_own on public.blog_votes;
drop policy if exists votes_delete_own on public.blog_votes;

create policy votes_read on public.blog_votes for select using (true);
create policy votes_insert_own on public.blog_votes
  for insert to authenticated with check (user_id = auth.uid());
create policy votes_delete_own on public.blog_votes
  for delete to authenticated using (user_id = auth.uid());

-- comments -------------------------------------------------------------------
drop policy if exists comments_read       on public.blog_comments;
drop policy if exists comments_insert_own on public.blog_comments;
drop policy if exists comments_update_own on public.blog_comments;
drop policy if exists comments_delete_own on public.blog_comments;
drop policy if exists comments_admin_all  on public.blog_comments;

create policy comments_read on public.blog_comments for select using (true);
create policy comments_insert_own on public.blog_comments
  for insert to authenticated with check (author_id = auth.uid());
create policy comments_update_own on public.blog_comments
  for update to authenticated
  using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy comments_delete_own on public.blog_comments
  for delete to authenticated using (author_id = auth.uid());
create policy comments_admin_all on public.blog_comments
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- chat: members only, in both directions --------------------------------------
drop policy if exists chat_read       on public.chat_messages;
drop policy if exists chat_insert_own on public.chat_messages;
drop policy if exists chat_delete_own on public.chat_messages;
drop policy if exists chat_admin_all  on public.chat_messages;

create policy chat_read on public.chat_messages
  for select to authenticated using (true);
create policy chat_insert_own on public.chat_messages
  for insert to authenticated with check (user_id = auth.uid());
create policy chat_delete_own on public.chat_messages
  for delete to authenticated using (user_id = auth.uid());
create policy chat_admin_all on public.chat_messages
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Realtime — the chat window subscribes to this.
-- ---------------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.chat_messages;
exception when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- Storage: one public bucket, foldered by feature.
--   posters/  reflections/  blogs/  people/  avatars/
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('jy-media', 'jy-media', true, 52428800)
on conflict (id) do update set public = true, file_size_limit = 52428800;

drop policy if exists jy_media_read   on storage.objects;
drop policy if exists jy_media_write  on storage.objects;
drop policy if exists jy_media_update on storage.objects;
drop policy if exists jy_media_delete on storage.objects;

create policy jy_media_read on storage.objects
  for select using (bucket_id = 'jy-media');
create policy jy_media_write on storage.objects
  for insert to authenticated with check (bucket_id = 'jy-media');
create policy jy_media_update on storage.objects
  for update to authenticated using (bucket_id = 'jy-media' and owner = auth.uid());
create policy jy_media_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'jy-media' and (owner = auth.uid() or public.is_admin()));
