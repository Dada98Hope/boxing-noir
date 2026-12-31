// The live fighter's habits. Everything follows from who he is: his style (ringcraft.js) decides what
// he likes and the sign before his favourite, and his own id decides the rest. So two men of one style
// box alike but never the same, and a man you meet again still has his old habits.
import { CRAFT } from '../data/ringcraft.js';
import { HIS, SIGN_IDS } from '../data/signs.js';
import { hash, weighted } from './people.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, x) => a + (b - a) * x;
const LONGEST = 5;
const KINDS = ['jab', 'power', 'body'];

/** One combination, always the same for this seed. Better men use more of it. */
function chain(kind, mix, h) {
  const steps = [], body = mix[2] / (mix[0] + mix[1] + mix[2]);
  for (let i = 0; i < LONGEST; i++) {
    const prev = steps[i - 1];
    if (!i) {
      steps.push(kind === 'jab' ? { p: 'jab', body: false } : kind === 'power' ? { p: weighted([['cross', 3], ['lhook', 3], ['rhook', 2], ['upper', 2]], h('first')), body: false } : { p: weighted([['lhook', 4], ['rhook', 3], ['cross', 1]], h('first')), body: true });
      continue;
    }
    // Usually the other hand, never the same punch three times.
    const options = Object.keys(HIS).map(p => [p, (HIS[p].side !== HIS[prev.p].side ? 3 : 1) * (p === 'jab' ? 1 + mix[0] / 18 : 1 + mix[1] / 16) * (p === prev.p && steps[i - 2]?.p === p ? 0 : 1) * (p === 'upper' ? 0.7 : 1)]);
    const p = weighted(options, h(`p${i}`));
    steps.push({ p, body: p !== 'upper' && h(`b${i}`) < body * (p === 'jab' ? 0.4 : 1) });
  }
  return steps;
}

/**
 * What he throws. `level` is how good he is, 0 to 1. `late` is the second book of the very best, for when
 * the fight is half over: the same signs, other punches behind them.
 * @returns {{sign, kind, steps: {p, body}[], own?: boolean}[]} his favourite first
 */
export function bookOf(trait, level, seed, late = false) {
  const { mix, habit } = CRAFT[trait.id], attack = mix.slice(0, 3), v = late ? ':late' : '';
  const best = KINDS[attack.indexOf(Math.max(...attack))], first = KINDS.includes(habit[1]) ? habit[1] : best;
  const most = 2 + Math.round(level * 3), signs = [...SIGN_IDS], out = [];
  for (let i = 0; i < 4; i++) {
    const h = salt => hash(`${salt}:${i}:${seed}${v}`), own = salt => hash(`${salt}:${i}:${seed}`);
    const kind = i === 0 ? first : i <= 3 && !out.some(x => x.kind === KINDS[i - 1]) ? KINDS[i - 1] : weighted(KINDS.map((k, n) => [k, attack[n] + 6]), h('kind'));
    // The style shows in the sign before his favourite. The others are his own.
    const sign = signs.splice(Math.floor((i ? own('sign') : hash(`sign:${trait.id}`)) * signs.length), 1)[0];
    const len = i === 0 ? most : clamp(1 + Math.floor(h('len') * most), 1, most);
    out.push({ sign, kind, steps: chain(kind, mix, h).slice(0, len), ...(i ? {} : { own: true }) });
  }
  return out;
}

/** How fast, how often and how carefully he boxes. */
export function paceOf(trait, level, seed) {
  const h = salt => hash(`${salt}:${seed}`) - 0.5, mix = CRAFT[trait.id].mix, sum = mix.reduce((a, b) => a + b, 0), part = i => mix[i] / sum;
  return {
    tele: lerp(0.88, 0.71, level) * (1 + h('hands') * 0.12),            // how long you see a punch coming
    link: lerp(0.78, 0.68, level) * (1 + h('link') * 0.14),              // the next ones in a combination come quicker
    sign: lerp(0.62, 0.34, level),                                     // how long the sign shows, and how clearly
    show: lerp(1, 0.55, level),
    wait: lerp(1.1, 0.95, level) * (1.3 - trait.agg * 0.6) * (1 + h('wait') * 0.3),
    uneven: 0.2 + hash(`uneven:${seed}`) * 0.5,                         // some box to a beat, others to none
    open: lerp(1.15, 0.88, level),                                      // how long he is there to be hit after missing
    hits: level > 0.35 ? 4 : 5,                     // clean ones before he covers up
    turn: lerp(0.75, 0.3, level) * (1.15 - trait.iq * 0.3),            // how fast his guard follows your punches
    dodge: 0.03 + part(4) * 0.55 + level * 0.12,
    cover: part(3), move: part(5),
    counter: clamp((part(4) + part(3)) * (0.35 + trait.iq * 0.6), 0, 0.5),
    feint: clamp(trait.bluff * lerp(0.25, 0.75, level), 0, 0.4),
    power: lerp(0.9, 1, level),
    late: level > 0.62
  };
}
