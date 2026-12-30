// How the other man chooses a card. He adds up what each is likely to do, the more exactly the
// higher his ring IQ, and leans towards what suits his style and his temper.
import { ANGLES, ATTACKS, DEFENCES, cardOf } from '../data/fightcards.js';
import { need } from './boxbot.js';
import { coverNow, playable, powerNow, sideOf } from './cardfight.js';

const mean = (list, f) => list.reduce((s, x) => s + f(x), 0) / (list.length || 1);
/** What to expect of a stranger. */
const USUAL = { cover: Object.fromEntries(ANGLES.map(a => [a, mean(DEFENCES, x => x.cover[a])])), power: mean(ATTACKS, x => x.power) };

/** What each playable card is worth to him, in health. `sees` is how much of the other man's deck he goes by, 0 to 1. */
export function rateCards(t, seat, read, sees = 1) {
  const p = t.players[seat], o = t.players[1 - seat], side = sideOf(t, seat), other = side === 'atk' ? 'def' : 'atk';
  const { chase, protect } = need(t, seat), left = 1 - (t.hand - 1) / t.hands;
  const breath = (0.2 + Math.max(0, 1 - p.gas / 65) * 0.55) * (t.round === t.rounds ? 0.25 + left * 0.75 : 1);
  // Not what he holds now, but what he may: the cards he hasn't used this round.
  const his = [...o.hand, ...o.pile[other]].map(id => cardOf(id, other)), hurt = p.stack < 35 ? 1.25 : 1;
  return Object.fromEntries(playable(t, seat).map(id => {
    const x = cardOf(id, side), { fx } = x;
    let v = (fx.setup || 0) * 0.55 - x.cost * breath;
    if (side === 'atk' && x.angle) {
      const power = powerNow(p, x, o), hits = c => { const n = Math.max(0, power - Math.max(0, c + (o.off || 0) - (fx.pierce || 0))); return n * (1 + (fx.flush || 0) / 200); };
      const good = sees * mean(his, y => hits(y.cover[x.angle])) + (1 - sees) * hits(USUAL.cover[x.angle]), stopped = mean(his, y => (hits(y.cover[x.angle]) ? 0 : 1));
      v += good * (1 + chase * 0.4) + ((fx.drain || 0) * 0.22 + (fx.daze || 0) * 0.5) * (1 - stopped) - (fx.risk || 0) * stopped * (1 + protect);
    } else if (side === 'def') {
      const angles = read || ANGLES, may = his.filter(y => angles.includes(y.angle)), hits = n => n * hurt * (1 + Math.max(0, n - 7) * 0.03);
      const real = angle => (may.some(y => y.angle === angle) ? mean(may.filter(y => y.angle === angle), y => powerNow(o, y, p)) : USUAL.power);
      for (const a of angles) {
        const power = sees * real(a) + (1 - sees) * USUAL.power, cover = coverNow(p, x, a);
        v -= hits(Math.max(0, power - cover)) / angles.length;
        v += (fx.counter || 0) * Math.max(0, Math.min(1, (cover - power + 4) / 8)) / angles.length;
      }
      v += (fx.tire || 0) * 0.22;
    }
    return [id, v];
  }));
}

/** Chooses a card for a fighter the computer plays. */
export function chooseCard(t, seat, read, random = Math.random) {
  const p = t.players[seat], { trait } = p, side = sideOf(t, seat), hot = p.tilt >= 45 && trait.onTilt;
  const worth = rateCards(t, seat, read, trait.iq * Math.min(1, 0.35 + (p.met || 0) / 60 + t.round * 0.1)), best = Math.max(...Object.values(worth));
  const w = Object.entries(worth).map(([id, v]) => {
    const { kind } = cardOf(id, side);
    let like = trait.lean?.[kind] ?? 1;
    if (id === 'rest') like *= 0.5;
    if (hot === 'spew') like *= { power: 2.5, rest: 0.2 }[kind] || 1;
    if (hot === 'scared') like *= { rest: 2.5, clinch: 2, block: 1.5 }[kind] || 1;
    return [id, like * Math.exp((v - best) * (0.12 + trait.iq * 0.75))];
  });
  let left = random() * w.reduce((s, x) => s + x[1], 0);
  for (const [id, x] of w) if ((left -= x) <= 0) return id;
  return w[0][0];
}
