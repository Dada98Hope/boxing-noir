// The save slot and settings. Everything is written after every step, so closing
// the app in the middle of a hand brings you back to the same hand.
const SAVE = 'poke-box-er', PREFS = 'poke-box-er:prefs';

const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
let warned = false;
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {
    if (!warned) app.onSaveFail();
    warned = true;
  }
}

export const SPEEDS = [0.7, 1, 1.5, 2.5];

export const app = {
  career: read(SAVE),
  cfg: { sound: true, speed: 1, deck: '2color', chat: true, ...read(PREFS) },
  onSaveFail: () => {},
  save() { write(SAVE, app.career); },
  set(patch) { Object.assign(app.cfg, patch); write(PREFS, app.cfg); app.applyPrefs(); },
  erase() { app.career = null; localStorage.removeItem(SAVE); },
  /** Multiplier on every pause. */
  pace: () => 1.1 / app.cfg.speed,
  applyPrefs() {
    document.documentElement.dataset.deck = app.cfg.deck;
    document.documentElement.style.setProperty('--anim-scale', Math.min(1.5, app.pace()));
  }
};
