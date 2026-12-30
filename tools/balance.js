// Plays boxing fights between the computer fighters.
//   node tools/balance.js [fights per setting]   how they end, by length and weight
//   node tools/balance.js styles [per pairing]   who beats whom
//   node tools/balance.js habits [fights]        how simple ways to play do against everyone
import { MOVES, CRAFT } from '../public/js/data/ringcraft.js';
import { PERSONALITIES, TEMPERS } from '../public/js/data/styles.js';
import { allowed, boxCorner, createBoxing, exchange, startExchange } from '../public/js/engine/box.js';
import { plan, remember } from '../public/js/engine/boxbot.js';
import { traitOf } from '../public/js/engine/people.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
export const someone = (style = pick(PERSONALITIES).id) => { const name = `x${Math.random()}`; return { name, trait: traitOf(style, pick(TEMPERS).id, name) }; };

/** @param {(t) => string} [hero] picks seat 0's move; without it the computer plays both */
export function playBoxing(o, hero = null) {
  const t = createBoxing(o);
  while (!t.outcome) {
    if (t.phase === 'corner') { boxCorner(t); continue; }
    startExchange(t, [hero ? null : plan(t, 0), plan(t, 1)]);
    const before = t.players.map(p => p.prev?.move);
    exchange(t, hero ? hero(t) : null);
    remember(t, before);
    o.watch?.(t);
  }
  return t;
}
const pc = (x, n) => `${Math.round((x / n) * 100)}%`.padStart(4);
/** Ways to play that take no thought, and one that does. */
export const WAYS = {
  ...Object.fromEntries(MOVES.slice(0, 5).map(m => [`only ${m}`, () => m])),
  random: t => pick(allowed(t, 0)),
  'jab, power': t => (t.hand % 2 ? 'jab' : 'power'),
  'answers tells': t => (t.tell ? { jab: 'block', power: 'slip', body: 'jab', block: 'body', slip: 'jab', clinch: 'body' }[t.tell.move] : pick(['jab', 'jab', 'power', 'body', 'slip', 'block'])),
  'knows the habit': t => {
    const p = t.players[1], [when, does] = CRAFT[p.trait.id].habit;
    const due = when === 'open' ? t.hand === 1 : when === 'late' ? t.hand >= 5 : p.prev && (['hurt', 'landed'].includes(when) ? p.prev[when] : p.prev.move === when);
    const want = t.tell?.move || (due ? does : null);
    return want ? { jab: 'block', power: 'slip', body: 'jab', block: 'body', slip: 'jab', clinch: 'body' }[want] : pick(['jab', 'jab', 'power', 'body', 'slip', 'block']);
  }
};

if (process.argv[1].endsWith('balance.js')) {
  const mode = process.argv[2], n = Number(process.argv[Number.isNaN(Number(mode)) ? 3 : 2]) || (mode === 'styles' ? 20 : 600);
  if (mode === 'styles') {
    const pts = Object.fromEntries(PERSONALITIES.map(p => [p.id, [0, 0]]));
    for (const a of PERSONALITIES) for (const b of PERSONALITIES) if (a.id < b.id) for (let i = 0; i < n; i++) {
      const w = playBoxing({ fighters: [someone(a.id), someone(b.id)], rounds: 8 }).outcome.winner;
      pts[a.id][1]++; pts[b.id][1]++;
      if (w === 0) pts[a.id][0]++; else if (w === 1) pts[b.id][0]++; else { pts[a.id][0] += 0.5; pts[b.id][0] += 0.5; }
    }
    for (const [id, [w, m]] of Object.entries(pts).sort((x, y) => y[1][0] - x[1][0])) console.log(CRAFT[id].name.padEnd(18), pc(w, m), ' iq', PERSONALITIES.find(p => p.id === id).iq);
  } else if (mode === 'habits') {
    for (const [name, way] of Object.entries(WAYS)) for (const rounds of [4, 10]) {
      let w = 0, d = 0, ko = 0;
      for (let i = 0; i < n; i++) { const o = playBoxing({ fighters: [{ name: 'you', isHero: true }, someone()], rounds, power: 'middle', scouted: 2 }, way).outcome; if (o.winner === 0) w++; else if (o.winner < 0) d++; if (o.method === 'KO') ko++; }
      console.log(name.padEnd(16), String(rounds).padStart(2), 'rounds: wins', pc(w, n), 'draws', pc(d, n), 'KO', pc(ko, n));
    }
  } else for (const power of ['light', 'middle', 'heavy']) for (const rounds of [3, 4, 6, 8, 10, 12]) {
    let ko = 0, draw = 0, downs = 0, end = 0, gas = 0, seen = 0;
    const used = {};
    for (let i = 0; i < n; i++) {
      const t = playBoxing({ fighters: [someone(), someone()], rounds, power, amateur: rounds === 3, watch: x => { gas += x.players[0].gas; seen++; used[x.players[0].move] = (used[x.players[0].move] || 0) + 1; } });
      if (t.outcome.method === 'KO') { ko++; end += t.outcome.round; }
      if (t.outcome.method === 'Draw') draw++;
      downs += t.knockdowns[0] + t.knockdowns[1];
    }
    console.log(`${power.padEnd(6)} ${String(rounds).padStart(2)} rounds: KO ${pc(ko, n)} (avg round ${(end / ko || 0).toFixed(1)}), draw ${pc(draw, n)}, knockdowns ${(downs / n).toFixed(2)}, stamina ${Math.round(gas / seen)}, ${MOVES.map(m => `${m} ${pc(used[m] || 0, seen)}`).join(' ')}`);
  }
}
