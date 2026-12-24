// Run with Node: node tests/sheet-phone-buttons.cjs
// On Android the installed app opened full screen, so the phone's navigation buttons covered
// the bottom of sheets (e.g. "Add expense" on Confirm entry). The app now opens like other apps,
// and bottom sheets keep their last button clear of the phone's bottom edge.
const fs = require('node:fs'), assert = require('node:assert/strict'), path = require('node:path');
const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
assert.equal(manifest.display, 'standalone', 'opens with the phone\'s own status bar and navigation buttons, like other apps');
const app = fs.readFileSync(path.join(root, 'js/app.jsx'), 'utf8');
const i = app.indexOf('function Modal({ children, onClose, sheet })'), modal = app.slice(i, app.indexOf('\nfunction ', i + 10));
assert.ok(i >= 0, 'Modal found');
assert.match(modal, /padding:bottom\?"16px 16px calc\(16px \+ env\(safe-area-inset-bottom\)\)":16/, 'a bottom sheet leaves room for the phone\'s bottom edge');
assert.match(fs.readFileSync(path.join(root, 'index.html'), 'utf8'), /viewport-fit=cover/, 'the phone reports its edges to the page');
console.log('PASS: app opens like other apps (not full screen); bottom sheets keep their buttons above the phone\'s navigation buttons');
