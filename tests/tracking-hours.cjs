// Run with Node: node tests/tracking-hours.cjs
// Tracking hours: when the stop detectors may use GPS. Pure logic, no browser needed.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../js/app.jsx'), 'utf8');
const cut = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));
const context = { Date, Math, Number, String, Array };
vm.createContext(context);
vm.runInContext("const pad2 = (n) => String(n).padStart(2, '0');\nconst hhmm = (ms) => { const d = new Date(ms); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };\n" +
  cut('const hhmmMin =', '\nconst stopMinutesFor') + '\nObject.assign(globalThis, { trackingState, trackingLabel, trackWindows });', context);
const { trackingState: st, trackingLabel: label } = context;
const at = (h, m = 0, day = 13) => new Date(2026, 11, day, h, m);
const hm = d => d && `${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const lunch = [{ start: '12:00', end: '14:00' }];
// No hours set → always on, as before.
assert.equal(st(at(3), []).active, true); assert.equal(st(at(3), undefined).always, true); assert.equal(label(st(at(3), [])), 'Always on · no hours set');
// Inside / before / after one window.
let s = st(at(12, 30), lunch); assert.equal(s.active, true); assert.equal(hm(s.until), '13 14:00'); assert.equal(label(s), 'Tracking until 14:00');
s = st(at(9), lunch); assert.equal(s.active, false); assert.equal(hm(s.next), '13 12:00'); assert.equal(label(s), 'Paused until 12:00');
s = st(at(15), lunch); assert.equal(s.active, false); assert.equal(hm(s.next), '14 12:00', 'after the window → tomorrow');
// Start minute counts, end minute doesn't.
assert.equal(st(at(12, 0), lunch).active, true); assert.equal(st(at(13, 59), lunch).active, true); assert.equal(st(at(14, 0), lunch).active, false);
// Two windows: the nearer next start wins.
const two = [{ start: '18:00', end: '20:00' }, { start: '07:30', end: '09:00' }, ...lunch];
assert.equal(hm(st(at(10), two).next), '13 12:00'); assert.equal(hm(st(at(21), two).next), '14 07:30');
// Past midnight.
const night = [{ start: '22:00', end: '02:00' }];
assert.equal(hm(st(at(23), night).until), '14 02:00'); assert.equal(hm(st(at(1), night).until), '13 02:00'); assert.equal(st(at(3), night).active, false);
// Back-to-back windows read as one stretch.
assert.equal(hm(st(at(13), [...lunch, { start: '14:00', end: '15:30' }]).until), '13 15:30');
// Broken or empty rows are ignored; only broken rows → always on.
assert.equal(st(at(9), [{ start: '', end: '14:00' }, { start: '25:00', end: '26:00' }, { start: '10:00', end: '10:00' }]).always, true);
assert.equal(st(at(9), [{ start: 'x' }, ...lunch]).active, false);
// The app wires it in: GPS watch follows visibility + hours; both detectors check the hours.
assert.match(source, /const gpsOn = !loading && pageVisible && gpsWanted;/);
assert.match(source, /const hubOn = pageVisible && trackActive;/);
assert.match(source, /if \(!trackingState\(new Date\(\), cfg\.windows\)\.active\) \{ stopRef\.current/);
assert.equal((source.match(/navigator\.geolocation\.watchPosition\(/g) || []).length, 1, 'one GPS watch in the app');
console.log('PASS: no hours = always on, inside/before/after, end minute excluded, nearest next start, past midnight, back-to-back, broken rows, app wiring');
