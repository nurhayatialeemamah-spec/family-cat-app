-- ============================================================================
-- MY SPACE — Phase 2: Device-based Identity, Cat Owners & Short Video Support
-- Run this in Supabase Dashboard > SQL Editor
-- ============================================================================

-- 1. Device Profiles (identify each family member's phone/browser without forced login)
create table if not exists public.device_profiles (
  device_id text primary key,
  display_name text not null,
  avatar_url text,
  role text not null default 'member' check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_device_profiles_updated_at on public.device_profiles;
create trigger trg_device_profiles_updated_at
  before update on public.device_profiles
  for each row execute function public.set_updated_at();

alter table public.device_profiles enable row level security;

drop policy if exists "open_device_profiles_all" on public.device_profiles;
create policy "open_device_profiles_all"
  on public.device_profiles for all
  to public
  using (true)
  with check (true);

-- 2. Add device_id to posts & comments so we know who posted/commented on each phone
alter table public.posts
  add column if not exists device_id text references public.device_profiles (device_id) on delete set null;

alter table public.post_comments
  add column if not exists device_id text references public.device_profiles (device_id) on delete set null;

create index if not exists idx_posts_device_id on public.posts (device_id);

-- 3. Add owner_device_id & owner_name to cats
alter table public.cats
  add column if not exists owner_device_id text references public.device_profiles (device_id) on delete set null,
  add column if not exists owner_name text;

-- 4. Support per-device Likes & Favorites using actor_id (auth user_id or device_id)
alter table public.post_likes
  add column if not exists actor_id text;

update public.post_likes
set actor_id = coalesce(actor_id, user_id::text)
where actor_id is null;

alter table public.post_likes
  alter column actor_id set not null;

alter table public.post_likes
  drop constraint if exists post_likes_pkey;

alter table public.post_likes
  add primary key (post_id, actor_id);

alter table public.post_favorites
  add column if not exists actor_id text;

update public.post_favorites
set actor_id = coalesce(actor_id, user_id::text)
where actor_id is null;

alter table public.post_favorites
  alter column actor_id set not null;

alter table public.post_favorites
  drop constraint if exists post_favorites_pkey;

alter table public.post_favorites
  add primary key (post_id, actor_id);

-- 5. Support short videos in post_photos and Storage bucket 'cat-photos' (up to 25MB)
alter table public.post_photos
  add column if not exists media_type text not null default 'image' check (media_type in ('image', 'video'));

update storage.buckets
set
  file_size_limit = 26214400, -- 25MB for short videos & high-res photos
  allowed_mime_types = array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/heic',
    'video/mp4',
    'video/webm',
    'video/quicktime'
  ]
where id = 'cat-photos';
