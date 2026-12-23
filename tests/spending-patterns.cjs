// Run with Node: node tests/spending-patterns.cjs
// Step 3 · Spending patterns: what's left out (kind, category, shop, single entry), remembered on this
// device; amounts and counts always shown; trips as named date ranges; shops and trends. Views only.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../js/app.jsx'), 'utf8');
const cut = (from, to) => { const i = source.indexOf(from), j = source.indexOf(to, i + from.length); assert.ok(i >= 0 && j > i, 'anchor ' + from); return source.slice(i, j); };
const store = new Map();
const context = { console, Number, Date, Math, JSON, String, Array, Set, Map, Object,
  localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) } };
vm.createContext(context);
vm.runInContext(cut('// ── SPENDING PATTERNS (step 3)', '// ── GRAPH COVERAGE') + '\nObject.assign(globalThis, { getPatternLeaveOut, setPatternLeaveOut, getTrips, setTrips, patternSplit, patternWhy, patternGroup, patternBuckets, patternDays, patternShops, patternStart, patEntryId, getPatternSpan, setPatternSpan, getOverviewTab, setOverviewTab });', context);
const C = context;

let id = 1;
const E = (date, shop, category, amount, expense_type = 'normal', extra = {}) => ({ id: id++, date, shop, category, amount, expense_type, tags: '', ...extra });
const rows = [
  E('2026-10-01', 'Sakura Heights', 'Rent', 85000, 'fixed'),
  E('2026-10-03', 'Yaoko', 'Supermarket', 3000), E('2026-10-03', 'Yaoko', 'Supermarket', 500), // two receipts, one visit
  E('2026-10-10', 'Yaoko', 'Supermarket', 4000),
  E('2026-11-07', 'Yaoko', 'Supermarket', 6000), E('2026-11-21', 'Yaoko', 'Supermarket', 6200),
  E('2026-10-06', 'JR East', 'Transportation', 316),
  E('2026-11-14', 'Kyoto lunch', 'Restaurant', 2600), E('2026-11-15', 'Kyoto lunch', 'Restaurant', 2400),
  E('2026-11-28', 'Bic Camera', 'Other', 54800, 'outlier'),
];
const snapshot = JSON.stringify(rows);

// ── Remembered on this device; the default leaves out fixed entries only.
let leave = C.getPatternLeaveOut();
assert.deepEqual(JSON.parse(JSON.stringify(leave)), { types: ['fixed'], cats: [], shops: [], ids: [] });
// ── Exclusions: kind, category, shop and a single entry.
const bic = rows.find((r) => r.shop === 'Bic Camera');
leave = { types: ['fixed'], cats: ['Restaurant'], shops: ['JR East'], ids: [String(bic.id)] };
C.setPatternLeaveOut(leave);
assert.deepEqual(JSON.parse(JSON.stringify(C.getPatternLeaveOut())), leave, 'saved and read back from this device');
assert.ok(store.has('cost_management_pattern_leave_out'));
store.set('cost_management_pattern_leave_out', '{"types":"x","ids":[5,5,"",null]}');
assert.deepEqual(JSON.parse(JSON.stringify(C.getPatternLeaveOut())), { types: [], cats: [], shops: [], ids: ['5', 'null'] }, 'a damaged saved value does not break the view');
C.setPatternLeaveOut(leave);

let sp = C.patternSplit(rows, leave);
assert.equal(sp.counted.length + sp.left.length, rows.length, 'every entry is either counted or left out');
assert.equal(sp.left.length, 5);
assert.equal(sp.leftAmount, 85000 + 5000 + 316 + 54800);
assert.equal(sp.countedAmount, 3000 + 500 + 4000 + 6000 + 6200);
const chip = (k, v) => sp.chips.find((c) => c.kind === k && c.value === v);
assert.deepEqual([chip('types', 'fixed').amount, chip('types', 'fixed').count], [85000, 1]);
assert.deepEqual([chip('cats', 'Restaurant').amount, chip('cats', 'Restaurant').count], [5000, 2]);
assert.deepEqual([chip('shops', 'JR East').amount, chip('shops', 'JR East').count], [316, 1]);
assert.deepEqual([chip('ids', String(bic.id)).amount, chip('ids', String(bic.id)).count], [54800, 1], 'single entry left out, with its amount');
assert.equal(chip('ids', String(bic.id)).sample.shop, 'Bic Camera');
// An entry matching two choices is counted once, under the most specific one.
sp = C.patternSplit(rows, { types: ['outlier'], cats: [], shops: [], ids: [String(bic.id)] });
assert.equal(sp.leftAmount, 54800); assert.equal(sp.chips.find((c) => c.kind === 'types').count, 0, 'chip still shown, with 0');
// "Show full total" counts everything and leaves nothing out.
sp = C.patternSplit(rows, leave, true);
assert.equal(sp.left.length, 0); assert.equal(sp.counted.length, rows.length);
// A return journey's two legs are one entry.
const leg = { id: 'return_77', _record: { id: 77, amount: 800 }, _leg: 'return', date: '2026-10-08', shop: 'B → A', category: 'Transportation', amount: 400 };
assert.equal(C.patEntryId(leg), '77'); assert.equal(C.patternWhy(leg, { types: [], cats: [], shops: [], ids: ['77'] }), 'ids');
// Expense rows are never changed.
assert.equal(JSON.stringify(rows), snapshot, 'patterns never change an entry');

// ── Groups
assert.equal(C.patternGroup({ category: 'Supermarket' }), 'g'); assert.equal(C.patternGroup({ category: 'Convenience' }), 'g');
assert.equal(C.patternGroup({ category: 'Transportation' }), 't'); assert.equal(C.patternGroup({ category: 'Other', tags: 'Food,Travel' }), 't');
assert.equal(C.patternGroup({ category: 'Restaurant' }), 'o');
const months = C.patternBuckets(C.patternSplit(rows, leave).counted, 'month', '2026-10-01', '2026-12-23');
assert.deepEqual([...months.map((m) => m.key)], ['2026-10', '2026-11', '2026-12'], 'empty months still shown');
assert.equal(months[0].g, 7500); assert.equal(months[2].g, 0);
const weeks = C.patternBuckets(rows, 'week', '2026-10-01', '2026-10-20');
assert.deepEqual([...weeks.map((w) => w.key)], ['2026-09-28', '2026-10-05', '2026-10-12', '2026-10-19'], 'weeks start on Monday');

// ── Trips: named date ranges, saved on this device.
assert.deepEqual(JSON.parse(JSON.stringify(C.getTrips())), []);
C.setTrips([{ id: 'k', name: '  Kyoto ', from: '2026-11-16', to: '2026-11-14' }, { name: 'bad', from: 'x', to: '2026-01-01' }]);
const trips = C.getTrips();
assert.deepEqual(JSON.parse(JSON.stringify(trips)), [{ id: 'k', name: 'Kyoto', from: '2026-11-14', to: '2026-11-16' }], 'dates put in order, bad ones dropped, name trimmed');
assert.ok(store.has('cost_management_trips'));
// Trip days are compared apart, and kept out of the weekday and weekend averages.
const all = C.patternSplit(rows, { types: [], cats: [], shops: [], ids: [] }).counted;
const d = C.patternDays(all, '2026-11-09', '2026-11-22', trips);
assert.equal(d.tripDays, 3); assert.equal(d.trip, Math.round(5000 / 3));
// Weekend days 8 not in range; weekends in range: 14,15 are trip; 21,22 → 6200 over 2 days.
assert.equal(d.weekend, 3100);
assert.equal(d.weekday, Math.round(0 / 7));
const sat = d.byDow.find((x) => x.dow === 6); assert.equal(sat.avg, 6200, 'Saturday average leaves trip Saturdays out');
assert.equal(C.patternDays(all, '2026-11-09', '2026-11-22', []).weekend, Math.round((2600 + 2400 + 6200) / 4), 'without the trip they would count as weekends');

// ── Shops: where, how often, how much, and the trend.
const shops = C.patternShops(C.patternSplit(rows, leave).counted, '2026-10-01', '2026-11-30');
const yaoko = shops.find((s) => s.shop === 'Yaoko');
assert.equal(yaoko.visits, 4, 'two receipts on one day are one visit');
assert.equal(yaoko.perMonth, 2); assert.equal(yaoko.amount, 19700);
assert.equal(yaoko.usual, (4000 + 6000) / 2, 'usual visit = the middle visit (3500, 4000, 6000, 6200)');
assert.deepEqual(JSON.parse(JSON.stringify(yaoko.series)), [{ month: '2026-10', amount: 7500 }, { month: '2026-11', amount: 12200 }]);
assert.equal(yaoko.trend, 'up');
assert.equal(shops[0].shop, 'Yaoko', 'most visited first');
// A month still going on is judged at its pace so far.
const pace = C.patternShops([E('2026-11-05', 'S', 'Supermarket', 3000), E('2026-12-05', 'S', 'Supermarket', 1500)], '2026-11-01', '2026-12-15')[0];
assert.equal(pace.trend, 'same', 'half a month at the same pace is not "less"');
// Spans and remembered choices.
assert.equal(C.patternStart(rows, '3', '2026-12-23'), '2026-10-01'); assert.equal(C.patternStart(rows, 'all', '2026-12-23'), '2026-10-01');
assert.equal(C.getPatternSpan(), '3'); C.setPatternSpan('12'); assert.equal(C.getPatternSpan(), '12');
assert.equal(C.getOverviewTab(), 'totals'); C.setOverviewTab('patterns'); assert.equal(C.getOverviewTab(), 'patterns');

// ── Wiring: the Overview has Totals | Patterns, the panel always shows both amounts and counts, plain words.
const view = cut('//  SPENDING PATTERNS (step 3) · a view only', 'function OverviewView({');
assert.match(source, /<OverviewTabs \{\.\.\.\{filtered/);
assert.match(view, /data-pat="counted"/); assert.match(view, /data-pat="left-out"/);
assert.match(view, /split\.leftAmount/); assert.match(view, /split\.left\.length/);
assert.match(view, /check\("ids", patEntryId\(r\)/, 'single entries can be left out');
assert.match(view, /Leave this shop out/); assert.match(view, /\+ Add a trip/);
assert.doesNotMatch(view, /supabase|enqueue|\.from\(|navigator\.geolocation|hubPlacesNearby/, 'no database writes, no location, no lookups');
const visible = [...view.matchAll(/>([^<>{}]*[A-Za-z][^<>{}]*)</g)].map((m) => m[1]).join(' ') + ' ' + [...view.matchAll(/"([^"]{4,})"/g)].map((m) => m[1]).join(' ');
assert.doesNotMatch(visible, /\b(API|cache|canonical|budget unit|localStorage)\b/i, 'plain words on screen');
console.log('PASS: leave out by kind, category, shop and single entry; remembered on this device; amounts and counts always shown; full total; entries unchanged; groups by month/week; trips as named ranges kept apart; shops: visits, usual cost, month by month, trend; Totals | Patterns tab');
