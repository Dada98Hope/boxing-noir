// What a boxing fight looks like and says. ring.js runs it; everything here only turns
// the state into words and pictures.
import { ANSWER, CRAFT, GUIDE, MOVES, MOVE_NAMES, habitText, planText } from '../data/ringcraft.js';
import { planB } from '../engine/boxbot.js';
import { ANNOUNCER, CALL, CORNER, COUNT, HALL, OTHER_STOOL, QUIET, RINGSIDE, ROUND_CARD, SHOUTS, STOOL, TELLS, WHY } from '../data/ringtalk.js';
import { roundNet, totals } from '../engine/bout.js';
import { CLINCHES, COST, allowed } from '../engine/box.js';
import { app } from '../app.js';
import { esc } from './dom.js';

export const pic = d => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const GLOVE = '<path d="M14 17h16a8 8 0 018 8v1a8 8 0 01-8 8H14z" fill="currentColor" fill-opacity=".25"/><path d="M7 18h7v15H7zM19 17c0-5 9-5 10 0"/>';
export const MOVE_PIC = {
  jab: pic(`${GLOVE}<path d="M43 19v13"/>`),
  power: pic(`<g transform="rotate(-24 24 26) translate(-3 2)">${GLOVE}</g><path d="M39 5l1 6M45 12l-6 3M32 4l3 6"/>`),
  body: pic('<path d="M27 5c7 1 13 4 14 10v28H26c3-8 2-16 1-22" /><path d="M4 26h7v11H4zM11 25h9a6 6 0 016 6 6 6 0 01-6 6h-9z" fill="currentColor" fill-opacity=".25"/><path d="M33 27l3 3-3 3"/>'),
  block: pic('<path d="M9 21c0-14 13-14 13 0v11H9zM26 21c0-14 13-14 13 0v11H26z" fill="currentColor" fill-opacity=".25"/><path d="M10 38h11M27 38h11"/>'),
  slip: pic('<circle cx="17" cy="21" r="8" fill="currentColor" fill-opacity=".25"/><path d="M8 42c0-8 4-11 9-11s8 3 9 9M27 8c8 1 13 7 13 15M35 19l5 5 4-6"/>'),
  clinch: pic('<circle cx="16" cy="13" r="6" fill="currentColor" fill-opacity=".25"/><circle cx="32" cy="13" r="6" fill="currentColor" fill-opacity=".25"/><path d="M8 42V29c0-5 8-7 12-3l12 9M40 42V29c0-5-8-7-12-3l-12 9"/>')
};

/* ------------------------------------------------------------------- lines */

/** Every list is a bag: each line comes up once before any comes back, and never twice running. */
const bags = new Map();
export function line(list) {
  let bag = bags.get(list);
  if (!bag?.left.length) {
    const left = list.map((x, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    if (left.length > 1 && left.at(-1) === bag?.last) left.unshift(left.pop());
    bags.set(list, bag = { left, last: -1 });
  }
  bag.last = bag.left.pop();
  return list[bag.last];
}
export const fill = (s, words) => s.replace(/\{(\w+)\}/g, (_, k) => esc(words[k] ?? ''));
const chance = p => Math.random() < p;
const HURT = 28, TIRED = 38;

/** The two moves, face to face. Yours shows once it's thrown. */
export function clash(t, foe) {
  const r = t.result, tile = (seat, m) => {
    const good = r && r.damage[1 - seat] > r.damage[seat], bad = r && r.damage[seat] > r.damage[1 - seat];
    return `<div class="move ${seat ? 'his' : 'mine'} ${m ? 'shown' : ''} ${good ? 'good' : bad ? 'bad' : ''}"><span>${seat ? esc(foe.last) : 'You'}</span>${m ? MOVE_PIC[m] : '<b class="unknown">?</b>'}<b>${m ? MOVE_NAMES[m] : '···'}</b></div>`;
  };
  return `<div class="clash">${tile(0, r?.moves[0])}${tile(1, r?.moves[1])}</div>`;
}

/** The state worth talking about, if there is one: who is hurt, who is tired. */
function state(t) {
  const [me, him] = t.players;
  const now = [him.stack <= HURT && 'foeHurt', me.stack <= HURT && 'meHurt', him.gas < TIRED && 'foeTired', me.gas < TIRED && 'meTired'].filter(Boolean);
  return now[Math.floor(Math.random() * now.length)];
}

/** What you can see of him before you choose. Gold means he's giving something away. */
export function tellHtml(t, foe) {
  const words = { foe: foe.last }, call = s => `<small class="shout">“${s}”</small>`;
  if (t.tell) return `<span class="tell">${fill(line(TELLS[t.tell.move]), words)}…</span>${app.cfg.hints ? call(line(SHOUTS[t.tell.move])) : ''}`;
  const now = state(t), net = roundNet(t, 0);
  const seen = t.hand === 1 && chance(0.8) ? 'open' : t.hand === t.hands ? 'close' : now && chance(0.5) ? now : 'any';
  const said = t.handNum === 1 ? null : now && chance(0.65) ? now : net >= 8 ? 'up' : net <= -8 ? 'down' : 'any';
  return `${fill(line(QUIET[seen]), words)}${!said ? `<small>${CORNER.start[0]}</small>` : app.cfg.hints && chance(0.75) ? call(line(CORNER[said])) : ''}`;
}

/** The whole game on one page. */
export const guideHtml = () => `<div class="guide">${MOVES.map(m => {
  const { why, beats, loses } = GUIDE[m], list = x => x.map(k => MOVE_NAMES[k]).join(', ');
  return `<div>${MOVE_PIC[m]}<div><b>${MOVE_NAMES[m]}</b><p>${why}</p><p>${beats.length ? `<span class="up">Beats ${list(beats)}</span> · ` : ''}<span class="down">Loses to ${list(loses)}</span></p></div></div>`;
}).join('')}</div>`;

/** Which list fits what happened. */
function outcome(r) {
  const [me, him] = r.moves, [took, did] = r.damage, name = { jab: 'Jab', power: 'Power', body: 'Body' };
  if (did && took) {
    for (const [who, a, b] of [['you', me, him], ['he', him, me]]) {
      if (a === 'block' && b === 'jab') return `${who}BlockJab`;
      if (a === 'slip' && b === 'body') return `${who}SlipBody`;
    }
    return did > took ? 'tradeWon' : did < took ? 'tradeLost' : 'tradeEven';
  }
  if (!did && !took) return me === 'clinch' || him === 'clinch' ? 'hold' : name[me] ? 'youWhiff' : name[him] ? 'heWhiff' : 'wait';
  const [who, a, b, how] = did ? ['you', me, him, r.how[1]] : ['he', him, me, r.how[0]];
  if (a === 'slip') return `${who}Counter`;
  if (how === 'partly') return who + (b === 'block' ? 'Blocked' : b === 'clinch' ? 'Held' : 'Grazed');
  return who + (how === 'flush' ? 'Flush' : name[a]);
}

/** One line for what just happened, and a smaller one under it. */
export function describe(t, foe) {
  const r = t.result, [me, him] = r.moves, [took, did] = r.damage, key = outcome(r), words = { foe: foe.last, n: did, p: took };
  const why = app.cfg.hints && WHY[[me, him].sort().join(' ')], trade = did && took;
  const small = r.feint ? RINGSIDE.feint
    : trade && r.how[1] === 'flush' ? RINGSIDE.yoursFlush : trade && r.how[0] === 'flush' ? RINGSIDE.hisFlush
    : Math.max(did, took) >= 18 && chance(0.6) ? RINGSIDE.big
    : why && (t.handNum <= 12 || chance(0.5)) ? why
    : me === 'body' && r.how[1] === 'clean' && did ? RINGSIDE.windHim : him === 'body' && r.how[0] === 'clean' && took ? RINGSIDE.windYou
    : !did && !took ? RINGSIDE.dull : did > took ? RINGSIDE.goodYou : took > did ? RINGSIDE.goodHim : null;
  return `${fill(line(CALL[key]), words)}${small ? `<small>${fill(line(small), words)}</small>` : ''}`;
}

/** What to read while the referee counts to `n`, and once he's up. */
export const countText = (seat, n, foe) => fill(COUNT[seat ? 'him' : 'you'][Math.min(9, n - 1)], { foe: foe.last });
export const upText = seat => line(COUNT[seat ? 'himUp' : 'youUp']);

/** The line under the round number. */
export function roundLine(t) {
  const [a, b] = totals(t), late = t.round > 2 && t.round > t.rounds / 2;
  return line(ROUND_CARD[t.round === 1 ? 'first' : t.round === t.rounds ? 'last' : late && chance(0.6) ? (a - b >= 2 ? 'ahead' : b - a >= 2 ? 'behind' : 'close') : 'any']);
}

/** The announcer, and what it feels like to stand there. */
export function introHtml(t, fight, me, foe, side) {
  const words = { rounds: t.rounds, where: fight.venue.split(',')[0], me: me.last, foe: foe.last, mine: side(0), his: side(1) };
  const list = fight.titles.length ? ANNOUNCER.title : t.amateur && chance(0.6) ? ANNOUNCER.amateur : ANNOUNCER.any;
  return `<p class="announcer">${fill(line(list), words)}</p><p class="hint" style="text-align:center">${line(HALL)}</p>`;
}

/** Six buttons, always in the same places. While punches fly they only move things along. */
export function dockHtml(t, ready) {
  const can = allowed(t, 0), left = CLINCHES - t.players[0].held;
  return `<div class="moves">${MOVES.map(m => {
    const c = COST[m], cost = `<small class="${c < 0 ? 'gain' : ''} tabular">${c < 0 ? `+${-c}` : `−${c}`}${m === 'clinch' ? ` · ${left}×` : ''}</small>`;
    return ready ? `<button class="btn" data-do="move" data-v="${m}" ${can.includes(m) ? '' : 'disabled'}>${MOVE_PIC[m]}<span>${MOVE_NAMES[m]}${cost}</span></button>`
      : `<button class="btn idle" data-do="skip" tabindex="-1" aria-label="Continue">${MOVE_PIC[m]}<span>${MOVE_NAMES[m]}${cost}</span></button>`;
  }).join('')}</div>`;
}

const most = did => Object.entries(did).sort((a, b) => b[1] - a[1])[0];
const sum = did => Object.values(did).reduce((s, x) => s + x, 0);

const MOVE_WORDS = { jab: 'jab', power: 'big punches', body: 'body shots', block: 'guard', slip: 'slips', clinch: 'holding' };

/** The minute on the stool: how the round went, how you stand, and what a good trainer would have noticed. */
/** @param {[string, string][]} [seen] tips to use instead of what gives away a man who picks moves */
export function boxAdvice(t, seen = null) {
  const [a, b] = totals(t), [me, him] = t.players, left = t.rounds - t.round + 1, net = t.nets.at(-1) || 0, lead = a - b;
  const { downs = [0, 0], punches = [[0, 0], [0, 0]] } = t.lastRound || {}, [landed, thrown] = punches[0];
  const how = line(downs[0] ? STOOL.youDown : downs[1] ? STOOL.himDown : net >= 20 ? STOOL.wonBig : net > 0 ? STOOL.won : net === 0 ? STOOL.even : net > -20 ? STOOL.lost : STOOL.lostBig);
  const stand = left === 1 ? (lead <= -2 ? STOOL.chase : lead >= 2 ? STOOL.protect : STOOL.decider) : t.cards.length > 1 ? (lead > 0 ? STOOL.leading : lead < 0 ? STOOL.trailing : STOOL.level) : null;
  const shape = him.stack <= 32 ? STOOL.himHurt : me.stack <= 32 ? STOOL.meHurt : me.gas < 48 ? STOOL.meTired : him.gas < 42 ? STOOL.himTired : null;

  // What he gives away, best first.
  const tips = seen || [], { habit } = CRAFT[him.trait.id], [m, n] = most(him.did) || [], total = sum(him.did), mine = most(me.did);
  if (!seen) {
  if (him.habit[0] >= 3 && him.habit[1] / him.habit[0] >= 0.45) tips.push(['habit', `${line(STOOL.habit)} ${habitText(habit)} ${ANSWER[habit[1]]}.`]);
  if (total >= 6 && n / total >= 0.36) tips.push([`most ${m}`, `It’s mostly ${{ jab: 'jabs', power: 'big swings', body: 'body shots', block: 'blocking', slip: 'slipping', clinch: 'holding' }[m]} from him. ${ANSWER[m]}.`]);
  if (planB(t, 1)) tips.push(['plan', `Watch it now. ${planText(CRAFT[him.trait.id])}`]);
  if (him.tells >= 4 && him.feints / him.tells >= 0.4) tips.push(['feints', line(STOOL.feints)]);
  else if (him.tells >= 4 && him.feints / him.tells <= 0.15) tips.push(['honest', line(STOOL.honest)]);
  }
  const [key, tip] = tips.find(x => x[0] !== t.tipped) || []; // not the same advice two rounds running
  t.tipped = key;

  const same = !seen && mine && sum(me.did) >= 6 && mine[1] / sum(me.did) >= 0.45;
  const you = same ? fill(line(STOOL.same), { move: MOVE_WORDS[mine[0]] }) : thrown >= 3 && landed / thrown < 0.4 ? line(STOOL.misses) : thrown >= 3 && landed / thrown > 0.85 && chance(0.6) ? line(STOOL.sharp) : (me.did.body || 0) >= 4 && him.gas < 60 && chance(0.5) ? line(STOOL.body) : null;
  const out = [how, stand && (left === 1 || chance(0.6)) && line(stand), shape && line(shape), tip, you].filter(Boolean);
  if (out.length < 3) out.push(line(STOOL.steady));
  return out.slice(0, 4).join(' ');
}

/** What you see across the ring, and the punches of the round. */
export function acrossHtml(t, foe) {
  const p = t.players[1], list = OTHER_STOOL[p.stack <= 40 ? 'hurt' : p.gas < 55 ? 'tired' : p.tilt >= 40 ? 'angry' : p.stack >= 80 && p.gas >= 80 ? 'fresh' : 'calm'];
  const [mine, his] = t.lastRound?.punches || [];
  return `<p class="hint">${fill(line(list), { foe: foe.last })}${mine ? ` Punches landed: you ${mine[0]} of ${mine[1]}, he ${his[0]} of ${his[1]}.` : ''}</p>`;
}

export function foeFacts(t) {
  const p = t.players[1], n = sum(p.did), pc = m => (n ? `${Math.round((p.did[m] || 0) / n * 100)}%` : '–');
  return `<p class="hint">What he has thrown so far${p.tells ? `. You’ve read him ${p.tells === 1 ? 'once' : `${p.tells} times`}, and ${p.feints ? (p.feints === 1 ? 'one was a feint' : `${p.feints} were feints`) : 'none was a feint'}` : ''}.</p><div class="facts">${MOVES.map(m => `<div><b class="tabular">${pc(m)}</b><span>${MOVE_NAMES[m]}</span></div>`).join('')}</div>`;
}
