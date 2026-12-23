-- ============================================================================
-- Zuno — Non-destructive Migration: Add full_name to profiles
--
-- Safe to run on an existing database. Does NOT delete or alter any existing
-- user accounts, statuses, or profile data.
--
-- Run in the Supabase dashboard: SQL Editor → New query → Run.
-- ============================================================================

-- 1. Add full_name column (nullable so existing rows remain untouched).
alter table public.profiles
  add column if not exists full_name text;

-- 2. Backfill full_name from auth.users metadata if any already exists.
update public.profiles p
set full_name = nullif(trim(u.raw_user_meta_data ->> 'full_name'), '')
from auth.users u
where u.id = p.id
  and (p.full_name is null or trim(p.full_name) = '')
  and nullif(trim(u.raw_user_meta_data ->> 'full_name'), '') is not null;

-- 3. Update sign-up trigger to save full_name automatically.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, status, decided_at)
  values (
    new.id,
    new.email,
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    case
      when lower(new.email) = 'arghadeeppakhira@gmail.com' then 'approved'
      else 'pending'
    end,
    case
      when lower(new.email) = 'arghadeeppakhira@gmail.com' then now()
      else null
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- 4. Safe RPC so a signed-in user can update ONLY their own full_name
--    (cannot modify status, email, or other users' rows).
create or replace function public.update_own_full_name(new_name text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  update public.profiles
  set full_name = nullif(trim(new_name), '')
  where id = auth.uid();
end;
$$;

grant execute on function public.update_own_full_name(text) to authenticated;
