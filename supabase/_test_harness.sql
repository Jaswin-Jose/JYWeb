-- ============================================================================
-- LOCAL VALIDATION ONLY — never run this against your Supabase project.
--
-- Supabase provides `auth.users`, the `storage` schema, the `anon` /
-- `authenticated` roles and the `supabase_realtime` publication. A vanilla
-- Postgres has none of them, so this stubs just enough of each to let
-- schema.sql + seed.sql run end to end and prove they are valid.
--
--   createdb jy_schema_test
--   psql -v ON_ERROR_STOP=1 -d jy_schema_test \
--        -f supabase/_test_harness.sql -f supabase/schema.sql -f supabase/seed.sql
-- ============================================================================

create extension if not exists "pgcrypto";

-- roles referenced by `to anon, authenticated` in the policies
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
end $$;

-- --- auth ------------------------------------------------------------------
create schema if not exists auth;

create table if not exists auth.users (
  id                  uuid primary key default gen_random_uuid(),
  email               text,
  raw_user_meta_data  jsonb not null default '{}'::jsonb
);

-- Supabase injects the caller's id from the JWT; here it is just NULL, which
-- is exactly what an anonymous request looks like.
create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;

-- --- storage ---------------------------------------------------------------
create schema if not exists storage;

create table if not exists storage.buckets (
  id              text primary key,
  name            text not null,
  public          boolean not null default false,
  file_size_limit bigint
);

create table if not exists storage.objects (
  id        uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets(id),
  name      text,
  owner     uuid
);

alter table storage.objects enable row level security;

-- --- realtime --------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    create publication supabase_realtime;
  end if;
end $$;
