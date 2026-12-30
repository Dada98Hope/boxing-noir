import test from 'node:test';
import assert from 'node:assert/strict';
import { ANGLES, ATTACKS, DEFENCES, EFFECTS, TAGS, cardOf } from '../public/js/data/fightcards.js';
import { TALK } from '../public/js/data/cardtalk.js';
import { attacker, breathFor, cardCorner, createCards, playTurn, playable, startTurn } from '../public/js/engine/cardfight.js';
import { chooseCard } from '../public/js/engine/cardbot.js';
import { BASICS, DECK, HOLD, coachPick, complete, deckFor } from '../public/js/engine/deck.js';
import { STOPPED } from '../public/js/engine/bout.js';
import { closeBout, createCareer, isFightWeek, openBout, outdated, sign, spendWeek, upgrade } from '../public/js/career/career.js';
import { earnPick, foeDeck, heldOf, isFull, knownCards, learnCard, learnChance, myDeck, passLesson, seenCards, sparForCards, swapCards } from '../public/js/career/camp.js';
import { byId } from '../public/js/career/world.js';
import { WAYS, carrying, playCards } from '../tools/balance-cards.js';
import { someone } from '../tools/balance.js';

const BRAINS = [null, chooseCard];
const career = () => createCareer({ first: 'Jan', last: 'Novak', nick: '', country: 'CZ', division: 'welter', look: {} });
const hero = { name: 'you', isHero: true, deck: coachPick(BASICS) };

test('at least a hundred attacks and a hundred defences, no two alike', () => {
  assert.ok(ATTACKS.length >= 100 && DEFENCES.length >= 100);
  const all = [...ATTACKS, ...DEFENCES], once = f => assert.equal(new Set(all.map(f)).size, all.length);
  once(x => x.id); once(x => x.name); once(x => x.text);
  once(x => [x.side, x.angle, x.cost, x.power, JSON.stringify(x.cover), JSON.stringify(x.fx)].join());
  for (const x of all) {
    assert.ok(Number.isInteger(x.cost) && [1, 2, 3].includes(x.tier) && ANGLES.includes(x.angle), x.name);
    assert.ok(x.side === 'atk' ? x.power >= 3 && x.power <= 24 && x.cost > 0 : ANGLES.every(a => x.cover[a] >= 0 && x.cover[a] <= 18), x.name);
    for (const [k, n] of Object.entries(x.fx)) assert.ok(EFFECTS[k](n).includes(n) && TAGS[k](n).includes(n), x.name);
  }
});

test('every deck is full and legal, the same man always brings the same one', () => {
  for (let i = 0; i < 60; i++) {
    const f = someone(), d = deckFor(f.trait, i / 60, f.name);
    assert.deepEqual(d, deckFor(f.trait, i / 60, f.name));
    for (const s of ['atk', 'def']) { assert.equal(new Set(d[s]).size, DECK); assert.ok(d[s].every(id => cardOf(id).side === s)); }
    assert.deepEqual([...d.order].sort(), [...d.atk, ...d.def].sort());
  }
  const mine = coachPick(BASICS), stars = l => Array.from({ length: 80 }, () => { const f = someone(); return deckFor(f.trait, l, f.name).atk.reduce((s, id) => s + cardOf(id).tier, 0); }).reduce((a, b) => a + b);
  assert.deepEqual([mine.atk.length, mine.def.length], [DECK, DECK]);
  assert.ok(ANGLES.every(a => mine.atk.some(id => cardOf(id).angle === a)));
  for (let i = 0; i < 60; i++) { const f = someone(), pick = coachPick(BASICS, deckFor(f.trait, i / 60, f.name).order.slice(0, 6 + (i % 4) * 6)); assert.ok(ANGLES.every(a => pick.atk.filter(id => cardOf(id).angle === a).length >= 2), 'something from every side, whoever it is'); }
  assert.ok(stars(1) > stars(0) * 1.2, 'better men have better cards');
  const odd = complete({ atk: ['jab', 'jab', 'nonsense', 'high-guard', 'last-train'], def: [] }, BASICS);
  assert.ok(odd.atk.length === DECK && odd.def.length === DECK && !odd.atk.includes('last-train') && !odd.atk.includes('high-guard'));
});

test('what gets through is the attack minus the cover, and turns alternate', () => {
  for (let i = 0; i < 60; i++) {
    const t = createCards({ fighters: [hero, carrying(someone())], rounds: 4, power: 'middle' }), used = [[], []];
    let last = null;
    while (!t.outcome) {
      if (t.phase === 'corner') { cardCorner(t); used[0] = []; last = null; continue; }
      const was = t.players.map(p => p.stack);
      startTurn(t, BRAINS);
      const a = attacker(t);
      assert.notEqual(a, last); last = a;
      assert.equal(a === 0, t.read === null);
      if (a === 0) { assert.ok(t.players[0].hand.every(id => !used[0].includes(id)), 'each card once a round'); used[0].push(...t.players[0].hand); }
      const copy = JSON.parse(JSON.stringify(t)), can = playable(t, 0), id = can[i % can.length];
      const r = playTurn(copy, id, BRAINS);
      assert.equal(r.net, Math.max(0, r.power - r.cover) === 0 ? 0 : r.flush ? Math.round((r.power - r.cover) * 1.5) : r.power - r.cover);
      if (r.down < 0) assert.deepEqual(copy.players.map((p, k) => was[k] - p.stack), r.damage);
      assert.ok(copy.players.every(p => p.gas >= 0 && p.gas <= 100 && p.stack >= 0 && Number.isInteger(p.stack)));
      Object.assign(t, copy);
    }
  }
});

test('thinking beats strength, and chance loses', () => {
  const rate = way => { let w = 0; for (let i = 0; i < 250; i++) if (playCards({ fighters: [hero, carrying(someone(), 0.15)], rounds: 8, power: 'middle', scouted: 3 }, WAYS[way]).outcome.winner === 0) w++; return w / 250; };
  const [chance, strong, reads] = ['random', 'strongest', 'reads him'].map(rate);
  assert.ok(chance < 0.2 && strong < 0.5 && reads > strong + 0.1, [chance, strong, reads].join());
});

test('knockouts come as often as in real boxing', () => {
  for (const [power, rounds] of [['light', 8], ['middle', 10], ['heavy', 6], ['light', 3]]) {
    let ko = 0; const n = 450, amateur = rounds === 3;
    for (let i = 0; i < n; i++) if (playCards({ fighters: [carrying(someone()), carrying(someone())], rounds, power, amateur }).outcome.method === 'KO') ko++;
    const want = STOPPED[amateur ? 'amateur' : power];
    assert.ok(Math.abs(ko / n - want) < 0.11, `${power} ${rounds}: ${ko / n}, want ${want}`);
  }
});

test('each break gives back less, roadwork helps, and amateurs get the least', () => {
  for (const wind of [0, 1, 3, 5]) for (let gap = 1; gap < 11; gap++) {
    const now = breathFor(wind, gap, false), next = breathFor(wind, gap + 1, false);
    assert.ok(next < now || now === 4, `${wind} ${gap}`);
    assert.ok(breathFor(wind, gap, true) < now || now === 4);
  }
  assert.ok(breathFor(5, 11, false) - breathFor(0, 11, false) > breathFor(5, 1, false) - breathFor(0, 1, false), 'it counts most late');
  const rate = wind => { let w = 0; for (let i = 0; i < 300; i++) if (playCards({ fighters: [{ ...hero, wind }, { ...carrying(someone(), 0.15), wind: 3 }], rounds: 12, power: 'middle', scouted: 2 }, WAYS['reads him']).outcome.winner === 0) w++; return w / 300; };
  assert.ok(rate(5) > rate(0) + 0.06, 'a camp full of roadwork wins long fights');
  const old = createCards({ fighters: [hero, carrying(someone())], rounds: 4, power: 'light' });
  old.players.forEach(p => { delete p.wind; p.gas = 40; });
  old.phase = 'corner'; // a fight saved before this
  cardCorner(old);
  assert.ok(old.players.every(p => p.gas > 40 && Number.isInteger(p.gas)));
});

test('camp: sparring teaches, film reveals, the deck is yours, and the fight counts', () => {
  const c = career();
  sign(c, { ...c.offers[0], weeks: 4 });
  const f = byId(c.world, c.fight.foe), before = knownCards(c).length;
  spendWeek(c, 'spar');
  Object.assign(c.cards, { picks: 0, offer: null });
  earnPick(c);
  assert.equal(c.cards.offer.length, 3);
  assert.ok(!learnCard(c, 'jab') && learnCard(c, c.cards.offer[0]));
  assert.deepEqual([knownCards(c).length, c.cards.picks, c.cards.offer], [before + 1, 0, null]);
  assert.equal(seenCards(c, f).length, 0);
  spendWeek(c, 'film');
  const six = seenCards(c, f);
  assert.equal(six.length, 6);
  spendWeek(c, 'film');
  assert.deepEqual(seenCards(c, f).slice(0, 6), six);
  const [out] = myDeck(c, f).atk, put = heldOf(c, 'atk').find(id => !myDeck(c, f).atk.includes(id)), wrong = heldOf(c, 'def')[0];
  assert.ok(!swapCards(c, out, wrong, f) && !swapCards(c, out, out, f));
  assert.ok(swapCards(c, put, out, f) && c.cards.deck.atk.includes(put) && !c.cards.deck.atk.includes(out) && c.cards.deck.atk.length === DECK);
  while (!isFightWeek(c)) spendWeek(c, 'rest');
  const t = openBout(c, Math.random, 'cards');
  assert.ok(t.style === 'cards' && t.players[0].deck.atk.includes(put));
  assert.deepEqual(t.players[1].deck.atk, foeDeck(c, f).atk);
  while (!t.outcome) { if (t.phase === 'corner') cardCorner(t); else { startTurn(t, BRAINS); playTurn(t, WAYS['reads him'](t, t.read), BRAINS); } }
  closeBout(c);
  assert.equal(c.me.w + c.me.l, 1);
});

test('you hold sixteen of each at most: after that a new card replaces one, in the deck too', () => {
  const c = career();
  assert.ok(heldOf(c, 'atk').length < HOLD && heldOf(c, 'def').length < HOLD && heldOf(c, 'atk').length > DECK);
  for (let i = 0; i < 60; i++) {
    earnPick(c);
    const id = c.cards.offer[i % c.cards.offer.length], { side } = cardOf(id);
    if (!isFull(c, id)) assert.ok(learnCard(c, id));
    else {
      c.cards.deck ||= myDeck(c);
      const out = c.cards.deck[side][i % DECK];
      assert.ok(!learnCard(c, id) && !learnCard(c, id, heldOf(c, side === 'atk' ? 'def' : 'atk')[0]));
      assert.ok(learnCard(c, id, out) && c.cards.deck[side].includes(id) && !knownCards(c).includes(out));
    }
    for (const s of ['atk', 'def']) assert.ok(heldOf(c, s).length <= HOLD && new Set(myDeck(c)[s]).size === DECK);
  }
  earnPick(c);
  const had = [...knownCards(c)];
  passLesson(c);
  assert.deepEqual([knownCards(c), c.cards.picks, c.cards.offer], [had, 0, null]);
});

test('a career that knew far more keeps its own deck and the best of the rest', () => {
  const c = career(), learned = [...ATTACKS, ...DEFENCES].filter(x => x.tier > 1).map(x => x.id).slice(0, 70);
  const deck = { atk: ATTACKS.filter(x => learned.includes(x.id)).slice(0, DECK).map(x => x.id), def: DEFENCES.slice(0, DECK).map(x => x.id) };
  c.cards = { learned, deck: structuredClone(deck), picks: 0, offer: null, told: true };
  assert.ok(outdated(c));
  upgrade(c);
  assert.ok(!outdated(c) && c.cards.told);
  assert.deepEqual([heldOf(c, 'atk').length, heldOf(c, 'def').length], [HOLD, HOLD]);
  assert.deepEqual(myDeck(c), deck);
});

test('sparring teaches a card about one week in four, more often with a good coach', () => {
  const c = career(), rate = () => { let n = 0; for (let i = 0; i < 4000; i++) { Object.assign(c.cards, { picks: 0, offer: null }); sparForCards(c); n += c.cards.picks; } return n / 4000; };
  assert.ok(Math.abs(rate() - 0.25) < 0.04);
  c.staff.coach = 3;
  assert.ok(Math.abs(learnChance(c) - 0.4) < 1e-9 && Math.abs(rate() - 0.4) < 0.04);
});

test('a career from before the cards gets its share, and a card fight under way survives', () => {
  const c = career();
  c.week = 200;
  delete c.cards;
  assert.ok(outdated(c));
  upgrade(c);
  assert.ok(!outdated(c) && heldOf(c, 'atk').length === HOLD && heldOf(c, 'def').length === HOLD && new Set(knownCards(c)).size === HOLD * 2);
  sign(c, { ...c.offers[0], weeks: 1 });
  while (!isFightWeek(c)) spendWeek(c, 'rest');
  openBout(c, Math.random, 'cards');
  const back = JSON.parse(JSON.stringify(c));
  assert.ok(!outdated(back));
  startTurn(back.bout, BRAINS);
});

test('there is a lot to say, and none of it has a hole in it', () => {
  const all = Object.values(TALK).flat();
  assert.ok(new Set(all).size === all.length && all.length >= 150);
  for (const s of all) assert.ok(!/undefined|\{(?!card|stop|n|foe)/.test(s), s);
});
