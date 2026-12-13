-- The roster label connects existing alumni records without changing their batch or role.
create table public.internship_batches (
  id uuid primary key default gen_random_uuid(),
  roster_label text not null check (length(trim(roster_label)) between 1 and 150),
  title text not null check (length(trim(title)) between 1 and 150),
  description text not null default '' check (length(description) <= 5000),
  starts_on date not null,
  ends_on date not null check (ends_on >= starts_on),
  is_published boolean not null default false,
  accepting boolean not null default false,
  opens_on date,
  closes_on date,
  fields jsonb not null default '[]' check (jsonb_typeof(fields) = 'array' and jsonb_array_length(fields) <= 40),
  check (opens_on <= closes_on and closes_on <= ends_on and opens_on <= ends_on),
  check (not accepting or jsonb_array_length(fields) > 0)
);
create unique index internship_roster_key on public.internship_batches
  (lower(trim(regexp_replace(roster_label, '[^[:alnum:]]+', ' ', 'g'))));

create table public.internship_applications (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.internship_batches(id),
  fields jsonb not null,
  answers jsonb not null check (jsonb_typeof(answers) = 'object'),
  status text not null default 'pending' check (status in ('pending','shortlisted','accepted','declined')),
  created_at timestamptz not null default now()
);
create index internship_applications_batch_date on public.internship_applications(batch_id,created_at desc);

alter table public.internship_batches enable row level security;
alter table public.internship_applications enable row level security;
revoke all on public.internship_batches, public.internship_applications from public, anon, authenticated;
grant select on public.internship_batches to anon, authenticated;
grant insert, update (title,description,starts_on,ends_on,is_published,accepting,opens_on,closes_on,fields)
  on public.internship_batches to authenticated;
grant insert (batch_id,fields,answers) on public.internship_applications to anon, authenticated;
grant select, update (status) on public.internship_applications to authenticated;

create policy internship_public on public.internship_batches for select to anon, authenticated using (is_published);
create policy internship_editors on public.internship_batches for all to authenticated
  using ((select public.can_manage_content())) with check ((select public.can_manage_content()));
create policy internship_reviewers on public.internship_applications for select to authenticated
  using ((select public.can_manage_content()));
create policy internship_decisions on public.internship_applications for update to authenticated
  using ((select public.can_manage_content())) with check ((select public.can_manage_content()));
create policy internship_submit on public.internship_applications for insert to anon, authenticated
  with check (status = 'pending' and exists (
    select 1 from public.internship_batches b
    where b.id = batch_id and b.is_published and b.accepting and b.fields = internship_applications.fields
      and (now() at time zone 'Asia/Karachi')::date between coalesce(b.opens_on,'-infinity'::date)
        and coalesce(b.closes_on,b.ends_on)
  ));

-- Keep a validated form snapshot so edits cannot change the meaning of earlier answers.
create function public.validate_internship_form() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  field jsonb;
  keys text[] := '{}';
  answer text;
begin
  for field in select jsonb_array_elements(new.fields) loop
    if coalesce(field->>'id','') !~ '^[a-zA-Z0-9_-]{1,64}$' or field->>'id' = any(keys)
      or length(trim(coalesce(field->>'label',''))) not between 1 and 160
      or coalesce(field->>'type','') not in ('text','email','tel','textarea','select','date','url')
      or jsonb_typeof(field->'required') is distinct from 'boolean'
      or (field->>'type' = 'select' and (jsonb_typeof(field->'options') is distinct from 'array'
        or jsonb_array_length(field->'options') not between 1 and 100)) then
      raise exception 'Invalid internship question';
    end if;
    keys := array_append(keys,field->>'id');
    if tg_table_name = 'internship_applications' then
      answer := trim(coalesce(new.answers->>(field->>'id'),''));
      if (new.answers ? (field->>'id') and jsonb_typeof(new.answers->(field->>'id')) <> 'string')
        or ((field->>'required')::boolean and answer !~ '[^[:space:]]')
        or length(answer) > (case when field->>'type' = 'textarea' then 5000 else 500 end)
        or (answer <> '' and case field->>'type'
          when 'select' then not ((field->'options') ? answer)
          when 'email' then answer !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
          when 'url' then answer !~* '^https?://[^[:space:]]+$'
          when 'date' then answer !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or answer::date is null
          else false end) then
        raise exception 'Invalid answer for %',field->>'label';
      end if;
    end if;
  end loop;
  if tg_table_name = 'internship_applications' then
    if new.answers - keys <> '{}'::jsonb then raise exception 'Unknown question'; end if;
  end if;
  return new;
end $$;
revoke execute on function public.validate_internship_form() from public,anon,authenticated;
create trigger validate_internship_questions before insert or update of fields on public.internship_batches
  for each row execute function public.validate_internship_form();
create trigger validate_internship_answers before insert on public.internship_applications
  for each row execute function public.validate_internship_form();
