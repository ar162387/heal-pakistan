-- Editable leadership role labels (defaults preserve current fixed titles) + optional chapter background image

alter table public.chapters
  add column if not exists president_role_label text not null default 'President',
  add column if not exists vice_president_role_label text not null default 'Vice President',
  add column if not exists general_secretary_role_label text not null default 'General Secretary',
  add column if not exists media_head_role_label text not null default 'Media Head',
  add column if not exists background_image_url text;
