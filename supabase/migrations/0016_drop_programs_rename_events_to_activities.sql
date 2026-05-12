-- Remove programs feature; rename events + gallery to activities naming

-- Programs
drop policy if exists "programs_delete_admins" on public.programs;
drop policy if exists "programs_update_admins" on public.programs;
drop policy if exists "programs_insert_admins" on public.programs;
drop policy if exists "programs_select_admins" on public.programs;
drop policy if exists "programs_select_public" on public.programs;
drop table if exists public.programs;

-- Events → activities (drop policies first because expressions reference table names)
drop policy if exists "event_gallery_delete_admins" on public.event_gallery_images;
drop policy if exists "event_gallery_update_admins" on public.event_gallery_images;
drop policy if exists "event_gallery_insert_admins" on public.event_gallery_images;
drop policy if exists "event_gallery_select_public" on public.event_gallery_images;

drop policy if exists "events_delete_admins" on public.events;
drop policy if exists "events_update_admins" on public.events;
drop policy if exists "events_insert_admins" on public.events;
drop policy if exists "events_select_admins" on public.events;
drop policy if exists "events_select_public" on public.events;

alter table public.events rename to activities;
alter index events_starts_at_idx rename to activities_starts_at_idx;
alter index events_is_featured_idx rename to activities_is_featured_idx;

alter table public.event_gallery_images rename column event_id to activity_id;
alter table public.event_gallery_images rename to activity_gallery_images;
alter index event_gallery_event_id_idx rename to activity_gallery_activity_id_idx;
alter index event_gallery_sort_idx rename to activity_gallery_sort_idx;

alter table public.activities alter column slug drop default;
alter table public.activities alter column slug set default concat('activity-', replace(gen_random_uuid()::text, '-', ''));

-- RLS for activities
create policy "activities_select_public"
on public.activities
for select
using (is_published = true);

create policy "activities_select_admins"
on public.activities
for select
using (can_manage_content());

create policy "activities_insert_admins"
on public.activities
for insert
with check (can_manage_content() and created_by = auth.uid());

create policy "activities_update_admins"
on public.activities
for update
using (can_manage_content())
with check (can_manage_content());

create policy "activities_delete_admins"
on public.activities
for delete
using (can_manage_content());

-- Gallery
create policy "activity_gallery_select_public"
on public.activity_gallery_images
for select
using (
  exists (
    select 1 from public.activities a
    where a.id = activity_id
      and a.is_published = true
  )
  or can_manage_content()
);

create policy "activity_gallery_insert_admins"
on public.activity_gallery_images
for insert
with check (can_manage_content());

create policy "activity_gallery_update_admins"
on public.activity_gallery_images
for update
using (can_manage_content())
with check (can_manage_content());

create policy "activity_gallery_delete_admins"
on public.activity_gallery_images
for delete
using (can_manage_content());
