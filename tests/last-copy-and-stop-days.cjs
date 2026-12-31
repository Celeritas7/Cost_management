// Run with Node: node tests/last-copy-and-stop-days.cjs
// Joined shops shown once near you; last saved entries on opening; a day of stops in order with the right amounts.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../js/app.jsx'), 'utf8');
const cut = (from, to) => { const i = source.indexOf(from), j = source.indexOf(to, i + from.length); assert.ok(i >= 0 && j > i, 'anchor ' + from); return source.slice(i, j); };
const plain = (x) => JSON.parse(JSON.stringify(x));
const files = new Map(); let full = false;
const C = vm.createContext({ console, Response, Date, caches: { open: async (n) => ({ put: async (k, r) => { if (full) throw new Error('quota'); files.set(n + k, await r.text()); }, match: async (k) => (files.has(n + k) ? new Response(files.get(n + k)) : undefined) }) },
  localStorage: { getItem: () => null, setItem() {} }, window: { dispatchEvent() {} }, Event: class {}, regionOf: (r) => (r && r.region) || 'JPY' });
vm.runInContext(cut('const pad2 =', '\n') + '\n' + cut('const ymdLocal =', '\n') + '\n' + cut('const dateOfIso =', '\n') + '\n' + cut('function distanceMeters(', '// is the local clock within') + '\n' + cut('// ── SPENDING PATTERNS (step 3)', '// ── GRAPH COVERAGE') + '\n' +
  cut('const CAPTURE_BRANDS', 'function enrichRow') + '\n' + cut('const coordNum =', '// Same outlet =') + '\n' + cut('function placeOfResult(', 'function usePlaces(') + '\n' + cut('const LAST_COPY =', 'const overlayExpenses =') + '\n' + cut('const STOP_LOG_MS', 'function StopDaySheet') +
  '\nObject.assign(globalThis, { buildPlaces, placeLeafKey, joinNearbyRows, rankCaptureShops, captureCatalogue, capturePlace, saveLastCopy, readLastCopy, stopDay, shiftDay });', C);
(async () => {
  // ── Joined shops, as on the user's phone: a Google result and a stop's branch 58 m apart.
  const pos = { lat: 35.848, lng: 139.669 }, up = (m) => pos.lat + m / 111195, long = 'Maruhiro Minami-Urawa';
  const expenses = [{ shop: 'Yaoko', place_name: long, place_id: 'g1', amount: 900, date: '2026-12-01', category: 'Supermarket' }, { shop: 'Yaoko', place_name: 'Minami urawa', amount: 500, date: '2026-12-02', category: 'Supermarket' }];
  const branches = [{ id: 'b', region: 'JPY', shop: 'Yaoko', branch: 'Minami urawa', lat: up(62), lng: pos.lng, source: 'stop' }];
  const cat = C.captureCatalogue(expenses, []), key = (b, p) => C.placeLeafKey({ region: 'JPY', shop: 'Yaoko', branch: b, place_id: p });
  const g = (name, id, m) => ({ name, place_id: id, address: 'x', types: ['supermarket'], place_types: ['supermarket'], source: 'google', lat: up(m), lng: pos.lng }), pin = (b, m) => ({ name: 'Yaoko', place_name: b, lat: up(m), lng: pos.lng, pin_key: b + m, source: 'pin' });
  const near = (matches, rows) => { const places = C.buildPlaces(expenses, branches, [], matches); return plain(C.rankCaptureShops(rows, cat, '', pos, 3000, 20, (r) => C.joinNearbyRows(r, places, (c) => { const p = C.capturePlace(c, expenses, cat); return { region: 'JPY', shop: p.shop, branch: p.place_name, place_id: p.place_id || '' }; }))).map((c) => (c.source === 'pin' ? c.place_name : c.name)); };
  const rows = () => [g('Yaoko ' + long, 'g1', 7), pin('Minami urawa', 62), g('Daiso', 'd', 4)], none = { same: [], diff: [], addr: {} }, a = key(long, 'g1'), b = key('Minami urawa', '');
  assert.equal(near(none, rows()).length, 3, 'two rows until you say they are the same');
  assert.deepEqual(near({ ...none, same: [{ a, b, keep: a }] }, rows()), ['Yaoko ' + long, 'Daiso']);
  assert.deepEqual(near({ ...none, same: [{ a, b, keep: b }] }, rows()), ['Minami urawa', 'Daiso'], 'the name you kept is the one shown');
  assert.equal(near({ ...none, diff: [[a, b]] }, rows()).length, 3, 'different shops stay apart');
  assert.equal(near({ ...none, same: [{ a, b, keep: a }] }, [g('Yaoko ' + long, 'g1', 7), pin('Minami urawa', 900)]).length, 2, 'the same label far away is another place');
  assert.equal(near({ ...none, same: [{ a, b, keep: a }] }, [pin('', 10), pin('', 200)]).length, 2, 'no branch: never treated as one place');
  // ── The copy kept for the next opening: only for the same sign-in, only when complete, never an error.
  const copy = { expenses: [{ id: 1, amount: 5 }], shops: [], categories: [], tags: [], recurring: [], pending: [] };
  assert.equal(await C.readLastCopy('me'), null); await C.saveLastCopy('me', copy); assert.deepEqual(plain(await C.readLastCopy('me')).expenses, copy.expenses);
  assert.equal(await C.readLastCopy('someone'), null); assert.equal(await C.readLastCopy(''), null);
  full = true; await C.saveLastCopy('me', { ...copy, expenses: [] }); full = false; assert.equal((await C.readLastCopy('me')).expenses.length, 1, 'a full phone keeps the old copy');
  const k = [...files.keys()][0]; files.set(k, '{broken'); assert.equal(await C.readLastCopy('me'), null); files.set(k, JSON.stringify({ uid: 'me', expenses: [] })); assert.equal(await C.readLastCopy('me'), null);
  // Reminders, due payments and location wait for the server, not the copy: only the page itself opens early.
  assert.equal(source.split('showingLast').length - 1, 3); assert.match(source, /\{loading && !showingLast \? \(/); assert.match(source, /if \(loading \|\| reconRef\.current\) return;/);
  assert.match(source, /if \(dead \|\| !c \|\| serverExpRef\.current\) return;/, 'a late copy never replaces the server\'s answer');
  // ── A day of stops.
  const T = (h, m = 0) => new Date(2026, 11, 30, h, m).getTime(), iso = (t) => new Date(t).toISOString(), S = (id, h, x) => ({ id, region: 'JPY', startedAt: T(h), endedAt: T(h, 9), status: 'open', ...x }), E = (id, shop, amount, x) => ({ id, shop, amount, date: '2026-12-30', category: 'Food', ...x });
  const day = (stops, ex) => { const v = C.stopDay(stops, ex, '2026-12-30', 'JPY'); return { ...plain(v), brief: v.rows.map((r) => [r.stop.id, r.kind, r.entry && r.entry.amount]) }; };
  let v = day([S('c', 18), S('a', 12, { status: 'logged', shop: 'Yaoko', loggedAt: T(12, 30) }), S('b', 13, { status: 'dismissed' }), S('x', 9, { blocked: true, status: 'dismissed' }), S('in', 10, { region: 'INR' }), { ...S('old', 12), startedAt: T(12) - 864e5 }], [E(1, 'Yaoko', 850), E(2, 'Lawson', 200)]);
  assert.deepEqual(plain(v.brief), [['a', 'logged', 850], ['b', 'none', null], ['c', 'open', null]]); assert.deepEqual([v.total, v.otherTotal, v.other.length], [1050, 200, 1]);
  // Same shop twice: matched by when each was logged, whatever the order.
  const two = [S('m', 8, { status: 'logged', shop: 'Lawson', loggedAt: T(20) }), S('e', 19, { status: 'logged', shop: 'Lawson', loggedAt: T(20, 1) })], ex = [E(1, 'Lawson', 300, { created_at: iso(T(20, 1) + 500) }), E(2, 'Lawson', 100, { created_at: iso(T(20) + 500) })];
  assert.deepEqual(plain(day(two, ex).brief), [['m', 'logged', 100], ['e', 'logged', 300]]);
  assert.deepEqual(plain(day(two, ex.map(({ created_at, ...e }) => e)).brief), [['m', 'several', null], ['e', 'several', null]], 'never a guess');
  assert.deepEqual(plain(day([two[0]], []).brief), [['m', 'missing', null]], 'entry deleted since');
  assert.deepEqual(plain(day([two[0]], [E('q', 'Lawson', 70, { _pending: true, _ts: T(20) }), E(9, 'Lawson', 60, { created_at: iso(T(9)) })]).brief), [['m', 'logged', 70]], 'an entry still waiting to be sent');
  assert.equal(C.shiftDay('2026-12-31', 1), '2027-01-01'); assert.equal(C.shiftDay('2026-03-01', -1), '2026-02-28');
  const added = cut('// ── A DAY OF STOPS', 'function StopsPanel({ stops') + cut('function placeOfResult(', 'function usePlaces('); assert.doesNotMatch(added, /geolocation|hubPlacesNearby|writeThrough|updateStop|setInterval/, 'a view only');
  console.log('PASS: joined shops once under the kept name; last copy for the same sign-in only, server always wins; day of stops in order, amounts never guessed');
})().catch((e) => { console.error(e); process.exit(1); });
