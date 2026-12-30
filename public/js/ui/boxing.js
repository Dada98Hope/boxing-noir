// What a boxing fight looks like and says. ring.js runs it; everything here only turns
// the state into words and pictures.
import { ANSWER, CRAFT, MOVES, MOVE_NAMES, TELLS, habitText } from '../data/ringcraft.js';
import { roundNet, totals } from '../engine/bout.js';
import { CLINCHES, COST, allowed } from '../engine/box.js';
import { esc } from './dom.js';

const pic = d => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const GLOVE = '<path d="M14 17h16a8 8 0 018 8v1a8 8 0 01-8 8H14z" fill="currentColor" fill-opacity=".25"/><path d="M7 18h7v15H7zM19 17c0-5 9-5 10 0"/>';
const MOVE_PIC = {
  jab: pic(`${GLOVE}<path d="M43 19v13"/>`),
  power: pic(`<g transform="rotate(-24 24 26) translate(-3 2)">${GLOVE}</g><path d="M39 5l1 6M45 12l-6 3M32 4l3 6"/>`),
  body: pic('<path d="M27 5c7 1 13 4 14 10v28H26c3-8 2-16 1-22" /><path d="M4 26h7v11H4zM11 25h9a6 6 0 016 6 6 6 0 01-6 6h-9z" fill="currentColor" fill-opacity=".25"/><path d="M33 27l3 3-3 3"/>'),
  block: pic('<path d="M9 21c0-14 13-14 13 0v11H9zM26 21c0-14 13-14 13 0v11H26z" fill="currentColor" fill-opacity=".25"/><path d="M10 38h11M27 38h11"/>'),
  slip: pic('<circle cx="17" cy="21" r="8" fill="currentColor" fill-opacity=".25"/><path d="M8 42c0-8 4-11 9-11s8 3 9 9M27 8c8 1 13 7 13 15M35 19l5 5 4-6"/>'),
  clinch: pic('<circle cx="16" cy="13" r="6" fill="currentColor" fill-opacity=".25"/><circle cx="32" cy="13" r="6" fill="currentColor" fill-opacity=".25"/><path d="M8 42V29c0-5 8-7 12-3l12 9M40 42V29c0-5-8-7-12-3l-12 9"/>')
};
const word = { jab: 'jab', power: 'power punch', body: 'body shot' };

/** The two moves, face to face. Yours shows once it's thrown. */
export function clash(t, foe) {
  const r = t.result, tile = (seat, m) => {
    const good = r && r.damage[1 - seat] > r.damage[seat], bad = r && r.damage[seat] > r.damage[1 - seat];
    return `<div class="move ${seat ? 'his' : 'mine'} ${m ? 'shown' : ''} ${good ? 'good' : bad ? 'bad' : ''}"><span>${seat ? esc(foe.last) : 'You'}</span>${m ? MOVE_PIC[m] : '<b class="unknown">?</b>'}<b>${m ? MOVE_NAMES[m] : '···'}</b></div>`;
  };
  return `<div class="clash">${tile(0, r?.moves[0])}${tile(1, r?.moves[1])}</div>`;
}

/** What you can see of him before you choose. */
export const tellText = t => (t.tell ? `${TELLS[t.tell.move][t.tell.n % 2]}…` : 'What’s he going to do?');

/** One line for what just happened, and a smaller one under it. */
export function describe(r, foe) {
  const [me, him] = r.moves, [took, did] = r.damage, name = esc(foe.last), small = [];
  const mine = r.how[1], his = r.how[0]; // how what each of you threw came through
  let line;
  if (did && took) line = did === took ? `You trade, ${did} each` : `You trade: ${did} for ${took}`;
  else if (did) line = mine === 'counter' ? (me === 'slip' ? `He misses, you counter: ${did}` : `You block it and answer: ${did}`) : mine === 'partly' ? `Most of your ${word[me]} is ${him === 'block' ? 'blocked' : 'smothered'}: ${did}` : mine === 'flush' ? `Right on the button: ${did}!` : `Your ${word[me]} lands: ${did}`;
  else if (took) line = his === 'counter' ? (him === 'slip' ? `You miss, and he counters: ${took}` : `${name} blocks and answers: ${took}`) : his === 'partly' ? `You ${me === 'block' ? 'block' : 'smother'} most of it: ${took}` : his === 'flush' ? `${name} catches you flush: ${took}!` : `${name}’s ${word[him]} lands: ${took}`;
  else line = me === 'clinch' || him === 'clinch' ? 'The referee breaks you up' : word[me] || word[him] ? 'Nothing but air' : 'You circle each other';
  if (r.feint) small.push('That was a feint');
  else if (did && me === 'body' && mine === 'clean') small.push('That took his breath away');
  else if (took && him === 'body' && his === 'clean') small.push('That took your breath away');
  else if (r.how.includes('flush') && did && took) small.push(mine === 'flush' ? 'Yours was right on the button' : 'His was right on the button');
  return `${line}${small.length ? `<small>${small[0]}</small>` : ''}`;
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

/** What a good trainer would have noticed. */
export function boxAdvice(t) {
  const [a, b] = totals(t), [me, him] = t.players, left = t.rounds - t.round + 1, out = [];
  if (left === 1 && a - b <= -2) out.push('You’re behind. Points won’t save you now: go and knock him out.');
  else if (left === 1 && a - b >= 2) out.push('It’s yours if you stay on your feet. No heroics.');
  else if (left === 1) out.push('It comes down to this round. Take it.');
  else if (me.stack <= 30) out.push('You’re hurt. Gloves up, make him miss, and hold if you have to.');
  else if (him.stack <= 30) out.push('He’s hurt! Go and get him.');
  else if (me.gas < 45) out.push('You’re blowing hard. Fewer big punches: block and hold to get your breath back.');
  else if (him.gas < 40) out.push('He’s got nothing left in the tank. Make him work.');
  const [when, does] = CRAFT[him.trait.id].habit, [m, n] = most(him.did) || [], total = sum(him.did), mine = most(me.did);
  if (him.habit[0] >= 3 && him.habit[1] / him.habit[0] >= 0.45) out.push(`I’ve seen something. ${habitText([when, does])} ${ANSWER[does]}.`);
  else if (him.tells >= 4 && him.feints / him.tells >= 0.4) out.push('He’s selling you feints. Don’t buy everything he shows you.');
  else if (total >= 6 && n / total >= 0.38) out.push(`It’s mostly ${{ jab: 'jabs', power: 'big swings', body: 'body shots', block: 'blocking', slip: 'slipping', clinch: 'holding' }[m]} from him. ${ANSWER[m]}.`);
  if (mine && sum(me.did) >= 6 && mine[1] / sum(me.did) >= 0.5) out.push(`And mix it up: he’s reading your ${{ jab: 'jab', power: 'big punches', body: 'body shots', block: 'guard', slip: 'slips', clinch: 'holding' }[mine[0]]}.`);
  if (!out.length) out.push(roundNet(t, 0) >= 0 ? 'Good. Nice and steady, same again.' : 'Watch his hands and shoulders. They’ll tell you what’s coming.');
  return out.slice(0, 2).join(' ');
}

export function foeFacts(t) {
  const p = t.players[1], n = sum(p.did), pc = m => (n ? `${Math.round((p.did[m] || 0) / n * 100)}%` : '–');
  return `<p class="hint">What he has thrown so far${p.tells ? `. You’ve read him ${p.tells === 1 ? 'once' : `${p.tells} times`}, and ${p.feints ? (p.feints === 1 ? 'one was a feint' : `${p.feints} were feints`) : 'none was a feint'}` : ''}.</p><div class="facts">${MOVES.map(m => `<div><b class="tabular">${pc(m)}</b><span>${MOVE_NAMES[m]}</span></div>`).join('')}</div>`;
}
