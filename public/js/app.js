// The save slot and settings. Everything is written after every step, so closing
// the app in the middle of a round brings you back to the same spot.
// The division's past is big and changes once a week at most, so it has a slot of its own.
import { outdated, upgrade } from './career/career.js';
import { addGreats, biography, isGreat } from './career/greats.js';
import { THEMES } from './data/themes.js';
import { cleanPrefs } from './prefs.js';

// The game's first name, Poke-Box-Er. Careers are stored under it, so these never change.
const SAVE = 'poke-box-er', PAST = 'poke-box-er:past', PREFS = 'poke-box-er:prefs', GREATS = 'poke-box-er:greats';

const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
let warned = false;
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {
    if (!warned) app.onSaveFail();
    warned = true;
  }
}

let written = '', upgraded = false;
const stamp = c => `${c.id} ${c.week} ${c.world.past.fights.length} ${c.world.past.people.length} ${c.world.past.reigns.length}`;

function load() {
  const c = read(SAVE);
  if (!c) return null;
  const past = read(PAST);
  if (past?.id === c.id) { c.world.past = past.past; written = stamp(c); }
  upgraded = outdated(c);
  return upgrade(c);
}

const kept = read(GREATS);

export const app = {
  /** Biographies of the fighters you have retired. They stay when a career is deleted or replaced. */
  greats: Array.isArray(kept) ? kept.filter(isGreat) : [],
  career: load(),
  cfg: cleanPrefs(read(PREFS)),
  onSaveFail: () => {},
  keep(more) {
    const next = addGreats(app.greats, more);
    if (next.length === app.greats.length) return;
    app.greats = next;
    write(GREATS, next);
  },
  save() {
    const c = app.career;
    if (c?.retired) app.keep([biography(c)]);
    if (c) c.rev = (c.rev || 0) + 1; // so an old save is never mistaken for a newer one
    if (c && stamp(c) !== written) { write(PAST, { id: c.id, past: c.world.past }); written = stamp(c); }
    write(SAVE, c && { ...c, world: { ...c.world, past: undefined } });
  },
  /** Put another career in this one's place. If it doesn't fit, everything stays as it was. */
  replace(next) {
    const before = [SAVE, PAST].map(k => [k, localStorage.getItem(k)]);
    try {
      localStorage.setItem(PAST, JSON.stringify({ id: next.id, past: next.world.past }));
      localStorage.setItem(SAVE, JSON.stringify({ ...next, world: { ...next.world, past: undefined } }));
    } catch {
      for (const [k, v] of before) if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
      return false;
    }
    app.career = next;
    written = stamp(next);
    return true;
  },
  set(patch) { Object.assign(app.cfg, patch); write(PREFS, app.cfg); app.applyPrefs(); },
  erase() { app.career = null; written = ''; localStorage.removeItem(SAVE); localStorage.removeItem(PAST); },
  /** Multiplier on every pause. */
  pace: () => 1.1 / app.cfg.speed,
  applyPrefs() {
    const root = document.documentElement, { theme, icon } = app.cfg;
    Object.assign(root.dataset, { theme, tone: THEMES.find(t => t.id === theme).light ? 'light' : 'dark' });
    root.style.setProperty('--anim-scale', Math.min(1.5, app.pace())); // slow means longer pauses, not crawling movement
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
    // A phone looks at these when the game is added to the home screen, so they always name the icon you chose.
    const links = { icon: `icons/${icon}.svg`, 'apple-touch-icon': `icons/${icon}-180.png`, manifest: icon === 'glove' ? 'manifest.webmanifest' : `icons/${icon}.webmanifest` };
    for (const [rel, href] of Object.entries(links)) {
      const link = document.querySelector(`link[rel="${rel}"]`);
      if (link.getAttribute('href') !== href) link.setAttribute('href', href);
    }
  }
};
if (app.career?.retired) app.keep([biography(app.career)]); // retired before this list existed
if (upgraded) app.save(); // what was added to an older career is made up once, then it stays
