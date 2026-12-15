// Run with Node and Playwright installed: node tests/missing-entries.cjs
// Meal and train-fare calendars, the Missing Entries list and same-day hints (read-only, v100).
// Covers the handover acceptance checks that apply to M1-M3.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../js/app.jsx'), 'utf8');
const cut = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));
const store = {};
const context = { console, Number, Set, Map, Math, Date, JSON, String, Array, Object, isFinite, isNaN,
  localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
  window: { dispatchEvent() {} }, Event: class { constructor(t) { this.type = t; } } };
vm.createContext(context);
vm.runInContext(
  "const CUR = { symbol: '¥', locale: 'ja-JP' };\nconst fmt = (n) => (n == null ? '—' : CUR.symbol + n.toLocaleString(CUR.locale));\n" +
  cut('function distanceMeters(', '// is the local clock within') + '\n' +
  cut('const expenseRecord =', 'const canAddReturnJourney') + '\n' +
  cut('// ═══════════════════════════════════════════\n//  MEAL GAPS ENGINE', '// ═══ END MEAL GAPS ENGINE') +
  '\nObject.assign(globalThis, { MEALS, MEAL_CFG_DEFAULT, mealDays, mealGaps, fareDays, fareGaps, dayEvents, mealHint, gapHints, missingSelect, mealNamers, jstYmd, mealOfRow, mealDefaultStart, getMealCfg, setMealCfg });', context);
const C = context;
const same = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m);
const cfg = (o = {}) => ({ ...C.MEAL_CFG_DEFAULT, start: '2026-12-01', ...o });
const jst = (ymd, hhmm) => Date.parse(`${ymd}T${hhmm}:00+09:00`);
const sum = rows => rows.reduce((s, r) => s + Number(r.amount), 0);
const spendBefore = rows => JSON.stringify(rows.map(r => [r.id, r.amount, r.date]));

// ── Acceptance 1: a past day, four expected meals (snacks expected), one purchase with two
// receipts, one home meal and one skipped meal leave exactly ONE missing entry.
const exp = [
  { id: 1, date: '2026-12-10', category: 'Convenience', shop: 'Lawson', amount: 300, tags: 'Breakfast' },
  { id: 2, date: '2026-12-10', category: 'Café', shop: 'Doutor', amount: 250, tags: 'Food,Breakfast' },
  { id: 3, date: '2026-12-10', category: 'Restaurant', shop: 'Company canteen', amount: 480, tags: '' },
  { id: 4, date: '2026-12-10', category: 'Supermarket', shop: 'Aeon', amount: 1500, tags: 'Food' },
];
const statuses = [{ date: '2026-12-10', meal: 'lunch', status: 'home' }, { date: '2026-12-10', meal: 'dinner', status: 'skipped' }];
const before = spendBefore(exp);
let days = C.mealDays({ expenses: exp, statuses, cfg: cfg({ snacksDaily: true }), today: '2026-12-14', nowMin: 600, from: '2026-12-10', to: '2026-12-10' });
let gaps = C.mealGaps(days);
assert.equal(gaps.length, 1, 'exactly one missing entry');
assert.equal(gaps[0].meal, 'snacks');
assert.equal(days[0].meals.breakfast.state, 'recorded');
assert.equal(days[0].meals.breakfast.rows.length, 2, 'two receipts kept together');
assert.equal(days[0].meals.breakfast.amount, 550);
assert.equal(days[0].meals.lunch.state, 'home', 'home-cooked marker preserved; canteen alone does not make lunch');
assert.equal(days[0].meals.dinner.state, 'skipped');
same(days[0].unassigned.map(r => r.id).sort(), [3, 4], 'unlabelled food stays visible as evidence');
// Same day judged as TODAY at 16:00 with "judge today": upcoming dinner is excluded.
days = C.mealDays({ expenses: exp, statuses: [{ date: '2026-12-10', meal: 'lunch', status: 'home' }], cfg: cfg({ snacksDaily: true, includeToday: true }), today: '2026-12-10', nowMin: 16 * 60, from: '2026-12-10', to: '2026-12-10' });
assert.equal(days[0].meals.dinner.state, 'pending', 'upcoming dinner stays pending');
assert.equal(days[0].meals.snacks.state, 'pending', 'snacks window not over at 16:00');
assert.equal(C.mealGaps(days).length, 0);
// Default rules: today is never judged; snacks not expected; days before tracking excluded.
days = C.mealDays({ expenses: exp, statuses, cfg: cfg(), today: '2026-12-10', nowMin: 23 * 60, from: '2026-11-30', to: '2026-12-11' });
assert.equal(days[0].meals.lunch.state, 'before');
assert.equal(days.find(d => d.date === '2026-12-10').meals.snacks.state, 'optional');
assert.equal(days.find(d => d.date === '2026-12-10').meals.dinner.state, 'skipped');
assert.equal(days.find(d => d.date === '2026-12-11').meals.dinner.state, 'future');
// A day with no transactions still appears, with its meals missing.
days = C.mealDays({ expenses: exp, statuses, cfg: cfg(), today: '2026-12-14', from: '2026-12-12', to: '2026-12-12' });
assert.equal(days.length, 1); same(C.mealGaps(days).map(g => g.meal), ['breakfast', 'lunch', 'dinner']);
// Canteen counts as lunch only once the owner says so; with a home marker it needs review.
days = C.mealDays({ expenses: exp, statuses: [], cfg: cfg({ canteenLunch: true }), today: '2026-12-14', from: '2026-12-10', to: '2026-12-10' });
assert.equal(days[0].meals.lunch.state, 'recorded'); assert.equal(days[0].meals.lunch.via, 'canteen');
days = C.mealDays({ expenses: exp, statuses, cfg: cfg({ canteenLunch: true }), today: '2026-12-14', from: '2026-12-10', to: '2026-12-10' });
assert.equal(days[0].meals.lunch.state, 'review');
// A labelled purchase on a skipped meal is shown both ways and needs review.
days = C.mealDays({ expenses: [...exp, { id: 9, date: '2026-12-10', category: 'Restaurant', shop: 'Sukiya', amount: 650, tags: 'dinner' }], statuses, cfg: cfg(), today: '2026-12-14', from: '2026-12-10', to: '2026-12-10' });
assert.equal(days[0].meals.dinner.state, 'review'); assert.equal(days[0].meals.dinner.amount, 650);
assert.ok(C.mealGaps(days).some(g => g.meal === 'dinner' && g.state === 'review'));
// Japanese labels count. Default start = first labelled day.
assert.equal(C.mealOfRow({ tags: '夕食' }), 'dinner');
assert.equal(C.mealDefaultStart(exp, [], '2026-12-14'), '2026-12-10');
assert.equal(C.mealDefaultStart([], [], '2026-12-14'), '2026-12-01');
// ── Acceptance 2 (read-only part): building views and hints never changes spending.
assert.equal(spendBefore(exp), before, 'records untouched');
assert.equal(sum(exp), 2530);

// ── Train fare: quiet day → nothing; return home with no way out → flagged; cycling day → never.
const legs = [
  { id: 20, date: '2026-12-01', category: 'Transportation', shop: 'Ageo → Omiya', amount: 310 },
  { id: 21, date: '2026-12-01', category: 'Transportation', shop: 'Omiya → Ageo', amount: 310 },
  { id: 22, date: '2026-12-02', category: 'Transportation', shop: 'Warabi → Ageo', amount: 400 },
  { id: 23, date: '2026-12-03', category: 'Transportation', shop: 'Omiya → Ageo', amount: 310 },
  { id: 24, date: '2026-12-03', category: 'Transportation', shop: 'HELLO CYCLING', amount: 130 },
  { id: 25, date: '2026-12-05', category: 'Transportation', shop: 'Ageo → Urawa', amount: 250 },
  { id: 26, date: '2026-12-06', category: 'Transportation', shop: 'Urawa → Ageo', amount: 250 },
  { id: 27, date: '2026-12-08', category: 'Transportation', shop: 'Ageo → Tokyo', amount: 990 },
];
const fd = C.fareDays({ expenses: legs, today: '2026-12-10', cfg: cfg(), from: '2026-12-01', to: '2026-12-10' });
const fdOf = d => fd.find(x => x.date === d);
assert.equal(fd[0].home, 'Ageo');
assert.equal(fdOf('2026-12-01').flags.length, 0, 'closed round trip');
assert.equal(fdOf('2026-12-02').flags.length, 1); assert.equal(fdOf('2026-12-02').flags[0].station, 'Warabi');
assert.equal(fdOf('2026-12-03').flags.length, 0, 'another travel mode that day');
assert.equal(fdOf('2026-12-04').flags.length, 0, 'a day without travel evidence gives no fare warning');
assert.equal(fdOf('2026-12-05').flags.length, 0, 'return the next day explains the outward leg');
assert.equal(fdOf('2026-12-06').flags.length, 0, 'outward the day before explains the return');
assert.equal(fdOf('2026-12-08').flags.length, 1); assert.equal(fdOf('2026-12-08').flags[0].type, 'return');
assert.equal(C.fareGaps(fd).length, 2);
// The day before today is not judged for a "return" until the next day is complete.
assert.equal(C.fareDays({ expenses: legs, today: '2026-12-09', cfg: cfg(), from: '2026-12-08', to: '2026-12-08' })[0].flags.length, 0);

// ── Hints (acceptance M3): the handover's fictional 10 Dec dinner.
const stops = [
  { id: 's1', startedAt: jst('2026-12-10', '18:40'), endedAt: jst('2026-12-10', '18:52'), lat: 35.906, lng: 139.624, shop: 'Lawson', place: 'Omiya Station', near: 'Omiya' },
  { id: 's2', startedAt: jst('2026-12-10', '20:20'), endedAt: jst('2026-12-10', '20:28'), lat: 35.907, lng: 139.623, near: 'Omiya' },
  { id: 's3', startedAt: jst('2026-12-10', '08:00'), endedAt: jst('2026-12-10', '08:10'), lat: 35.97, lng: 139.59, near: 'Ageo', blocked: true },
];
let ev = C.dayEvents('2026-12-10', { expenses: [], stops });
assert.equal(ev.length, 2, 'blocked stop ignored');
let h = C.mealHint('dinner', ev);
assert.equal(h.area, 'Omiya'); assert.equal(h.text, 'Possibly near Omiya');
assert.ok(h.support.length >= 1 && h.support.length <= 2, 'up to two supporting records');
assert.match(h.reason, /18:40/);
// No useful evidence → Location unknown (gap stays listed).
h = C.mealHint('breakfast', ev); assert.equal(h.area, null); assert.equal(h.text, 'Location unknown');
// Missing times: an untimed branch purchase alone is too weak; plus a fare station it is a weak hint.
ev = C.dayEvents('2026-12-11', { expenses: [{ id: 30, date: '2026-12-11', category: 'Supermarket', shop: 'Hoshi Mart', place_name: 'Kawaguchi', amount: 900, created_at: '2026-12-13T01:00:00Z' }] });
assert.equal(ev[0].timed, false, 'entry made on a later day is not a visit time');
assert.equal(C.mealHint('dinner', ev).area, null);
// A commute round trip alone doesn't place a meal; with a purchase at the same station it does, weakly.
const commute = [{ id: 40, date: '2026-12-11', category: 'Transportation', shop: 'Ageo → Omiya', amount: 220 }, { id: 41, date: '2026-12-11', category: 'Transportation', shop: 'Omiya → Ageo', amount: 220 }];
assert.equal(C.mealHint('lunch', C.dayEvents('2026-12-11', { expenses: commute })).area, null, 'stations alone are too weak');
assert.equal(C.mealHint('lunch', C.dayEvents('2026-12-11', { expenses: [...commute, { ...commute[0], id: 43 }] })).area, null, 'even three legs through one station');
h = C.mealHint('lunch', C.dayEvents('2026-12-11', { expenses: [...commute, { id: 42, date: '2026-12-11', category: 'Restaurant', shop: 'Soba', place_name: 'Omiya', amount: 700, created_at: '2026-12-13T01:00:00Z' }] }));
assert.equal(h.area, null, 'different names for the same place are not merged');
h = C.mealHint('lunch', C.dayEvents('2026-12-11', { expenses: [...commute], stops: [{ id: 's9', startedAt: jst('2026-12-11', '12:10'), endedAt: jst('2026-12-11', '12:40'), lat: 35.9, lng: 139.6, near: 'Omiya' }] }));
assert.equal(h.area, 'Omiya'); assert.match(h.reason, /^You recorded /);
// Online purchases are never a physical visit.
ev = C.dayEvents('2026-12-11', { expenses: [{ id: 31, date: '2026-12-11', category: 'Shopping', shop: 'Amazon', amount: 2000, created_at: '2026-12-11T10:00:00Z' }] });
assert.equal(ev.length, 0);
// Contradictory locations → alternatives shown.
const contra = [
  { id: 'a', startedAt: jst('2026-12-12', '12:00'), endedAt: jst('2026-12-12', '12:20'), lat: 35.9, lng: 139.6, near: 'Omiya' },
  { id: 'b', startedAt: jst('2026-12-12', '13:30'), endedAt: jst('2026-12-12', '13:50'), lat: 35.8, lng: 139.7, near: 'Warabi' },
];
h = C.mealHint('lunch', C.dayEvents('2026-12-12', { stops: contra }));
assert.ok(h.area); assert.equal(h.alternatives.length, 1); assert.match(h.reason, /Other records point to/);
// Hub visits named from saved branches; a visit already covered by a stop is not repeated.
const namers = C.mealNamers({ branches: [{ shop: 'Hoshi Mart', branch: 'Warabi West', lat: 35.8256, lng: 139.6797 }] });
const visits = [
  { since: '2026-12-13T10:05:00Z', until: '2026-12-13T10:40:00Z', lat: 35.8257, lng: 139.6798 },
  { since: '2026-12-10T09:41:00Z', until: '2026-12-10T09:50:00Z', lat: 35.906, lng: 139.624 },
];
ev = C.dayEvents('2026-12-13', { visits, namers });
assert.equal(ev.length, 1); assert.equal(ev[0].area, 'Hoshi Mart Warabi West');
assert.equal(C.mealHint('dinner', ev).area, 'Hoshi Mart Warabi West', '19:05-19:40 JST visit inside the dinner window');
assert.equal(C.dayEvents('2026-12-10', { stops, visits, namers }).filter(e => e.kind === 'visit').length, 0, 'covered by the 18:40 stop');

// ── Missing Entries: counts, batch, order, filters, dismissed hints. 26 December dinners, as in the handover.
const decDays = C.mealDays({ expenses: [], statuses: [], cfg: cfg(), today: '2026-12-27', from: '2026-12-01', to: '2026-12-31' });
const dinners = C.mealGaps(decDays).filter(g => g.meal === 'dinner');
assert.equal(dinners.length, 26);
const withStops = Array.from({ length: 26 }, (_, i) => { const d = `2026-12-${String(i + 1).padStart(2, '0')}`; return { id: 'x' + i, startedAt: jst(d, '19:00'), endedAt: jst(d, '19:30'), lat: 35.9, lng: 139.6, near: i % 2 ? 'Omiya' : 'Warabi' }; }).filter((_, i) => i < 10);
let items = C.gapHints(C.mealGaps(decDays), { stops: withStops }, new Set(['2026-12-01|dinner']));
let sel = C.missingSelect(items, { meal: 'dinner' });
assert.equal(sel.total, 26); assert.equal(sel.shown.length, 10, 'default batch of 10');
assert.ok(sel.shown[0].hint.area, 'clearest hints first');
sel = C.missingSelect(items, { meal: 'dinner', hintsOnly: true, batch: 5 });
assert.equal(sel.total, 9, 'ten hinted days minus one dismissed hint'); assert.equal(sel.shown.length, 5);
assert.equal(items.find(g => g.id === '2026-12-01|dinner').hint.dismissed, true, 'dismissing a hint keeps the gap');
sel = C.missingSelect(items, { meal: 'dinner', batch: 'all', order: 'oldest' });
assert.equal(sel.shown.length, 26); assert.equal(sel.shown[0].date, '2026-12-01');
sel = C.missingSelect(items, { meal: 'dinner', order: 'newest', batch: 5 }); assert.equal(sel.shown[0].date, '2026-12-26');
sel = C.missingSelect(items, { meal: 'dinner', days: 'weekends', batch: 'all' });
assert.ok(sel.shown.every(g => [0, 6].includes(new Date(g.date + 'T00:00:00Z').getUTCDay())));
sel = C.missingSelect(items, { meal: 'dinner', area: 'Omiya', batch: 'all' }); assert.equal(sel.total, 5);
// The calendar and the tab agree: the tab's items are exactly the calendar's missing/review cells.
const calMissing = decDays.flatMap(d => C.MEALS.filter(m => ['missing', 'review'].includes(d.meals[m].state)).map(m => d.date + '|' + m)).sort();
same(C.gapHints(C.mealGaps(decDays), {}).map(g => g.id).sort(), calMissing);
// A canteen purchase on a missing lunch is the clearest clue.
items = C.gapHints(C.mealGaps(C.mealDays({ expenses: exp, statuses: [], cfg: cfg(), today: '2026-12-14', from: '2026-12-10', to: '2026-12-11' })), {});
sel = C.missingSelect(items, { meal: 'lunch' });
assert.equal(sel.shown[0].date, '2026-12-10'); assert.match(sel.shown[0].canteenNote, /isn't counted as lunch/);
// Rules saved locally.
C.setMealCfg({ ...C.MEAL_CFG_DEFAULT, snacksDaily: true }); assert.equal(C.getMealCfg().snacksDaily, true);
console.log('missing-entries: all checks passed');
