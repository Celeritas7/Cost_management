// Run with Node: node tests/one-shop-one-branch.cjs
// Step 5 · One shop, one branch: possible duplicates are only listed, closeness alone never matches, nothing
// joins without an answer, every entry keeps its saved name, and totals never change.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../js/app.jsx'), 'utf8');
const cut = (from, to) => { const i = source.indexOf(from), j = source.indexOf(to, i + from.length); assert.ok(i >= 0 && j > i, 'anchor ' + from); return source.slice(i, j); };
const store = new Map(); let full = false;
const C = { console, localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { if (full) throw new Error('quota'); store.set(k, String(v)); } } };
vm.createContext(C);
vm.runInContext('const regionOf = (x) => (x && x.region) || "JPY";\n' + cut('function distanceMeters(', '// is the local clock within') + '\n' + cut('// ── SPENDING PATTERNS (step 3)', '// ── GRAPH COVERAGE') + '\n' +
  cut('const CAPTURE_BRANDS', 'function enrichRow') + '\n' + cut('const coordNum =', '// Same outlet =') +
  '\nObject.assign(globalThis, { buildPlaces, placePairs, suggestPlaces, placeRows, placeChains, placeLeave, placeSame, placeDiff, placeLeafKey, placeAddress, cleanPlaceMatches, getPlaceMatches, setPlaceMatches, rememberPlaceAddress, patternShops, patternSplit, getPatternLeaveOut });', C);
const plain = (x) => JSON.parse(JSON.stringify(x)), none = C.cleanPlaceMatches(null);
let id = 1; const E = (shop, place_name, amount, o = {}) => ({ id: id++, date: '2026-12-' + String(1 + (id % 20)).padStart(2, '0'), shop, place_name, amount, category: 'Convenience', region: 'JPY', ...o });
const B = (shop, branch, lat, lng, o = {}) => ({ id: 'b' + id++, region: 'JPY', shop, branch, lat, lng, source: 'capture', ...o });
const shops = ['FamilyMart', 'Gyomu Super', 'Daiso', 'Can Do'].map((name) => ({ name, category: 'Convenience', region: 'JPY' }));
const sum = (rows) => rows.reduce((s, r) => s + Number(r.amount), 0);
const pair = (list, x, y) => list.find((p) => [p.a.label, p.b.label].sort().join() === [x, y].sort().join());

// ── The acceptance case: one shop from Find near me and typed by hand under another name.
const rows = [E('FamilyMart', 'Ageo Station East Exit', 500, { place_id: 'g1' }), E('FamilyMart', 'Ageo Station East Exit', 400, { place_id: 'g1' }), E('FamilyMart', 'Ageo Station East Exit', 100),
  E('Famima Ageo station', null, 700), E('FamilyMart', 'Omiya Sakuragicho', 300, { place_id: 'g2' }), E('FamilyMart', null, 50), E('Ageo → Omiya', null, 316, { category: 'Transportation' }), E('', null, 80)];
const branches = [B('FamilyMart', 'Ageo Station East Exit', 35.9774, 139.5932, { place_id: 'g1' }), B('FamilyMart', 'Omiya Sakuragicho', 35.9063, 139.6216, { place_id: 'g2' })];
const before = JSON.stringify([rows, branches, shops]);
let P = C.buildPlaces(rows, branches, shops, none);
assert.equal(P.of(rows[0]), P.of(rows[2]), 'the same shop and branch name is one branch, with or without the Google place');
assert.notEqual(P.of(rows[3]), P.of(rows[0]), 'a different name is NOT joined by itself');
assert.equal(P.of(rows[6]), null, 'a train ride is not a shop'); assert.equal(P.of(rows[7]), null);
let { review } = C.placePairs(P);
let p = pair(review, 'FamilyMart · Ageo Station East Exit', 'Famima Ageo station'); assert.ok(p, 'listed for review');
assert.equal(pair(review, 'FamilyMart · Ageo Station East Exit', 'FamilyMart · Omiya Sakuragicho'), undefined, 'two branches are not offered as one');
assert.equal(review.length, 1);
const m = C.placeSame(none, p.a.id, p.b.id, P.of(rows[0]).id);
P = C.buildPlaces(rows, branches, shops, m);
const one = P.of(rows[3]); assert.equal(one, P.of(rows[0])); assert.equal(one.label, 'FamilyMart · Ageo Station East Exit');
assert.deepEqual([one.count, one.amount], [4, 1700]); assert.deepEqual(plain(one.also), ['Famima Ageo station'], 'the other name is remembered');
assert.deepEqual(plain(one.pids), ['g1']); assert.notEqual(P.of(rows[4]), one, 'the other branch stays separate'); assert.equal(C.placePairs(P).review.length, 0);
// ── Chain and branch lists: copies only, the same total and the same number of entries.
for (const by of ['chain', 'branch']) { const r = C.placeRows(rows, P, by); assert.equal(sum(r), sum(rows)); assert.equal(r.length, rows.length); assert.deepEqual(r.map((x) => [x.id, x.date, x.amount]), rows.map((x) => [x.id, x.date, x.amount])); }
const list = (by) => Object.fromEntries(C.patternShops(C.placeRows(rows, P, by), '2026-12-01', '2026-12-31').map((s) => [s.shop, s.amount]));
assert.deepEqual(list('chain'), { FamilyMart: 2050, 'Ageo → Omiya': 316 });
assert.deepEqual(list('branch'), { 'FamilyMart · Ageo Station East Exit': 1700, 'FamilyMart · Omiya Sakuragicho': 300, 'FamilyMart · No branch saved': 50, 'Ageo → Omiya': 316 });
const chain = C.placeChains(P).find((c) => c.name === 'FamilyMart'); assert.deepEqual([chain.branches, chain.count, chain.amount], [2, 6, 2050]);
// ── Leave out one branch, or the whole chain, inside Patterns.
let leave = { types: [], cats: [], ids: [], ...plain(C.placeLeave(P, 'branch', 'FamilyMart · Ageo Station East Exit')) };
let cutUp = C.patternSplit(rows, leave); assert.equal(cutUp.leftAmount, 1700); assert.equal(cutUp.leftAmount + cutUp.countedAmount, sum(rows)); assert.equal(cutUp.chips.reduce((s, c) => s + c.amount, 0), 1700);
leave = { types: [], cats: [], ids: [], ...plain(C.placeLeave(P, 'chain', 'FamilyMart')) }; assert.deepEqual(leave.shops.sort(), ['FamilyMart', 'Famima Ageo station']); assert.equal(C.patternSplit(rows, leave).leftAmount, 2050);
assert.equal('places' in C.getPatternLeaveOut(), false);
// ── Taking the answer back separates them again; "different" is remembered and wins over a later join.
P = C.buildPlaces(rows, branches, shops, none); assert.notEqual(P.of(rows[3]), P.of(rows[0]));
const d = C.placeDiff(none, p.a.id, p.b.id); P = C.buildPlaces(rows, branches, shops, d); assert.equal(C.placePairs(P).review.length, 0);
P = C.buildPlaces(rows, branches, shops, C.placeSame(d, p.a.id, p.b.id, p.a.id)); assert.notEqual(P.of(rows[3]), P.of(rows[0]));

// ── Closeness is never proof.
const near = (a, b) => { const q = C.buildPlaces([], [a, b], [], none); return { P: q, ...C.placePairs(q) }; };
let n = near(B('Daiso', 'Ageo Mall', 35.97, 139.59, { place_id: 'd' }), B('Can Do', 'Ageo Mall', 35.97003, 139.59, { place_id: 'c' }));
assert.equal(n.review.length, 0); assert.equal(n.apart.length, 1, 'two Google places in one building stay apart');
n = near(B('Daiso', 'Mall', 35.97, 139.59), B('Can Do', 'Arcade', 35.97003, 139.59)); assert.match(n.review[0].verdict, /Only close together/); assert.equal(n.P.groups.length, 2);
n = near(B('Yaoko', 'Ageo', 35.97, 139.59), B('Yaoko', 'Ageo Honcho', 35.99, 139.59)); assert.equal(n.review.length, 0, 'a similar name 2 km away is another branch');
n = near(B('Lawson', 'Ageo', 35.97, 139.59, { place_id: 'x' }), B('ローソン', '上尾', 35.97, 139.59, { place_id: 'x' })); assert.match(n.review[0].verdict, /Very likely/); assert.equal(n.P.groups.length, 2, 'even the same Google place waits for you');
// Address: exact only, and only a saved one.
assert.equal(C.placeAddress('〒362-0075 埼玉県上尾市柏座1丁目2番3号'), C.placeAddress('埼玉県上尾市柏座1-2-3')); assert.equal(C.placeAddress('Ageo Station East Exit'), ''); assert.notEqual(C.placeAddress('5 Ageo Mall 2F, Ageo'), C.placeAddress('5 Ageo Mall 3F, Ageo'));
n = C.placePairs(C.buildPlaces([E('Lawson', '1-2-3 Kamicho, Ageo', 1), E('Lawson', 'Ageo Kamicho', 1, { place_id: 'L' })], [], [], { ...none, addr: { L: '1-2-3 Kamicho Ageo' } })); assert.ok(n.review.some((x) => x.ev.some((e) => e[1] === 'Same address')));
// One label with two Google places: three separate ways, none joined.
const two = [E('Lawson', 'Ageo', 10, { place_id: 'p1' }), E('Lawson', 'Ageo', 20, { place_id: 'p2' }), E('Lawson', 'Ageo', 30)]; assert.equal(C.buildPlaces(two, [], [], none).groups.length, 3);
// A name saved at far-apart spots has no usable location. Other regions never match.
assert.equal(C.buildPlaces([], [B('Lawson', 'Ageo', 35.9, 139.5), B('Lawson', 'Ageo', 35.95, 139.5)], [], none).groups[0].pos, null);
assert.equal(C.placePairs(C.buildPlaces([E('Lawson', 'Ageo', 1), E('Lawson Ageo', null, 1, { region: 'INR' })], [], [], none)).review.length, 0);
// Two spellings of one chain: joining them brings the other spelling's branches along, still separate branches.
const sp = [E('FamilyMart', null, 10), E('ファミリーマート', null, 20), E('ファミリーマート', '大宮', 40)]; let Q = C.buildPlaces(sp, [], shops, none); const q = C.placePairs(Q).review[0];
Q = C.buildPlaces(sp, [], shops, C.placeSame(none, q.a.id, q.b.id, Q.of(sp[0]).id)); assert.equal(Q.of(sp[2]).chain, 'FamilyMart'); assert.notEqual(Q.of(sp[2]), Q.of(sp[0]));

// ── The shared suggestion.
P = C.buildPlaces(rows, branches, shops, none); const here = { lat: 35.9777, lng: 139.5932 };
let s = C.suggestPlaces(P, { shop: 'famima ageo', branch: '' }, here); assert.equal(s.best.label, 'FamilyMart · Ageo Station East Exit'); assert.ok(s.best.d < 60);
assert.equal(C.suggestPlaces(P, { shop: 'FamilyMart', branch: 'Ageo Station East Exit' }).best, null, 'already right: no question'); assert.equal(C.suggestPlaces(P, { shop: 'FamilyMart', branch: '' }).best, null);
assert.equal(C.suggestPlaces(P, { shop: 'Famima', branch: '' }).best.label, 'FamilyMart');
assert.equal(C.suggestPlaces(P, { shop: 'Lawson', branch: 'x', lat: 35.9774, lng: 139.5932 }).best, null, 'another shop at the same spot is not suggested');
assert.equal(C.suggestPlaces(P, { shop: 'FamilyMart', branch: 'New one', place_id: 'g9', lat: 35.9774, lng: 139.5932 }).best, null, 'a different Google place is a different branch');
s = C.suggestPlaces(P, { shop: 'FamilyMart', branch: '1-2-3 Kamicho', place_id: 'g1' }); assert.equal(s.best.label, 'FamilyMart · Ageo Station East Exit');
P = C.buildPlaces(rows, branches, shops, C.placeDiff(none, s.key, s.best.id)); assert.equal(C.suggestPlaces(P, { shop: 'FamilyMart', branch: '1-2-3 Kamicho', place_id: 'g1' }).best, null, 'not asked again');
P = C.buildPlaces(rows, branches, shops, m); assert.equal(C.suggestPlaces(P, { shop: 'Famima Ageo station', branch: '' }).best.id, P.of(rows[0]).id, 'a remembered name finds its branch');

// ── Kept on this device; damaged data is ignored; a full phone is reported.
C.setPlaceMatches(m); assert.deepEqual(plain(C.getPlaceMatches()), plain(m)); C.rememberPlaceAddress('g1', ' 1-2-3 Kamicho, Ageo '); assert.equal(C.getPlaceMatches().addr.g1, '1-2-3 Kamicho, Ageo'); assert.equal(C.getPlaceMatches().same.length, 1);
store.set('cost_management_shop_matches', '{bad'); assert.deepEqual(plain(C.getPlaceMatches()), { same: [], diff: [], addr: {} }); full = true; assert.equal(C.setPlaceMatches(m), false); full = false;
assert.deepEqual(plain(C.cleanPlaceMatches({ same: [{ a: 'x', b: 'x' }, 1], diff: [['a'], 'q'] })), { same: [], diff: [], addr: {} });
assert.equal(JSON.stringify([rows, branches, shops]), before, 'entries, branches and shops never changed');
// Large history stays quick.
const big = []; for (let i = 0; i < 6000; i++) big.push(E('Shop ' + (i % 900), i % 3 ? 'Town ' + (i % 40) : null, 10)); const t0 = Date.now(); C.placePairs(C.buildPlaces(big, [], [], none)); assert.ok(Date.now() - t0 < 4000);
console.log('large list', Date.now() - t0, 'ms');

// ── Wiring: one suggestion in all three ways to add; no lookups, location or database writes in any of it.
for (const [a, b] of [['function captureEntryForm(', '//  TRANSACTIONS VIEW'], ['function StopsPanel({ stops', 'function BranchBackfillPanel'], ['function AddEntryView(', '\nfunction ']]) assert.match(cut(a, b), /<PlaceHint places=/, a);
const added = cut('// ── ONE SHOP, ONE BRANCH (step 5) · your answers', '// ── GRAPH COVERAGE') + cut('function usePlaces(', 'function StopsPanel({ stops') + cut('// ── ONE SHOP, ONE BRANCH (step 5) · review list', 'function PatternsView(');
assert.doesNotMatch(added, /supabase|enqueue|writeThrough|navigator\.geolocation|hubPlacesNearby|fetch\(|saveBranch|writeBranches/);
assert.doesNotMatch([...added.matchAll(/>([^<>{}]*[A-Za-z][^<>{}]*)</g)].map((x) => x[1]).join(' '), /\b(API|cache|canonical|merge|duplicate id|localStorage)\b/i, 'plain words');
console.log('PASS: duplicates are only listed; closeness alone never matches; one reviewed branch keeps every entry and total; other branches stay separate; answers can be taken back; one suggestion for Find near me, Stops and by hand; chain and branch lists add up');
