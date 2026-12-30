// Who carries which cards. An opponent's deck follows from who he is, so it needs no saving until you've signed to fight him.
import { ANGLES, ATTACKS, DEFENCES, cardOf } from '../data/fightcards.js';
import { CRAFT, MOVES } from '../data/ringcraft.js';
import { hash } from './people.js';

export const DECK = 12;            // cards in each of your two decks
export const HOLD = 16;            // cards of each side you can hold: the deck and a few to spare
export const HAND = 3;
const POOL = { atk: ATTACKS, def: DEFENCES };

/** How much roadwork a man of this level has done, 0 to 5. */
export const windOf = level => Math.max(1, Math.round(level * 5));

/** How common each tier is at a level from 0 (a beginner) to 1 (world class). */
export const tierOdds = level => [0, Math.max(0.25, 1.15 - level), 0.3 + level * 0.8, Math.max(0.02, level * 1.15 - 0.2)];

/** The `n` cards with the best draw, each weighing `w(card)`. The same `seed` always gives the same ones. */
function lottery(list, n, w, seed) {
  return list.map(x => [Math.log(hash(`${x.id}:${seed}`) + 1e-9) / Math.max(1e-6, w(x)), x]).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
}

/** What a man of this style and level brings: { atk, def, order }, `order` being how his cards come out on film. */
export function deckFor(trait, level, seed) {
  const like = k => CRAFT[trait.id].mix[MOVES.indexOf(k)] * (trait.lean?.[k] ?? 1), odds = tierOdds(level), all = side => POOL[side].reduce((s, x) => ((s[x.kind] = (s[x.kind] || 0) + 1), s), {});
  const side = k => { const many = all(k); return lottery(POOL[k], DECK, x => (like(x.kind) + 4) / many[x.kind] * odds[x.tier], `${k}:${seed}`).map(x => x.id); };
  const deck = { atk: side('atk'), def: side('def') };
  deck.order = [...deck.atk, ...deck.def].sort((a, b) => hash(`${a}/${seed}`) - hash(`${b}/${seed}`));
  return deck;
}

/** Everybody can throw the basics. */
export const BASICS = [...ATTACKS, ...DEFENCES].filter(x => x.tier === 1).map(x => x.id);

/** Cards you could pick up next, for someone of this level: at least one of each side. */
export function lessons(known, level, random = Math.random) {
  const odds = tierOdds(level).map((x, tier) => (tier === 1 ? x * 0.35 : x)), have = new Set(known), // rarely something plain
    left = side => POOL[side].filter(x => !have.has(x.id));
  const draw = (list, n) => list.map(x => [Math.log(random() + 1e-9) / odds[x.tier], x.id]).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
  const a = draw(left('atk'), 2), d = draw(left('def'), 2);
  return (random() < 0.5 ? [...a, ...d.slice(0, a.length > 1 ? 1 : 2)] : [...a.slice(0, d.length > 1 ? 1 : 2), ...d]).slice(0, 3);
}

/**
 * The deck a sensible coach would pick from the cards you know: every angle, light and heavy.
 * Whatever is known about the other man's cards (`his`) shifts the balance.
 */
export function coachPick(known, his = [], size = DECK) {
  const cards = [...known].map(id => cardOf(id, null)).filter(Boolean), seen = his.map(id => cardOf(id, null)), out = {};
  for (const side of ['atk', 'def']) {
    const mine = cards.filter(x => x.side === side), other = seen.filter(x => x.side !== side), share = {};
    for (const a of ANGLES) {
      // Throw where he covers least, cover where he throws most.
      const n = other.length, theirs = side === 'atk' ? other.reduce((s, x) => s + 6 - x.cover[a], 0) / (n || 1) / 6 : other.filter(x => x.angle === a).length / (n || 1) - 0.25;
      share[a] = Math.max(0.8, Math.min(1.4, 1 + theirs * Math.min(1, n / 8))); // never all in, never nothing
    }
    const slots = side === 'atk' ? [4, 8, 11] : [-4, 0, 3], got = [], count = { s: 0, h: 0, u: 0, b: 0 };
    while (got.length < size && got.length < mine.length) {
      const a = ANGLES.reduce((x, y) => ((count[y] + 1) / share[y] < (count[x] + 1) / share[x] ? y : x)), want = slots[(count[a] + got.length) % slots.length];
      const left = mine.filter(x => !got.includes(x)), pool = left.some(x => x.angle === a) ? left.filter(x => x.angle === a) : left;
      got.push(pool.reduce((x, y) => (rate(y, want) > rate(x, want) ? y : x)));
      count[a]++;
    }
    out[side] = got.map(x => x.id);
  }
  return out;
}
const rate = (x, want) => x.tier * 1.6 - Math.abs(x.cost - want) * 0.6;

/** A full, legal deck whatever was chosen: unknown cards out, gaps filled by the coach. */
export function complete(deck, known) {
  const own = new Set(known), pick = coachPick(known), out = {};
  for (const side of ['atk', 'def']) out[side] = [...new Set([...(deck?.[side] || []).filter(id => own.has(id) && cardOf(id, side)?.side === side).slice(0, DECK), ...pick[side]])].slice(0, DECK);
  return out;
}
