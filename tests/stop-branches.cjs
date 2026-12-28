// Run with Node and Playwright installed: node tests/stop-branches.cjs
// Branch list + stop panel: saved outlets name a stop, several close together ask, the lookup runs
// only on a tap, a new outlet is saved only after a pick, backfill proposals, spend per branch.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const babel = require(require.resolve('playwright').replace(/index.js$/, 'lib/transform/babelBundle.js'));
const source = fs.readFileSync(path.join(__dirname, '../js/app.jsx'), 'utf8');
const cut = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));
const store = {};
const events = [];
const context = { console: { log() {}, warn() {} }, Number, Set, Map, Math, Date, JSON, String, Array, Object,
  localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
  window: { dispatchEvent: e => events.push(e.type), addEventListener() {}, removeEventListener() {} }, Event: class { constructor(t) { this.type = t; } },
  navigator: { onLine: false }, missingTable: m => /does not exist/.test(String(m || '')), supabase: null };
vm.createContext(context);
vm.runInContext(cut('function distanceMeters(', '// is the local clock within') + '\n' + cut('function expenseShopLabel', 'function enrichRow') + '\n' +
  "const pad2 = (n) => String(n).padStart(2, '0');\nconst ymdLocal = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;\n" +
  cut('const BRANCHES_KEY', 'function useBranches') + '\n' + cut('function branchBackfillProposals', 'const blockedAt =') +
  '\nObject.assign(globalThis, { branchAuto, branchKey, branchPos, getBranches, saveBranch, BRANCH_MATCH_M });', context);
const C = context;
// ~11 m per 0.0001 deg of latitude
const A = { region: 'JPY', shop: 'Hoshi Mart', branch: 'Station East', place_id: 'p-east', lat: 35.80000, lng: 139.5, source: 'capture' };
const B = { region: 'JPY', shop: 'Hoshi Mart', branch: 'West Exit', place_id: 'p-west', lat: 35.80080, lng: 139.5, source: 'capture' };
let m = C.branchMerge([], A, 1000); assert.equal(m.added, true); assert.equal(m.list.length, 1);
m = C.branchMerge(m.list, { ...A, place_id: null, lat: 35.80003 }, 2000); assert.equal(m.added, false, 'same shop + label nearby is the same outlet'); assert.equal(m.row.visits, 2); assert.equal(m.row.place_id, 'p-east');
m = C.branchMerge(m.list, B, 3000); assert.equal(m.list.length, 2);
const list = m.list;
// One saved outlet within 100 m → named; two within reach → nothing picked.
let near = C.branchesNear({ lat: 35.79970, lng: 139.5 }, list, 'JPY'); assert.equal(near.length, 1); assert.equal(C.branchAuto(near).branch, 'Station East');
near = C.branchesNear({ lat: 35.80040, lng: 139.5 }, list, 'JPY'); assert.equal(near.length, 2); assert.equal(C.branchAuto(near), null, 'several close together → ask');
assert.equal(C.branchesNear({ lat: 35.81, lng: 139.5 }, list, 'JPY').length, 0);
assert.equal(C.branchesNear({ lat: 35.79970, lng: 139.5 }, list, 'INR').length, 0, 'other region ignored');
// saveBranch keeps a local copy and refuses rows without a shop or coordinates.
assert.equal(C.saveBranch({ shop: '', lat: 1, lng: 1 }), null); assert.equal(C.saveBranch({ shop: 'X', lat: null, lng: 1 }), null);
const row = C.saveBranch({ region: 'JPY', shop: ' Kumo Drug ', branch: 'Kitano', lat: 35.7, lng: 139.4 });
assert.equal(row.shop, 'Kumo Drug'); assert.equal(C.getBranches().length, 1); assert.ok(events.includes('cm-branches-changed'));
// Backfill: tie a logged stop to ONE entry by day + shop + log time, then a saved branch near the stop.
const day = new Date(2026, 11, 10, 18, 40).getTime();
const ymd = '2026-12-10';
const stops = [
  { id: 's1', status: 'logged', region: 'JPY', lat: 35.79975, lng: 139.5, startedAt: day, loggedAt: day + 20 * 60000, shop: 'Hoshi Mart' },
  { id: 's2', status: 'logged', region: 'JPY', lat: 35.80040, lng: 139.5, startedAt: day + 86400000, loggedAt: day + 86400000 + 60000, shop: 'Hoshi Mart' },
  { id: 's3', status: 'dismissed', region: 'JPY', lat: 35.8, lng: 139.5, startedAt: day, shop: 'Hoshi Mart' },
  { id: 's4', status: 'logged', region: 'JPY', lat: 35.8, lng: 139.5, startedAt: day },
];
const iso = t => new Date(t).toISOString();
const exp = [
  { id: 1, date: ymd, shop: 'Hoshi Mart', amount: 980, created_at: iso(day + 21 * 60000) },
  { id: 2, date: '2026-12-11', shop: 'Hoshi Mart', amount: 640, created_at: iso(day + 86400000 + 90000) },
  { id: 3, date: ymd, shop: 'Hoshi Mart', amount: 300, place_name: 'Already set', created_at: iso(day + 21 * 60000) },
  { id: 4, date: ymd, shop: 'Hoshi Mart', amount: 100, created_at: iso(day + 3 * 3600000) },
];
const props = C.branchBackfillProposals(exp, stops, list, 'JPY');
assert.equal(props.length, 2);
assert.equal(props[0].id, 1); assert.equal(props[0].pick, 0); assert.equal(props[0].options[0].branch, 'Station East');
assert.equal(props[1].id, 2); assert.equal(props[1].pick, null, 'two branches close together → you choose'); assert.equal(props[1].options.length, 2);
assert.equal(C.branchBackfillProposals([...exp, { id: 5, date: ymd, shop: 'Hoshi Mart', amount: 50, created_at: iso(day + 22 * 60000) }], stops, list, 'JPY').filter(p => p.stop.id === 's1').length, 0, 'two candidate entries → left alone');
// Spend per branch: only shops that name a branch; unnamed entries grouped last.
const bd = C.branchBreakdown([
  { shop: 'Hoshi Mart', place_name: 'Station East', amount: 1000 }, { shop: 'Hoshi Mart', place_name: 'Station East', amount: 500 },
  { shop: 'Hoshi Mart', place_name: 'West Exit', amount: 2000 }, { shop: 'Hoshi Mart', amount: 9000 }, { shop: 'Plain shop', amount: 50000 }]);
assert.equal(bd.length, 1); assert.equal(bd[0].total, 12500);
assert.equal(JSON.stringify(bd[0].branches.map(b => [b.name, b.total, b.visits])), JSON.stringify([['West Exit', 2000, 1], ['Station East', 1500, 2], ['No branch saved', 9000, 1]]));

// ── The panel, rendered with a minimal hook runner ──
let state = [], cursor = 0, lookups = 0, saved = [], logs = [];
const theme = new Proxy({}, { get: () => '#888888' });
Object.assign(context, {
  require: () => ({ jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }), Fragment: 'frag' }),
  useState(initial) { const i = cursor++; if (!(i in state)) state[i] = typeof initial === 'function' ? initial() : initial; return [state[i], v => state[i] = typeof v === 'function' ? v(state[i]) : v]; },
  usePlaces: () => ({ groups: [], ofKey: () => null, of: () => null }), PlaceHint: () => null, placeLeafKey: () => '', rememberPlaceAddress() {}, useMemo: fn => fn(), useTheme: () => ({ theme, shops: [{ id: 1, name: 'Hoshi Mart', category: 'Supermarket' }], categories: [{ name: 'Supermarket' }], currency: 'JPY', getCatIcon: () => '', getCatColor: () => '#888', inputStyle: {} }),
  Modal: ({ children }) => ({ type: 'modal', props: { children } }), Icon: () => null, CUR: { symbol: '¥' }, fmt: n => '¥' + n,
  stopDayLabel: () => 'Today', hhmm: () => '18:40', stopMins: () => 16, stopCoords: () => '35.8, 139.5', nearestShopPin: () => null, stopMapUrl: () => '#',
  inferCategory: () => ({ category: 'Supermarket' }), confirm: () => false, setTimeout: () => 0,
  hubPlacesNearby: async () => { lookups++; return { http: 200, res: { status: 'fetched', candidates: [{ name: 'Hoshi Mart Minato-dai', place_id: 'p-new', lat: 35.9, lng: 139.6, types: ['supermarket'], distance_m: 28 }] } }; },
});
context.saveBranch = b => { saved.push(b); return b; };
vm.runInContext(cut('function stopShopSuggestions(', '// env:'), context); // the shared pick-list mapping
vm.runInContext(babel.babelTransform(cut('function StopsPanel({', '\nfunction BranchBackfillPanel'), 'panel.jsx', false, [], []).code, context);
const onLog = async (s, x) => { logs.push(x); return { ok: true }; };
const nodes = n => !n || typeof n !== 'object' ? [] : Array.isArray(n) ? n.flatMap(nodes) : [n, ...nodes(n.props?.children)];
const text = n => !n || typeof n !== 'object' ? (n == null || n === false ? '' : String(n)) : Array.isArray(n) ? n.map(text).join('') : text(n.props?.children);
const stopsUi = [
  { id: 'a', region: 'JPY', lat: 35.79970, lng: 139.5, startedAt: day, status: 'open', shop: 'Hoshi Mart', pinned: true },
  { id: 'b', region: 'JPY', lat: 35.80040, lng: 139.5, startedAt: day, status: 'open', shop: 'Hoshi Mart', pinned: true },
  { id: 'c', region: 'JPY', lat: 35.9, lng: 139.6, startedAt: day, status: 'open', shop: null, pinned: false },
];
const render = () => { cursor = 0; return context.StopsPanel({ stops: stopsUi, pins: [], branches: list, allExpenses: [], onLog, onDismiss() {}, onBlock() {}, onClose() {} }); };
const cards = () => nodes(render()).filter(n => n.props && n.type === 'div' && n.props.style && n.props.style.padding === '11px 12px');
const within = (i, pred) => nodes(cards()[i]).find(pred);
const btn = (i, label) => { const b = within(i, n => n.type === 'button' && text(n).includes(label)); assert.ok(b, 'button ' + label); return b; };
(async () => {
  assert.equal(cards().length, 3);
  assert.equal(lookups, 0, 'no lookup until tapped');
  // a: one saved branch in reach → named
  assert.match(text(cards()[0]), /Hoshi Mart · Station East/); assert.match(text(cards()[0]), /Saved branch/);
  // b: two close together → asks, nothing picked
  assert.match(text(cards()[1]), /2 saved branches are close together/);
  within(1, n => n.type === 'input' && n.props.type === 'number').props.onChange({ target: { value: '640' } });
  btn(1, 'West Exit').props.onClick();
  assert.match(text(cards()[1]), /Hoshi Mart · West Exit/);
  await btn(1, 'Log').props.onClick();
  assert.equal(logs[0].place_name, 'West Exit'); assert.equal(logs[0].place_id, 'p-west');
  assert.equal(saved.length, 1, 'a saved outlet counts the visit'); assert.equal(saved[0].branch, 'West Exit');
  // c: unknown → tap Find branch nearby → pick → saved only because picked, with the outlet's coords
  await btn(2, 'Find branch nearby').props.onClick();
  assert.equal(lookups, 1);
  btn(2, 'Minato-dai').props.onClick();
  assert.match(text(cards()[2]), /New branch/); assert.match(text(cards()[2]), /Save Minato-dai as a Hoshi Mart branch/);
  within(2, n => n.type === 'input' && n.props.type === 'number').props.onChange({ target: { value: '300' } });
  await btn(2, 'Log').props.onClick();
  assert.equal(logs[1].shop, 'Hoshi Mart'); assert.equal(logs[1].place_name, 'Minato-dai'); assert.equal(logs[1].place_id, 'p-new');
  assert.equal(saved[1].place_id, 'p-new'); assert.equal(saved[1].lat, 35.9); assert.equal(saved[1].source, 'capture');
  // Untick → logged with its branch but not saved
  state = []; saved = []; logs = [];
  await btn(2, 'Find branch nearby').props.onClick(); btn(2, 'Minato-dai').props.onClick();
  within(2, n => n.type === 'input' && n.props.type === 'checkbox').props.onChange({ target: { checked: false } });
  within(2, n => n.type === 'input' && n.props.type === 'number').props.onChange({ target: { value: '300' } });
  await btn(2, 'Log').props.onClick();
  assert.equal(logs[0].place_name, 'Minato-dai'); assert.equal(saved.length, 0, 'unticked new branch is not saved');
  console.log('PASS: branch merge, one-in-reach naming, close branches ask, region isolation, local store, backfill tie rules, spend per branch, panel auto-fill, pick, tap-only lookup, save after pick, untick');
})().catch(e => { console.error(e); process.exit(1); });
