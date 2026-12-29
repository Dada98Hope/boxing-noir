// Plays thousands of fights between the computer fighters and prints how they end.
//   node tools/balance.js [fights per setting]           how fights end by length and weight
//   node tools/balance.js styles [fights per pairing]    who beats whom
import { PERSONALITIES } from '../public/js/data/styles.js';
import { decide } from '../public/js/engine/bot.js';
import { act, corner, createBout, dealStreet, settle, startHand } from '../public/js/engine/bout.js';
import { traitOf } from '../public/js/engine/people.js';

export function playBout(o, brains = []) {
  const t = createBout(o);
  let guard = 0;
  while (!t.outcome && guard++ < 1e5) {
    if (t.phase === 'act') act(t, (brains[t.turn] || ((b, s) => decide(b, s, Math.random, { samples: 90 })))(t, t.turn));
    else if (t.phase === 'deal') dealStreet(t);
    else if (t.phase === 'showdown') settle(t);
    else if (t.phase === 'corner') corner(t);
    else startHand(t);
  }
  return t;
}
const pick = a => a[Math.floor(Math.random() * a.length)];
const TEMPER = ['friendly', 'dry', 'chill', 'nervous', 'dramatic', 'polite'];
export const someone = (style = pick(PERSONALITIES).id) => { const name = `x${Math.random()}`; return { name, trait: traitOf(style, pick(TEMPER), name) }; };

if (process.argv[1].endsWith('balance.js')) {
  const styles = process.argv[2] === 'styles', n = Number(process.argv[styles ? 3 : 2]) || (styles ? 20 : 200);
  if (styles) {
    const pts = Object.fromEntries(PERSONALITIES.map(p => [p.id, [0, 0]]));
    for (const a of PERSONALITIES) for (const b of PERSONALITIES) if (a.id < b.id) for (let i = 0; i < n; i++) {
      const w = playBout({ fighters: [someone(a.id), someone(b.id)], rounds: 6 }).outcome.winner;
      pts[a.id][1]++; pts[b.id][1]++;
      if (w === 0) pts[a.id][0]++; else if (w === 1) pts[b.id][0]++; else { pts[a.id][0] += 0.5; pts[b.id][0] += 0.5; }
    }
    for (const [id, [w, m]] of Object.entries(pts).sort((x, y) => y[1][0] - x[1][0])) console.log(id.padEnd(11), `${Math.round((w / m) * 100)}%`.padStart(4), ' iq', PERSONALITIES.find(p => p.id === id).iq);
  } else {
    for (const hands of (process.env.HANDS || '6').split(',').map(Number)) for (const power of ['light', 'middle', 'heavy']) for (const rounds of [3, 4, 6, 8, 10, 12]) {
      let ko = 0, draw = 0, downs = 0, end = 0, health = 0, upset = 0;
      for (let i = 0; i < n; i++) {
        const t = playBout({ fighters: [someone(), someone()], rounds, power, hands, amateur: rounds === 3 });
        if (t.outcome.method === 'KO') { ko++; end += t.outcome.round; } else {
          health += Math.min(...t.players.map(p => p.stack));
          if (t.outcome.winner >= 0 && t.players[t.outcome.winner].stack < t.players[1 - t.outcome.winner].stack) upset++;
        }
        if (t.outcome.method === 'Draw') draw++;
        downs += t.knockdowns[0] + t.knockdowns[1];
      }
      const pc = x => `${Math.round((x / n) * 100)}%`.padStart(4);
      console.log(`${String(hands).padStart(2)} hands ${power.padEnd(6)} ${String(rounds).padStart(2)} rounds: KO ${pc(ko)} (avg round ${(end / ko || 0).toFixed(1)}), draw ${pc(draw)}, knockdowns ${(downs / n).toFixed(2)}, points win while more hurt ${pc(upset)}`);
    }
  }
}
