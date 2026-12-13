-- Freeze the public URL at creation, even when the headline changes.
create function public.assign_public_slug() returns trigger
language plpgsql set search_path = '' as $$
declare
  stem text;
  taken boolean;
  suffix integer := 1;
begin
  if tg_op = 'UPDATE' and old.slug is not null then
    new.slug := old.slug;
    return new;
  end if;
  stem := lower(to_jsonb(new)->>tg_argv[0]);
  stem := regexp_replace(stem, '[''’]', '', 'g');
  stem := trim(both '-' from left(regexp_replace(stem, '[^[:alnum:]]+', '-', 'g'), 100));
  if coalesce(stem, '') = '' or stem ~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' then
    stem := tg_argv[1];
  end if;
  perform pg_advisory_xact_lock(tg_relid::integer, hashtext(stem));
  new.slug := stem;
  loop
    execute format('select exists(select 1 from public.%I where slug = $1)', tg_table_name)
      into taken using new.slug;
    exit when not taken;
    suffix := suffix + 1;
    new.slug := stem || '-' || suffix;
  end loop;
  return new;
end
$$;
revoke all on function public.assign_public_slug() from public, anon, authenticated;

alter table public.publications add column slug text unique;
alter table public.publication_authors add column slug text unique;
alter table public.gallery_albums add column slug text unique;
create trigger public_slug before insert or update of slug on public.publications
  for each row execute function public.assign_public_slug('title','publication');
create trigger public_slug before insert or update of slug on public.publication_authors
  for each row execute function public.assign_public_slug('name','author');
create trigger public_slug before insert or update of slug on public.gallery_albums
  for each row execute function public.assign_public_slug('title','album');
update public.publications set slug = null where slug is null;
update public.publication_authors set slug = null where slug is null;
update public.gallery_albums set slug = null where slug is null;
alter table public.publications alter column slug set not null;
alter table public.publication_authors alter column slug set not null;
alter table public.gallery_albums alter column slug set not null;
notify pgrst, 'reload schema';
