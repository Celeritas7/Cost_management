// Run with Node: node tests/your-groups.cjs
// Step 4 · Your own nested groups and Needs classification: one group per entry, no guesses from shop
// names, nothing dropped or counted twice, kept on this device, entries never changed.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../js/app.jsx'), 'utf8');
const cut = (from, to) => { const i = source.indexOf(from), j = source.indexOf(to, i + from.length); assert.ok(i >= 0 && j > i, 'anchor ' + from); return source.slice(i, j); };
const store = new Map(); let full = false;
const context = { console, localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { if (full) throw new Error('quota'); store.set(k, String(v)); } } };
vm.createContext(context);
vm.runInContext('const regionOf = (x) => (x && x.region) || "JPY";\n' + cut('// ── SPENDING PATTERNS (step 3)', '// ── GRAPH COVERAGE') +
  '\nObject.assign(globalThis, { cleanGroups, getGroups, setGroups, groupsWithCategories, groupsInside, groupsFlat, groupAdd, groupRename, groupMove, groupRemove, groupPut, groupClassifier, groupTotals, groupNeeds, groupParts, patternBuckets });', context);
const C = context, plain = (x) => JSON.parse(JSON.stringify(x));
const cats = ['Supermarket', 'Convenience', 'Restaurant', 'Rent'];
const shops = [['Yaoko', 'Supermarket'], ['FamilyMart', 'Convenience'], ['Sakura Heights', 'Rent'], ['Daiso', null]].map(([name, category]) => ({ name, category, region: 'JPY' }));
let id = 1; const E = (shop, category, amount, extra = {}) => ({ id: id++, date: '2026-12-0' + (1 + id % 9), shop, category, amount, region: 'JPY', ...extra });
const rows = [E('Yaoko', 'Supermarket', 3000), E('Yaoko', 'Supermarket', 4000), E('FamilyMart', 'Convenience', 500), E('Lawson', 'Convenience', 400), E('Lawson', 'Convenience', 450),
  E('HELLO CYCLING', 'Transportation', 260), E('Ageo → Omiya', 'Transportation', 316), E('Sakura Heights', 'Rent', 85000, { expense_type: 'fixed' }),
  E('Daiso', '', 330), E('Yaoko', 'Restaurant', 780), E('Mystery', 'Deleted category', 90), E('', 'Restaurant', 700)];
const before = JSON.stringify(rows);
const by = (st) => C.groupClassifier(st, shops, cats);
const isLeft = (r) => r.expense_type === 'fixed';

// ── Starts from your categories, plus Transportation for fares.
let st = C.groupsWithCategories(C.getGroups(), cats);
assert.deepEqual(plain(st.groups.map((g) => g.name)), [...cats, 'Transportation']);
let of = by(st);
assert.deepEqual(plain(of(rows[0])), { group: 'cat:Supermarket', from: 'category' });
assert.equal(of(rows[5]).group, 'cat:Transportation', 'a ride goes by the category it was saved with');
assert.equal(of(rows[6]).group, 'cat:Transportation', 'so does a route');
assert.equal(of(rows[11]).group, 'cat:Restaurant', 'an entry with no shop goes by its category');
// ── Needs classification: never guessed, each with its reason; a suggestion is only a suggestion.
assert.deepEqual(plain(of(rows[3])), { group: '', why: 'new', suggest: 'cat:Convenience' });
assert.deepEqual([of(rows[8]).why, of(rows[9]).why, of(rows[10]).why], ['category', 'two', 'category']);
assert.equal(of(E('Yaoko Supermarket Express', '', 1)).group, '', 'a look-alike name is not matched');
let needs = C.groupNeeds(rows.filter((r) => !isLeft(r)), of);
const lawson = needs.find((n) => n.shop === 'Lawson');
assert.deepEqual([lawson.count, lawson.amount, lawson.suggest], [2, 850, 'cat:Convenience']);
assert.equal(needs.find((n) => n.shop === 'Yaoko').count, 1, 'only the entry that disagrees'); assert.equal(needs.find((n) => n.shop === 'Yaoko').suggest, '');
assert.equal(needs.length, 4);

// ── Shown, left out, not classified and other groups always add up to everything.
const sums = (t) => { const k = ['shown', 'left', 'unsorted', 'other']; for (const f of ['amount', 'count']) assert.equal(k.reduce((a, x) => a + t[x][f], 0), t.all[f], f + ' adds up'); return t; };
let t = sums(C.groupTotals(rows, isLeft, of, null));
assert.equal(t.all.count, rows.length); assert.equal(t.left.amount, 85000); assert.equal(t.unsorted.amount, 850 + 330 + 780 + 90); assert.equal(t.other.count, 0);

// ── Confirm a repeating shop: old and new entries follow. One entry can be placed alone, and corrected.
st = C.groupPut(st, 'shops', [lawson.key], 'cat:Convenience'); of = by(st);
assert.deepEqual(plain(of(rows[4])), { group: 'cat:Convenience', from: 'you' });
assert.equal(of(E('Lawson', '', 100)).group, 'cat:Convenience', 'a new entry at a confirmed shop needs nothing');
assert.equal(of(E('Lawson', '', 100, { region: 'INR' })).group, '', 'the same name in another country is another shop');
st = C.groupPut(st, 'entries', [String(rows[9].id)], 'cat:Restaurant'); of = by(st);
assert.equal(of(rows[9]).group, 'cat:Restaurant'); assert.equal(of(rows[0]).group, 'cat:Supermarket');
assert.equal(by(C.groupPut(st, 'entries', [String(rows[9].id)], ''))(rows[9]).why, 'two', 'forgetting a choice goes back');

// ── Several levels deep; the acceptance case.
st = C.groupAdd(st, 'Shopping', '', 'shop'); st = C.groupAdd(st, 'Groceries', 'shop', 'groc');
st = C.groupMove(st, 'cat:Supermarket', 'groc'); st = C.groupMove(st, 'cat:Convenience', 'groc');
st = C.groupAdd(st, 'HELLO CYCLING', 'cat:Transportation', 'hc'); st = C.groupPut(st, 'shops', ['JPY|HELLO CYCLING'], 'hc');
of = by(st);
assert.deepEqual(plain(C.groupsFlat(st.groups).filter((g) => ['shop', 'groc', 'cat:Supermarket'].includes(g.id)).map((g) => g.depth)), [0, 1, 2]);
const total = (pick) => sums(C.groupTotals(rows, isLeft, of, C.groupsInside(st.groups, pick))).shown;
const sup = total(['cat:Supermarket']), con = total(['cat:Convenience']), groc = total(['groc']);
assert.equal(sup.amount, 7000); assert.equal(con.amount, 1350);
assert.deepEqual(plain(groc), { amount: 8350, count: 5 }, 'groceries = supermarkets + convenience stores');
assert.deepEqual(plain(total(['cat:Supermarket', 'cat:Convenience'])), plain(groc), 'picking both gives the same');
assert.deepEqual(plain(total(['shop', 'groc', 'cat:Supermarket'])), plain(groc), 'a group and what is inside it is not counted twice');
assert.equal(total(['hc']).amount, 260); assert.equal(total(['cat:Transportation']).amount, 576);
let parts = C.groupParts(st.groups, ['cat:Transportation']);
assert.deepEqual(plain(parts.map((p) => p.name)), ['HELLO CYCLING', 'Transportation (not in a smaller group)']);
assert.deepEqual(plain(C.groupParts(st.groups, ['shop', 'cat:Supermarket']).map((p) => p.id)), ['groc', 'shop'], 'a pick inside another pick is not listed twice');
const chart = C.patternBuckets(rows.filter((r) => C.groupsInside(st.groups, ['cat:Transportation']).has(of(r).group)), 'month', '2026-12-01', '2026-12-31', (r) => 's' + parts.findIndex((p) => p.inside.has(of(r).group)), ['s0', 's1']);
assert.deepEqual([chart[0].s0, chart[0].s1], [260, 316]);
// A group can't go inside itself or its own subgroup.
assert.equal(C.groupMove(st, 'shop', 'groc'), st); assert.equal(C.groupMove(st, 'shop', 'shop'), st);
assert.equal(C.groupRename(st, 'groc', '  Food  ').groups.find((g) => g.id === 'groc').name, 'Food'); assert.equal(C.groupRename(st, 'groc', ' '), st);

// ── Removing a group: contents move up; from the top level they wait in Needs classification. Nothing is lost.
st.pick = ['groc']; st.views = [{ id: 'v', name: 'Everyday', ids: ['groc'] }, { id: 'w', name: 'Both', ids: ['groc', 'hc'] }];
let gone = C.groupRemove(st, 'groc', cats);
assert.equal(gone.groups.find((g) => g.id === 'cat:Supermarket').parent, 'shop'); assert.deepEqual(plain(gone.pick), []);
assert.deepEqual(plain(gone.views), [{ id: 'w', name: 'Both', ids: ['hc'] }]);
gone = C.groupRemove(st, 'cat:Convenience', cats); assert.equal(by(gone)(rows[2]).group, 'groc'); assert.equal(by(gone)(rows[3]).group, 'groc');
gone = C.groupsWithCategories(C.groupRemove(st, 'cat:Restaurant', cats), cats);
assert.equal(gone.groups.some((g) => g.id === 'cat:Restaurant'), false, 'a removed category group does not come back');
assert.equal(by(gone)(rows[11]).why, 'gone'); assert.equal(by(gone)(rows[9]).group, '');
sums(C.groupTotals(rows, isLeft, by(gone), null));

// ── Kept on this device; damaged or old saved data can't break the view.
assert.equal(C.setGroups(st), true); assert.deepEqual(plain(C.getGroups()), plain(st)); assert.ok(store.has('cost_management_groups'));
full = true; assert.equal(C.setGroups(st), false, 'a full phone is reported, not thrown'); full = false;
store.set('cost_management_groups', '{broken'); assert.deepEqual(plain(C.getGroups().groups), []);
const odd = C.cleanGroups({ groups: [{ id: 'a', name: 'A', parent: 'b' }, { id: 'b', name: 'B', parent: 'a' }, { id: 'c', name: '', parent: 'zzz' }, { id: 'a' }, null], shops: [1], views: [{ id: 'x' }] });
assert.equal(odd.groups.length, 3); assert.equal(C.groupsFlat(odd.groups).length, 3, 'a loop or a missing parent still shows every group');
// A category added later gets its group; an untouched one goes with its category.
assert.ok(C.groupsWithCategories(st, [...cats, 'Books']).groups.some((g) => g.name === 'Books'));
assert.equal(C.groupsWithCategories(C.groupsWithCategories(null, cats), ['Supermarket']).groups.some((g) => g.name === 'Rent'), false);

assert.equal(JSON.stringify(rows), before, 'entries never changed');
// ── Wiring and plain words.
const view = cut('// ── YOUR OWN GROUPS (step 4) · picker', '// Overview: the usual totals');
for (const c of ['<GroupPicker', '<NeedsClassification', '<YourGroups']) assert.ok(view.includes(c), c);
assert.match(view, /data-pat="unsorted"/); assert.match(view, /never written onto your entries/);
assert.doesNotMatch(view, /supabase|enqueue|writeThrough|navigator\.geolocation|hubPlacesNearby/, 'no database writes, location or lookups');
assert.doesNotMatch([...view.matchAll(/>([^<>{}]*[A-Za-z][^<>{}]*)</g)].map((m) => m[1]).join(' '), /\b(API|cache|canonical|mapping|localStorage)\b/i, 'plain words');
console.log('PASS: groups start from categories; nested groups add up with nothing counted twice; new shops, missing and clashing categories wait in Needs classification; confirm a shop or one entry, correct and forget; removing groups loses nothing; saved views; kept on this device; entries unchanged');
