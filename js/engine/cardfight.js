// The fight with cards: one attacks, the other defends, then the other way round. Both draw three
// from their deck and choose one in secret. What gets through is the attack minus the cover, to the point.
// Rounds, scorecards, corners and results are the same as in the other fight (bout.js). At any point:
//
//   'idle'   -> startTurn(t, brains)   deals both hands
//   'act'    -> playTurn(t, id, brains) with your card, or 'rest'
//   'corner' -> cardCorner(t)
//
// `brains` holds a function for each seat the computer plays: (t, seat, read) => card id.
import { ANGLES, cardOf } from '../data/fightcards.js';
import { createBout, pushLog } from './bout.js';
import { FULL_GAS, boxCorner, conclude, mood, punchOf, riseChance } from './box.js';
import { HAND } from './deck.js';

export const TURNS = 8;            // in a round, four attacks each: with three cards a time you see all twelve once
export const TIRED = 30;           // below this much stamina, every card is worth less
export const TIRED_COST = 2;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** How easily a punch drops a man: heavier men more. Measured so that knockouts come as often as in real boxing (STOPPED in bout.js). */
export const forceFor = (power, amateur, rounds = 8) =>
  (amateur ? 0.85 : { light: 1.05, middle: 1.25, heavy: 1.7 }[power] * (rounds <= 4 ? 2.1 : rounds <= 6 ? 1.45 : rounds <= 8 ? 1.12 : rounds <= 10 ? 0.95 : 0.82));

function shuffled(list, random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function deal(t, random) { for (const p of t.players) p.pile = { atk: shuffled(p.deck.atk, random), def: shuffled(p.deck.def, random) }; }

/** @param {object} o as for createBout, each fighter with a `deck` of { atk, def } */
export function createCards(o, random = Math.random) {
  const t = createBout({ ...o, hands: TURNS });
  Object.assign(t, { style: 'cards', force: 1, chin: forceFor(t.power, t.amateur, t.rounds), scouted: o.scouted || 0, opens: random() < 0.5 ? 0 : 1, read: null });
  t.players.forEach((p, i) => Object.assign(p, { deck: { atk: [...o.fighters[i].deck.atk], def: [...o.fighters[i].deck.def] }, wind: o.fighters[i].wind ?? 3, hand: [], pick: null, plus: 0, shown: [], gas: FULL_GAS, punch: punchOf(p.trait), did: {}, thrown: 0, landed: 0, habit: [0, 0], tells: 0, feints: 0, held: 0 }));
  deal(t, random);
  return t;
}

/** Whose attack it is. They take turns, and take turns starting a round. */
export const attacker = t => (t.opens + t.round + t.hand) % 2;
export const sideOf = (t, seat) => (attacker(t) === seat ? 'atk' : 'def');
const weak = p => (p.gas < TIRED ? TIRED_COST : 0);

/** What a card is worth in this man's hands right now. */
export const powerNow = (p, card, foe) => (card.power ? Math.max(1, card.power + p.plus - weak(p) + (foe.stack < 40 ? card.fx.finish || 0 : 0)) : 0);
export const coverNow = (p, card, angle) => Math.max(0, card.cover[angle] + (p.off || 0) - weak(p));

/** Cards he has the breath for. Resting is always possible. */
export const playable = (t, seat) => [...t.players[seat].hand.filter(id => cardOf(id).cost <= t.players[seat].gas), 'rest'];

/** What a defender sees coming: one angle if he reads it well, otherwise two of which one is right. */
function readOf(t, seat, id, random) {
  const p = t.players[seat], angle = cardOf(id, 'atk').angle || ANGLES[Math.floor(random() * 4)];
  if (random() < (p.trait ? 0.08 + p.trait.iq * 0.3 + Math.min(0.12, (p.met || 0) / 400) : 0.14 + t.scouted * 0.07)) return [angle];
  const other = ANGLES.filter(a => a !== angle)[Math.floor(random() * 3)];
  return ANGLES.filter(a => a === angle || a === other);
}

/** Three cards each. If he attacks he has made up his mind, and you see something of it. */
export function startTurn(t, brains, random = Math.random) {
  if (t.phase !== 'idle' || t.outcome) throw new Error('turn already running');
  t.hand++;
  t.handNum++;
  t.result = null;
  const a = attacker(t);
  t.players.forEach((p, i) => { p.hand = p.pile[i === a ? 'atk' : 'def'].splice(-HAND); p.pick = null; });
  t.read = null;
  if (brains[a]) { t.players[a].pick = brains[a](t, a, null, random); t.read = readOf(t, 1 - a, t.players[a].pick, random); }
  t.phase = 'act';
}

/** Both cards turn over. `mine` is the player's; a seat with a brain chooses for itself. */
export function playTurn(t, mine, brains, random = Math.random) {
  if (t.phase !== 'act') throw new Error('no card expected');
  const a = attacker(t), d = 1 - a, p = t.players[a], q = t.players[d];
  if (!p.pick) p.pick = brains[a] ? brains[a](t, a, null, random) : mine;
  t.read ||= readOf(t, d, p.pick, random);
  q.pick = brains[d] ? brains[d](t, d, t.read, random) : mine;
  for (const i of [a, d]) if (!playable(t, i).includes(t.players[i].pick)) throw new Error(`illegal card ${t.players[i].pick}`);

  const atk = cardOf(p.pick, 'atk'), def = cardOf(q.pick, 'def'), angle = atk.angle;
  const power = powerNow(p, atk, q), cover = angle ? Math.max(0, coverNow(q, def, angle) - (atk.fx.pierce || 0)) : 0;
  let net = Math.max(0, power - cover);
  const flush = net > 0 && random() < (atk.fx.flush || 0) / 100;
  if (flush) net = Math.round(net * 1.5);
  const back = power && !net ? (def.fx.counter || 0) + (atk.fx.risk || 0) : 0;
  if (power) p.plus = 0;
  if (power) q.off = 0; // a jolt lasts until his next cover
  p.plus += atk.fx.setup || 0;
  q.plus += def.fx.setup || 0;
  if (net && atk.fx.daze) q.off = -atk.fx.daze;
  const breath = [0, 0];
  breath[a] = atk.cost + (def.fx.tire || 0);
  breath[d] = def.cost + (net ? atk.fx.drain || 0 : 0);

  const was = t.players.map(x => x.stack), dealt = [0, 0];
  dealt[d] = net;
  dealt[a] = back;
  t.players.forEach((x, i) => {
    x.stack = Math.max(0, x.stack - dealt[i]);
    x.gas = clamp(x.gas - breath[i], 0, FULL_GAS);
    if (x.pick !== 'rest' && !x.shown.includes(x.pick)) x.shown.push(x.pick);
    x.did[cardOf(x.pick, i === a ? 'atk' : 'def').kind] = (x.did[cardOf(x.pick, i === a ? 'atk' : 'def').kind] || 0) + 1;
  });
  if (power) { p.thrown++; if (net * 2 > power) p.landed++; }

  // Only the one who was hit can go down.
  const hit = net ? d : a, x = t.players[hit], hard = dealt[hit] * t.players[1 - hit].punch, out = dealt[hit] > 0 && x.stack === 0;
  let down = -1, ko = false;
  if (out || (dealt[hit] && random() < t.chin * clamp((hard - 5) / 40, 0, 0.6) * clamp(1.25 - x.stack / 100, 0.15, 1))) {
    down = hit;
    ko = random() >= 1 - (1 - riseChance(t, x)) * (out ? 1 : 0.45) || t.downs[down] >= 2;
    t.downs[down]++;
    t.knockdowns[down]++;
    if (!ko && out) x.stack = Math.round(9 + random() * 8);
    x.gas = Math.max(0, x.gas - 8);
  }
  const damage = was.map((h, i) => Math.min(h, dealt[i]));
  damage.forEach((n, i) => { t.took[i] += n; });
  mood(t, damage, down);
  t.result = { a, cards: a ? [def.id, atk.id] : [atk.id, def.id], power, cover, net, back, flush, damage, hurt: net || back ? hit : -1, down, ko, bell: false, moves: [] };
  if (t.hand === 1) pushLog(t, `— Round ${t.round} —`);
  pushLog(t, power ? `${p.name}: ${atk.name} ${power}. ${q.name}: ${def.name} ${cover}. ${net ? `${net} gets through.` : back ? `Stopped, and ${back} back.` : 'Stopped.'}` : `${p.name} catches his breath.`);
  if (down >= 0) pushLog(t, `${x.name} goes down!`);
  t.read = null;
  return conclude(t, down, ko);
}

/**
 * How much breath a break gives back, before luck. Each gives a little less than the one before, and
 * amateurs get less from the start. `wind` is what roadwork is for: 0 for none, 5 for all there is.
 */
export const breathFor = (wind, gap, amateur) => Math.max(4, (amateur ? 6 : 28) + wind * 2 - (gap - 1) * (3 - wind * 0.3));

/** The minute between rounds. Both decks are shuffled again. */
export function cardCorner(t, random = Math.random) {
  const rest = boxCorner(t, random, p => breathFor(p.wind ?? 3, t.round - 1, t.amateur)); // the round has already gone up by one
  for (const p of t.players) Object.assign(p, { plus: 0, off: 0, hand: [], pick: null });
  deal(t, random);
  return rest;
}
