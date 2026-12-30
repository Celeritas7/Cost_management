-- ═══════════════════════════════════════════════════════════════
-- 022 · VIEW SETTINGS — share your Patterns settings between devices
--
-- REVIEW-ONLY: not applied by the app. Paste into Supabase → SQL Editor
-- after review. Additive and re-runnable; touches no existing table.
--
-- One row per setting and person:
--   groups   your groups, which shop or entry sits where, saved views
--   trips    trip names and dates
--   matches  "same shop" / "different shops" answers, saved addresses
--   leave    what you left out of Patterns
-- No expense, amount or date is stored here. rev goes up by one on each
-- save, so two devices saving at once can't overwrite each other.
-- Until this runs, the settings stay on each device as before.
-- ═══════════════════════════════════════════════════════════════

begin;

create table if not exists public.cost_management_view_settings (
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key         text not null,
  value       jsonb not null,
  rev         integer not null default 1,
  updated_at  timestamptz not null default now(),
  primary key (user_id, key),
  constraint view_settings_key_ok check (char_length(key) between 1 and 40),
  constraint view_settings_value_ok check (jsonb_typeof(value) = 'object')
);

alter table public.cost_management_view_settings enable row level security;

drop policy if exists view_settings_select_own on public.cost_management_view_settings;
drop policy if exists view_settings_insert_own on public.cost_management_view_settings;
drop policy if exists view_settings_update_own on public.cost_management_view_settings;

create policy view_settings_select_own on public.cost_management_view_settings
  for select to authenticated using (user_id = auth.uid());
create policy view_settings_insert_own on public.cost_management_view_settings
  for insert to authenticated with check (user_id = auth.uid());
create policy view_settings_update_own on public.cost_management_view_settings
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

revoke all on public.cost_management_view_settings from anon;
grant select, insert, update on public.cost_management_view_settings to authenticated;

commit;
notify pgrst, 'reload schema';
