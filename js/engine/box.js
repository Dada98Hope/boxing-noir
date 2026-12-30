// The fight: both pick a move in secret and they land at the same moment. Rounds, scorecards,
// corners and results are in bout.js. Everything is plain JSON and can be saved at any point:
//
//   'idle'   -> call startExchange(t, moves); fighters the computer plays have already made up their minds
//   'act'    -> waiting for the player; call exchange(t, moves)
//   'corner' -> the bell went; call boxCorner(t)
//
// Punches wear the other man down, and big ones tire whoever throws them. A tired fighter hits
// softer and gets hurt more. With no health left you go down, and may still beat the count.
import { MOVES } from '../data/ringcraft.js';
import { corner, createBout, endRound, pushLog, totals } from './bout.js';

export const EXCHANGES = 6;        // in a round
export const CLINCHES = 2;         // the referee allows this many a round
export const FULL_GAS = 100;
/** Stamina each move costs; blocking and holding give some back. */
export const COST = { jab: 5, power: 17, body: 10, block: -7, slip: 5, clinch: -14 };
const BASE = { jab: 6, power: 14, body: 7 };
export const BODY_DRAIN = 9;       // a clean body shot also takes this much stamina
/** How much of a punch gets through, by what the other man is doing. */
const THROUGH = {
  jab: { jab: 0.9, power: 1.05, body: 1.25, block: 0.2, slip: 1.35, clinch: 0.35 },
  power: { jab: 0.8, power: 1, body: 1, block: 0.35, slip: 0, clinch: 0.2 },
  body: { jab: 0.6, power: 0.9, body: 1, block: 1.45, slip: 0.4, clinch: 1.3 }
};
/** What a defender does back: [his move][the punch]. */
const COUNTER = { slip: { power: 13, body: 5 }, block: { jab: 3 } };

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** How hard everyone hits: heavier men more. Measured so that knockouts come as often as in real boxing (STOPPED in bout.js), at every length. */
export const forceFor = (power, amateur, rounds = 8) =>
  (amateur ? 1.22 : { light: 1.34, middle: 1.39, heavy: 1.46 }[power] + (rounds <= 4 ? 0.14 : rounds <= 6 ? 0.03 : 0));

/** Under half a tank your punches lose their snap, and the ones you take hurt more. */
export const snap = gas => 0.55 + 0.45 * Math.min(1, gas / 50);
export const frailty = gas => 1 + 0.35 * Math.max(0, 1 - gas / 40);

/** Brawlers who never learned to box get by on sheer strength. You hit like most men do. */
export const punchOf = trait => (trait ? 1 + Math.max(0, 0.6 - trait.iq) * (0.1 + trait.agg * 0.6) : 1);

export function createBoxing(o) {
  const t = createBout({ ...o, hands: o.hands || EXCHANGES });
  Object.assign(t, { style: 'box', force: forceFor(t.power, t.amateur, t.rounds), scouted: o.scouted || 0, tell: null, last: null });
  for (const p of t.players) Object.assign(p, { gas: FULL_GAS, punch: punchOf(p.trait), move: null, held: 0, did: {}, prev: null, felt: null, feints: 0, tells: 0, thrown: 0, landed: 0, habit: [0, 0] });
  return t;
}

export const allowed = (t, seat) => MOVES.filter(m => m !== 'clinch' || t.players[seat].held < CLINCHES);

/** Health and stamina this pair of moves costs each side on average, or for real if given `random`. */
export function impact(t, moves, random = null) {
  const hurt = [0, 0], gas = [0, 0], how = [null, null];
  for (const i of [0, 1]) {
    const j = 1 - i, mine = moves[i], his = moves[j];
    gas[i] += COST[mine];
    const base = BASE[mine] ? BASE[mine] * THROUGH[mine][his] : COUNTER[mine]?.[his] || 0;
    if (!base) continue;
    let d = base * t.force * (t.players[i].punch || 1) * snap(t.players[i].gas) * frailty(t.players[j].gas);
    if (random) {
      d *= 0.65 + random() * 0.7;
      if ((mine === 'power' || (mine === 'slip' && his === 'power')) && random() < 0.15) { d *= 1.5; how[j] = 'flush'; }
    } else if (mine === 'power' || mine === 'slip') d *= 1.075;
    hurt[j] = d;
    how[j] ||= !BASE[mine] ? 'counter' : THROUGH[mine][his] < 0.5 ? 'partly' : 'clean';
    if (mine === 'body') gas[j] += BODY_DRAIN * Math.min(1, THROUGH.body[his]);
  }
  return { hurt, gas, how };
}

/** Both step in. `plans` holds { move, tell, feint } for each seat the computer plays. */
export function startExchange(t, plans) {
  if (t.phase !== 'idle' || t.outcome) throw new Error('exchange already running');
  t.hand++;
  t.handNum++;
  t.result = null;
  t.players.forEach((p, i) => { p.move = plans[i]?.move || null; });
  t.tell = plans[1]?.tell ? { move: plans[1].tell, feint: !!plans[1].feint, n: t.handNum } : null;
  t.phase = 'act';
}

const NAMES = { jab: 'jabs', power: 'throws a power punch', body: 'goes to the body', block: 'blocks', slip: 'slips', clinch: 'holds' };

/** Chance to beat the count: worse every time you've been down, better with something left in the tank. */
export const riseChance = (t, p) => clamp(0.68 - 0.24 * t.knockdowns[p.id] + p.gas / 400, 0.05, 0.9);

/** Both moves land. `hero` is the player's; seats the computer plays already have theirs. */
export function exchange(t, hero, random = Math.random) {
  if (t.phase !== 'act') throw new Error('no move expected');
  const moves = t.players.map((p, i) => (i === 0 && hero) || p.move);
  moves.forEach((m, i) => { if (!allowed(t, i).includes(m)) throw new Error(`illegal move ${m}`); });
  const { hurt, gas, how } = impact(t, moves, random);
  const was = t.players.map(p => p.stack), dealt = hurt.map(d => (d ? Math.max(1, Math.round(d)) : 0));
  t.players.forEach((p, i) => {
    p.stack = Math.max(0, p.stack - dealt[i]);
    p.gas = clamp(Math.round(p.gas - gas[i]), 0, FULL_GAS);
    p.move = moves[i];
    p.did[moves[i]] = (p.did[moves[i]] || 0) + 1;
    if (moves[i] === 'clinch') p.held++;
    // Punches thrown and landed this round; one that mostly hit gloves doesn't count.
    if (BASE[moves[i]]) { p.thrown = (p.thrown || 0) + 1; if (dealt[1 - i] && how[1 - i] !== 'partly') p.landed = (p.landed || 0) + 1; }
  });

  // Only one goes down at a time: whoever took the worse of it.
  const empty = t.players.filter(p => p.stack === 0).sort((a, b) => dealt[b.id] - dealt[a.id]);
  if (empty[1]) empty[1].stack = 1;
  let down = empty[0]?.id ?? -1, ko = false;
  if (down < 0) {
    const worst = dealt[0] >= dealt[1] ? 0 : 1, p = t.players[worst];
    if (random() < clamp((dealt[worst] - 14) / 26, 0, 0.8) * clamp(1.25 - p.stack / 100, 0.15, 1)) down = worst; // caught cold
  }
  if (down >= 0) {
    const p = t.players[down], out = p.stack === 0;
    ko = (out && random() >= riseChance(t, p)) || t.downs[down] >= 2; // the third in a round is always the end
    t.downs[down]++;
    t.knockdowns[down]++;
    if (!ko && out) p.stack = Math.round(9 + random() * 8); // up on instinct
    p.gas = Math.max(0, p.gas - 8);
  }
  const damage = was.map((h, i) => dealt[i] && Math.min(h, dealt[i]));
  damage.forEach((d, i) => { t.took[i] += d; });

  mood(t, damage, down);
  const net = damage[1] - damage[0];
  t.players.forEach((p, i) => {
    const o = 1 - i;
    p.prev = { move: moves[i], hurt: damage[i] >= 10 * t.force, landed: damage[o] >= 5 * t.force && damage[i] < 5 * t.force };
  });
  t.result = { moves, damage, how, net, hurt: net > 0 ? 1 : net < 0 ? 0 : -1, down, ko, bell: false, feint: !!t.tell?.feint, tell: t.tell?.move || null };
  if (t.tell) { t.players[1].tells++; if (t.tell.feint) t.players[1].feints++; }
  t.tell = null;
  if (t.hand === 1) pushLog(t, `— Round ${t.round} —`);
  pushLog(t, `${t.players.map((p, i) => `${p.name} ${NAMES[moves[i]]}${damage[1 - i] ? ` (${damage[1 - i]})` : ''}`).join(', ')}.`);
  if (down >= 0) pushLog(t, `${t.players[down].name} goes down!`);
  return conclude(t, down, ko);
}

/** After the punches: a knockout, the bell, or on to the next. Shared with the card fight. */
export function conclude(t, down, ko) {
  t.phase = 'idle';
  if (ko) {
    pushLog(t, `${t.players[down].name} is knocked out.`);
    t.outcome = { winner: 1 - down, method: 'KO', round: t.round, hand: t.hand, totals: totals(t) };
  } else if (t.hand >= t.hands) {
    t.result.bell = true;
    endRound(t);
  }
  return t.result;
}

export function mood(t, damage, down) {
  t.players.forEach((p, i) => {
    const o = 1 - i, d = damage[i] / t.force;
    p.tilt = Math.max(0, p.tilt - 3);
    if (d >= 11) p.tilt = Math.min(100, p.tilt + Math.round(d * 1.4 * (p.trait?.tiltSens ?? 0)));
    p.confidence = clamp(p.confidence + (damage[o] - damage[i]) * 0.5 - (down === i ? 12 : 0), 10, 100);
  });
}

/** The minute between rounds: some health and your breath back. `breath(p)` says how much of it. */
export function boxCorner(t, random = Math.random, breath = p => 28 + p.corner * 2) {
  t.lastRound = { downs: [...t.downs], punches: t.players.map(p => [p.landed || 0, p.thrown || 0]) };
  for (const p of t.players) p.thrown = p.landed = 0;
  corner(t, random);
  t.breath = t.players.map(p => {
    const was = p.gas;
    p.gas = Math.min(FULL_GAS, p.gas + Math.round(breath(p) + random() * 8));
    p.held = 0;
    p.move = p.prev = null;
    return p.gas - was;
  });
  return t.rest;
}
