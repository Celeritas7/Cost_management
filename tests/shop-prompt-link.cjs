// Run with Node: node tests/shop-prompt-link.cjs
// Akatsuki's "Shopped here? Add it to Cost" link (R077): reading the address, finding the stay,
// and the quiet cases (signed out, unknown stay, old stay, Never here, already asked).
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../js/app.jsx'), 'utf8');
const cut = (from, to) => { const i = source.indexOf(from), j = source.indexOf(to, i + from.length); assert.ok(i >= 0 && j > i, 'anchor ' + from); return source.slice(i, j); };
let href = 'https://celeritas7.github.io/Cost_management/', replaced = [];
const context = { console, Number, Date, Math, JSON, String, URL, URLSearchParams,
  window: { get location() { return new URL(href); }, history: { state: null, replaceState: (st, t, u) => { replaced.push(u); href = new URL(u, href).href; } } } };
context.window.location; // getter check
vm.createContext(context);
vm.runInContext(cut('function distanceMeters(', '// is the local clock within') + '\n' +
  'function captureCoordinates(p) { return !!p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180; }\n' +
  'const coordNum = (v) => (v == null || v === "" ? NaN : Number(v));\nconst branchPos = (p) => ({ lat: coordNum(p && p.lat), lng: coordNum(p && p.lng) });\n' +
  cut('// ── "Shopped here? Add it to Cost"', '// The stay, read the way') +
  '\nObject.assign(globalThis, { readShopPromptLink, stripShopPromptLink, resolveShopPrompt, hubStopId });', context);
const C = context;

// ── The address, exactly as akatsuki_shop_prompt_link() builds it ──
const akLink = '?ak=shop_prompt&device=ot%3Apixel&since=2026-12-23T03%3A00%3A00.123456Z';
let link = C.readShopPromptLink(akLink);
assert.deepEqual({ ...link }, { device: 'ot:pixel', since: '2026-12-23T03:00:00.123456Z' });
assert.deepEqual({ ...C.readShopPromptLink('?hub_visit=ot%3Apixel%7C2026-12-23T03%3A00%3A00.123456Z') }, { device: 'ot:pixel', since: '2026-12-23T03:00:00.123456Z' }, 'device|since form');
assert.equal(C.readShopPromptLink(''), null); assert.equal(C.readShopPromptLink('?ak=other&device=x&since=y'), null, 'other links ignored');
assert.equal(C.readShopPromptLink('?ak=shop_prompt&device=x').bad, true); assert.equal(C.readShopPromptLink('?ak=shop_prompt&device=x&since=nonsense').bad, true);
// The address is cleaned, other parts kept.
href = 'https://celeritas7.github.io/Cost_management/' + akLink + '&keep=1#hubreport';
C.stripShopPromptLink();
assert.equal(href, 'https://celeritas7.github.io/Cost_management/?keep=1#hubreport');
href = 'https://celeritas7.github.io/Cost_management/?hub_visit=a%7Cb'; C.stripShopPromptLink(); assert.equal(href, 'https://celeritas7.github.io/Cost_management/');

const since = Date.parse(link.since), NOW = since + 12 * 60000;
const at = (m) => ({ lat: 35.8617 + m / 111195, lng: 139.6455 });
const stay = { device: 'ot:pixel', since: link.since, until: null, last_seen_at: new Date(since + 9 * 60000).toISOString(), place_label: null, anchor_label: null, ...at(0) };
let lookups = 0;
const env = (over = {}) => ({ signedIn: true, now: NOW, region: 'JPY', stops: [], blocked: () => false, name: () => null,
  lookup: async (d, s) => { lookups++; assert.equal(d, 'ot:pixel'); assert.equal(s, link.since, 'since matched exactly'); return stay; }, ...over });

(async () => {
  // Valid link → a new open stop for that stay, for the usual picker.
  let r = await C.resolveShopPrompt(link, env());
  assert.equal(r.status, 'new'); assert.equal(lookups, 1);
  assert.equal(r.stop.status, 'open'); assert.equal(r.stop.startedAt, since); assert.equal(r.stop.endedAt, since + 9 * 60000);
  assert.equal(r.stop.lat, stay.lat); assert.equal(r.stop.shop, null); assert.equal(r.stop.source, 'hub'); assert.equal(r.stop.id, C.hubStopId(link));
  r = await C.resolveShopPrompt(link, env({ name: () => ({ shop: 'Yaoko', category: 'Supermarket' }) }));
  assert.deepEqual([r.stop.shop, r.stop.category, r.stop.pinned], ['Yaoko', 'Supermarket', true], 'a saved spot names it, like Cost stops');
  r = await C.resolveShopPrompt(link, env({ lookup: async () => ({ ...stay, place_label: 'Musashi-Urawa station' }) }));
  assert.equal(r.stop.near, 'Musashi-Urawa station');

  // Unknown stay → quiet note.
  lookups = 0;
  r = await C.resolveShopPrompt(link, env({ lookup: async () => { lookups++; return null; } }));
  assert.equal(r.status, 'not-found'); assert.match(r.note, /couldn't find that stay/); assert.equal(r.stop, undefined);
  assert.equal((await C.resolveShopPrompt(link, env({ lookup: async () => ({ ...stay, lat: null }) }))).status, 'not-found', 'no position → not found');
  assert.equal((await C.resolveShopPrompt(link, env({ lookup: async () => { throw new Error('offline'); } }))).status, 'unreachable');
  assert.equal((await C.resolveShopPrompt({ bad: true }, env())).status, 'bad');

  // Signed out → quiet note, the hub is not asked.
  lookups = 0;
  r = await C.resolveShopPrompt(link, { signedIn: false });
  assert.equal(r.status, 'signed-out'); assert.match(r.note, /Sign in/); assert.equal(lookups, 0);

  // Older than 3 hours → quiet note, the hub is not asked.
  r = await C.resolveShopPrompt(link, env({ now: since + 3 * 3600000 + 1000 }));
  assert.equal(r.status, 'old'); assert.match(r.note, /more than 3 hours/); assert.equal(lookups, 0);
  assert.equal((await C.resolveShopPrompt(link, env({ now: since + 3 * 3600000 - 1000 }))).status, 'new', 'just under 3 hours still opens');

  // Never here → quiet note, no stop.
  r = await C.resolveShopPrompt(link, env({ blocked: (p) => Math.abs(p.lat - stay.lat) < 1e-9 }));
  assert.equal(r.status, 'blocked'); assert.match(r.note, /Never here/);

  // No double prompt: Cost's own stop for the same visit.
  const own = (extra) => ({ id: 's' + (since + 30000), region: 'JPY', ...at(30), startedAt: since + 30000, endedAt: since + 8 * 60000, status: 'open', ...extra });
  r = await C.resolveShopPrompt(link, env({ stops: [own({ status: 'logged' })] }));
  assert.equal(r.status, 'asked'); assert.match(r.note, /already asked/);
  assert.equal((await C.resolveShopPrompt(link, env({ stops: [own({ status: 'dismissed' })] }))).status, 'asked');
  r = await C.resolveShopPrompt(link, env({ stops: [own({})] }));
  assert.equal(r.status, 'open-existing', 'still waiting in Stops to log: open that, add nothing'); assert.equal(r.stop.id, own({}).id);
  assert.equal((await C.resolveShopPrompt(link, env({ stops: [own({ endedAt: null, startedAt: since + 5 * 60000 })] }))).status, 'open-existing', 'an open stop with no end yet');
  // The same notification tapped twice → the stop it added, not a second one.
  const first = (await C.resolveShopPrompt(link, env())).stop;
  assert.equal((await C.resolveShopPrompt(link, env({ stops: [first] }))).status, 'open-existing');
  // Not the same visit: far away, or another day at the same place.
  assert.equal((await C.resolveShopPrompt(link, env({ stops: [own({ ...at(400), status: 'logged' })] }))).status, 'new');
  assert.equal((await C.resolveShopPrompt(link, env({ stops: [own({ startedAt: since - 86400000, endedAt: since - 86400000 + 600000, status: 'logged' })] }))).status, 'new');

  // Wiring: the app removes the link from the address, handles signed-out on the sign-in screen,
  // and reads the stay from the views Akatsuki's contract names.
  const app = cut('// A tapped "Shopped here?" notification', '// Dwell evaluator');
  assert.ok(app.indexOf('stripShopPromptLink()') < app.indexOf('resolveShopPrompt('), 'address cleaned once, before the lookup');
  assert.match(app, /pushStop\(r\.stop\); if \(!r\.stop\.shop\) autoStopShops\(r\.stop\); setStopsOpen\(true\)/, 'an unnamed stay gets the optional automatic shop lookup'); assert.match(app, /blockedAt\(pos\)/);
  assert.match(cut('const signOut=()=>authControl', 'if (!ready) return'), /resolveShopPrompt\(link,\{signedIn:false\}\)/);
  const look = cut('async function hubStayLookup', '\n}\n');
  assert.match(look, /akatsuki_visits_recent/); assert.match(look, /\.eq\("since", since\)/);
  console.log('PASS: Akatsuki link format and device|since form, address cleaned, valid stay opens the picker, unknown/unreachable stay, signed out, older than 3 hours, Never here, no double prompt (logged, dismissed, open, tapped twice), different visits still open');
})().catch(e => { console.error(e); process.exit(1); });
