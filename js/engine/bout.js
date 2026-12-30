// A fight: heads-up No-Limit Hold'em where the chips are your health.
//
// Everything lives in one plain-JSON object, so it can be saved after every step
// and resumed mid-hand. The UI drives it by looking at `t.phase`:
//
//   'act'      -> waiting for t.turn; call act(t, action)
//   'deal'     -> betting round finished; call dealStreet(t)
//   'showdown' -> call settle(t)
//   'idle'     -> hand over, or the round is about to start; call startHand(t)
//   'corner'   -> the bell went; call corner(t) for the minute's rest
//
// Health only goes down: whoever loses a hand loses what he put in, and the winner is
// simply unhurt. One hand can cost limitFor(rounds) at most; the rest of a fighter's health is set
// aside (`aside`) while it's played, so an all-in means the limit. Only the corner heals.
//
// A round is won by whoever did more damage. Lose all your health and it's a
// knockout; otherwise the scorecard decides. Seat 0 is the player, in either corner.

import { bestHand, score, shuffledDeck } from './cards.js';

export const START_HEALTH = 100;
export const HANDS = 6;            // hands in a round
export const KNOCKDOWN = 40;       // lose this much in one hand and you're on the canvas
/** The most one hand can cost. Men throw harder when there's little time: 70 in a short fight, 50 in a twelve-rounder, 42 for amateurs in headguards. */
export const limitFor = (rounds, amateur = false) => amateur === true ? 42 : Math.max(50, Math.min(70, Math.round(80 - rounds * 2.5)));
/** Health your corner gives back between rounds, more in long fights: 6 to 18 up to 12 to 24. */
export const restFor = rounds => [8, 20].map(n => n + Math.max(-2, Math.min(4, rounds - 8)));
/**
 * How often professionals really get stopped: 895 bouts on big cards from 2018 to 2026, and the last ten
 * years of world champions. Heavier men more, but hardly more over twelve rounds than over six.
 * The rest of the world boxes to these (career/world.js), and your fights are tuned to them.
 */
export const STOPPED = { light: 0.42, middle: 0.52, heavy: 0.64, amateur: 0.1 };
/** What the corner adds on top in poker, so long fights don't all end early. Boxing has forceFor() for that. */
const CARE = { light: [7, 7], middle: [12, 18], heavy: [10, 15] };
export const careFor = (rounds, power, amateur) => {
  if (amateur) return 10;
  if (rounds <= 4 || !CARE[power]) return 0;
  const [six, twelve] = CARE[power];
  return Math.round(six + (twelve - six) * Math.min(1, (rounds - 6) / 6));
};
export const BACKED = [1, 9];      // folds before the flop in a round that go unpunished, and what each one after that costs you in the corner

export const ROPES = [0, 5, 10, 15]; // extra health lost for folding before the flop again and again

export const PATCH = 3;            // and one more for every so much health lost

/**
 * Heavier men hit harder: bigger blinds, so fights end sooner. In the middle divisions
 * the punches start to tell in the second half. Amateurs wear headguards.
 */
export const blindsFor = (power, round, rounds, amateur) =>
  (!amateur && (power === 'heavy' || (power === 'middle' && round > rounds / 2)) ? [1, 3] : [1, 2]);

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/* ------------------------------------------------------------------ queries */

export const inHand = t => t.players.filter(p => !p.folded && p.hole.length === 2);
const canAct = t => inHand(t).filter(p => !p.allIn);
const needsToAct = (t, p) => !p.folded && !p.allIn && p.hole.length === 2 && (p.actedTo === null || p.bet < t.currentBet);

/** What a seat may legally do right now. `minTo`/`maxTo` are total bets for the street. */
export function legal(t, seat) {
  const p = t.players[seat];
  const toCall = Math.max(0, t.currentBet - p.bet);
  const maxTo = p.bet + p.stack;
  const minTo = Math.min(maxTo, t.currentBet === 0 ? t.bb : t.currentBet + t.minRaise);
  // An all-in for less than a full raise does not reopen raising for someone who already acted.
  const reopened = p.actedTo === null || t.currentBet - p.actedTo >= t.minRaise;
  const opponentCanRespond = canAct(t).some(o => o.id !== seat);
  return { toCall, callAmount: Math.min(p.stack, toCall), canRaise: p.stack > toCall && reopened && opponentCanRespond, minTo, maxTo };
}

/**
 * What folding before the flop would cost on top of the blind. The first time is free;
 * keep backing off and you're on the ropes, where the other man hits you for nothing.
 */
export const ropes = (t, seat) => (t.street > 0 ? 0 : Math.min(health(t.players[seat]), ROPES[Math.min(t.players[seat].backing || 0, ROPES.length - 1)]));

/** All the health a fighter has, including what the hand in progress can't touch. */
export const health = p => p.stack + (p.aside || 0);

/** Everything you have, or only the most one hand can cost. */
export const allInWord = p => (p.aside ? 'Max' : 'All-in');

/** Points so far as [you, him]. */
export const totals = t => t.cards.reduce(([a, b], r) => [a + r[0], b + r[1]], [0, 0]);

/** Damage done minus damage taken this round, not counting the hand in progress. */
export const roundNet = (t, seat) => {
  const took = tookOf(t);
  return took[1 - seat] - took[seat];
};
/** Health each has lost this round. Fights saved before 1.5.0 kept only what they started the round with. */
function tookOf(t) {
  if (!t.took) {
    const p = t.players[0], net = p.stack + (t.phase === 'idle' || t.phase === 'corner' ? 0 : p.totalBet) - t.roundStart[0];
    t.took = [Math.max(0, -net), Math.max(0, net)];
  }
  return t.took;
}

/* ----------------------------------------------------------------- creation */

const emptyRead = () => ({ hands: 0, vpip: 0, pfr: 0, shoves: 0, aggActs: 0, callActs: 0, bigBets: 0, bluffsCaught: 0, faced: 0, gaveUp: 0 });

const fighter = (id, f) => ({
  aside: 0, hole: [], bet: 0, totalBet: 0, actedTo: null, folded: true, allIn: false, last: null, line: '', heat: 0, plan: null,
  id, isHero: !!f.isHero, name: f.name, ref: f.ref ?? null, trait: f.trait || null,
  stack: f.health ?? START_HEALTH, startStack: f.health ?? START_HEALTH, corner: f.corner || 0,
  confidence: 55, tilt: 0, grudge: -1, foldRow: 0, backing: 0, met: f.met || 0,
  hands: 0, vpip: 0, pfr: 0, shoves: 0, aggActs: 0, callActs: 0, faced: 0, gaveUp: 0, showdowns: 0, won: 0,
  didVpip: false, didPfr: false
});

/**
 * @param {object} o
 * @param {{name, health?, corner?, isHero?, trait?, met?}[]} o.fighters the player, the opponent.
 *   `corner` is extra health per rest; `met` is how many hands' worth they have studied the player.
 * @param {object} [o.history] the player's long-run tendencies, which prepared opponents know
 */
export function createBout({ fighters, rounds, power = 'light', hands = HANDS, amateur = false, history = null, random = Math.random }) {
  const [sb, bb] = blindsFor(power, 1, rounds, amateur);
  const t = {
    v: 1, rounds, hands, power, amateur, sb, bb, history,
    round: 1, hand: 0, handNum: 0, cards: [], nets: [], downs: [0, 0], knockdowns: [0, 0], took: [0, 0], ran: [0, 0], rest: null,
    phase: 'idle', street: 0, community: [], deck: [], pot: 0, currentBet: 0, minRaise: bb, dealer: random() < 0.5 ? 0 : 1,
    order: [], sbIdx: -1, bbIdx: -1, turn: -1, raises: 0, preflopAgg: -1, lastAgg: -1, runout: false, revealed: [],
    lateAgg: false, read: emptyRead(), result: null, outcome: null, log: [],
    players: fighters.map((f, i) => fighter(i, f))
  };
  return t;
}

export function pushLog(t, msg) {
  t.log.push(msg);
  if (t.log.length > 100) t.log.shift();
}

/* ---------------------------------------------------------------- hand flow */

function post(t, p, amount) {
  const paid = Math.min(p.stack, Math.max(0, Math.round(amount)));
  p.stack -= paid;
  p.bet += paid;
  p.totalBet += paid;
  t.pot += paid;
  if (p.stack === 0) p.allIn = true;
  return paid;
}

export function startHand(t, { deck } = {}) {
  if (t.phase !== 'idle' || t.outcome) throw new Error('hand already running');
  Object.assign(t, {
    street: 0, community: [], pot: 0, currentBet: 0, turn: -1, raises: 0, preflopAgg: -1, lastAgg: -1,
    runout: false, revealed: [], result: null, lateAgg: false, boardCat: 0
  });
  for (const p of t.players) {
    Object.assign(p, { hole: [], bet: 0, totalBet: 0, actedTo: null, folded: false, allIn: false, last: null, line: '', heat: 0, plan: null, didVpip: false, didPfr: false });
    p.hands++;
    p.aside = Math.max(0, p.stack - limitFor(t.rounds, t.amateur));
    p.stack -= p.aside;
  }
  if (t.players[0].isHero) t.read.hands++;
  t.hand++;
  t.handNum++;
  t.dealer = 1 - t.dealer;
  t.order = [t.dealer, 1 - t.dealer]; // heads-up the button posts the small blind and acts first
  [t.sbIdx, t.bbIdx] = t.order;
  pushLog(t, `— Round ${t.round}, hand ${t.hand} —`);
  const small = t.players[t.sbIdx], big = t.players[t.bbIdx];
  small.last = { type: 'blind', verb: 'SB', amount: post(t, small, t.sb) };
  big.last = { type: 'blind', verb: 'BB', amount: post(t, big, t.bb) };
  t.currentBet = t.bb;
  t.minRaise = t.bb;
  t.deck = deck ? deck.slice() : shuffledDeck();
  for (const i of t.order) t.players[i].hole = [t.deck.pop(), t.deck.pop()];
  advance(t, 0);
}

/** Find the next fighter to act starting at order position `from`, or finish the betting. */
function advance(t, from) {
  t.turn = -1;
  const live = inHand(t);
  if (live.length > 1) {
    const able = live.filter(p => !p.allIn);
    const settled = !able.length || (able.length === 1 && able[0].bet >= live.find(p => p !== able[0]).bet);
    if (!settled) {
      for (let k = 0; k < 2; k++) {
        const i = t.order[(from + k) % 2];
        if (needsToAct(t, t.players[i])) {
          t.turn = i;
          t.phase = 'act';
          return;
        }
      }
    }
  }
  finishBetting(t);
}

function finishBetting(t) {
  // Hand back whatever the other one didn't match.
  const [top, low] = t.players.slice().sort((a, b) => b.bet - a.bet);
  const extra = top.bet - low.bet;
  if (extra > 0) {
    top.stack += extra;
    top.bet -= extra;
    top.totalBet -= extra;
    t.pot -= extra;
    top.allIn = false;
  }
  if (inHand(t).length < 2 || t.street === 3) {
    t.phase = 'showdown';
    return;
  }
  if (canAct(t).length < 2 && !t.runout) {
    t.runout = true;
    t.revealed = [0, 1];
  }
  t.phase = 'deal';
}

/** Apply the current fighter's action: {type:'fold'|'check'|'call'|'raise', to?}. */
export function act(t, action) {
  if (t.phase !== 'act') throw new Error('no action expected');
  const seat = t.turn, p = t.players[seat], hero = p.isHero;
  const { toCall, canRaise, minTo, maxTo } = legal(t, seat);
  let { type, to = 0 } = action;
  if (type === 'raise' && !canRaise) type = 'call';
  if (type === 'call' && toCall === 0) type = 'check';
  if (type === 'check' && toCall > 0) type = 'fold';

  if (t.street > 0 && toCall > 0) {
    p.faced++;
    if (type === 'fold') p.gaveUp++;
    if (hero) {
      t.read.faced++;
      if (type === 'fold') t.read.gaveUp++;
    }
  }

  const potBefore = Math.max(1, t.pot), raisesBefore = t.raises;
  let paid = 0;
  if (type === 'fold') {
    p.folded = true;
    p.last = { type, verb: 'Fold', amount: 0 };
    pushLog(t, `${p.name} folds.`);
  } else if (type === 'check') {
    p.last = { type, verb: 'Check', amount: 0 };
    pushLog(t, `${p.name} checks.`);
  } else if (type === 'call') {
    paid = post(t, p, toCall);
    p.last = { type: p.allIn ? 'allin' : 'call', verb: p.allIn ? allInWord(p) : 'Call', amount: p.allIn ? p.bet : paid };
    if (t.street === 0) markVpip(t, p);
    else { p.callActs++; if (hero) t.read.callActs++; }
    pushLog(t, `${p.name} calls ${paid}${p.allIn ? ' (all-in)' : ''}.`);
  } else {
    const opening = t.currentBet === 0;
    paid = post(t, p, clamp(Math.round(to) || minTo, minTo, maxTo) - p.bet);
    const size = p.bet - t.currentBet;
    if (size >= t.minRaise) t.minRaise = size;
    t.currentBet = p.bet;
    t.lastAgg = seat;
    if (t.street === 0) {
      t.raises++;
      t.preflopAgg = seat;
      markVpip(t, p);
      if (!p.didPfr) { p.pfr++; if (hero) t.read.pfr++; }
      p.didPfr = true;
    } else {
      p.aggActs++;
      if (hero) {
        t.read.aggActs++;
        if (t.street >= 2) t.lateAgg = true;
        if (paid >= potBefore * 0.65) t.read.bigBets++;
      }
    }
    p.last = { type: p.allIn ? 'allin' : 'raise', verb: p.allIn ? allInWord(p) : opening ? 'Bet' : 'Raise', amount: p.bet };
    pushLog(t, `${p.name} ${opening ? 'bets' : 'raises to'} ${p.bet}${p.allIn ? ' (all-in)' : ''}.`);
  }

  remember(t, p, type, paid / potBefore, raisesBefore);
  p.actedTo = t.currentBet;
  const was = t.runout;
  advance(t, t.order.indexOf(seat) + 1);
  return { seat, type, paid, allIn: p.last.type === 'allin', runout: t.runout && !was };
}

/** What everyone saw this fighter do, in the shorthand the bots reason with. */
function remember(t, p, type, size, raisesBefore) {
  if (t.street === 0) {
    if (type === 'call') p.line += raisesBefore ? 'cC' : 'c';
    if (type === 'raise') {
      p.line += ['r', '3'][raisesBefore] || '4';
      if (p.allIn) {
        p.line += 'J';
        p.shoves++;
        if (p.isHero) t.read.shoves++;
      }
    }
  } else if (type === 'raise') p.heat += 0.55 + Math.min(0.75, size * 0.6);
  else if (type === 'call') p.heat += 0.25;
  else if (type === 'check') p.heat *= 0.5;
}

function markVpip(t, p) {
  if (!p.didVpip) { p.vpip++; if (p.isHero) t.read.vpip++; }
  p.didVpip = true;
}

/** Deal the next street. Returns the index of the first new card. */
export function dealStreet(t) {
  if (t.phase !== 'deal') throw new Error('not ready to deal');
  t.street++;
  t.currentBet = 0;
  t.minRaise = t.bb;
  t.lastAgg = -1;
  for (const p of t.players) {
    p.bet = 0;
    p.actedTo = null;
    if (!p.allIn) p.last = null;
  }
  const first = t.community.length;
  for (let k = t.street === 1 ? 3 : 1; k > 0; k--) t.community.push(t.deck.pop());
  t.boardCat = Math.floor(score(t.community) / 759375); // what the board makes by itself
  advance(t, 1);
  return first;
}

/** Pay the pot, land the damage, and see whether that ends the round or the fight. */
export function settle(t, { random = Math.random } = {}) {
  if (t.phase !== 'showdown') throw new Error('not at showdown');
  tookOf(t);
  for (const p of t.players) { p.stack += p.aside || 0; p.aside = 0; }
  const live = inHand(t), pot = t.pot, uncontested = live.length === 1;
  const before = t.players.map(p => p.stack + p.totalBet);
  let winner = -1, winIds = [], label = '', shot = 0;

  if (uncontested) {
    const w = live[0];
    winner = w.id;
    w.stack += pot;
    const l = t.players[1 - w.id];
    shot = ropes(t, l.id);
    l.stack -= shot;
    w.stack += shot;
    if (t.street === 0) (t.ran ||= [0, 0])[l.id]++;
    l.backing = t.street === 0 ? (l.backing || 0) + 1 : 0;
    w.backing = 0;
    w.confidence = Math.min(100, w.confidence + 6);
    w.tilt = Math.max(0, w.tilt - 5);
    if (!w.isHero && random() < 0.16) t.revealed = [w.id]; // now and then they show you what they had
  } else {
    const evals = t.players.map(p => bestHand([...p.hole, ...t.community]));
    for (const p of t.players) { p.showdowns++; p.backing = 0; }
    const d = evals[0].score - evals[1].score;
    winner = d > 0 ? 0 : d < 0 ? 1 : -1;
    // Both have the same in the pot, so a tie splits evenly.
    if (winner < 0) for (const p of t.players) p.stack += p.totalBet;
    else t.players[winner].stack += pot;
    ({ ids: winIds, label } = evals[Math.max(0, winner)]);
    t.revealed = [0, 1];
    if (winner >= 0) {
      const w = t.players[winner], l = t.players[1 - winner];
      if (l.isHero && evals[l.id].cat === 0 && t.lateAgg) t.read.bluffsCaught++;
      w.confidence = Math.min(100, w.confidence + 10);
      w.tilt = Math.max(0, w.tilt - 10);
      const big = l.totalBet >= t.bb * 12;
      l.confidence = Math.max(10, l.confidence - (big ? 14 : 6));
      l.tilt = Math.min(100, l.tilt + Math.round((big ? 24 : 5) * (l.trait?.tiltSens ?? 0)));
      if (big) l.grudge = winner;
    }
  }

  const net = t.players[0].stack - before[0];
  const damage = Math.abs(net), hurt = net < 0 ? 0 : net > 0 ? 1 : -1;
  for (const p of t.players) p.stack = Math.min(p.stack, before[p.id]); // hurting him doesn't heal you
  if (hurt >= 0) t.took[hurt] += damage;
  if (winner >= 0) t.players[winner].won++;
  if (hurt === 0 && damage >= t.bb * 12) t.steam = t.handNum; // everyone noticed that one hurt
  for (const p of t.players) {
    p.tilt = Math.max(0, p.tilt - 1.5); // it wears off
    p.foldRow = p.didVpip ? 0 : p.foldRow + 1;
  }

  const ko = t.players.findIndex(p => p.stack <= 0);
  const down = hurt >= 0 && damage >= KNOCKDOWN && ko < 0;
  if (down) { t.downs[hurt]++; t.knockdowns[hurt]++; }
  t.pot = 0;
  t.turn = -1;
  t.result = { uncontested, shot, winner, winIds, label, pot, net, damage, hurt, down, ko: ko >= 0, bell: false };
  if (winner < 0) pushLog(t, `Split pot: ${label}.`);
  else pushLog(t, `${t.players[winner].name} takes ${damage}${label ? `: ${label}` : ''}.`);
  if (shot) pushLog(t, `${t.players[hurt].name} is on the ropes: ${shot} of it for backing off again.`);
  if (down) pushLog(t, `${t.players[hurt].name} goes down!`);

  t.phase = 'idle';
  if (ko >= 0) {
    pushLog(t, `${t.players[ko].name} is knocked out.`);
    t.outcome = { winner: 1 - ko, method: 'KO', round: t.round, hand: t.hand, totals: totals(t) };
  } else if (t.hand >= t.hands) {
    t.result.bell = true;
    endRound(t);
  }
  return t.result;
}

/** Ten points to whoever took more health; the other gets nine, less one per knockdown. */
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
  const [lo, hi] = restFor(t.rounds), care = t.style === 'box' ? 0 : careFor(t.rounds, t.power, t.amateur);
  const [free, cost] = BACKED;
  t.lost = [0, 0]; // health backing off really cost each of them here
  t.rest = t.players.map((p, i) => {
    const got = lo + Math.floor(random() * (hi - lo + 1)) + p.corner + patch(p.stack) + care;
    const heals = n => Math.max(0, Math.min(p.startStack - p.stack, n)); // never better than at the first bell
    const rest = heals(got - Math.max(0, (t.ran?.[i] || 0) - free) * cost);
    t.lost[i] = heals(got) - rest;
    return rest;
  });
  t.players.forEach((p, i) => {
    p.stack += t.rest[i];
    p.tilt = Math.max(0, p.tilt - 12);
  });
  t.round++;
  [t.sb, t.bb] = blindsFor(t.power, t.round, t.rounds, t.amateur);
  t.hand = 0;
  t.downs = [0, 0];
  t.took = [0, 0];
  t.ran = [0, 0];
  t.phase = 'idle';
  t.result = null;
  return t.rest;
}

/** The player's towel comes in. */
export function retire(t) {
  t.outcome = { winner: 1, method: 'Retired', round: t.round, hand: t.hand, totals: totals(t) };
}

/* ------------------------------------------------------------ fight sense */

/**
 * What the scorecard asks of a fighter right now.
 *   protect 0–1: the round (or fight) is won if nothing silly happens
 *   chase   0–1: points are slipping away and something has to land
 */
export function fightSense(t, seat) {
  const left = t.hands - t.hand + 1;
  const net = roundNet(t, seat);
  const blinds = left * (t.sb + t.bb) / 2; // what folding every hand to the bell would cost
  const pts = totals(t), lead = pts[seat] - pts[1 - seat], roundsLeft = t.rounds - t.round;
  const late = t.round / t.rounds;
  let protect = 0, chase = 0;
  if (net > blinds) protect = clamp((net - blinds) / (t.bb * 5), 0.25, 1) * clamp(1.2 - left / t.hands, 0.2, 1) * 0.8;
  else if (net < 0 && left <= 4) chase = clamp(1.1 - -net / (t.bb * 22), 0, 1) * (1 - left / 6) * 0.7;
  if (roundsLeft === 0) {
    // Last round: work out what result this round has to bring.
    if (lead >= 2) { protect = Math.max(protect, 0.8); chase = 0; }
    else if (lead <= -2) { protect = 0; chase = clamp(1.15 - left / (t.hands * 1.6), 0.4, 1); } // only a knockout will do
  } else if (lead < -roundsLeft - 1) { protect *= 0.2; chase = Math.max(chase, 0.35 + late * 0.35); }
  else if (lead > roundsLeft + 1) protect = Math.max(protect, 0.5);
  return { protect, chase };
}
