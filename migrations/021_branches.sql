-- ═══════════════════════════════════════════════════════════════
-- 021 · BRANCHES — one row per shop outlet you have confirmed
--
-- REVIEW-ONLY: not applied by the app. Paste into Supabase → SQL Editor
-- after review. Additive and re-runnable; touches no existing table.
--
-- A row is written only after you pick an outlet: a shop chosen in
-- "Find shops near me", or a branch chosen/typed on a stop. Later stops
-- within ~100 m of a saved outlet are named with that branch, with no
-- Google lookup. Until this runs the list stays on each device
-- (localStorage cm_branches) and the app works the same otherwise.
-- ═══════════════════════════════════════════════════════════════

begin;

create table if not exists public.cost_management_branches (
  id            text not null,
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  region        text not null default 'JPY',
  shop          text not null,             -- the chain / shop name as in your shop list
  branch        text not null default '',  -- outlet label, e.g. "Ageo Station East Exit"
  place_id      text,                      -- Google place id when the outlet came from a lookup
  lat           double precision not null,
  lng           double precision not null,
  source        text not null default 'stop',  -- capture | stop | manual
  visits        integer not null default 1,
  last_seen_at  timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (user_id, id),
  constraint branches_lat_ok check (lat between -90 and 90),
  constraint branches_lng_ok check (lng between -180 and 180)
);

create index if not exists branches_user_region_idx
  on public.cost_management_branches (user_id, region);

alter table public.cost_management_branches enable row level security;

drop policy if exists branches_select_own on public.cost_management_branches;
drop policy if exists branches_insert_own on public.cost_management_branches;
drop policy if exists branches_update_own on public.cost_management_branches;
drop policy if exists branches_delete_own on public.cost_management_branches;

create policy branches_select_own on public.cost_management_branches
  for select to authenticated using (user_id = auth.uid());
create policy branches_insert_own on public.cost_management_branches
  for insert to authenticated with check (user_id = auth.uid());
create policy branches_update_own on public.cost_management_branches
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy branches_delete_own on public.cost_management_branches
  for delete to authenticated using (user_id = auth.uid());

revoke all on public.cost_management_branches from anon;
grant select, insert, update, delete on public.cost_management_branches to authenticated;

commit;
notify pgrst, 'reload schema';
