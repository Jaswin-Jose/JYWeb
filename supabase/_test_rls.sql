-- ============================================================================
-- LOCAL VALIDATION ONLY. Behavioural tests for the RLS model.
-- Run after _test_harness.sql + schema.sql. See _test_harness.sql for how.
--
-- Every block asserts and raises on failure, so a clean run means every
-- security property below actually holds in Postgres — not just on paper.
-- ============================================================================

-- Supabase grants these to anon/authenticated by default; a bare Postgres
-- does not, and RLS only applies on top of GRANTs.
grant usage on schema public to anon, authenticated;
grant all on all tables in schema public to anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;

-- Two fixture users.
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'member@test.local'),
  ('22222222-2222-2222-2222-222222222222', 'admin@test.local')
on conflict do nothing;

update public.profiles set role = 'admin'
where id = '22222222-2222-2222-2222-222222222222';

do $$
declare
  member uuid := '11111111-1111-1111-1111-111111111111';
  admin  uuid := '22222222-2222-2222-2222-222222222222';
  n      integer;
  blog   uuid;
  ok     boolean;
begin
  -- ===================== ANONYMOUS =====================
  set local role anon;
  perform set_config('request.jwt.claim.sub', '', true);

  insert into public.prayer_requests (intention, is_anonymous)
  values ('anon may post an intention', true);
  raise notice 'PASS  anon can post a prayer request';

  select count(*) into n from public.chat_messages;
  if n <> 0 then raise exception 'FAIL anon read % chat rows', n; end if;
  raise notice 'PASS  anon sees no chat messages';

  begin
    insert into public.blogs (author_id, title, slug, body)
    values (member, 'anon should not manage this', 'x1', 'nope');
    raise exception 'FAIL anon inserted a blog';
  exception when insufficient_privilege then
    raise notice 'PASS  anon blocked from writing a blog';
  end;

  begin
    insert into public.notices (title) values ('anon notice');
    raise exception 'FAIL anon inserted a notice';
  exception when insufficient_privilege then
    raise notice 'PASS  anon blocked from writing a notice';
  end;

  select count(*) into n from public.daily_prayers;
  if n = 0 then raise exception 'FAIL anon cannot read daily_prayers'; end if;
  raise notice 'PASS  anon can read public content (% prayers)', n;

  -- ===================== MEMBER =====================
  reset role;
  set local role authenticated;
  perform set_config('request.jwt.claim.sub', member::text, true);

  -- the headline guarantee: no self-promotion.
  -- A failing WITH CHECK raises insufficient_privilege (42501), so this must
  -- either throw or leave the role untouched — never quietly promote.
  begin
    update public.profiles set role = 'admin' where id = member;
    select role = 'admin' into ok from public.profiles where id = member;
    if ok then raise exception 'FAIL member promoted themselves to admin'; end if;
    raise notice 'PASS  member self-promotion silently filtered out';
  exception when insufficient_privilege then
    raise notice 'PASS  member self-promotion rejected by WITH CHECK';
  end;

  update public.profiles set full_name = 'Renamed' where id = member;
  raise notice 'PASS  member can still edit their own profile';

  begin
    update public.profiles set full_name = 'hacked' where id = admin;
    if found then raise exception 'FAIL member edited another profile'; end if;
    raise notice 'PASS  member cannot edit another profile';
  end;

  insert into public.blogs (author_id, title, slug, body)
  values (member, 'A member post', 'member-post', 'body text')
  returning id into blog;
  raise notice 'PASS  member can publish a blog';

  begin
    insert into public.blogs (author_id, title, slug, body)
    values (admin, 'forged', 'forged', 'body');
    raise exception 'FAIL member forged authorship';
  exception when insufficient_privilege then
    raise notice 'PASS  member cannot post as someone else';
  end;

  begin
    insert into public.notices (title) values ('member notice');
    raise exception 'FAIL member inserted a notice';
  exception when insufficient_privilege then
    raise notice 'PASS  member blocked from admin-curated tables';
  end;

  -- counter triggers
  insert into public.blog_votes (blog_id, user_id) values (blog, member);
  select upvote_count into n from public.blogs where id = blog;
  if n <> 1 then raise exception 'FAIL upvote trigger gave %', n; end if;

  delete from public.blog_votes where blog_id = blog and user_id = member;
  select upvote_count into n from public.blogs where id = blog;
  if n <> 0 then raise exception 'FAIL upvote decrement gave %', n; end if;
  raise notice 'PASS  upvote counter trigger increments and decrements';

  insert into public.blog_comments (blog_id, author_id, body)
  values (blog, member, 'nice one');
  select comment_count into n from public.blogs where id = blog;
  if n <> 1 then raise exception 'FAIL comment trigger gave %', n; end if;
  raise notice 'PASS  comment counter trigger works';

  select count(*) into n from public.chat_messages;
  raise notice 'PASS  member can read chat (% rows)', n;

  -- ===================== ADMIN =====================
  reset role;
  set local role authenticated;
  perform set_config('request.jwt.claim.sub', admin::text, true);

  insert into public.notices (title, is_pinned) values ('Admin notice', true);
  raise notice 'PASS  admin can pin a notice';

  insert into public.reflections (title, gathering_date, body)
  values ('Admin reflection', current_date, 'The word.');
  raise notice 'PASS  admin can post a reflection';

  update public.profiles set role = 'admin' where id = member;
  select role = 'admin' into ok from public.profiles where id = member;
  if not ok then raise exception 'FAIL admin could not promote a member'; end if;
  raise notice 'PASS  admin can promote a member';
  update public.profiles set role = 'member' where id = member;

  reset role;
  raise notice '--- all RLS assertions passed ---';
end $$;

-- pray_for() must bump the counter without any UPDATE grant on the table.
do $$
declare
  target uuid;
  before integer;
  after_ integer;
begin
  set local role anon;
  perform set_config('request.jwt.claim.sub', '', true);

  select id, pray_count into target, before from public.prayer_requests limit 1;
  select public.pray_for(target) into after_;

  if after_ <> before + 1 then
    raise exception 'FAIL pray_for: % -> %', before, after_;
  end if;
  raise notice 'PASS  anon pray_for() bumped % to %', before, after_;

  -- With no UPDATE policy for anon, RLS matches zero rows *silently* rather
  -- than raising, so assert on the stored value rather than on an exception.
  begin
    update public.prayer_requests set pray_count = 9999 where id = target;
  exception when insufficient_privilege then
    null;
  end;

  select pray_count into after_ from public.prayer_requests where id = target;
  if after_ = 9999 then
    raise exception 'FAIL anon updated pray_count directly';
  end if;
  raise notice 'PASS  anon cannot update pray_count directly (still %)', after_;

  reset role;
end $$;
