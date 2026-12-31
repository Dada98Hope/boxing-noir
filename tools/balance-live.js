// Plays live fights with a made-up player, to see how hard they are and how they end.
//   node tools/balance-live.js [fights per setting]     by level of the opponent and difficulty
//   node tools/balance-live.js ko [fights]              how they end, by weight and length
//   node tools/balance-live.js ways [fights]            how simple ways to play do
// The player sees a punch, needs his time to react, and sometimes gets it wrong.
import { YOURS, escapes } from '../public/js/data/signs.js';
import { createLive, guard, liveCorner, press, rise, startLive, step } from '../public/js/engine/live.js';
import { riseChance } from '../public/js/engine/box.js';
import { windOf } from '../public/js/engine/deck.js';
import { someone } from './balance.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 0.5;
/** Reaction in seconds, how often he picks the right answer, and how many punches a second he throws. */
export const PLAYERS = {
  new: { react: 0.52, right: 0.66, busy: 1.4, sees: 0.35 }, usual: { react: 0.42, right: 0.8, busy: 1.9, sees: 0.6 }, expert: { react: 0.34, right: 0.92, busy: 2.8, sees: 0.85 }
};

/** Someone at the controls. */
export function human({ react, right, busy, sees }) {
  let seen = null, at = 0, plan = null, nextPunch = 0, now = 0;
  return (t, dt) => {
    now += dt;
    const [me, him] = t.players, a = him.act;
    guard(t, false);
    if (a?.k === 'wind' && a !== seen) {
      seen = a;
      at = now + Math.max(0.16, react + gauss() * 0.045) + (a.feint ? 0.05 : 0);
      // With time to spare he waits for the right moment.
      const land = now + a.end;
      plan = { act: Math.random() < right ? pick(escapes(a.step)) : pick(['left', 'right', 'duck', 'none', 'block']), when: Math.max(at, land - 0.15 + gauss() * 0.05), a };
    }
    if (plan && now >= plan.when) {
      if (plan.act === 'block') guard(t, true);
      else if (plan.act !== 'none') press(t, plan.act === 'duck' ? { k: 'duck' } : { k: 'slip', d: plan.act === 'left' ? -1 : 1 });
      if (plan.act !== 'block' || him.act !== plan.a) plan = null;
      return;
    }
    if (plan || now < nextPunch || me.act) return;
    if (a?.k === 'open') { nextPunch = now + 1 / (busy * 1.9); return press(t, { k: pick(me.gas > 35 ? ['cross', 'lhook', 'rhook', 'upper'] : ['jab', 'cross']), body: Math.random() < 0.25 }); }
    if (a || me.gas < 35) return;
    nextPunch = now + (0.7 + Math.random() * 0.6) / busy;
    if (Math.random() < 0.35) return;
    press(t, { k: pick(['jab', 'jab', 'cross', 'lhook', 'rhook']), body: Math.random() < sees ? him.cover === 'head' : Math.random() < 0.4 });
  };
}
export const WAYS = {
  'stands there': () => () => {},
  'only blocks': () => t => guard(t, true),
  mashes: () => t => { if (!t.players[0].act) press(t, { k: pick(Object.keys(YOURS)), body: Math.random() < 0.5 }); },
  'only jabs': () => t => { if (!t.players[0].act) press(t, { k: 'jab' }); },
  'always ducks': () => t => { if (!t.players[0].act) press(t, { k: 'duck' }); }
};

export const setting = (level, { rounds = 8, power = 'middle', skill = 'normal', style, amateur = false } = {}) => ({
  fighters: [{ name: 'You', isHero: true, health: 101, corner: 4, wind: 3 }, { ...someone(style), health: Math.round(97 + level * 11), corner: Math.round(1 + level * 5), wind: windOf(level) }],
  rounds, power, amateur, level, quick: 0.55, skill
});

export function playLive(o, control, watch = null) {
  const t = createLive(o), dt = 1 / 60;
  while (!t.outcome) {
    if (t.phase === 'corner') liveCorner(t);
    else if (t.phase === 'idle') startLive(t);
    else if (t.phase === 'down') rise(t, t.fall.seat ? t.fall.up : !t.fall.over && Math.random() < 1 - (1 - riseChance(t, t.players[0])) * (t.fall.gone ? 1 : 0.45));
    else { control(t, dt); const out = step(t, dt); watch?.(t, out); }
  }
  return t;
}
const pc = (x, n) => `${Math.round((x / n) * 100)}%`.padStart(4);

export function measure(n, make, control) {
  const r = { w: 0, d: 0, ko: 0, mine: 0, done: 0, took: 0, rounds: 0, downs: 0 };
  for (let i = 0; i < n; i++) {
    const t = playLive(make(), control()), o = t.outcome;
    if (o.winner === 0) r.w++; else if (o.winner < 0) r.d++;
    if (o.method === 'KO') { r.ko++; if (!o.winner) r.mine++; }
    r.rounds += t.cards.length;
    r.done += t.nets.reduce((a, b) => a + b, 0);
    r.gas = (r.gas || 0) + t.players[0].gas;
    r.dodged = (r.dodged || 0) + t.players[0].dodged / Math.max(1, t.players[0].faced);
    r.downs += t.knockdowns[0] + t.knockdowns[1];
  }
  return `wins ${pc(r.w, n)}  KO ${pc(r.ko, n)} (yours ${pc(r.mine, n)})  knockdowns ${(r.downs / n).toFixed(1)}  net a round ${(r.done / Math.max(1, r.rounds)).toFixed(1).padStart(5)}  dodged ${pc(r.dodged, n)}  stamina ${Math.round(r.gas / n)}`;
}

if (process.argv[1].endsWith('balance-live.js')) {
  const mode = process.argv[2], n = Number(Number.isNaN(Number(mode)) ? process.argv[3] : mode) || 60;
  if (mode === 'ko') for (const power of ['light', 'middle', 'heavy']) for (const rounds of [3, 4, 6, 8, 10, 12]) {
    const level = rounds === 3 ? 0.2 : [0.1, 0.25, 0.4, 0.6, 0.85][[4, 6, 8, 10, 12].indexOf(rounds)];
    console.log(power.padEnd(6), String(rounds).padStart(2), measure(n, () => setting(level, { rounds, power, amateur: rounds === 3 }), () => human(PLAYERS.usual)));
  } else if (mode === 'ways') for (const [name, way] of Object.entries(WAYS)) for (const level of [0, 0.5]) console.log(name.padEnd(13), level, measure(n, () => setting(level, { rounds: 4 }), way));
  else for (const skill of ['easy', 'normal', 'hard']) for (const [who, p] of Object.entries(PLAYERS)) for (const level of [0, 0.25, 0.5, 0.75, 1]) console.log(skill.padEnd(6), who.padEnd(6), String(level).padEnd(4), measure(n, () => setting(level, { skill }), () => human(p)));
}
