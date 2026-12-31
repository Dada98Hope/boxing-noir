// Your settings: what they are out of the box, and which values are allowed.
import { ICONS } from './data/icons.js';
import { THEMES } from './data/themes.js';

export const SPEEDS = [0.3, 0.5, 0.7, 1, 1.5, 2.5];
/** The three ways to fight. */
export const FIGHTS = [['box', 'Secret moves'], ['cards', 'Cards'], ['live', 'Live']];
/** How fast a live fight is. */
export const SKILLS = [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']];
export const DEFAULTS = { fight: 'box', skill: 'normal', hints: true, theme: 'noir', icon: 'glove', speed: 1, sound: true, ambience: true, chat: true, shotClock: false };

const ids = list => list.map(x => x.id);
const CHOICES = { fight: FIGHTS.map(x => x[0]), skill: SKILLS.map(x => x[0]), theme: ids(THEMES), icon: ids(ICONS), speed: SPEEDS };

/** Whatever was stored, as settings the game can use. Anything unknown goes back to its default. */
export function cleanPrefs(raw) {
  const was = raw && typeof raw === 'object' ? raw : {};
  return Object.fromEntries(Object.entries(DEFAULTS).map(([k, v]) => [k, (CHOICES[k] ? CHOICES[k].includes(was[k]) : typeof was[k] === 'boolean') ? was[k] : v]));
}
