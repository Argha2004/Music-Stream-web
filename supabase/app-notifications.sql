-- ============================================================================
-- Zuno — Admin In-App Notifications Schema
--
-- Stores announcements sent by the Admin from the /admin → Notify tab.
-- The Android app fetches the newest notification via GET /api/notification
-- and displays it as a one-time popup to each user.
--
-- Run in the Supabase dashboard: SQL Editor → New query → Run.
-- ============================================================================

create table if not exists public.app_notifications (
  id          uuid primary key default gen_random_uuid(),
  title       text not null default 'Announcement',
  message     text not null,
  created_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now()
);

create index if not exists app_notifications_created_at_idx
  on public.app_notifications (created_at desc);

alter table public.app_notifications enable row level security;

-- 1. Public read so the Android app can fetch the latest announcement without login.
drop policy if exists "anyone can read app notifications" on public.app_notifications;
create policy "anyone can read app notifications"
  on public.app_notifications for select to anon, authenticated
  using (true);

-- 2. Only the admin may create notifications.
drop policy if exists "admin creates app notifications" on public.app_notifications;
create policy "admin creates app notifications"
  on public.app_notifications for insert to authenticated
  with check (public.is_admin());

-- 3. Only the admin may update notifications.
drop policy if exists "admin updates app notifications" on public.app_notifications;
create policy "admin updates app notifications"
  on public.app_notifications for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 4. Only the admin may delete notifications.
drop policy if exists "admin deletes app notifications" on public.app_notifications;
create policy "admin deletes app notifications"
  on public.app_notifications for delete to authenticated
  using (public.is_admin());
