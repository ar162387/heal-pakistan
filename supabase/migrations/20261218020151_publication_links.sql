-- A publication can appear in several outlets: [{ "name": "Dawn", "url": "https://..." }]
alter table public.publications
  add column published_links jsonb not null default '[]'
  check (jsonb_typeof(published_links) = 'array');

update public.publications
set published_links = jsonb_build_array(jsonb_build_object(
  'name', case split_part(split_part(external_url, '://', 2), '/', 1)
    when 'icep.org.pk' then 'ICEP'
    when 'kmsnews.org' then 'Kashmir Media Service'
    else regexp_replace(split_part(split_part(external_url, '://', 2), '/', 1), '^www\.', '')
  end,
  'url', trim(external_url)
))
where trim(external_url) ~* '^https?://';
