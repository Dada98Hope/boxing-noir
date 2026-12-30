import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CHANGELOG, VERSION } from '../public/js/data/changelog.js';
import { ICONS } from '../public/js/data/icons.js';
import { THEMES } from '../public/js/data/themes.js';
import { DEFAULTS, cleanPrefs } from '../public/js/prefs.js';

const file = p => new URL(`../${p}`, import.meta.url), text = p => readFileSync(file(p), 'utf8');

test('settings from an older version carry over, and nonsense falls back', () => {
  assert.deepEqual(cleanPrefs(null), DEFAULTS);
  const old = cleanPrefs({ sound: false, speed: 2.5, deckStyle: '4color', fight: 'poker', icon: 'spade', chat: false });
  assert.deepEqual([old.sound, old.speed, old.chat, old.theme, old.icon, old.fight], [false, 2.5, false, 'noir', 'glove', 'box']);
  assert.deepEqual(cleanPrefs({ theme: 'nope', fight: 'chess', icon: '"><b>', speed: 0, sound: 'yes' }), DEFAULTS);
  const mine = { ...DEFAULTS, theme: 'sakura', icon: 'king', fight: 'cards', speed: 0.3, shotClock: true };
  assert.deepEqual(cleanPrefs(mine), mine);
});

test('every theme has its styles', () => {
  const themes = text('public/css/themes.css');
  for (const t of THEMES) assert.ok(themes.includes(`[data-theme="${t.id}"]`), t.id);
});

test('the version shown is the one in package.json, newest first', () => {
  assert.equal(JSON.parse(text('package.json')).version, VERSION);
  const n = v => v.split('.').reduce((s, x) => s * 1000 + Number(x), 0);
  assert.deepEqual(CHANGELOG.map(r => r.version), CHANGELOG.map(r => r.version).sort((a, b) => n(b) - n(a)));
  for (const r of CHANGELOG) assert.ok(r.title && r.changes.length && !Number.isNaN(Date.parse(r.date)));
});

test('every app icon has its picture, home screen sizes and manifest', () => {
  assert.equal(new Set(ICONS.map(x => x.id)).size, 13);
  for (const { id } of ICONS) {
    assert.ok(text(`public/icons/${id}.svg`).startsWith('<svg'), id);
    for (const n of [180, 192, 512]) {
      const png = readFileSync(file(`public/icons/${id}-${n}.png`));
      assert.deepEqual([png.toString('latin1', 1, 4), png.readUInt32BE(16), png.readUInt32BE(20)], ['PNG', n, n], `${id} ${n}`);
    }
    const m = JSON.parse(text(`public/icons/${id}.webmanifest`));
    assert.equal(m.start_url, '../');
    for (const i of m.icons) assert.ok(existsSync(file(`public/icons/${i.src}`)), i.src);
  }
  for (const i of JSON.parse(text('public/manifest.webmanifest')).icons) assert.ok(existsSync(file(`public/${i.src}`)), i.src);
});
