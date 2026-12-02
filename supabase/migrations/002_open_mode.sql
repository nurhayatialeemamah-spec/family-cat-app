-- ============================================================================
-- MY CATS — Open Mode (Use App Without Login / Account)
-- Run this in Supabase Dashboard > SQL Editor
-- ============================================================================

-- 0. Ensure compatibility if an older schema had family_id NOT NULL
do $$
declare
  tbl text;
begin
  foreach tbl in array array['family_members', 'family_invites', 'cats', 'posts']
  loop
    if exists (
      select 1
      from information_schema.columns
      where table_schema = 'public'
        and table_name = tbl
        and column_name = 'family_id'
    ) then
      execute format('alter table public.%I alter column family_id drop not null', tbl);
    end if;
  end loop;
end $$;

-- Ensure unique index on family_members(user_id) for ON CONFLICT
create unique index if not exists idx_family_members_user_id_unique
  on public.family_members (user_id);

-- 1. Create a shared Guest / Family Profile so all features work without login
insert into auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
values (
  '00000000-0000-0000-0000-000000000000',
  '00000000-0000-0000-0000-000000000000',
  'authenticated',
  'authenticated',
  'family@mycats.local',
  '',
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"full_name":"ครอบครัว MY CATS"}'::jsonb,
  now(),
  now()
)
on conflict (id) do nothing;

insert into public.profiles (id, email, display_name)
values (
  '00000000-0000-0000-0000-000000000000',
  'family@mycats.local',
  'ครอบครัว MY CATS'
)
on conflict (id) do nothing;

insert into public.family_members (user_id, role)
values ('00000000-0000-0000-0000-000000000000', 'owner')
on conflict (user_id) do nothing;

-- 2. Allow open usage across tables (both anon and logged-in users)
drop policy if exists "open_profiles_select" on public.profiles;
create policy "open_profiles_select"
  on public.profiles for select
  to public
  using (true);

drop policy if exists "open_family_members_select" on public.family_members;
create policy "open_family_members_select"
  on public.family_members for select
  to public
  using (true);

drop policy if exists "open_cats_all" on public.cats;
create policy "open_cats_all"
  on public.cats for all
  to public
  using (true)
  with check (true);

drop policy if exists "open_posts_all" on public.posts;
create policy "open_posts_all"
  on public.posts for all
  to public
  using (true)
  with check (true);

drop policy if exists "open_post_photos_all" on public.post_photos;
create policy "open_post_photos_all"
  on public.post_photos for all
  to public
  using (true)
  with check (true);

drop policy if exists "open_post_cats_all" on public.post_cats;
create policy "open_post_cats_all"
  on public.post_cats for all
  to public
  using (true)
  with check (true);

drop policy if exists "open_post_likes_all" on public.post_likes;
create policy "open_post_likes_all"
  on public.post_likes for all
  to public
  using (true)
  with check (true);

drop policy if exists "open_post_comments_all" on public.post_comments;
create policy "open_post_comments_all"
  on public.post_comments for all
  to public
  using (true)
  with check (true);

drop policy if exists "open_post_favorites_all" on public.post_favorites;
create policy "open_post_favorites_all"
  on public.post_favorites for all
  to public
  using (true)
  with check (true);

-- 3. Allow upload & delete in Storage bucket 'cat-photos'
drop policy if exists "open_cat_photos_upload" on storage.objects;
create policy "open_cat_photos_upload"
  on storage.objects for insert
  to public
  with check (bucket_id = 'cat-photos');

drop policy if exists "open_cat_photos_delete" on storage.objects;
create policy "open_cat_photos_delete"
  on storage.objects for delete
  to public
  using (bucket_id = 'cat-photos');
