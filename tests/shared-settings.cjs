// Run with Node: node tests/shared-settings.cjs
// Patterns settings shared between devices (migrations/022): changes on both sides are kept, removed things stay
// removed, offline and missing-table cases stay safe, and no expense is read or written.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../js/app.jsx'), 'utf8');
const cut = (from, to) => { const i = source.indexOf(from), j = source.indexOf(to, i + from.length); assert.ok(i >= 0 && j > i, 'anchor ' + from); return source.slice(i, j); };
const code = 'const regionOf = (x) => (x && x.region) || "JPY";\n' + cut('const missingTable =', '\n') + '\n' + cut('function distanceMeters(', '// is the local clock within') + '\n' + cut('// ── SPENDING PATTERNS (step 3)', '// ── GRAPH COVERAGE') + '\n' +
  cut('const CAPTURE_BRANDS', 'function enrichRow') + '\n' + cut('const coordNum =', '// Same outlet =') + '\n' + cut('// ── SHARED PATTERNS SETTINGS', 'const VIEW_SYNC_TEXT') +
  '\nObject.assign(globalThis, { getGroups, setGroups, groupsWithCategories, groupAdd, groupMove, groupRename, groupRemove, groupPut, getTrips, setTrips, getPlaceMatches, setPlaceMatches, placeSame, placeDiff, getPatternLeaveOut, setPatternLeaveOut, syncViewSettings, startViewSync, state: () => viewSyncState });';
const plain = (x) => JSON.parse(JSON.stringify(x));
// The shared table: jsonb (key order not kept), one row per setting, and a save only if rev still matches.
const jsonb = (v) => (Array.isArray(v) ? v.map(jsonb) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).map((k) => [k, jsonb(v[k])])) : v);
function server() {
  const S = { rows: new Map(), writes: 0, tables: new Set(), missing: false, fail: false, before: null };
  S.from = (uid) => (table) => {
    S.tables.add(table); const q = { f: {}, op: 'select' };
    const run = () => {
      if (S.missing) return { data: null, error: { message: "Could not find the table 'public." + table + "' in the schema cache" } };
      if (S.fail) return { data: null, error: { message: 'network' } };
      if (q.op !== 'select' && S.before) { const b = S.before; S.before = null; b(); }
      const id = (k) => uid + '|' + k, own = [...S.rows.values()].filter((r) => r.uid === uid && Object.entries(q.f).every(([k, v]) => r[k] === v));
      if (q.op === 'insert') { if (S.rows.has(id(q.row.key))) return { data: null, error: { code: '23505', message: 'duplicate key' } }; S.rows.set(id(q.row.key), { uid, ...jsonb(q.row) }); S.writes++; return { data: [{ key: q.row.key }], error: null }; }
      if (q.op === 'update') { own.forEach((r) => Object.assign(r, jsonb(q.row))); if (own.length) S.writes++; return { data: own.map((r) => ({ key: r.key })), error: null }; }
      return { data: plain(own), error: null };
    };
    const o = { select: () => o, insert: (row) => { q.op = 'insert'; q.row = row; return o; }, update: (row) => { q.op = 'update'; q.row = row; return o; }, eq: (k, v) => { q.f[k] = v; return o; }, then: (ok, no) => Promise.resolve().then(run).then(ok, no) };
    return o;
  };
  return S;
}
let clock = Date.parse('2026-12-30T00:00:00Z'); const RealDate = Date;
class FakeDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(clock); } static now() { return clock; } }
function device(S, uid = 'me') {
  const D = { store: new Map(), full: false, net: { onLine: true }, timers: new Map(), events: [] };
  D.open = () => {
    const on = {}; let n = 0; D.timers.clear();
    const target = { addEventListener: (k, f) => { (on[k] = on[k] || []).push(f); }, removeEventListener() {}, dispatchEvent: (e) => { D.events.push(e.type); (on[e.type] || []).forEach((f) => f(e)); } };
    const C = { console: { warn() {}, log() {} }, Date: FakeDate, window: target, document: { ...target, visibilityState: 'visible' }, navigator: D.net, Event: class { constructor(t) { this.type = t; } }, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o.detail; } },
      setTimeout: (f) => { D.timers.set(++n, f); return n; }, clearTimeout: (i) => D.timers.delete(i),
      localStorage: { getItem: (k) => (D.store.has(k) ? D.store.get(k) : null), setItem: (k, v) => { if (D.full) throw new Error('quota'); D.store.set(k, String(v)); } },
      supabase: { from: S.from(uid), auth: { getSession: async () => ({ data: { session: { user: { id: uid } } } }) } } };
    vm.createContext(C); vm.runInContext(code, C); D.C = C; C.startViewSync();
  };
  D.settle = async () => { for (let i = 0; i < 12; i++) { await new Promise((r) => setImmediate(r)); const f = [...D.timers.values()]; D.timers.clear(); f.forEach((x) => x()); } clock += 1000; };
  D.sync = async () => { D.C.syncViewSettings(); await D.settle(); };
  D.open(); return D;
}
const cats = ['Supermarket', 'Convenience'];
const full = (D) => D.C.groupsWithCategories(D.C.getGroups(), cats), names = (D) => plain(full(D).groups.map((g) => g.name)).sort();
const all = (D) => { const sort = (a) => plain(a).map((x) => JSON.stringify(x)).sort(), g = full(D); return { groups: sort(g.groups), cats: plain(g.cats), shops: plain(g.shops), entries: plain(g.entries), views: sort(g.views), trips: sort(D.C.getTrips()), same: sort(D.C.getPlaceMatches().same), diff: sort(D.C.getPlaceMatches().diff), leave: Object.values(plain(D.C.getPatternLeaveOut())).map((v) => v.slice().sort()) }; };
(async () => {
  const S = server(), phone = device(S), laptop = device(S);
  await phone.settle(); await laptop.settle(); assert.equal(S.writes, 0, 'nothing to share yet, nothing saved');
  // ── A month of work on the phone reaches the laptop.
  let P = phone.C, L = laptop.C, st = full(phone);
  st = P.groupAdd(st, 'Shopping', '', 'shop'); st = P.groupMove(st, 'cat:Supermarket', 'shop'); st = P.groupAdd(st, 'Big shops', 'cat:Convenience', 'big'); st = P.groupPut(st, 'shops', ['JPY|Lawson'], 'cat:Convenience'); st.views = [{ id: 'v', name: 'Food', ids: ['shop', 'cat:Convenience'] }]; st.pick = ['shop'];
  P.setGroups(st); P.setTrips([{ id: 't1', name: 'Kyoto', from: '2026-11-14', to: '2026-11-16' }]); P.setPlaceMatches(P.placeSame(P.getPlaceMatches(), 'a', 'b', 'a')); P.setPatternLeaveOut({ types: [], cats: ['Rent'], shops: [], ids: [] });
  await phone.settle(); await laptop.sync(); assert.deepEqual(all(laptop), all(phone)); assert.deepEqual(names(laptop), ['Big shops', 'Convenience', 'Shopping', 'Supermarket', 'Transportation']);
  assert.equal(full(laptop).groups.find((g) => g.id === 'big').parent, 'cat:Convenience', 'a group inside a starting group keeps its place'); assert.deepEqual(plain(L.getPatternLeaveOut().types), [], 'the default you switched off stays off');
  assert.deepEqual(plain(L.getGroups().pick), [], 'what is picked right now stays per device'); assert.equal(S.rows.size, 4); assert.doesNotMatch(JSON.stringify([...S.rows.values()]), /"pick"/);
  // ── Nothing changed: no saves, no screen refresh.
  let w = S.writes; phone.events.length = laptop.events.length = 0; await phone.sync(); await laptop.sync(); P.setGroups({ ...full(phone), pick: [] }); await phone.settle(); assert.equal(S.writes, w); assert.ok(![...phone.events, ...laptop.events].includes('cm-view-synced'));
  // ── Both change while offline: every change is kept, and what was removed stays removed.
  phone.net.onLine = laptop.net.onLine = false;
  P.setGroups(P.groupPut(full(phone), 'shops', ['JPY|Yaoko'], 'shop')); P.setTrips([]); P.setPlaceMatches(P.placeDiff(P.getPlaceMatches(), 'c', 'd'));
  L.setGroups(L.groupPut(L.groupAdd(full(laptop), 'Travel', '', 'trav'), 'shops', ['JPY|Aeon'], 'big')); L.setTrips([...L.getTrips(), { id: 't2', name: 'Osaka', from: '2026-12-01', to: '2026-12-02' }]); L.setPlaceMatches({ ...L.getPlaceMatches(), same: [] });
  await phone.settle(); await laptop.settle(); assert.equal(P.state(), 'offline'); assert.equal(S.writes, w);
  phone.net.onLine = laptop.net.onLine = true; await phone.sync(); await laptop.sync(); await phone.sync();
  assert.deepEqual(all(phone), all(laptop)); const g = full(phone); assert.deepEqual(plain(g.shops), { 'JPY|Lawson': 'cat:Convenience', 'JPY|Yaoko': 'shop', 'JPY|Aeon': 'big' }); assert.ok(names(phone).includes('Travel'));
  assert.deepEqual(plain(P.getTrips().map((t) => t.name)), ['Osaka'], 'the removed trip does not come back'); assert.deepEqual([P.getPlaceMatches().same.length, P.getPlaceMatches().diff.length], [0, 1]);
  // ── The same thing changed on both: the later change wins on both devices.
  P.setGroups(P.groupRename(full(phone), 'shop', 'Early')); clock += 5000; L.setGroups(L.groupRename(full(laptop), 'shop', 'Late')); await laptop.settle(); await phone.settle(); await laptop.sync(); assert.ok(names(phone).includes('Late') && names(laptop).includes('Late'));
  // ── Both save at the same moment: the second one reads again and merges.
  S.before = () => { const r = [...S.rows.values()].find((x) => x.key === 'trips'); r.value.list.push({ id: 't3', name: 'Nara', from: '2026-10-01', to: '2026-10-01' }); r.rev++; };
  P.setTrips([...P.getTrips(), { id: 't4', name: 'Kobe', from: '2026-10-05', to: '2026-10-05' }]); await phone.settle(); await laptop.sync(); assert.deepEqual(plain(L.getTrips().map((t) => t.name)).sort(), ['Kobe', 'Nara', 'Osaka']); assert.deepEqual(all(phone), all(laptop));
  // ── A change made while a save is on its way is not lost.
  S.before = () => P.setTrips([...P.getTrips(), { id: 't5', name: 'Mid', from: '2026-09-01', to: '2026-09-01' }]);
  P.setTrips(P.getTrips().filter((x) => x.id !== 't4')); await phone.settle(); await laptop.sync(); assert.deepEqual(plain(L.getTrips().map((t) => t.name)).sort(), ['Mid', 'Nara', 'Osaka']); assert.deepEqual(all(phone), all(laptop));
  // ── Groups put inside each other on two devices: repaired the same way on both, nothing lost.
  P.setGroups(P.groupMove(full(phone), 'shop', 'trav')); L.setGroups(L.groupMove(full(laptop), 'trav', 'shop')); for (const d of [phone, laptop, phone, laptop, phone]) await d.sync(); assert.deepEqual(all(phone), all(laptop)); assert.ok(names(phone).includes('Travel') && names(phone).includes('Late'));
  w = S.writes; await phone.sync(); await laptop.sync(); assert.equal(S.writes, w, 'settled, no back and forth');
  // ── Lost, damaged or unstorable copies never count as "you removed everything".
  const good = all(laptop); for (const k of ['cost_management_groups', 'cost_management_trips', 'cost_management_shop_matches', 'cost_management_pattern_leave_out']) { phone.store.set(k, '{broken'); await phone.sync(); assert.deepEqual(all(phone), good, k); phone.store.delete(k); await phone.sync(); assert.deepEqual(all(phone), good, k); }
  L.setTrips([...L.getTrips(), { id: 't6', name: 'Late trip', from: '2026-08-01', to: '2026-08-01' }]); await laptop.settle(); phone.full = true; await phone.sync(); assert.equal(P.state(), 'error'); phone.full = false; await phone.sync(); assert.deepEqual(all(phone), all(laptop)); assert.equal(L.getTrips().some((x) => x.id === 't6'), true);
  // ── A new phone, the server failing, the table missing, and another person's sign-in.
  const fresh = device(S); await fresh.settle(); assert.deepEqual(all(fresh), all(laptop));
  S.fail = true; P.setTrips([]); await phone.settle(); assert.equal(P.state(), 'error'); assert.equal(P.getTrips().length, 0, 'kept here'); S.fail = false; await phone.sync(); await laptop.sync(); assert.equal(L.getTrips().length, 0);
  const other = device(S, 'someone'); other.store = new Map(phone.store); other.open(); w = S.writes; await other.settle(); assert.equal(other.C.state(), 'other'); assert.equal(S.writes, w);
  S.missing = true; const early = device(S); await early.settle(); assert.equal(early.C.state(), 'off'); early.C.setTrips([{ id: 'x', name: 'Solo', from: '2026-01-01', to: '2026-01-01' }]); await early.settle(); assert.equal(early.C.getTrips().length, 1); S.missing = false; early.open(); await early.settle(); assert.equal(early.C.state(), 'on'); await laptop.sync(); assert.deepEqual(plain(L.getTrips().map((x) => x.name)), ['Solo'], 'shared once the table exists');
  assert.deepEqual([...S.tables], ['cost_management_view_settings'], 'no other table is touched');
  // ── The migration only adds its own table, and only the owner can read it.
  const sql = fs.readFileSync(path.join(__dirname, '../migrations/022_view_settings.sql'), 'utf8').replace(/--.*$/gm, '');
  assert.match(sql, /enable row level security/); assert.equal((sql.match(/auth\.uid\(\)/g) || []).length, 5); assert.doesNotMatch(sql, /drop table|delete from|truncate|cost_management_(expenses|shops|branches)/i);
  const added = cut('// ── SHARED PATTERNS SETTINGS', '// ── END SHARED'); assert.doesNotMatch(added, /geolocation|hubPlacesNearby|setInterval|cost_management_expenses/);
  console.log('PASS: settings reach the other device; offline changes on both are kept; removed stays removed; later change wins a clash; simultaneous saves merge; damaged, full, missing table and other sign-in are safe; only its own table');
})().catch((e) => { console.error(e); process.exit(1); });
