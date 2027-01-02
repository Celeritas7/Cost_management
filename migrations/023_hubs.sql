-- ═══════════════════════════════════════════════════════════════
-- 023 · HUBS — your own groups of areas, the same on every device
--
-- REVIEW-ONLY: not applied by the app. Paste into Supabase → SQL Editor
-- after review. Additive and re-runnable; touches no existing table.
--
-- One row per hub: its name and the areas in it. area_ids holds the ids of
-- akatsuki_cost_areas as plain text, with no link to that table: no
-- akatsuki_* table is changed, and an area removed there is just not shown.
-- No expense, amount or date is stored here.
-- Until this runs, hubs stay on each device. Once it has run, the hub names
-- you typed in Favourites are copied in by the app, once per device.
-- ═══════════════════════════════════════════════════════════════

begin;

create table if not exists public.cost_management_hubs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  region      text not null default 'JPY',
  name        text not null,
  area_ids    text[] not null default '{}',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint hubs_name_ok check (char_length(btrim(name)) between 1 and 80)
);

create index if not exists cost_management_hubs_user_region
  on public.cost_management_hubs (user_id, region);

alter table public.cost_management_hubs enable row level security;

drop policy if exists hubs_select_own on public.cost_management_hubs;
drop policy if exists hubs_insert_own on public.cost_management_hubs;
drop policy if exists hubs_update_own on public.cost_management_hubs;
drop policy if exists hubs_delete_own on public.cost_management_hubs;

create policy hubs_select_own on public.cost_management_hubs
  for select to authenticated using (user_id = auth.uid());
create policy hubs_insert_own on public.cost_management_hubs
  for insert to authenticated with check (user_id = auth.uid());
create policy hubs_update_own on public.cost_management_hubs
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy hubs_delete_own on public.cost_management_hubs
  for delete to authenticated using (user_id = auth.uid());

revoke all on public.cost_management_hubs from anon;
grant select, insert, update, delete on public.cost_management_hubs to authenticated;

commit;
notify pgrst, 'reload schema';
