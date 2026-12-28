// Run with Node and Playwright installed: node tests/stop-shop-suggestions.cjs
// "Find shops at my stops automatically": off by default, one lookup for a new unnamed stop, and
// none when a saved branch, a Never-here spot, a recent lookup of the same spot, the daily cap,
// the monthly limit, being offline or off screen says no. Suggestions stay on this device, and
// picking one saves nothing until the stop is logged.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const babel = require(require.resolve('playwright').replace(/index.js$/, 'lib/transform/babelBundle.js'));
const source = fs.readFileSync(path.join(__dirname, '../js/app.jsx'), 'utf8');
const cut = (from, to) => { const i = source.indexOf(from), j = source.indexOf(to, i + from.length); assert.ok(i >= 0 && j > i, 'anchor ' + from); return source.slice(i, j); };
const store = {};
const queued = [];
const context = { console: { log() {}, warn() {} }, Number, Set, Map, Math, Date, JSON, String, Array, Object, Promise,
  localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
  window: { dispatchEvent() {}, addEventListener() {}, removeEventListener() {} }, Event: class { constructor(t) { this.type = t; } },
  navigator: { onLine: true }, missingTable: () => false, supabase: null, enqueue: job => queued.push(job), pad2: n => String(n).padStart(2, '0'),
  inferCategory: (shop, e, types) => ({ category: types.includes('supermarket') ? 'Supermarket' : 'Food' }) };
vm.createContext(context);
vm.runInContext(cut('function distanceMeters(', '// is the local clock within') + '\n' + cut('function expenseShopLabel', 'function enrichRow') + '\n' +
  cut('const STOPS_KEY', '// ── Branch list') + '\n' + cut('const BRANCHES_KEY', 'function useBranches') + '\n' +
  cut('const removeStopBlock', 'const stopDayLabel') + '\n' + cut('const stopToRow', 'const SYNC_SEEDED_KEY') +
  '\nObject.assign(globalThis, { STOP_CFG_DEFAULT, getStopCfg, getStops, writeStops, pushStop, addStopBlock, autoFindStopShops, stopShopSuggestions, stopShopCappedNow, jstDay, stopToRow, getStopShopSpots });', context);
const C = context;
assert.equal(C.STOP_CFG_DEFAULT.autoShops, false, 'off by default');
assert.equal(C.getStopCfg().autoShops, false);

const at = (m, base = 35.8) => ({ lat: base + m / 111195, lng: 139.5 });
let lookups = [], reply;
const okReply = () => ({ res: { status: 'fetched', candidates: [
  { name: 'Corner Bakery', place_id: 'g-bake', types: ['bakery'], ...at(60), distance_m: 60 },
  { name: 'Mori Supermarket', place_id: 'g-mori', types: ['supermarket'], ...at(25), distance_m: 25 }] } });
const T0 = Date.UTC(2026, 11, 23, 3, 0); // 12:00 in Japan
let seq = 0;
const newStop = (pos, extra = {}) => { const s = { id: 's' + (++seq), region: 'JPY', ...pos, startedAt: T0, endedAt: null, status: 'open', shop: null, category: null, place: null, near: null, pinned: false, ...extra }; C.pushStop(s); return s; };
const env = (over = {}) => ({ cfg: { ...C.STOP_CFG_DEFAULT, autoShops: true }, branches: [], now: T0, online: true, visible: true,
  lookup: async pos => { lookups.push(pos); return reply; }, suggest: (res, pos) => C.stopShopSuggestions(res, pos, C.captureCatalogue([], []), [], ['Food', 'Supermarket']), ...over });
const stored = id => C.getStops().find(s => s.id === id);

(async () => {
  reply = okReply();
  // Switch off: nothing.
  let s = newStop(at(0));
  assert.equal((await C.autoFindStopShops(s, env({ cfg: { ...C.STOP_CFG_DEFAULT } }))).status, 'off'); assert.equal(lookups.length, 0);
  // Switch on, unnamed new stop: exactly one lookup; nearest first with the category guess.
  let r = await C.autoFindStopShops(s, env());
  assert.equal(r.status, 'looked'); assert.equal(lookups.length, 1);
  assert.deepEqual(stored(s.id).nearbyShops.map(x => [x.shop, x._d, x.cat]), [['Mori Supermarket', 25, 'Supermarket'], ['Corner Bakery', 60, 'Food']]);
  assert.equal(stored(s.id).shopsLookedUpAt, T0);
  assert.equal((await C.autoFindStopShops(stored(s.id), env())).status, 'skip', 'a stop is looked up once'); assert.equal(lookups.length, 1);
  // Local only: not in the synced row, nothing queued for it, and a sync pull keeps it.
  const row = C.stopToRow(stored(s.id)); assert.ok(!('nearbyShops' in row) && !('shopsLookedUpAt' in row));
  assert.equal(queued.filter(q => q.table === 'cost_management_stops').length, 1, 'only the original stop was queued');
  // Saved branches within 100 m: one names the stop, several ask; no lookup either way.
  const brA = { id: 'b1', region: 'JPY', shop: 'Hoshi Mart', branch: 'East', ...at(5000 + 40) }, brB = { id: 'b2', region: 'JPY', shop: 'Hoshi Mart', branch: 'West', ...at(5000 - 50) };
  s = newStop(at(5000));
  assert.equal((await C.autoFindStopShops(s, env({ branches: [brA] }))).status, 'named');
  assert.equal((await C.autoFindStopShops(s, env({ branches: [brA, brB] }))).status, 'ask');
  assert.equal(lookups.length, 1);
  assert.equal((await C.autoFindStopShops(newStop(at(9000), { shop: 'Hoshi Mart' }), env())).status, 'skip', 'stop already named');
  // Never here: no lookup.
  C.addStopBlock(at(7000), 'Home');
  assert.equal((await C.autoFindStopShops(newStop(at(7010)), env())).status, 'blocked'); assert.equal(lookups.length, 1);
  // Repeat visit within 150 m and 30 days: the stored answer is reused, free.
  s = newStop(at(100));
  r = await C.autoFindStopShops(s, env({ now: T0 + 3 * 86400000 }));
  assert.equal(r.status, 'reused'); assert.equal(lookups.length, 1);
  assert.equal(stored(s.id).nearbyShops[0].shop, 'Corner Bakery', 'distances measured from the new stop');
  assert.equal((await C.autoFindStopShops(newStop(at(100)), env({ now: T0 + 31 * 86400000 }))).status, 'looked', 'older than 30 days: looked up again');
  assert.equal(lookups.length, 2);
  // Offline or not on screen: nothing.
  assert.equal((await C.autoFindStopShops(newStop(at(20000)), env({ online: false }))).status, 'offline');
  assert.equal((await C.autoFindStopShops(newStop(at(21000)), env({ visible: false }))).status, 'hidden');
  assert.equal(lookups.length, 2);
  // Daily cap: 10 automatic lookups per Japan day; the 11th stop gets none; it resets at midnight Japan time.
  const D = Date.UTC(2026, 11, 24, 0, 30); // 09:30 in Japan
  for (let i = 0; i < 10; i++) assert.equal((await C.autoFindStopShops(newStop(at(30000 + i * 1000)), env({ now: D + i * 60000 }))).status, 'looked');
  assert.equal(lookups.length, 12);
  assert.equal((await C.autoFindStopShops(newStop(at(45000)), env({ now: D + 3600000 }))).status, 'daily', '11th stop of the day');
  assert.equal(lookups.length, 12);
  assert.equal(C.jstDay(Date.UTC(2026, 11, 24, 14, 59)), '2026-12-24'); assert.equal(C.jstDay(Date.UTC(2026, 11, 24, 15, 0)), '2026-12-25', 'midnight in Japan');
  assert.equal((await C.autoFindStopShops(newStop(at(46000)), env({ now: Date.UTC(2026, 11, 24, 15, 1) }))).status, 'looked', 'new Japan day');
  assert.equal(lookups.length, 13);
  // A failed call still counts (the hub took its unit) and is not retried for that stop.
  reply = { res: { status: 'error', reason: 'x' } }; s = newStop(at(47000));
  assert.equal((await C.autoFindStopShops(s, env({ now: Date.UTC(2026, 11, 24, 16) }))).status, 'failed');
  assert.equal((await C.autoFindStopShops(stored(s.id), env({ now: Date.UTC(2026, 11, 24, 16, 5) }))).status, 'skip');
  assert.equal(lookups.length, 14);
  // Capped: automatic lookups stop for the rest of the month (Japan time), then resume.
  reply = { res: { status: 'capped' } };
  const M = Date.UTC(2026, 11, 26, 3);
  assert.equal((await C.autoFindStopShops(newStop(at(60000)), env({ now: M }))).status, 'capped'); assert.equal(lookups.length, 15);
  assert.equal(C.stopShopCappedNow(M), true);
  assert.equal((await C.autoFindStopShops(newStop(at(61000)), env({ now: M + 86400000 }))).status, 'capped-month');
  assert.equal((await C.autoFindStopShops(newStop(at(62000)), env({ now: Date.UTC(2026, 11, 31, 14, 0) }))).status, 'capped-month', 'still December in Japan');
  assert.equal(lookups.length, 15);
  reply = okReply();
  assert.equal(C.stopShopCappedNow(Date.UTC(2026, 11, 31, 15, 0)), false, 'January in Japan');
  assert.equal((await C.autoFindStopShops(newStop(at(63000)), env({ now: Date.UTC(2026, 11, 31, 15, 30) }))).status, 'looked'); assert.equal(lookups.length, 16);
  // The spot list keeps the newest 200.
  const spots = Array.from({ length: 205 }, (_, i) => ({ ...at(100000 + i * 1000), t: T0, results: [] }));
  C.localStorage.setItem('cm_stop_shop_spots', JSON.stringify(spots));
  reply = okReply(); await C.autoFindStopShops(newStop(at(900000)), env({ now: Date.UTC(2027, 0, 2, 3) }));
  assert.equal(C.getStopShopSpots().length, 200);

  // Sync pull: a newer server copy of the stop keeps this device's suggestions.
  const withShops = stored(C.getStops().find(x => x.nearbyShops && x.nearbyShops.length).id);
  const serverRow = { ...C.stopToRow(withShops), status: 'open', updated_at: new Date(Date.now() + 60000).toISOString() };
  vm.runInContext('syncOff = false;', context);
  context.supabase = {};
  context.supabase.from = t => ({ select: () => { const p = Promise.resolve(t === 'cost_management_stops' ? { data: [serverRow] } : { data: [] }); p.maybeSingle = () => Promise.resolve({ data: null }); return p; } });
  context.writeStopBlocks = () => {};
  assert.equal(await context.syncPull(), true);
  assert.ok(stored(withShops.id).nearbyShops.length > 0, 'suggestions survive a pull');

  // ── The panel: suggestions are the pick list; picking saves nothing until the stop is logged ──
  let state = [], cursor = 0, saved = [], logs = [], tapLookups = 0;
  const theme = new Proxy({}, { get: () => '#888888' });
  Object.assign(context, {
    require: () => ({ jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }), Fragment: 'frag' }),
    useState(initial) { const i = cursor++; if (!(i in state)) state[i] = typeof initial === 'function' ? initial() : initial; return [state[i], v => state[i] = typeof v === 'function' ? v(state[i]) : v]; },
    usePlaces: () => ({ groups: [], ofKey: () => null, of: () => null }), PlaceHint: () => null, placeLeafKey: () => '', rememberPlaceAddress() {}, useMemo: fn => fn(), useTheme: () => ({ theme, shops: [{ id: 1, name: 'Hoshi Mart', category: 'Supermarket' }], categories: [{ name: 'Supermarket' }, { name: 'Food' }], currency: 'JPY', getCatIcon: () => '', getCatColor: () => '#888', inputStyle: {} }),
    Modal: ({ children }) => ({ type: 'modal', props: { children } }), Icon: () => null, CUR: { symbol: '¥' }, fmt: n => '¥' + n,
    stopDayLabel: () => 'Today', hhmm: () => '12:00', stopMins: () => 9, stopCoords: () => '35.8, 139.5', nearestShopPin: () => null, stopMapUrl: () => '#', confirm: () => false, setTimeout: () => 0,
    hubPlacesNearby: async () => { tapLookups++; return okReply(); }, saveBranch: b => { saved.push(b); return b; } });
  vm.runInContext(babel.babelTransform(cut('function StopsPanel({', '\nfunction BranchBackfillPanel'), 'panel.jsx', false, [], []).code, context);
  const nodes = n => !n || typeof n !== 'object' ? [] : Array.isArray(n) ? n.flatMap(nodes) : [n, ...nodes(n.props?.children)];
  const text = n => !n || typeof n !== 'object' ? (n == null || n === false ? '' : String(n)) : Array.isArray(n) ? n.map(text).join('') : text(n.props?.children);
  const stop = { id: 'p1', region: 'JPY', ...at(0), startedAt: T0, status: 'open', shop: null, pinned: false,
    nearbyShops: [{ shop: 'Mori Supermarket', branch: 'Kita', place_id: 'g-mori', ...at(25), _d: 25, cat: 'Supermarket' }, { shop: 'Corner Bakery', branch: '', place_id: 'g-bake', ...at(60), _d: 60, cat: 'Food' }] };
  const render = () => { cursor = 0; return context.StopsPanel({ stops: [stop], pins: [], branches: [], allExpenses: [], onLog: async (s, x) => { logs.push(x); return { ok: true }; }, onDismiss() {}, onBlock() {}, onClose() {} }); };
  const btn = label => { const b = nodes(render()).find(n => n.type === 'button' && text(n).includes(label)); assert.ok(b, 'button ' + label); return b; };
  const t0 = text(render());
  assert.match(t0, /Shops found near this stop/); assert.match(t0, /25 m · Supermarket/); assert.match(t0, /60 m · Food/);
  assert.ok(t0.indexOf('Mori Supermarket') < t0.indexOf('Corner Bakery'), 'nearest first');
  assert.ok(nodes(render()).some(n => n.type === 'button' && text(n) === 'Search again'), 'the manual search stays');
  btn('Mori Supermarket').props.onClick();
  assert.equal(saved.length, 0, 'picking saves nothing');
  assert.match(text(render()), /Mori Supermarket · Kita/);
  nodes(render()).find(n => n.type === 'input' && n.props.type === 'number').props.onChange({ target: { value: '860' } });
  await btn('Log').props.onClick();
  assert.deepEqual([logs[0].shop, logs[0].place_name, logs[0].place_id, logs[0].category], ['Mori Supermarket', 'Kita', 'g-mori', 'Supermarket']);
  assert.equal(saved.length, 1, 'saved once the stop is logged'); assert.equal(saved[0].place_id, 'g-mori');
  assert.equal(tapLookups, 0, 'the panel itself never looks up');
  console.log('PASS: off by default, one lookup for a new unnamed stop, nearest first with category, local only (row, queue, pull), saved branch names/asks, Never here, 30-day spot reuse, offline/off screen, 10 a day with Japan midnight reset, failed counts, monthly limit pause and resume, 200-spot list, panel pick list, save only on log');
})().catch(e => { console.error(e); process.exit(1); });
