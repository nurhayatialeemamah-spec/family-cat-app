-- ============================================================================
-- MY CATS — Phase 2: Database Schema, Storage Bucket, RLS & Invite System
-- Run this script in Supabase Dashboard > SQL Editor
-- ============================================================================

-- 1. Extensions
create extension if not exists pgcrypto;

-- 2. Tables
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.family_members (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now()
);

create table if not exists public.family_invites (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  email text,
  role text not null default 'member' check (role in ('owner', 'member')),
  created_by uuid not null references public.profiles (id) on delete cascade,
  used_by uuid references public.profiles (id) on delete set null,
  used_at timestamptz,
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now()
);

create table if not exists public.cats (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  nickname text,
  breed text,
  birth_date date,
  bio text,
  avatar_url text,
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  caption text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.post_photos (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  storage_path text not null,
  public_url text not null,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.post_cats (
  post_id uuid not null references public.posts (id) on delete cascade,
  cat_id uuid not null references public.cats (id) on delete cascade,
  primary key (post_id, cat_id)
);

create table if not exists public.post_likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.post_favorites (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- 3. Indexes
create index if not exists idx_posts_created_at on public.posts (created_at desc);
create index if not exists idx_post_photos_post_id on public.post_photos (post_id, display_order);
create index if not exists idx_post_comments_post_id on public.post_comments (post_id, created_at asc);
create index if not exists idx_family_invites_code on public.family_invites (code);

-- 4. Helper Functions (security definer so RLS checks avoid recursion)
drop function if exists public.is_family_member(uuid) cascade;
create or replace function public.is_family_member(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.family_members
    where user_id = uid
  );
$$;

drop function if exists public.is_family_owner(uuid) cascade;
create or replace function public.is_family_owner(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.family_members
    where user_id = uid
      and role = 'owner'
  );
$$;

-- Updated-at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_posts_updated_at on public.posts;
create trigger trg_posts_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

drop trigger if exists trg_post_comments_updated_at on public.post_comments;
create trigger trg_post_comments_updated_at
  before update on public.post_comments
  for each row execute function public.set_updated_at();

-- 5. Auto-create profile & assign first Family Owner on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_display_name text;
  v_avatar_url text;
  v_invite_code text;
  v_invite record;
  v_has_owner boolean;
begin
  v_display_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(coalesce(new.email, ''), '@', 1)
  );
  v_avatar_url := new.raw_user_meta_data ->> 'avatar_url';
  v_invite_code := nullif(trim(coalesce(new.raw_user_meta_data ->> 'invite_code', '')), '');

  insert into public.profiles (id, email, display_name, avatar_url)
  values (new.id, coalesce(new.email, ''), v_display_name, v_avatar_url)
  on conflict (id) do update
    set email = excluded.email,
        display_name = coalesce(public.profiles.display_name, excluded.display_name),
        avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url);

  select exists (select 1 from public.family_members) into v_has_owner;

  -- Very first user automatically becomes the Family Owner
  if not v_has_owner then
    insert into public.family_members (user_id, role)
    values (new.id, 'owner')
    on conflict (user_id) do nothing;
    return new;
  end if;

  -- Otherwise, check if they registered with a valid invite code
  if v_invite_code is not null then
    select *
    into v_invite
    from public.family_invites
    where upper(code) = upper(v_invite_code)
      and used_at is null
      and expires_at > now()
      and (email is null or lower(email) = lower(coalesce(new.email, '')))
    limit 1;

    if found then
      insert into public.family_members (user_id, role)
      values (new.id, v_invite.role)
      on conflict (user_id) do nothing;

      update public.family_invites
      set used_by = new.id,
          used_at = now()
      where id = v_invite.id;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 6. RPC for accepting an invite after login/registration
drop function if exists public.accept_family_invite(text) cascade;
create or replace function public.accept_family_invite(invite_code text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_user_email text;
  v_invite record;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  if public.is_family_member(v_uid) then
    return 'already_member';
  end if;

  select email into v_user_email from public.profiles where id = v_uid;

  select *
  into v_invite
  from public.family_invites
  where upper(code) = upper(trim(invite_code))
    and used_at is null
    and expires_at > now()
    and (email is null or lower(email) = lower(coalesce(v_user_email, '')))
  limit 1;

  if not found then
    raise exception 'Invalid or expired invite code';
  end if;

  insert into public.family_members (user_id, role)
  values (v_uid, v_invite.role)
  on conflict (user_id) do nothing;

  update public.family_invites
  set used_by = v_uid,
      used_at = now()
  where id = v_invite.id;

  return v_invite.role;
end;
$$;

-- 7. Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.family_members enable row level security;
alter table public.family_invites enable row level security;
alter table public.cats enable row level security;
alter table public.posts enable row level security;
alter table public.post_photos enable row level security;
alter table public.post_cats enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_comments enable row level security;
alter table public.post_favorites enable row level security;

-- Profiles Policies
drop policy if exists "profiles_select_self_or_family" on public.profiles;
create policy "profiles_select_self_or_family"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_family_member());

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Family Members Policies
drop policy if exists "family_members_select_self_or_family" on public.family_members;
create policy "family_members_select_self_or_family"
  on public.family_members for select
  to authenticated
  using (user_id = auth.uid() or public.is_family_member());

drop policy if exists "family_members_owner_manage" on public.family_members;
create policy "family_members_owner_manage"
  on public.family_members for all
  to authenticated
  using (public.is_family_owner())
  with check (public.is_family_owner());

-- Family Invites Policies (Owner can create, view, delete invites)
drop policy if exists "family_invites_owner_all" on public.family_invites;
create policy "family_invites_owner_all"
  on public.family_invites for all
  to authenticated
  using (public.is_family_owner())
  with check (public.is_family_owner());

-- Cats Policies
drop policy if exists "cats_family_select" on public.cats;
create policy "cats_family_select"
  on public.cats for select
  to authenticated
  using (public.is_family_member());

drop policy if exists "cats_family_insert" on public.cats;
create policy "cats_family_insert"
  on public.cats for insert
  to authenticated
  with check (public.is_family_member() and created_by = auth.uid());

drop policy if exists "cats_owner_or_creator_update" on public.cats;
create policy "cats_owner_or_creator_update"
  on public.cats for update
  to authenticated
  using (public.is_family_owner() or created_by = auth.uid())
  with check (public.is_family_owner() or created_by = auth.uid());

drop policy if exists "cats_owner_delete" on public.cats;
create policy "cats_owner_delete"
  on public.cats for delete
  to authenticated
  using (public.is_family_owner() or created_by = auth.uid());

-- Posts Policies
drop policy if exists "posts_family_select" on public.posts;
create policy "posts_family_select"
  on public.posts for select
  to authenticated
  using (public.is_family_member());

drop policy if exists "posts_family_insert" on public.posts;
create policy "posts_family_insert"
  on public.posts for insert
  to authenticated
  with check (public.is_family_member() and author_id = auth.uid());

drop policy if exists "posts_author_update" on public.posts;
create policy "posts_author_update"
  on public.posts for update
  to authenticated
  using (author_id = auth.uid())
  with check (author_id = auth.uid());

drop policy if exists "posts_author_or_owner_delete" on public.posts;
create policy "posts_author_or_owner_delete"
  on public.posts for delete
  to authenticated
  using (author_id = auth.uid() or public.is_family_owner());

-- Post Photos Policies
drop policy if exists "post_photos_family_select" on public.post_photos;
create policy "post_photos_family_select"
  on public.post_photos for select
  to authenticated
  using (public.is_family_member());

drop policy if exists "post_photos_author_insert" on public.post_photos;
create policy "post_photos_author_insert"
  on public.post_photos for insert
  to authenticated
  with check (
    public.is_family_member()
    and exists (
      select 1 from public.posts p
      where p.id = post_id and p.author_id = auth.uid()
    )
  );

drop policy if exists "post_photos_author_or_owner_delete" on public.post_photos;
create policy "post_photos_author_or_owner_delete"
  on public.post_photos for delete
  to authenticated
  using (
    public.is_family_owner()
    or exists (
      select 1 from public.posts p
      where p.id = post_id and p.author_id = auth.uid()
    )
  );

-- Post Cats Policies
drop policy if exists "post_cats_family_select" on public.post_cats;
create policy "post_cats_family_select"
  on public.post_cats for select
  to authenticated
  using (public.is_family_member());

drop policy if exists "post_cats_author_manage" on public.post_cats;
create policy "post_cats_author_manage"
  on public.post_cats for all
  to authenticated
  using (
    exists (
      select 1 from public.posts p
      where p.id = post_id and p.author_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.posts p
      where p.id = post_id and p.author_id = auth.uid()
    )
  );

-- Post Likes Policies
drop policy if exists "post_likes_family_select" on public.post_likes;
create policy "post_likes_family_select"
  on public.post_likes for select
  to authenticated
  using (public.is_family_member());

drop policy if exists "post_likes_self_insert" on public.post_likes;
create policy "post_likes_self_insert"
  on public.post_likes for insert
  to authenticated
  with check (public.is_family_member() and user_id = auth.uid());

drop policy if exists "post_likes_self_delete" on public.post_likes;
create policy "post_likes_self_delete"
  on public.post_likes for delete
  to authenticated
  using (user_id = auth.uid());

-- Post Comments Policies
drop policy if exists "post_comments_family_select" on public.post_comments;
create policy "post_comments_family_select"
  on public.post_comments for select
  to authenticated
  using (public.is_family_member());

drop policy if exists "post_comments_family_insert" on public.post_comments;
create policy "post_comments_family_insert"
  on public.post_comments for insert
  to authenticated
  with check (public.is_family_member() and author_id = auth.uid());

drop policy if exists "post_comments_author_update" on public.post_comments;
create policy "post_comments_author_update"
  on public.post_comments for update
  to authenticated
  using (author_id = auth.uid())
  with check (author_id = auth.uid());

drop policy if exists "post_comments_author_or_owner_delete" on public.post_comments;
create policy "post_comments_author_or_owner_delete"
  on public.post_comments for delete
  to authenticated
  using (author_id = auth.uid() or public.is_family_owner());

-- Post Favorites Policies
drop policy if exists "post_favorites_self_select" on public.post_favorites;
create policy "post_favorites_self_select"
  on public.post_favorites for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "post_favorites_self_insert" on public.post_favorites;
create policy "post_favorites_self_insert"
  on public.post_favorites for insert
  to authenticated
  with check (public.is_family_member() and user_id = auth.uid());

drop policy if exists "post_favorites_self_delete" on public.post_favorites;
create policy "post_favorites_self_delete"
  on public.post_favorites for delete
  to authenticated
  using (user_id = auth.uid());

-- 8. Storage Bucket & Storage RLS Policies
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'cat-photos',
  'cat-photos',
  true,
  10485760, -- 10MB per image
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic']
)
on conflict (id) do nothing;

drop policy if exists "cat_photos_public_read" on storage.objects;
create policy "cat_photos_public_read"
  on storage.objects for select
  to public
  using (bucket_id = 'cat-photos');

drop policy if exists "cat_photos_family_upload" on storage.objects;
create policy "cat_photos_family_upload"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'cat-photos'
    and public.is_family_member()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "cat_photos_owner_or_author_delete" on storage.objects;
create policy "cat_photos_owner_or_author_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'cat-photos'
    and (
      public.is_family_owner()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

-- 9. Enable Realtime for Feed, Likes & Comments
do $$
begin
  alter publication supabase_realtime add table public.posts;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.post_likes;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.post_comments;
exception when duplicate_object then null;
end $$;
