// The other man's head in a boxing fight. He mixes what he likes to do with what he thinks
// you'll do next. The higher his ring IQ, the more he goes by the second, the better he hides
// his habit, and the more his feints are worth.
import { CRAFT, MOVES } from '../data/ringcraft.js';
import { totals, roundNet } from './bout.js';
import { COST, allowed, impact } from './box.js';

/** What an unknown opponent does, close to where two perfect boxers would end up. */
const COMMON = { jab: 28, power: 20, body: 17, block: 14, slip: 16, clinch: 5 };
const share = n => { const sum = MOVES.reduce((s, m) => s + (n[m] || 0), 0); return Object.fromEntries(MOVES.map(m => [m, (n[m] || 0) / (sum || 1)])); };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function draw(weights, random) {
  let left = random() * weights.reduce((s, [, w]) => s + w, 0);
  for (const [m, w] of weights) if ((left -= w) <= 0) return m;
  return weights.at(-1)[0];
}

/** Whether his habit's moment has come. */
export function cue(t, p) {
  const when = CRAFT[p.trait.id].habit[0], next = t.phase === 'idle' ? t.hand + 1 : t.hand;
  if (when === 'open') return next === 1;
  if (when === 'late') return next >= t.hands - 1;
  if (!p.prev) return false;
  return when === 'hurt' || when === 'landed' ? p.prev[when] : p.prev.move === when;
}
/** How often he gives in to it. */
export const habitPull = trait => 0.52 - trait.iq * 0.28;

/** What he expects from the other corner. */
export function forecast(t, seat) {
  const p = t.players[seat], o = t.players[1 - seat], { iq } = p.trait;
  const weight = Object.fromEntries(MOVES.map(m => [m, COMMON[m] * 0.12]));
  const seen = share(o.did), known = share(t.history || {}), n = Object.values(o.did).reduce((s, x) => s + x, 0);
  for (const m of MOVES) {
    weight[m] += seen[m] * Math.min(n, 24) * iq;
    if (o.isHero && t.history) weight[m] += known[m] * Math.min(12, (p.met || 0) / 5) * iq; // he has watched your tapes
  }
  // What you did last time in the same spot.
  const after = t.follow?.[1 - seat]?.[o.prev?.move];
  if (after) for (const m of MOVES) weight[m] += (after[m] || 0) * 3 * iq;
  if (o.gas < 25) { weight.power *= 0.5; weight.block *= 1.5; weight.clinch *= 1.6; }
  if (o.held >= 2) weight.clinch = 0;
  return share(weight);
}

/** Keep track of what each man does after what. Call after every exchange. */
export function remember(t, before) {
  t.follow ||= [{}, {}];
  t.players.forEach((p, i) => {
    const from = before[i];
    if (from) { const row = (t.follow[i][from] ||= {}); row[p.move] = (row[p.move] || 0) + 1; }
  });
}

/** What the cards and the clock ask for. */
export function need(t, seat) {
  const pts = totals(t), lead = pts[seat] - pts[1 - seat], left = t.rounds - t.round, net = roundNet(t, seat), last = t.hands - t.hand <= 2;
  if (!left && lead <= -2) return { chase: 1, protect: 0 };
  if (!left && lead >= 2) return { chase: 0, protect: 0.9 };
  if (lead < -left - 1) return { chase: 0.6, protect: 0 };
  if (last && net > 12) return { chase: 0, protect: 0.6 };
  if (last && net < 0) return { chase: 0.4, protect: 0 };
  return { chase: 0, protect: 0 };
}

/** Whether his second plan is on. */
export function planB(t, seat) {
  const p = t.players[seat], o = t.players[1 - seat], { from } = CRAFT[p.trait.id];
  if (!from) return false;
  const pts = totals(t), lead = pts[seat] - pts[1 - seat], part = t.round / t.rounds;
  return { early: part <= 0.34, deep: part > 0.66, ahead: lead > 0, behind: lead < 0, hurt: p.stack <= 45, foeHurt: o.stack <= 45, foeTired: o.gas < 45 }[from];
}

/** The odds he gives each move right now. */
export function weigh(t, seat) {
  const p = t.players[seat], o = t.players[1 - seat], { trait } = p, { iq } = trait, craft = CRAFT[trait.id];
  const his = forecast(t, seat), { chase, protect } = need(t, seat);
  const hurtNow = clamp(1.4 - p.stack / 70, 0, 1), finish = clamp(1.4 - o.stack / 70, 0, 1);
  const breath = clamp(1.3 - p.gas / 70, 0.1, 1.2) * (0.5 + iq * 0.5);
  const value = { };
  for (const m of allowed(t, seat)) {
    let v = 0;
    for (const x of MOVES) if (his[x]) {
      const both = seat ? [x, m] : [m, x], { hurt, gas } = impact(t, both);
      v += his[x] * (hurt[1 - seat] * (1 + finish * 0.3 + chase * 0.6) - hurt[seat] * (1 + hurtNow * 0.35 + protect * 0.5 - chase * 0.4) + (gas[1 - seat] - Math.max(0, COST[x])) * 0.25);
    }
    value[m] = v / t.force - COST[m] * 0.36 * breath;
  }
  const best = Math.max(...Object.values(value)), sharp = 0.05 + iq * iq * 0.4, own = 1 - iq * 0.45;
  const turned = planB(t, seat) ? craft.shift : {}, lean = trait.lean || {};
  const hot = p.tilt >= 45, w = Object.keys(value).map((m, i) => {
    let like = craft.mix[MOVES.indexOf(m)] * (turned[m] ?? 1) * (lean[m] ?? 1);
    if (hot && trait.onTilt === 'spew') like *= { power: 3, block: 0.3, clinch: 0.3 }[m] || 1;
    if (hot && trait.onTilt === 'call') like *= { jab: 1.8, body: 1.8, slip: 0.4, clinch: 0.3 }[m] || 1;
    if (hot && trait.onTilt === 'scared') like *= { block: 2.6, clinch: 2.6, power: 0.4 }[m] || 1;
    if (chase > 0.5) like *= { power: 2, block: 0.3, clinch: 0.1 }[m] || 1;
    if (p.gas < 40) like *= { power: 0.3, body: 0.6, block: 2.2, clinch: 2.2 }[m] || 1; // even a brawler knows when his arms are gone
    return [m, like ** own * Math.exp((value[m] - best) * sharp)];
  });
  return w;
}

/** His move, and what you get to see of it beforehand. */
export function plan(t, seat, random = Math.random) {
  const p = t.players[seat], { trait } = p, can = allowed(t, seat);
  const [, does] = CRAFT[trait.id].habit, due = cue(t, p) && (does !== 'power' || p.gas >= 30);
  let move = due && can.includes(does) && random() < habitPull(trait) ? does : draw(weigh(t, seat), random);
  if (due) { p.habit[0]++; if (move === does) p.habit[1]++; }
  // Film teaches you where to look. Clever fighters give less away.
  if (random() >= (0.2 + (t.scouted || 0) * 0.05) * (1.2 - trait.iq * 0.4)) return { move, tell: null };
  if (random() >= feints(trait)) return { move, tell: move };
  const lie = BAIT[move] && random() < 0.35 + trait.iq * 0.6 ? BAIT[move] : draw(MOVES.filter(m => m !== move && m !== 'clinch').map(m => [m, COMMON[m]]), random);
  return { move, tell: lie, feint: true };
}
/** A good feint draws the very answer his real move beats: he shows the right, you slip, and there's the jab. */
const BAIT = { jab: 'power', power: 'slip', body: 'jab', block: 'slip', slip: 'block' };
/** How often what you see is a lie. */
export const feints = trait => clamp(0.12 + trait.bluff * (0.4 + trait.iq * 0.6), 0.12, 0.5);
