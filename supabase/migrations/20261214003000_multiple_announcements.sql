-- NULL preserves the legacy message until the first list edit. [] explicitly hides the strip.
alter table public.site_settings
  add column announcements jsonb check (jsonb_typeof(announcements) = 'array');
