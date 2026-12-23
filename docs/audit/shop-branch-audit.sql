-- Cost · shop / branch audit (step 5) · READ ONLY
-- Every statement is a SELECT. Nothing here changes, merges or deletes anything.
-- Run it yourself in the Supabase SQL editor; each block is one result, run them one at a time.
-- Signed in as the project owner the editor sees all rows; add  and user_id = '<your id>'  to narrow.
--
-- Where shop and branch names come from (what the app writes today):
--   cost_management_shops      your shop list: name, category, region, is_favorite (typed in Settings / Add entry)
--   cost_management_expenses   shop (text), place_name (branch label), place_id (Google place, Find near me only)
--   cost_management_branches   saved branches (021): shop, branch, place_id, lat, lng, source = capture | stop | manual
--                              (also kept on each phone as cm_branches; the two are synced)
--   akatsuki_cost_area_points  hub spots with shop_name, lat, lng (Never edited by Cost)
--   cost_management_shop_locations  which shop is in which hub area (area_id, shop_id)

-- Shared: one way to compare names. Lower case, full-width → normal width, no spaces or punctuation.
-- (Used inline below as  lower(regexp_replace(normalize(x, NFKC), '[[:space:][:punct:]・ー]', '', 'g')) )

-- 1 · Your shop list: names that differ only in case, spaces, width or punctuation
select lower(regexp_replace(normalize(name, NFKC), '[[:space:][:punct:]・ー]', '', 'g')) as same_name,
       region, count(*) as shops, string_agg(distinct name, ' | ') as names, string_agg(distinct coalesce(category, '—'), ' | ') as categories
from public.cost_management_shops
group by 1, region having count(*) > 1
order by shops desc;

-- 2 · Shop names on entries that are not in your shop list (typed once, or spelled differently)
select e.region, e.shop, count(*) as entries, sum(e.amount) as amount, min(e.date) as first, max(e.date) as last,
       (select string_agg(s.name, ' | ') from public.cost_management_shops s
         where s.region = e.region
           and lower(regexp_replace(normalize(s.name, NFKC), '[[:space:][:punct:]・ー]', '', 'g'))
             = lower(regexp_replace(normalize(e.shop, NFKC), '[[:space:][:punct:]・ー]', '', 'g'))) as same_name_in_list
from public.cost_management_expenses e
where not exists (select 1 from public.cost_management_shops s where s.region = e.region and s.name = e.shop)
group by e.region, e.shop
order by entries desc;

-- 3 · One Google place saved under different shop names on entries (strong sign of one shop, two names)
select place_id, count(distinct shop) as names, string_agg(distinct shop, ' | ') as shops,
       string_agg(distinct coalesce(place_name, '—'), ' | ') as branch_labels, count(*) as entries, sum(amount) as amount
from public.cost_management_expenses
where place_id is not null and place_id <> ''
group by place_id having count(distinct shop) > 1 or count(distinct coalesce(place_name, '')) > 1
order by entries desc;

-- 4 · Saved branches: one Google place saved more than once, or under different names
select place_id, count(*) as branches, string_agg(shop || ' · ' || branch || ' (' || source || ')', ' | ') as saved_as, sum(visits) as visits
from public.cost_management_branches
where place_id is not null and place_id <> ''
group by place_id having count(*) > 1
order by branches desc;

-- 5 · Saved branches of the same shop name within 150 m of each other (closeness alone is NOT proof: review each)
select a.shop, a.branch as branch_a, a.source as source_a, b.branch as branch_b, b.source as source_b,
       round((6371000 * 2 * asin(sqrt(power(sin(radians(b.lat - a.lat) / 2), 2)
         + cos(radians(a.lat)) * cos(radians(b.lat)) * power(sin(radians(b.lng - a.lng) / 2), 2))))::numeric) as metres,
       a.place_id as place_a, b.place_id as place_b
from public.cost_management_branches a
join public.cost_management_branches b
  on a.user_id = b.user_id and a.region = b.region and a.id < b.id
 and lower(regexp_replace(normalize(a.shop, NFKC), '[[:space:][:punct:]・ー]', '', 'g'))
   = lower(regexp_replace(normalize(b.shop, NFKC), '[[:space:][:punct:]・ー]', '', 'g'))
where 6371000 * 2 * asin(sqrt(power(sin(radians(b.lat - a.lat) / 2), 2)
        + cos(radians(a.lat)) * cos(radians(b.lat)) * power(sin(radians(b.lng - a.lng) / 2), 2))) <= 150
order by metres;

-- 6 · Different shop names saved within 30 m (often two names for one shop, sometimes two shops in one building)
select a.shop as shop_a, a.branch as branch_a, b.shop as shop_b, b.branch as branch_b,
       round((6371000 * 2 * asin(sqrt(power(sin(radians(b.lat - a.lat) / 2), 2)
         + cos(radians(a.lat)) * cos(radians(b.lat)) * power(sin(radians(b.lng - a.lng) / 2), 2))))::numeric) as metres,
       (a.place_id is not null and a.place_id = b.place_id) as same_google_place
from public.cost_management_branches a
join public.cost_management_branches b on a.user_id = b.user_id and a.region = b.region and a.id < b.id and a.shop <> b.shop
where 6371000 * 2 * asin(sqrt(power(sin(radians(b.lat - a.lat) / 2), 2)
        + cos(radians(a.lat)) * cos(radians(b.lat)) * power(sin(radians(b.lng - a.lng) / 2), 2))) <= 30
order by metres;

-- 7 · Branch labels on entries vs saved branches: entries with a branch label no saved branch has
select e.shop, e.place_name, count(*) as entries, sum(e.amount) as amount
from public.cost_management_expenses e
where coalesce(e.place_name, '') <> ''
  and not exists (select 1 from public.cost_management_branches b where b.shop = e.shop and b.branch = e.place_name)
group by e.shop, e.place_name
order by entries desc;

-- 8 · Saved branches whose shop name is not in your shop list
select b.region, b.shop, count(*) as branches, string_agg(distinct b.source, ' | ') as sources
from public.cost_management_branches b
where not exists (select 1 from public.cost_management_shops s where s.region = b.region and s.name = b.shop)
group by b.region, b.shop
order by branches desc;

-- 9 · Hub spots naming a shop that is not in your shop list (spelling differences between Cost and the hub)
select p.shop_name, count(*) as spots
from public.akatsuki_cost_area_points p
where coalesce(p.shop_name, '') <> ''
  and not exists (select 1 from public.cost_management_shops s where s.name = p.shop_name)
group by p.shop_name
order by spots desc;
