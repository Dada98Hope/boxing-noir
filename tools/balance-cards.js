// Plays card fights between the computer fighters.
//   node tools/balance-cards.js [fights per setting]        how they end, by length and weight
//   node tools/balance-cards.js ways [fights]               how simple ways to play do
//   node tools/balance-cards.js cards [fights]              damage and use of every card
import { ATTACKS, DEFENCES, cardOf } from '../public/js/data/fightcards.js';
import { cardCorner, createCards, playTurn, playable, sideOf, startTurn } from '../public/js/engine/cardfight.js';
import { chooseCard, rateCards } from '../public/js/engine/cardbot.js';
import { BASICS, coachPick, deckFor, windOf } from '../public/js/engine/deck.js';
import { someone } from './balance.js';

export const carrying = (f, level = 0.4) => ({ ...f, wind: windOf(level), deck: deckFor(f.trait, level, f.name) });

/** @param {(t, read) => string} [hero] picks seat 0's card; without it the computer plays both */
export function playCards(o, hero = null) {
  const t = createCards(o), brains = [hero ? null : chooseCard, chooseCard];
  while (!t.outcome) {
    if (t.phase === 'corner') { cardCorner(t); continue; }
    startTurn(t, brains);
    playTurn(t, hero ? hero(t, t.read) : null, brains);
    o.watch?.(t);
  }
  return t;
}
const pick = a => a[Math.floor(Math.random() * a.length)], top = list => list.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
export const WAYS = {
  random: t => pick(playable(t, 0)),
  rest: () => 'rest',
  strongest: t => top(playable(t, 0).map(id => { const x = cardOf(id, sideOf(t, 0)); return [id, x.side === 'atk' ? x.power : Math.max(...Object.values(x.cover))]; })),
  'reads him': (t, read) => top(playable(t, 0).map(id => { const x = cardOf(id, sideOf(t, 0)); return [id, x.side === 'atk' ? x.power - x.cost * 0.5 : read.reduce((s, a) => s + x.cover[a], 0) / read.length - x.cost * 0.3]; })),
  thinks: (t, read) => top(Object.entries(rateCards(t, 0, read)))
};
const pc = (x, n) => `${Math.round((x / n) * 100)}%`.padStart(4);

if (process.argv[1].endsWith('balance-cards.js')) {
  const mode = process.argv[2], n = Number(process.argv[Number.isNaN(Number(mode)) ? 3 : 2]) || 500;
  if (mode === 'ways') for (const [name, way] of Object.entries(WAYS)) for (const rounds of [4, 10]) {
    let w = 0, ko = 0;
    for (let i = 0; i < n; i++) { const o = playCards({ fighters: [{ name: 'you', isHero: true, deck: coachPick(BASICS) }, carrying(someone(), 0.15)], rounds, power: 'middle', scouted: 2 }, way).outcome; if (o.winner === 0) w++; if (o.method === 'KO') ko++; }
    console.log(name.padEnd(12), String(rounds).padStart(2), 'rounds: wins', pc(w, n), 'KO', pc(ko, n));
  } else if (mode === 'cards') {
    const s = {};
    for (let i = 0; i < n; i++) playCards({ fighters: [carrying(someone(), 0.6), carrying(someone(), 0.6)], rounds: 6, power: 'middle', watch: t => { const r = t.result; if (!r.power) return; for (const [id, v] of [[r.cards[r.a], r.net], [r.cards[1 - r.a], -r.net]]) { (s[id] ||= [0, 0]); s[id][0]++; s[id][1] += v; } } });
    for (const list of [ATTACKS, DEFENCES]) console.log(list.filter(x => s[x.id]).sort((a, b) => s[b.id][1] / s[b.id][0] - s[a.id][1] / s[a.id][0]).map(x => `${x.name} ${x.cost}: ${(s[x.id][1] / s[x.id][0]).toFixed(1)}`).join('\n'), '\n');
  } else for (const power of ['light', 'middle', 'heavy']) for (const rounds of [3, 4, 6, 8, 10, 12]) {
    let ko = 0, draw = 0, downs = 0, end = 0, gas = 0, seen = 0, net = 0, rest = 0, hp = 0;
    for (let i = 0; i < n; i++) {
      const l = Math.random(), t = playCards({ fighters: [carrying(someone(), l), carrying(someone(), l)], rounds, power, amateur: rounds === 3, watch: x => { gas += x.players[0].gas; hp += x.players[0].stack; net += x.result.net; rest += x.result.cards.includes('rest'); seen++; } });
      if (t.outcome.method === 'KO') { ko++; end += t.outcome.round; }
      if (t.outcome.method === 'Draw') draw++;
      downs += t.knockdowns[0] + t.knockdowns[1];
    }
    console.log(`${power.padEnd(6)} ${String(rounds).padStart(2)} rounds: KO ${pc(ko, n)} (avg round ${(end / ko || 0).toFixed(1)}), draw ${pc(draw, n)}, knockdowns ${(downs / n).toFixed(2)}, stamina ${Math.round(gas / seen)}, health ${Math.round(hp / seen)}, damage ${(net / seen).toFixed(1)} a turn, rests ${pc(rest, seen)}`);
  }
}
