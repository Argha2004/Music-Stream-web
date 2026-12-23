-- ============================================================================
-- Zuno — Rotating Passkey Device Verifications & Blocked Versions Schema
--
-- Tracks every device verification across app updates (with a fresh passkey
-- code per verification) and lets the Admin block specific app version codes.
--
-- Run in the Supabase dashboard: SQL Editor → New query → Run.
-- ============================================================================

create table if not exists public.device_verifications (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid references auth.users (id) on delete cascade,
  user_email       text not null,
  user_name        text,
  device_id        text not null,
  passkey_code     text not null,
  version_code     integer not null,
  version_name     text not null,
  device_model     text,
  android_version  text,
  verified_at      timestamptz not null default now()
);

create index if not exists device_verifications_verified_at_idx
  on public.device_verifications (verified_at desc);

create index if not exists device_verifications_version_idx
  on public.device_verifications (version_code desc);

create index if not exists device_verifications_user_idx
  on public.device_verifications (user_id, verified_at desc);

alter table public.device_verifications enable row level security;

-- Authenticated users can log their own verification.
drop policy if exists "users insert own verification" on public.device_verifications;
create policy "users insert own verification"
  on public.device_verifications for insert to authenticated
  with check (user_id = auth.uid());

-- Users can view their own records; Admin can view all.
drop policy if exists "users read own verification or admin reads all" on public.device_verifications;
create policy "users read own verification or admin reads all"
  on public.device_verifications for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Only Admin can delete verification records.
drop policy if exists "admin deletes verifications" on public.device_verifications;
create policy "admin deletes verifications"
  on public.device_verifications for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Blocked App Versions
-- ---------------------------------------------------------------------------
create table if not exists public.blocked_versions (
  version_code  integer primary key,
  version_name  text,
  reason        text not null default 'This version was blocked by Administrator. Please update to a newer version.',
  blocked_at    timestamptz not null default now(),
  blocked_by    uuid references auth.users (id) on delete set null
);

alter table public.blocked_versions enable row level security;

-- Public read so the Android app can check if its version is blocked on launch.
drop policy if exists "anyone can read blocked versions" on public.blocked_versions;
create policy "anyone can read blocked versions"
  on public.blocked_versions for select to anon, authenticated
  using (true);

-- Only Admin can block/update/unblock versions.
drop policy if exists "admin manages blocked versions" on public.blocked_versions;
create policy "admin manages blocked versions"
  on public.blocked_versions for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
