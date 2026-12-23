-- ============================================================================
-- Zuno — Individual Blocked Users Table
--
-- Lets the Admin block a specific user (and their device) from
-- /admin/verifications without blocking other users on the same app version.
--
-- Safe to run on an existing database.
-- ============================================================================

create table if not exists public.blocked_users (
  user_email  text primary key,
  user_name   text,
  device_id   text,
  reason      text not null default 'Your account was blocked by Administrator. Please contact support.',
  blocked_at  timestamptz not null default now(),
  blocked_by  uuid references auth.users (id) on delete set null
);

alter table public.blocked_users enable row level security;

-- Public read so the Android app can check if the signed-in user/device is blocked.
drop policy if exists "anyone can read blocked users" on public.blocked_users;
create policy "anyone can read blocked users"
  on public.blocked_users for select to anon, authenticated
  using (true);

-- Only Admin can block/update/unblock individual users.
drop policy if exists "admin manages blocked users" on public.blocked_users;
create policy "admin manages blocked users"
  on public.blocked_users for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
