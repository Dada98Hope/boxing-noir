// The save slot and settings. Everything is written after every step, so closing
// the app in the middle of a hand brings you back to the same hand.
// The division's past is big and changes once a week at most, so it has a slot of its own.
import { upgrade } from './career/career.js';

const SAVE = 'poke-box-er', PAST = 'poke-box-er:past', PREFS = 'poke-box-er:prefs';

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
  upgraded = !c.world.past;
  return upgrade(c);
}

export const SPEEDS = [0.7, 1, 1.5, 2.5];

export const app = {
  career: load(),
  cfg: { sound: true, speed: 1, deck: '2color', chat: true, ...read(PREFS) },
  onSaveFail: () => {},
  save() {
    const c = app.career;
    if (c && stamp(c) !== written) { write(PAST, { id: c.id, past: c.world.past }); written = stamp(c); }
    write(SAVE, c && { ...c, world: { ...c.world, past: undefined } });
  },
  set(patch) { Object.assign(app.cfg, patch); write(PREFS, app.cfg); app.applyPrefs(); },
  erase() { app.career = null; written = ''; localStorage.removeItem(SAVE); localStorage.removeItem(PAST); },
  /** Multiplier on every pause. */
  pace: () => 1.1 / app.cfg.speed,
  applyPrefs() {
    document.documentElement.dataset.deck = app.cfg.deck;
    document.documentElement.style.setProperty('--anim-scale', Math.min(1.5, app.pace()));
  }
};
if (upgraded) app.save(); // a past is made up once, then it stays
