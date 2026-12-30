// The cards side of a camp: what you've learned, the deck you'll bring, and what film has shown of his.
import { cardOf } from '../data/fightcards.js';
import { BASICS, HOLD, coachPick, complete, deckFor, lessons } from '../engine/deck.js';
import { traitFor } from './world.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Opponents have camps too, better ones the higher you go. */
export function foeCondition(f, short = false) {
  const level = f.pro ? clamp((f.pts - 950) / 1050, 0, 1) : clamp((f.pts - 950) / 700, 0, 0.5);
  return { health: Math.round(97 + level * 11) - (short ? 4 : 0), corner: Math.round(1 + level * 5) - (short ? 1 : 0), level };
}

export const MOST_PICKS = 5;       // lessons you can save up
export const FILM_CARDS = 6;       // of his 24 cards that one film session shows
const START = 14;                 // of each side, so there is something to choose from the first day
export const knownCards = c => c.cards.held;
export const heldOf = (c, side) => c.cards.held.filter(id => cardOf(id).side === side);

/** Where a career starts, or what an older one keeps: its own deck, and the best of whatever else it knew. */
export function firstCards(c, random = Math.random) {
  const old = c.cards || {}, extra = [...(old.learned || [])], pool = () => [...new Set([...BASICS, ...extra])];
  if (!c.cards) for (let n = Math.min(45, Math.floor(c.week / 8) + c.history.length * 2); n > 0; n--) { const [id] = lessons(pool(), foeCondition(c.me).level, random); if (id) extra.push(id); }
  // Everybody starts with different plain ones.
  const from = extra.length ? pool() : ['atk', 'def'].flatMap(side => BASICS.filter(id => cardOf(id).side === side).map(id => [random(), id]).sort((a, b) => a[0] - b[0]).slice(0, 20).map(x => x[1]));
  const deck = old.deck ? complete(old.deck, pool()) : null, best = coachPick(from, [], extra.length ? HOLD : START);
  const held = ['atk', 'def'].flatMap(side => [...new Set([...(deck?.[side] || []), ...best[side]])].slice(0, extra.length ? HOLD : START));
  c.cards = { ...old, held, deck, picks: old.picks || 0, offer: old.offer?.filter(id => !held.includes(id)) || null };
  delete c.cards.learned;
  if (!c.cards.offer?.length) c.cards.offer = null;
  offerCards(c, random);
}

/** How likely a week of sparring is to teach you a card. A strength coach helps, as with the rest of sparring. */
export const learnChance = c => 0.25 * (1 + c.staff.coach * 0.2);
export function sparForCards(c, random = Math.random) {
  if (random() < learnChance(c)) earnPick(c, random);
}

/** Something new: one of three cards, yours to choose. */
export function earnPick(c, random = Math.random) {
  c.cards.picks = Math.min(MOST_PICKS, c.cards.picks + 1);
  offerCards(c, random);
}
function offerCards(c, random) {
  if (c.cards.picks && !c.cards.offer) c.cards.offer = lessons(knownCards(c), foeCondition(c.me).level, random); // kept, so looking twice changes nothing
  if (!c.cards.offer?.length) Object.assign(c.cards, { offer: null, picks: 0 }); // he knows everything
}
/** Does learning this mean letting go of another? */
export const isFull = (c, id) => heldOf(c, cardOf(id).side).length >= HOLD;
/** Keep a card. With no room left, `out` is the one to forget, and the new one takes its place in the deck too. */
export function learnCard(c, id, out = null, random = Math.random) {
  if (!c.cards.offer?.includes(id)) return false;
  const { held, deck } = c.cards, { side } = cardOf(id);
  if (isFull(c, id)) {
    if (!held.includes(out) || cardOf(out).side !== side) return false;
    held.splice(held.indexOf(out), 1, id);
    if (deck?.[side].includes(out)) deck[side].splice(deck[side].indexOf(out), 1, id);
  } else held.push(id);
  passLesson(c, random);
  return true;
}
/** On to the next lesson, whether you learned something or not. */
export function passLesson(c, random = Math.random) {
  c.cards.picks--;
  c.cards.offer = null;
  offerCards(c, random);
}

/** His deck. Once you've signed to fight him it no longer changes. */
export function foeDeck(c, f) {
  const make = () => deckFor(traitFor(f), foeCondition(f).level, f.id);
  return c.fight?.foe === f.id ? (c.fight.deck ||= make()) : make();
}
/** The ones film has shown you. */
export const seenCards = (c, f) => foeDeck(c, f).order.slice(0, (c.scouted[f.id] || 0) * FILM_CARDS);

/** The deck you'd bring today: your own, or the coach's until you make one. He uses what you know of the other man. */
export function myDeck(c, foe = null) {
  return c.cards.deck ? complete(c.cards.deck, knownCards(c)) : coachPick(knownCards(c), foe ? seenCards(c, foe) : []);
}
/** Two cards change places, one from the deck and one you had to spare. */
export function swapCards(c, a, b, foe = null) {
  const { side } = cardOf(a), deck = myDeck(c, foe), list = deck[side], [out, into] = list.includes(a) ? [a, b] : [b, a];
  if (!list.includes(out) || list.includes(into) || !heldOf(c, side).includes(into)) return false;
  list.splice(list.indexOf(out), 1, into);
  c.cards.deck = deck;
  return true;
}
