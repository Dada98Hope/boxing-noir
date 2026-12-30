// Turns a style and a temperament into one particular person: everything finer follows from the seed, so nothing else needs saving.
import { PERSONALITIES, TEMPERS } from '../data/styles.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Stable pseudo-random number in [0,1) for a string. */
export function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export const weighted = (entries, r) => {
  let left = r * entries.reduce((s, [, w]) => s + w, 0);
  for (const [v, w] of entries) if ((left -= w) <= 0) return v;
  return entries[0][0];
};

export const styleOf = id => PERSONALITIES.find(x => x.id === id);
export const temperOf = id => TEMPERS.find(x => x.id === id);

/** How well someone reads people: their style's, give or take. */
export const iqOf = (style, seed) => clamp(styleOf(style).iq + (hash(`skill:${seed}`) - 0.5) * 0.24, 0.04, 1);

export function traitOf(style, temper, seed) {
  const h = salt => hash(`${salt}:${seed}`);
  const around = (v, range, salt, lo, hi) => clamp(v + (h(salt) - 0.5) * range, lo, hi);
  const base = styleOf(style), mood = temperOf(temper);
  return {
    ...base, iq: iqOf(style, seed), temper, lean: mood.lean || null,
    agg: around(base.agg, 0.12, 'agg', 0.16, 0.96), bluff: around(base.bluff, 0.10, 'bluff', 0.03, 0.60),
    tiltSens: clamp(around(base.tiltSens, 0.5, 'tilt', 0.1, 2) * (mood.tilt ?? 1), 0.1, 2.2),
    // What happens when he loses his cool.
    onTilt: mood.onTilt && h('mood') < 0.6 ? mood.onTilt : weighted([['spew', 4], ['call', 3], ['scared', 2]], h('ontilt'))
  };
}
