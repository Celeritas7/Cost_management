// Run with Node: node tests/graph-coverage.cjs
// Overview graph coverage (v101): the Overview must say what its filters and its trend window
// leave out, so no expense is hidden without a sign on screen.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../js/app.jsx'), 'utf8');
const cut = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));
const store = {};
const context = { console, Number, Set, Map, Math, Date, JSON, String, Array, Object,
  localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } } };
vm.createContext(context);
vm.runInContext(cut('// ── GRAPH COVERAGE', '// ── END GRAPH COVERAGE') +
  '\nObject.assign(globalThis, { overviewScope, outsideWindow, getStoredGraphSpan, setStoredGraphSpan, GRAPH_SPAN_KEY });', context);
const C = context;

const rows = [
  { id: 1, date: '2024-03-02', amount: 1000, category: 'Housing' },
  { id: 2, date: '2025-06-10', amount: 500, category: 'Supermarket' },
  { id: 3, date: '2026-01-05', amount: 300, category: 'Convenience' },
  { id: 4, date: '2026-12-20', amount: 200, category: 'Convenience' },
];
const y2026 = rows.filter(r => r.date.startsWith('2026'));

// 1. The seeded year filter hides older years: the scope says so, with counts and yen.
let sc = C.overviewScope(rows, y2026, { yearFilter: '2026', catFilter: 'All', typeFilter: 'All', tagFilter: 'All' });
assert.equal(sc.label, '2026');
assert.equal(sc.shown, 2); assert.equal(sc.total, 4); assert.equal(sc.hidden, 2); assert.equal(sc.hiddenSpend, 1500);

// 2. A remembered category filter is named too.
sc = C.overviewScope(rows, y2026.filter(r => r.category === 'Convenience'), { yearFilter: '2026', catFilter: 'Convenience', typeFilter: 'fixed', tagFilter: 'Food' });
assert.equal(sc.label, '2026 · Convenience · fixed · #Food');

// 3. No filters, or filters that hide nothing: no banner.
assert.equal(C.overviewScope(rows, rows, { yearFilter: 'All', catFilter: 'All', typeFilter: 'All', tagFilter: 'All' }), null);
assert.equal(C.overviewScope(y2026, y2026, { yearFilter: '2026', catFilter: 'All', typeFilter: 'All', tagFilter: 'All' }), null);

// 4. The trend window counts what falls before and after it, by the days the buckets cover.
let out = C.outsideWindow(rows, '2026-01-01', '2026-12-31');
assert.equal(out.before, 2); assert.equal(out.beforeSpend, 1500); assert.equal(out.after, 0); assert.equal(out.count, 2);
out = C.outsideWindow(rows, '2024-01-01', '2026-06-30');
assert.equal(out.before, 0); assert.equal(out.after, 1); assert.equal(out.afterSpend, 200);
assert.equal(C.outsideWindow(rows, '2024-03-01', '2026-12-31').count, 0, 'All time leaves nothing out');
// A month bucket starting on the 1st keeps early-month entries in the window.
assert.equal(C.outsideWindow([{ date: '2026-01-05', amount: 1 }], '2026-01-01', '2026-12-31').count, 0);

// 5. The trend window choice is remembered; anything unexpected falls back to 12 months.
assert.equal(C.getStoredGraphSpan(), 'recent');
C.setStoredGraphSpan('all'); assert.equal(C.getStoredGraphSpan(), 'all');
store[C.GRAPH_SPAN_KEY] = 'weird'; assert.equal(C.getStoredGraphSpan(), 'recent');

// 6. Wiring: the Overview gets the scope and the Filters badge counts the year filter.
assert.match(source, /scope=\{overviewHidden\} onShowAll=\{showAllOverview\}/);
assert.match(source, /\[yearFilter,catFilter,typeFilter,tagFilter\]\.filter\(f=>f!=="All"\)/);
assert.match(source, /Show all \$\{catData\.length\} categories/);
assert.doesNotMatch(source, /catData\.slice\(0,5\)/, 'the legend no longer stops at five categories');
assert.doesNotMatch(source, /sort\(\(a,b\) => b\.value-a\.value\)\.slice\(0,6\)/, 'every shop reaches the Overview');

console.log('graph-coverage: all checks passed');
