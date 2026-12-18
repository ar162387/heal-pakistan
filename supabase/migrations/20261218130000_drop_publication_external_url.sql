-- Apply only once the site reading published_links is live; older builds select external_url.
alter table public.publications drop column external_url;
