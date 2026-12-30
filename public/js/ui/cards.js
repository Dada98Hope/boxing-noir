// Everything you see of the cards: in your hand, face to face in the ring, and in the sheets where
// you build a deck, learn something new or go through his.
import { app } from '../app.js';
import { FILM_CARDS, foeDeck, heldOf, isFull, learnCard, myDeck, passLesson, seenCards, swapCards } from '../career/camp.js';
import { foeOf } from '../career/career.js';
import { ATTACK_NOW, COACH, READ_ONE, READ_TWO, TALK } from '../data/cardtalk.js';
import { ANGLES, ANGLE_NAMES, EFFECTS, TAGS, cardOf } from '../data/fightcards.js';
import { TIRED, TIRED_COST, TURNS, attacker, coverNow, playable, powerNow, sideOf } from '../engine/cardfight.js';
import { DECK, HAND, HOLD } from '../engine/deck.js';
import { MOVE_PIC, fill, line, pic } from './boxing.js';
import { esc, toast } from './dom.js';
import { closeSheet, openSheet, refreshSheet } from './sheet.js';

const ANGLE_PIC = {
  s: pic('<path d="M6 24h34M29 12l12 12-12 12"/>'), h: pic('<path d="M8 38C8 16 22 9 38 15M27 6l12 9-9 12"/>'),
  u: pic('<path d="M10 40c17 0 21-10 21-30M20 20l11-12 11 12"/>'), b: pic('<path d="M16 6c-5 3-7 7-7 12 3 6 3 14 1 24h28c-2-10-2-18 1-24 0-5-2-9-7-12M18 29h12M24 23v12"/>')
};
const angle = (a, n = null) => `<i class="angle a-${a}" title="${ANGLE_NAMES[a]}">${ANGLE_PIC[a]}</i>${n === null ? '' : `<b class="tabular">${n}</b>`}`;
const effectText = x => Object.entries(x.fx).map(([k, n]) => EFFECTS[k](n)).join('. ');
const costText = x => (!x.cost ? '<span class="cost free tabular" aria-label="No stamina">0</span>' : `<span class="cost ${x.cost < 0 ? 'gain' : ''} tabular" aria-label="Stamina ${x.cost > 0 ? '−' : '+'}${Math.abs(x.cost)}">${x.cost > 0 ? `−${x.cost}` : `+${-x.cost}`}</span>`);
/** The numbers of a card: how hard, or how much it stops from each side. */
const numbers = (x, power, cover, hot = []) => (x.side === 'atk' ? `<span class="hits a-${x.angle}">${angle(x.angle)}<b class="tabular">${power}</b></span>`
  : `<span class="covers">${ANGLES.map(a => `<span class="a-${a} ${hot.length ? (hot.includes(a) ? 'hot' : 'cold') : ''}">${angle(a, cover(a))}</span>`).join('')}</span>`);

/* ---------------------------------------------------------------- in the ring */

/** The two cards face to face. Until they turn over, all you have of his is what you can read. */
export function cardClash(t, foe) {
  const r = t.result, tile = seat => {
    const name = `<span>${seat ? esc(foe.last) : 'You'}</span>`, good = r && r.damage[1 - seat] > r.damage[seat], bad = r && r.damage[seat] > r.damage[1 - seat];
    if (!r) {
      const attacks = t.phase === 'act' && attacker(t) === seat, seen = seat && attacks && t.read;
      return `<div class="move played ${seat ? 'his' : 'mine'}">${name}${seen ? `<div class="maybe">${t.read.map(a => angle(a)).join('')}</div>` : '<b class="unknown">?</b>'}<b>${t.phase !== 'act' ? '···' : attacks ? 'Attacks' : 'Defends'}</b></div>`;
    }
    const mine = r.a === seat, x = cardOf(r.cards[seat], mine ? 'atk' : 'def'), n = mine ? r.power : r.cover;
    return `<div class="move played ${seat ? 'his' : 'mine'} shown ${good ? 'good' : bad ? 'bad' : ''}">${name}<div class="face-up">${x.angle && mine ? ANGLE_PIC[x.angle] : MOVE_PIC[mine ? 'clinch' : x.kind]}${r.power ? `<strong class="tabular">${n}</strong>` : ''}</div><b>${x.id === 'rest' ? (mine ? 'Breather' : 'Hands up') : x.name}</b></div>`;
  };
  return `<div class="clash">${tile(0)}${tile(1)}</div>`;
}

/** What is going on before you choose. Gold means you've read something. */
export function cardPrompt(t, foe) {
  if (attacker(t) === 0) {
    const p = t.players[0], extra = p.plus ? `This attack hits ${p.plus} harder` : t.players[1].off ? `He’s dazed: his cover is ${-t.players[1].off} lower` : p.gas < TIRED ? 'You’re tired: every card is worth less' : 'He covers in secret. Pick a punch';
    return `${line(ATTACK_NOW)}<small>${extra}</small>`;
  }
  const [a, b] = t.read.map(x => ANGLE_NAMES[x]), p = t.players[0];
  return `<span class="tell">${fill(line(b ? READ_TWO : READ_ONE), { a, b, foe: foe.last })}</span><small>${p.off ? `You’re dazed: your cover is ${-p.off} lower` : p.gas < TIRED ? 'You’re tired: every card is worth less' : 'Pick what stops it'}</small>`;
}

/** One line for what happened, and the sum under it. */
export function cardCall(t, foe) {
  const r = t.result, me = r.a === 0, who = me ? 'you' : 'he', atk = cardOf(r.cards[r.a], 'atk'), def = cardOf(r.cards[1 - r.a], 'def');
  const key = !r.power ? `${who}Rest` : r.back ? `${me ? 'he' : 'you'}Counter` : !r.net ? who + def.kind : r.flush ? `${who}Flush` : r.net >= 12 ? `${who}Big` : r.net * 2 < r.power ? `${who}Part` : `${who}Land`;
  const words = { card: atk.name, stop: def.id === 'rest' ? 'a last-second cover' : def.name, n: r.net || r.back, foe: foe.last };
  const his = me ? 'He' : 'You', more = [r.net && atk.fx.drain && `${his} ${me ? 'loses' : 'lose'} ${atk.fx.drain} stamina`, r.net && atk.fx.daze && `${his}${me ? '’s' : '’re'} dazed`, r.power && def.fx.tire && `${me ? 'You lose' : 'He loses'} ${def.fx.tire} stamina`].filter(Boolean);
  const text = fill(line(TALK[key]), words);
  return `${text[0].toUpperCase()}${text.slice(1)}${r.power ? `<small>${r.power} against ${r.cover}${r.flush ? ', and it landed flush' : ''}${more.length ? ` · ${more[0]}` : ''}</small>` : ''}`;
}

/** Your three cards, and a breather for when none of them will do. */
export function handHtml(t, ready) {
  const p = t.players[0], o = t.players[1], side = sideOf(t, 0), can = playable(t, 0), hot = ready && side === 'def' ? t.read : [], cards = p.hand.length ? p.hand : Array(HAND).fill(null);
  const act = id => (ready ? `data-do="move" data-v="${id}" ${can.includes(id) ? '' : 'disabled'}` : 'data-do="skip" tabindex="-1"');
  const breather = cardOf('rest', side), was = t.result && t.result.cards[0];
  return `<div class="hand-cards ${ready ? '' : 'idle'}">${cards.map(id => {
    const x = id && cardOf(id);
    return x ? `<button class="fcard ${x.side} ${was === id ? 'picked' : ''}" ${act(id)}><b class="fname">${x.name}</b>${numbers(x, powerNow(p, x, o), a => coverNow(p, x, a), hot)}<small>${effectText(x)}</small>${costText(x)}</button>` : '<button class="fcard blank" data-do="skip" tabindex="-1" aria-label="Continue"></button>';
  }).join('')}<button class="btn rest" ${act('rest')}>${breather.name}${side === 'def' ? '<small>stops 3</small>' : ''}${costText(breather)}</button></div>`;
}

const most = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0];
/** What your corner noticed about his cards: [key, text], best first. */
export function cardTips(t) {
  const [me, him] = t.players, shown = him.shown.map(id => cardOf(id)), out = [], count = {};
  for (const x of shown) if (x.side === 'atk') count[x.angle] = (count[x.angle] || 0) + 1;
  const name = a => ({ s: 'straight punches', h: 'hooks', u: 'uppercuts', b: 'body shots' }[a]), top = most(count), total = Object.values(count).reduce((s, x) => s + x, 0);
  const defs = shown.filter(x => x.side === 'def'), weak = defs.length >= 4 && ANGLES.map(a => [a, defs.reduce((s, x) => s + x.cover[a], 0) / defs.length]).sort((a, b) => a[1] - b[1])[0];
  if (me.gas < 45) out.push(['gas', line(COACH.tired)]);
  if (weak && weak[1] < 5) out.push(['hole', fill(line(COACH.hole), { what: name(weak[0]) })]);
  if (total >= 4 && top[1] / total >= 0.4) out.push(['angle', fill(line(COACH.angle), { what: name(top[0]) })]);
  return out;
}

/* -------------------------------------------------------------------- sheets */

const small = x => `<span class="fc-text"><b>${x.name}</b>${numbers(x, x.power, a => x.cover[a])}<small>${effectText(x) || `<i>${x.text}</i>`}</small></span>${costText(x)}`;
/** A card as a small tile: its name, its numbers, and in two words what else it does. */
const tile = (x, { tag = 'div', attrs = '', cls = '' } = {}) => `<${tag} class="tile t${x.tier} ${cls}" ${attrs}><b class="tile-name">${x.name}</b>${numbers(x, x.power, a => x.cover[a])}<span class="tile-foot"><small>${Object.entries(x.fx).map(([k, n]) => TAGS[k](n)).join(', ')}</small>${costText(x)}</span></${tag}>`;
const byType = (a, b) => ANGLES.indexOf(a.angle) - ANGLES.indexOf(b.angle) || a.cost - b.cost;

/** What you know of his deck. During a fight the cards he has used this round are dimmed: they can't come back before the bell. */
export function hisCards(c, f, t = null) {
  const deck = foeDeck(c, f), p = t?.players[1], seen = new Set([...seenCards(c, f), ...(p?.shown || [])]), all = side => (p ? p.deck[side] : deck[side]);
  const left = p && new Set([...p.pile.atk, ...p.pile.def, ...p.hand]);
  const group = (side, name) => {
    const list = all(side), known = list.filter(id => seen.has(id)).map(id => cardOf(id)).sort(byType);
    return `<div class="group"><h3>${name}<span>${known.length} of ${list.length} known</span></h3>${known.length ? `<div class="tiles">${known.map(x => tile(x, { cls: left && !left.has(x.id) ? 'used' : '' })).join('')}</div>` : ''}</div>`;
  };
  return `${seen.size ? '' : `<p class="hint">You know none of his ${DECK * 2} cards. Every film session shows you ${FILM_CARDS}.</p>`}${group('atk', 'His attacks')}${group('def', 'His defences')}${left ? '<p class="hint">Dimmed cards are gone until the next round.</p>' : ''}`;
}
export const openHisCards = (c, f) => openSheet({ title: `${f.last}’s cards`, render: () => hisCards(c, f) });

/** Ways to sort: [name, order]. A defence counts everything it stops. */
const total = x => (x.side === 'atk' ? x.power : ANGLES.reduce((s, a) => s + x.cover[a], 0));
const SORTS = { type: [() => 'type', byType], cost: [() => 'stamina', (a, b) => a.cost - b.cost || total(b) - total(a)], hit: [side => (side === 'atk' ? 'damage' : 'stops most'), (a, b) => total(b) - total(a) || a.cost - b.cost] };
let sortBy = 'type'; // kept until the game is closed

const tiles = (cards, what) => `<div class="tiles">${cards.map(x => tile(x, { tag: 'button', attrs: `data-do="${what}" data-v="${x.id}"` })).join('')}</div>`;

/** Your deck and what you have to spare. Until you change something, your coach decides. */
export function openDeck(c, changed = () => {}, side = 'atk') {
  const foe = foeOf(c) || null;
  openSheet({
    title: 'Your deck',
    render() {
      const deck = myDeck(c, foe)[side], held = heldOf(c, side).map(id => cardOf(id)).sort(SORTS[sortBy][1]), spare = held.filter(x => !deck.includes(x.id));
      return `<div class="seg">${[['atk', 'Attack'], ['def', 'Defence']].map(([k, n]) => `<button data-do="side" data-v="${k}" aria-pressed="${k === side}">${n}</button>`).join('')}</div>
        <div class="group"><h3>${c.cards.deck ? 'In your deck' : 'Your coach’s pick'}<button class="sort" data-do="sort">Sort: ${SORTS[sortBy][0](side)}</button></h3>${tiles(held.filter(x => deck.includes(x.id)), 'card')}</div>
        <div class="group"><h3>Spare<span>${spare.length} of ${HOLD - DECK}</span></h3>${spare.length ? tiles(spare, 'card') : '<p class="hint">Sparring can teach you more.</p>'}</div>
        ${c.cards.deck ? '<button class="btn" data-do="coach">Let the coach pick</button>' : ''}<button class="btn primary pinned" data-close>Done</button>`;
    },
    on: {
      side: v => { side = v; refreshSheet(true); },
      sort: () => { const all = Object.keys(SORTS); sortBy = all[(all.indexOf(sortBy) + 1) % all.length]; refreshSheet(); },
      card: v => openCard(c, v, changed),
      coach: () => { c.cards.deck = null; app.save(); refreshSheet(); changed(); }
    }
  });
}
/** One card up close, and the ones it can change places with. */
function openCard(c, id, changed) {
  const x = cardOf(id), foe = foeOf(c) || null, deck = myDeck(c, foe)[x.side], inside = deck.includes(id), back = () => openDeck(c, changed, x.side);
  const others = heldOf(c, x.side).filter(y => deck.includes(y) !== inside).map(y => cardOf(y)).sort(SORTS[sortBy][1]);
  openSheet({
    title: x.name, back,
    render: () => `<div class="fc t${x.tier}">${small(x)}</div>${others.length ? `<div class="group"><h3>${inside ? 'Swap it for a spare card' : 'Put it in your deck instead of'}</h3>${tiles(others, 'swap')}</div>` : '<p class="hint">You have no spare card to swap it with. Sparring can teach you more.</p>'}`,
    on: { swap: v => {
      if (!swapCards(c, id, v, foe)) return;
      app.save();
      changed();
      back();
      toast(`${inside ? cardOf(v).name : x.name} is in your deck`);
    } }
  });
}

/** Sparring taught you something: keep one of three, or none. */
export function openLesson(c, changed = () => {}) {
  if (!c.cards.offer) return;
  const next = text => { app.save(); changed(); toast(text); if (c.cards.offer) openLesson(c, changed); else closeSheet(); };
  openSheet({
    title: 'What did you pick up?',
    render: () => `<p class="hint">Sparring taught you something. Choose one${c.cards.picks > 1 ? `. ${c.cards.picks} choices to make` : ''}.</p><div class="fc-list">${c.cards.offer.map(id => {
      const x = cardOf(id);
      return `<button class="fc t${x.tier}" data-do="learn" data-v="${id}">${small(x)}</button>`;
    }).join('')}</div><button class="btn" data-do="none">None of these</button>`,
    on: {
      learn: v => { if (isFull(c, v)) openForget(c, v, changed, next); else if (learnCard(c, v)) next(`${cardOf(v).name} is yours`); },
      none: () => { passLesson(c); next('You keep what you have'); }
    }
  });
}
/** Your hands are full: which one goes? */
function openForget(c, id, changed, next) {
  const x = cardOf(id);
  openSheet({
    title: 'Which one goes?', back: () => openLesson(c, changed),
    render: () => `<div class="fc t${x.tier} new">${small(x)}</div><p class="hint">You can hold ${HOLD} ${x.side === 'atk' ? 'attacks' : 'defences'}. Tap the one it replaces.</p>
      ${tiles(heldOf(c, x.side).map(y => cardOf(y)).sort(byType), 'out')}`,
    on: { out: v => { if (learnCard(c, id, v)) next(`${x.name} is in, ${cardOf(v).name} is out`); } }
  });
}

/** The card fight on one page. */
export const cardGuide = () => `<div class="list">
  <div><b>You take turns.</b> One attacks, the other defends, then the other way round. ${TURNS} turns make a round.</div>
  <div><b>Each time you draw ${HAND} cards</b> from your deck of ${DECK} attacks or ${DECK} defences, and play one. He does the same, in secret. In one round you see each of your cards once.</div>
  <div><b>The sum is simple:</b> his attack minus what your card stops. 14 against 9 is 5 damage.</div>
  <div class="angle-list">${ANGLES.map(a => `<span class="a-${a}">${angle(a)}${ANGLE_NAMES[a]}</span>`).join('')}</div>
  <div><b>Punches come from four sides,</b> and a defence stops a different amount from each. Before you defend you see where he may be coming from. Film makes your eyes better.</div>
  <div><b>Every card costs stamina,</b> the number in its corner. Under ${TIRED} all your cards are worth ${TIRED_COST} less. Holding, or a breather, gives some back.</div>
</div>`;
export const cardRules = () => `<div>${cardGuide()}</div>
  <div><b>Every break gives back a little less stamina</b> than the one before, so the late rounds of a long fight hurt. Roadwork slows that down. Amateurs get less back from the start.</div>
  <div><b>Your deck is made in camp.</b> You hold up to ${HOLD} attacks and ${HOLD} defences, and take ${DECK} of each to the ring. A week of sparring sometimes teaches you a new card. Once you’re full, it replaces an old one.</div>
  <div><b>Film shows his cards,</b> ${FILM_CARDS} of ${DECK * 2} each time, and you also learn every card he plays. Tap him during the fight to see what he still has this round.</div>
  <div><b>Whoever does more damage wins the round</b> 10–9. Each knockdown costs another point if you lose the round.</div>
  <div><b>With no health left you go down.</b> You may beat the count, but less likely each time. A big punch can also drop you early, and three knockdowns in a round end the fight.</div>
  <div><b>Heavier men</b> knock each other down more easily.</div>`;
