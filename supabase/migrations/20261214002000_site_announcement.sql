alter table public.site_settings
  add column announcement_enabled boolean not null default true,
  add column announcement_message text not null default 'Internship Programme',
  add column announcement_label text not null default 'Explore programme',
  add column announcement_url text not null default '/internship/';
