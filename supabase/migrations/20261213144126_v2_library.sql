create table public.publication_authors (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 160),
  photo_url text not null check (photo_url like 'https://%'),
  bio text not null check (length(trim(bio)) between 1 and 3000)
);
alter table public.publications
  add column author_id uuid references public.publication_authors on delete set null,
  add column format text check (format in ('opinion','reports','other'));
create index publications_author_id_idx on public.publications(author_id);

create table public.gallery_albums (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 200),
  description text not null default '' check (length(description) <= 800),
  photos text[] not null check (cardinality(photos) > 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.publication_authors enable row level security;
alter table public.gallery_albums enable row level security;
revoke all on public.publication_authors, public.gallery_albums from anon, authenticated;
grant select on public.publication_authors, public.gallery_albums to anon, authenticated;
grant insert, update, delete on public.publication_authors, public.gallery_albums to authenticated;
create policy public_byline on public.publication_authors for select to anon, authenticated
  using (exists (select 1 from public.publications p where p.author_id = publication_authors.id
    and p.is_published and p.status = 'published'));
create policy public_album on public.gallery_albums for select to anon, authenticated using (is_published);
create policy manage_authors on public.publication_authors for all to authenticated
  using ((select public.can_manage_content())) with check ((select public.can_manage_content()));
create policy manage_albums on public.gallery_albums for all to authenticated
  using ((select public.can_manage_content())) with check ((select public.can_manage_content()));

alter table public.membership_applications
  add column department text,
  drop constraint membership_applications_join_as_check,
  add constraint membership_applications_join_as_check check (join_as in ('member','volunteer','donor','chapter')),
  add constraint chapter_details check (join_as <> 'chapter' or (
    length(trim(coalesce(organization,''))) between 1 and 160 and
    length(trim(coalesce(department,''))) between 1 and 160 and
    length(trim(full_name)) between 1 and 160 and length(trim(city)) between 1 and 160 and
    length(trim(phone)) between 5 and 40 and length(trim(email)) between 3 and 254));
alter policy membership_insert_public_or_auth on public.membership_applications
  to anon, authenticated with check (status = 'pending' and (created_by is null or created_by = (select auth.uid())));
