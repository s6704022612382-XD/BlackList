create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  username_key text generated always as (
    lower(regexp_replace(btrim(username), '\s+', ' ', 'g'))
  ) stored unique,
  created_at timestamptz not null default now()
);

with ranked_users as (
  select
    id,
    regexp_replace(btrim(raw_user_meta_data ->> 'full_name'), '\s+', ' ', 'g') as username,
    row_number() over (
      partition by lower(regexp_replace(btrim(raw_user_meta_data ->> 'full_name'), '\s+', ' ', 'g'))
      order by created_at, id
    ) as username_rank
  from auth.users
  where nullif(btrim(raw_user_meta_data ->> 'full_name'), '') is not null
)
insert into public.profiles (user_id, username)
select id, username
from ranked_users
where username_rank = 1
on conflict do nothing;

alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;

create or replace function public.is_username_available(candidate_username text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select nullif(btrim(candidate_username), '') is not null
    and not exists (
      select 1
      from public.profiles
      where username_key = lower(regexp_replace(btrim(candidate_username), '\s+', ' ', 'g'))
    );
$$;

revoke all on function public.is_username_available(text) from public;
grant execute on function public.is_username_available(text) to anon, authenticated;

create or replace function public.create_auth_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_username text;
begin
  requested_username := coalesce(
    nullif(regexp_replace(btrim(new.raw_user_meta_data ->> 'full_name'), '\s+', ' ', 'g'), ''),
    'user-' || left(new.id::text, 8)
  );

  insert into public.profiles (user_id, username)
  values (new.id, requested_username);

  return new;
end;
$$;

drop trigger if exists create_profile_for_auth_user on auth.users;
create trigger create_profile_for_auth_user
after insert on auth.users
for each row execute function public.create_auth_user_profile();