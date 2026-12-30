// What holds a fight together whatever happens in an exchange (box.js): rounds, scorecards,
// the minute's rest and how it all ends. One plain-JSON object, so it can be saved at any point.
//
// Health only goes down, except in the corner. A round is won by whoever did more damage; if both
// are standing at the end, the scorecard decides. Seat 0 is the player, in either corner.

export const START_HEALTH = 100;
/** Health your corner gives back between rounds, more in long fights: 6 to 18 up to 12 to 24. */
export const restFor = rounds => [8, 20].map(n => n + Math.max(-2, Math.min(4, rounds - 8)));
export const PATCH = 3;            // and one more for every so much health lost
/**
 * How often professionals really get stopped: 895 bouts on big cards from 2018 to 2026, and the last ten
 * years of world champions. Heavier men more, but hardly more over twelve rounds than over six.
 * The rest of the world boxes to these (career/world.js), and your fights are tuned to them (box.js).
 */
export const STOPPED = { light: 0.42, middle: 0.52, heavy: 0.64, amateur: 0.1 };

/** Points so far as [you, him]. */
export const totals = t => t.cards.reduce(([a, b], r) => [a + r[0], b + r[1]], [0, 0]);
/** Damage done minus damage taken this round. */
export const roundNet = (t, seat) => t.took[1 - seat] - t.took[seat];

const fighter = (id, f) => ({
  id, isHero: !!f.isHero, name: f.name, ref: f.ref ?? null, trait: f.trait || null,
  stack: f.health ?? START_HEALTH, startStack: f.health ?? START_HEALTH, corner: f.corner || 0,
  confidence: 55, tilt: 0, met: f.met || 0
});

/**
 * @param {object} o
 * @param {{name, health?, corner?, isHero?, trait?, met?}[]} o.fighters the player, the opponent.
 *   `corner` is extra health per rest; `met` is how well they have studied the player.
 * @param {object} [o.history] what the player usually throws, which prepared opponents know
 */
export const createBout = ({ fighters, rounds, power = 'light', hands, amateur = false, history = null }) => ({
  v: 1, rounds, hands, power, amateur, history,
  round: 1, hand: 0, handNum: 0, cards: [], nets: [], downs: [0, 0], knockdowns: [0, 0], took: [0, 0], rest: null,
  phase: 'idle', result: null, outcome: null, log: [], players: fighters.map((f, i) => fighter(i, f))
});

export function pushLog(t, msg) {
  t.log.push(msg);
  if (t.log.length > 100) t.log.shift();
}

/** Ten points to whoever did more damage; the other gets nine, less one per knockdown. */
export function scoreRound(net, downs) {
  if (net === 0) return [10, 10];
  const w = net > 0 ? 0 : 1, card = [10, 10];
  card[1 - w] = Math.max(7, 9 - downs[1 - w]);
  return card;
}

export function endRound(t) {
  const net = roundNet(t, 0);
  t.nets.push(net);
  t.cards.push(scoreRound(net, t.downs));
  if (t.round < t.rounds) {
    t.phase = 'corner';
    return;
  }
  const [a, b] = totals(t);
  let winner = a > b ? 0 : b > a ? 1 : -1;
  // Amateur bouts always have a winner: level cards go to whoever is less hurt.
  if (winner < 0 && t.amateur) winner = t.players[0].stack >= t.players[1].stack ? 0 : 1;
  t.outcome = { winner, method: winner < 0 ? 'Draw' : 'Decision', round: t.round, hand: t.hand, totals: [a, b] };
}

/** A badly hurt fighter gives the cutman more to work with. */
export const patch = health => Math.max(0, Math.floor((START_HEALTH - health) / PATCH));

/** The minute between rounds: each corner patches its fighter up. Returns what each got back. */
export function corner(t, random = Math.random) {
  if (t.phase !== 'corner') throw new Error('not between rounds');
  const [lo, hi] = restFor(t.rounds);
  t.rest = t.players.map(p => {
    const got = lo + Math.floor(random() * (hi - lo + 1)) + p.corner + patch(p.stack);
    return Math.max(0, Math.min(p.startStack - p.stack, got)); // never better than at the first bell
  });
  t.players.forEach((p, i) => {
    p.stack += t.rest[i];
    p.tilt = Math.max(0, p.tilt - 12);
  });
  t.round++;
  t.hand = 0;
  t.downs = [0, 0];
  t.took = [0, 0];
  t.phase = 'idle';
  t.result = null;
  return t.rest;
}

/** The player's towel comes in. */
export function retire(t) {
  t.outcome = { winner: 1, method: 'Retired', round: t.round, hand: t.hand, totals: totals(t) };
}
