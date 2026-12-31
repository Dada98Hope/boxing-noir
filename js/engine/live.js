// The live fight. It runs in real time: step() moves it on by a few milliseconds and says what happened.
// Rounds, scorecards, corners and results are the same as in the other fights (bout.js). Plain JSON throughout:
//
//   'idle'   -> startLive(t)
//   'live'   -> press(t, ...) for you, step(t, dt) for the clock; the opponent runs himself
//   'down'   -> someone is on the canvas; rise(t, up) after the count
//   'corner' -> liveCorner(t)
//
// He always shows what he throws. Get out of its way and he is open for a moment: that is when you hit him.
// The rest of the time watch his gloves, and hit him where they aren't.
import { CRAFT } from '../data/ringcraft.js';
import { HIS, YOURS, escapes } from '../data/signs.js';
import { createBout, endRound, pushLog, totals } from './bout.js';
import { FULL_GAS, boxCorner, frailty, punchOf, riseChance } from './box.js';
import { planB, habitPull } from './boxbot.js';
import { breathFor } from './cardfight.js';
import { bookOf, lerp, paceOf } from './livebook.js';

export const ROUND = 36;            // seconds
/** How much longer or shorter you see his punches coming, and how much they hurt. */
export const SKILLS = { easy: { time: 1.32, hurt: 0.8 }, normal: { time: 1, hurt: 1 }, hard: { time: 0.84, hurt: 1.12 } };
/** How long a slip or duck keeps you out of the way, and how early in it counts as perfect. */
const SAFE = [0.03, 0.34], PERFECT = 0.17;
const DODGE = { slip: 0.44, duck: 0.48 };
const YOUR_FORCE = 0.38, HIS_FORCE = 1.25;
/** Arms without breath: unlike in the other fights there is almost nothing left behind a tired punch. */
const zip = gas => 0.25 + 0.75 * Math.min(1, gas / 40);
const STALE = 0.24;                // a button pressed this long ago no longer counts

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** How easily someone goes down. Measured so that knockouts come about as often as in real boxing (STOPPED in bout.js). */
export const chinFor = (power, amateur, rounds = 8) =>
  (amateur ? 0.55 : { light: 0.95, middle: 1.25, heavy: 1.75 }[power] * (rounds <= 4 ? 0.9 : rounds <= 6 ? 0.85 : rounds <= 8 ? 1.1 : rounds <= 10 ? 1.9 : 2.5));

/** @param {object} o as for createBout, with `level` (0 to 1, how good he is), `quick` (0 to 1, your sharpness) and `skill` */
export function createLive(o, random = Math.random) {
  const t = createBout({ ...o, hands: 1 });
  Object.assign(t, { style: 'live', force: 1, chin: chinFor(t.power, t.amateur, t.rounds), scouted: o.scouted || 0, level: o.level || 0, quick: o.quick ?? 0.5, skill: o.skill || 'normal', clock: ROUND, seed: o.fighters[1].ref || o.fighters[1].name, fall: null });
  t.players.forEach((p, i) => Object.assign(p, { gas: FULL_GAS, punch: punchOf(p.trait), wind: o.fighters[i].wind ?? 3, did: {}, thrown: 0, landed: 0, act: null, guard: false, next: null, burst: 0, same: [null, 0], perfect: 0, dodged: 0, faced: 0 }));
  setBook(t);
  settle(t, random);
  return t;
}

/** His habits are never saved with the fight: they follow from who he is. */
const books = new WeakMap();
export function setBook(t) {
  const { trait } = t.players[1], late = paceOf(trait, t.level, t.seed).late && t.round > t.rounds / 2;
  const kept = { late, pace: paceOf(trait, t.level, t.seed), book: bookOf(trait, t.level, t.seed, late) };
  books.set(t, kept);
  return kept;
}
export function habitsOf(t) {
  const kept = books.get(t);
  return kept && kept.late === (kept.pace.late && t.round > t.rounds / 2) ? kept : setBook(t);
}

function settle(t, random) {
  const [me, him] = t.players;
  Object.assign(me, { act: null, next: null, guard: false, burst: 0, same: [null, 0] });
  Object.assign(him, { act: null, cover: 'head', turn: null, swap: 1.5 + random() * 2, wait: 0.9 + random() * 0.8, taken: 0, burst: 0, sinceHurt: 99, sinceLanded: 99, last: null });
}

export function startLive(t, random = Math.random) {
  if (t.phase !== 'idle' || t.outcome) throw new Error('round already running');
  t.hand = 1;
  t.handNum += 6; // as much to learn from as a round of the other fight
  t.clock = ROUND;
  t.result = null;
  settle(t, random);
  t.phase = 'live';
  pushLog(t, `— Round ${t.round} —`);
}

/* ------------------------------------------------------------------- you */

/** A button or a swipe: { k: 'slip', d: -1 | 1 }, { k: 'duck' } or { k: a punch, body }. It is remembered for a moment. */
export function press(t, input) { if (t.phase === 'live') t.players[0].next = { ...input, age: 0 }; }
export function guard(t, on) { t.players[0].guard = !!on; }
export const isGuarding = p => p.guard && !p.act;

const isPunch = a => !!a && a.k in YOURS;
const canStart = (a, next) => !a || (a.k !== 'stun' && ((isPunch(a) && a.done && !isPunch(next)) || (!isPunch(a) && a.free)));

function you(t, dt, random, out) {
  const p = t.players[0], a = p.act;
  if (p.next && (p.next.age += dt) > STALE) p.next = null;
  if (a) {
    a.t += dt;
    if (isPunch(a) && !a.done && a.t >= a.hit) { a.done = true; landOnHim(t, a, random, out); }
    if (p.act === a && a.t >= a.end) p.act = null;
  }
  if (t.phase !== 'live' || !p.next || !canStart(p.act, p.next)) return;
  const { k, d, body } = p.next;
  p.next = null;
  if (isPunch({ k })) {
    const y = YOURS[k], slow = p.gas < 25 ? 1.35 : 1, swift = 1.12 - t.quick * 0.24;
    p.act = { k, body: !!body, t: 0, hit: y.hit * slow, end: (y.hit + y.back * swift) * slow };
    p.gas = Math.max(0, p.gas - y.gas * (t.players[1].act?.k === 'open' ? 0.5 : 1)); // no hurry, no waste
    p.same = p.same[0] === k ? [k, p.same[1] + 1] : [k, 1];
    p.did[k] = (p.did[k] || 0) + 1;
    p.thrown++;
    out.push({ e: 'throw', seat: 0, k, body: !!body });
  } else {
    p.act = { k, d: d || 0, t: 0, end: DODGE[k] };
    p.gas = Math.max(0, p.gas - 0.8);
    out.push({ e: 'dodge', seat: 0, k, d });
  }
}

/** Your punch arrives. How much of it depends on what he is doing. */
function landOnHim(t, a, random, out) {
  const [me, him] = t.players, y = YOURS[a.k], h = him.act, zone = a.body ? 'body' : 'head', { pace } = habitsOf(t);
  const stale = Math.max(0, me.same[1] - 2) * 0.13; // the same punch again and again
  let share, how;
  if (h?.k === 'away') return void out.push({ e: 'air', seat: 1 });
  if (h?.k === 'open') { share = 1.75; how = 'open'; }
  else if (h?.k === 'stun') { share = 1; how = 'clean'; }
  else if (h?.k === 'wind') { share = 1.15; how = 'clean'; }
  else {
    if (random() < pace.dodge + stale * 0.6 - (h ? 0.05 : 0)) {
      him.act = { k: 'lean', d: y.side, t: 0, end: 0.3 };
      out.push({ e: 'slipped', seat: 1, d: y.side });
      return answer(t, random);
    }
    const covered = him.cover === 'both' || him.cover === zone;
    if (covered || random() < stale) { share = 0.1; how = 'gloves'; } else { share = 0.55; how = 'clean'; }
  }
  const dmg = YOUR_FORCE * y.dmg * (a.body ? 0.82 : 1) * share * zip(me.gas) * frailty(him.gas) * (0.86 + random() * 0.28);
  if (how === 'gloves') {
    out.push({ e: 'block', seat: 1, body: a.body });
    hurt(t, 1, dmg, a, false, random, out);
    return t.phase === 'live' ? answer(t, random) : undefined;
  }
  me.landed++;
  if (a.body) him.gas = Math.max(0, him.gas - y.dmg * 1.05);
  him.sinceHurt = 0;
  out.push({ e: 'hit', seat: 1, k: a.k, body: a.body, side: y.side, how, hard: dmg });
  hurt(t, 1, dmg, a, true, random, out);
  if (t.phase !== 'live') return;
  if (h?.k === 'open') {
    if (++him.taken >= pace.hits) { him.act = null; him.cover = 'both'; him.swap = 0.7; him.wait = Math.max(0.35, him.wait); out.push({ e: 'covers', seat: 1 }); }
  } else if (h?.k === 'wind' && HIS[h.step.p].way !== 'straight' && h.t < h.end * 0.6 && random() > t.level * 0.45) {
    him.act = { k: 'stun', t: 0, end: 0.42 }; // beaten to the punch
    out.push({ e: 'stopped', seat: 1 });
  } else if (!h || h.k === 'lean') him.turn = { to: zone, in: pace.turn };
}

/** You hit gloves or air: a counterpuncher has been waiting for that. */
function answer(t, random) {
  const him = t.players[1], { pace, book } = habitsOf(t);
  if (['wind', 'open', 'stun'].includes(him.act?.k) || him.gas < 12 || random() >= pace.counter) return;
  const from = book[Math.floor(random() * book.length)];
  him.act = { k: 'ready', t: 0, end: him.act?.k === 'lean' ? 0.3 : 0.12, combo: { ...from, steps: from.steps.slice(0, 2) } };
}

/* ------------------------------------------------------------------- him */

const KINDS = ['jab', 'power', 'body'];
/** Whether the moment has come for what he can't help doing. */
function cue(t) {
  const him = t.players[1], when = CRAFT[him.trait.id].habit[0];
  if (when === 'open') return t.clock > ROUND - 9;
  if (when === 'late') return t.clock < 11;
  if (when === 'hurt') return him.sinceHurt < 2;
  if (when === 'landed') return him.sinceLanded < 2.5;
  return him.last === when;
}

function chooseCombo(t, random) {
  const him = t.players[1], { trait } = him, { book } = habitsOf(t), craft = CRAFT[trait.id];
  if (cue(t) && random() < habitPull(trait) + 0.2) {
    const does = craft.habit[1];
    if (KINDS.includes(does)) return book[0];
    if (does === 'clinch') return 'away';
    him.cover = 'both';
    him.swap = 1.1;
    if (does === 'block') { him.last = 'block'; return null; }
  }
  const turned = planB(t, 1) ? craft.shift : {}, lean = trait.lean || {}, hot = him.tilt >= 45 ? trait.onTilt : null;
  const like = book.map((c, i) => {
    let w = (craft.mix[KINDS.indexOf(c.kind)] + 6) * (turned[c.kind] ?? 1) * (lean[c.kind] ?? 1) * (i ? 1 : 1.5);
    if (hot === 'spew' && c.kind === 'power') w *= 2.5;
    return [c, w];
  });
  if (random() < habitsOf(t).pace.move * (turned.clinch ?? 1) * (hot === 'scared' ? 2 : 1) * 0.9) return 'away';
  let left = random() * like.reduce((s, [, w]) => s + w, 0);
  for (const [c, w] of like) if ((left -= w) <= 0) return c;
  return like[0][0];
}

/** How long you see this punch coming. Tired men telegraph more. */
export function teleOf(t, step, i) {
  const { pace } = habitsOf(t), him = t.players[1];
  return Math.max(0.25, HIS[step.p].tele * pace.tele * (i ? pace.link : 1) * SKILLS[t.skill].time * (him.gas < 30 ? 1.2 : 1) * (step.feint ? 0.55 : 1));
}
function windUp(t, combo, i, random) {
  const { pace } = habitsOf(t), real = combo.steps[i];
  let step = real, feint = false;
  // A feint: he starts one punch, takes it back and throws the other.
  if (!combo.lied && random() < pace.feint * 0.5) {
    combo = { ...combo, lied: true };
    step = { p: HIS[real.p].side > 0 ? 'cross' : 'lhook', body: real.body, feint: true };
    feint = true;
  }
  t.players[1].act = { k: 'wind', combo, i, step, feint, t: 0, end: teleOf(t, step, i) };
}

function him(t, dt, random, out) {
  const p = t.players[1], { pace } = habitsOf(t), a = p.act;
  p.sinceHurt += dt;
  p.sinceLanded += dt;
  if (p.turn && (p.turn.in -= dt) <= 0) { p.cover = p.turn.to; p.turn = null; p.swap = 1 + random() * 2; }
  if (a) {
    a.t += dt;
    if (a.t < a.end) return;
    if (a.k === 'sign' || a.k === 'ready') return windUp(t, a.combo, 0, random);
    if (a.k === 'wind') return a.feint ? windUp(t, a.combo, a.i, random) : throwAt(t, a, random, out);
    if (a.k === 'back' && a.combo.steps[a.i + 1] && p.gas > 5) return windUp(t, a.combo, a.i + 1, random);
    if (a.k === 'back') p.last = a.combo.kind;
    if (a.k === 'away') p.last = 'clinch';
    p.act = null;
    return;
  }
  if ((p.swap -= dt) <= 0) {
    p.cover = random() < pace.cover * 0.8 ? 'both' : p.cover === 'head' ? (random() < 0.6 ? 'body' : 'head') : 'head';
    p.swap = p.cover === 'both' ? 0.8 + random() * 0.8 : 1.1 + random() * 1.8;
  }
  if ((p.wait -= dt) > 0) return;
  const hot = p.tilt >= 45 ? p.trait.onTilt : null;
  p.wait = pace.wait * (1 + (random() - 0.5) * 2 * pace.uneven) * (p.gas < 30 ? 1.5 : 1) * (hot === 'spew' ? 0.65 : hot === 'scared' ? 1.4 : 1);
  const combo = chooseCombo(t, random);
  if (!combo) return;
  if (combo === 'away') { p.act = { k: 'away', t: 0, end: 1 + random() * 0.6 }; out.push({ e: 'away', seat: 1 }); return; }
  p.act = { k: 'sign', combo, t: 0, end: pace.sign * SKILLS[t.skill].time };
  out.push({ e: 'sign', seat: 1, combo });
}

/** Where you are when his punch arrives. */
function whereYouAre(p) {
  const a = p.act;
  if (!a || (a.k !== 'slip' && a.k !== 'duck') || a.t < SAFE[0] || a.t > a.end - (0.44 - SAFE[1])) return null;
  return a.k === 'duck' ? 'duck' : a.d < 0 ? 'left' : 'right';
}

function throwAt(t, a, random, out) {
  const [me, p] = t.players, { pace } = habitsOf(t), { step, combo, i } = a, x = HIS[step.p], at = whereYouAre(me), last = i === combo.steps.length - 1;
  p.gas = Math.max(0, p.gas - x.gas);
  p.thrown++;
  p.did[step.p] = (p.did[step.p] || 0) + 1;
  me.faced++;
  const back = { k: 'back', combo, i, step, t: 0, end: last ? 0.34 : 0.16 };
  if (at && escapes(step).includes(at)) {
    const perfect = me.act.t <= PERFECT;
    me.act.free = true; // straight into an answer
    me.dodged++;
    if (perfect) { me.perfect++; me.gas = Math.min(FULL_GAS, me.gas + 2.5); }
    out.push({ e: 'miss', seat: 0, step, at, perfect });
    if (last || (perfect && random() > t.level * 0.35)) {
      // Under a hook or outside a straight one he is wide open; just out of reach, a little less.
      p.act = { k: 'open', t: 0, end: pace.open * (perfect ? 1.25 : 1) * (last ? 1 : 0.8), step };
      p.taken = 0;
      p.last = combo.kind;
      p.wait = Math.max(p.wait, 0.5);
    } else p.act = back;
    return;
  }
  p.act = back;
  const into = at ? 1.25 : 1, blocked = isGuarding(me);
  const cover = !blocked ? 1 : x.way === 'upper' ? 0.45 : step.p === 'jab' ? 0.1 : step.body ? 0.34 : 0.24;
  const busy = isPunch(me.act) && !me.act.done ? 1.12 : 1;
  const dmg = HIS_FORCE * x.dmg * (step.body ? 0.82 : 1) * into * busy * cover * pace.power * p.punch * SKILLS[t.skill].hurt * zip(p.gas) * frailty(me.gas) * (0.86 + random() * 0.28);
  if (blocked) {
    me.gas = Math.max(0, me.gas - x.dmg * 0.22);
    out.push({ e: 'block', seat: 0, step });
    if (last) { p.act = { k: 'open', t: 0, end: pace.open * 0.42, step }; p.taken = pace.hits - 2; p.last = combo.kind; }
  } else {
    p.landed++;
    p.sinceLanded = 0;
    if (step.body) me.gas = Math.max(0, me.gas - x.dmg * 0.95);
    out.push({ e: 'hit', seat: 0, k: step.p, body: step.body, side: x.side, how: at ? 'into' : 'clean', hard: dmg });
    if (x.way !== 'straight' || dmg > 6) me.act = { k: 'stun', t: 0, end: 0.2 };
    me.next = null;
  }
  hurt(t, 0, dmg, step, !blocked, random, out);
}

/* ------------------------------------------------------------- what it does */

function hurt(t, seat, dmg, punch, clean, random, out) {
  const p = t.players[seat], o = t.players[1 - seat], was = p.stack;
  p.stack = Math.max(clean ? 0 : 1, p.stack - dmg); // nobody goes down from a punch on the gloves
  t.took[seat] += was - p.stack;
  if (!clean) return;
  p.burst += dmg * (punch.body ? 0.6 : 1);
  if (p.trait) p.tilt = Math.min(100, p.tilt + dmg * 1.6 * p.trait.tiltSens);
  if (o.trait) o.tilt = Math.max(0, o.tilt - 1);
  const gone = p.stack <= 0;
  // A big one, or a few in a hurry, can put anyone down.
  if (!gone && random() >= t.chin * (seat ? 1 : 0.6) * clamp((p.burst - 4) / 45, 0, 0.4) * clamp(1.35 - p.stack / 100, 0.2, 1)) return;
  t.downs[seat]++;
  t.knockdowns[seat]++;
  p.gas = Math.max(0, p.gas - 8);
  const over = t.downs[seat] >= 3;
  t.fall = { seat, gone, over, up: !over && random() < 1 - (1 - riseChance(t, p)) * (gone ? 1 : 0.45), body: !!punch.body };
  t.phase = 'down';
  for (const x of t.players) Object.assign(x, { act: null, next: null });
  pushLog(t, `${p.name} goes down!`);
  out.push({ e: 'down', seat, over });
}

/** After the count: back on his feet, or not. */
export function rise(t, up, random = Math.random) {
  if (t.phase !== 'down') throw new Error('nobody is down');
  const { seat, gone } = t.fall, p = t.players[seat];
  if (!up || t.fall.over) {
    p.stack = 0;
    whole(t);
    pushLog(t, `${p.name} is knocked out.`);
    t.phase = 'idle';
    t.outcome = { winner: 1 - seat, method: 'KO', round: t.round, hand: t.hand, totals: totals(t) };
  } else {
    if (gone) p.stack = Math.round(9 + random() * 8);
    settle(t, random);
    t.phase = 'live';
  }
  t.fall = null;
}

/** Taps it takes you to get up: more every time, and more with empty legs. */
export const tapsToRise = t => {
  const p = t.players[0];
  return Math.round((13 + (t.knockdowns[0] - 1) * 13 + (t.fall?.gone ? 5 : 0) - p.gas / 14) * { easy: 0.7, normal: 1, hard: 1.15 }[t.skill]);
};

/** Between rounds the numbers are whole again, like in every other fight. */
function whole(t) {
  t.took = t.took.map(Math.round);
  for (const p of t.players) { p.stack = Math.round(p.stack); p.gas = Math.round(p.gas); }
}

/** Move the fight on. Returns what happened: throws, hits, misses, signs, a knockdown, the bell. */
export function step(t, dt, random = Math.random) {
  const out = [];
  if (t.phase !== 'live') return out;
  t.clock = Math.max(0, t.clock - dt);
  you(t, dt, random, out);
  if (t.phase === 'live') him(t, dt, random, out);
  if (t.phase !== 'live') return out;
  t.players.forEach((p, i) => {
    const busy = i ? ['wind', 'back'].includes(p.act?.k) : isPunch(p.act);
    p.gas = Math.min(FULL_GAS, p.gas + dt * (busy ? 0 : p.act?.k === 'away' ? 6 : (i ? 1.7 : 2) + p.wind * 0.25) * (t.amateur ? 0.9 : 1));
    p.burst *= Math.exp(-dt / 1.1);
    p.tilt = Math.max(0, p.tilt - dt * 1.4);
  });
  if (t.clock <= 0) {
    whole(t);
    for (const p of t.players) Object.assign(p, { act: null, next: null });
    const net = t.took[1] - t.took[0];
    pushLog(t, `Damage: ${t.took[1]} done, ${t.took[0]} taken.`);
    t.phase = 'idle';
    endRound(t);
    out.push({ e: 'bell', net });
  }
  return out;
}

export function liveCorner(t, random = Math.random) {
  const rest = boxCorner(t, random, p => breathFor(p.wind ?? 3, t.round - 1, t.amateur) + 14);
  t.clock = ROUND;
  return rest;
}
export { lerp };
