// The cards side of a camp: what you've learned, the deck you'll bring, and what film has shown of his.
import { BASICS, coachPick, complete, deckFor, lessons } from '../engine/deck.js';
import { traitFor } from './world.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Opponents have camps too, better ones the higher you go. */
export function foeCondition(f, short = false) {
  const level = f.pro ? clamp((f.pts - 950) / 1050, 0, 1) : clamp((f.pts - 950) / 700, 0, 0.5);
  return { health: Math.round(97 + level * 11) - (short ? 4 : 0), corner: Math.round(1 + level * 5) - (short ? 1 : 0), level };
}

export const MOST_PICKS = 5;       // lessons you can save up
export const FILM_CARDS = 6;       // of his 24 cards that one film session shows
export const knownCards = c => [...BASICS, ...c.cards.learned];

/** Where a career starts, or what an older one would have picked up by now. */
export function firstCards(c, random = Math.random) {
  c.cards = { learned: [], deck: null, picks: 0, offer: null };
  const n = Math.min(45, Math.floor(c.week / 8) + c.history.length * 2);
  for (let i = 0; i < n; i++) { const [id] = lessons(knownCards(c), foeCondition(c.me).level, random); if (id) c.cards.learned.push(id); }
}

/** A week of sparring teaches you something: one of three cards, yours to choose. */
export function earnPick(c, random = Math.random) {
  c.cards.picks = Math.min(MOST_PICKS, c.cards.picks + 1);
  offerCards(c, random);
}
function offerCards(c, random) {
  if (c.cards.picks && !c.cards.offer) c.cards.offer = lessons(knownCards(c), foeCondition(c.me).level, random); // kept, so looking twice changes nothing
  if (!c.cards.offer?.length) Object.assign(c.cards, { offer: null, picks: 0 }); // he knows everything
}
export function learnCard(c, id, random = Math.random) {
  if (!c.cards.offer?.includes(id)) return false;
  c.cards.learned.push(id);
  c.cards.picks--;
  c.cards.offer = null;
  offerCards(c, random);
  return true;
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
/** Take a card out, or put it in if there's room. */
export function toggleCard(c, id, side, room, foe = null) {
  const deck = c.cards.deck ||= myDeck(c, foe), list = deck[side], at = list.indexOf(id);
  if (at >= 0) list.splice(at, 1);
  else if (list.length < room && knownCards(c).includes(id)) list.push(id);
  else return false;
  return true;
}
