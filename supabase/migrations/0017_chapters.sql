-- Chapters feature: university chapters with fixed leadership roles + open-ended member list

create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null default concat('chapter-', replace(gen_random_uuid()::text, '-', '')),
  logo_url text,
  president_name text,
  president_image_url text,
  vice_president_name text,
  vice_president_image_url text,
  general_secretary_name text,
  general_secretary_image_url text,
  media_head_name text,
  media_head_image_url text,
  is_published boolean not null default true,
  created_by uuid references public.admin_users(user_id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists chapters_is_published_idx on public.chapters (is_published);

create table if not exists public.chapter_members (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  name text not null,
  image_url text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists chapter_members_chapter_id_idx on public.chapter_members (chapter_id);

alter table public.chapters enable row level security;
alter table public.chapter_members enable row level security;

-- Chapters RLS
create policy "chapters_select_public"
on public.chapters
for select
using (is_published = true);

create policy "chapters_select_admins"
on public.chapters
for select
using (can_manage_content());

create policy "chapters_insert_admins"
on public.chapters
for insert
with check (can_manage_content() and created_by = auth.uid());

create policy "chapters_update_admins"
on public.chapters
for update
using (can_manage_content())
with check (can_manage_content());

create policy "chapters_delete_admins"
on public.chapters
for delete
using (can_manage_content());

-- Chapter members RLS
create policy "chapter_members_select_public"
on public.chapter_members
for select
using (
  exists (
    select 1 from public.chapters c
    where c.id = chapter_id
      and c.is_published = true
  )
  or can_manage_content()
);

create policy "chapter_members_insert_admins"
on public.chapter_members
for insert
with check (can_manage_content());

create policy "chapter_members_update_admins"
on public.chapter_members
for update
using (can_manage_content())
with check (can_manage_content());

create policy "chapter_members_delete_admins"
on public.chapter_members
for delete
using (can_manage_content());
