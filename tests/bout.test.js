import test from 'node:test';
import assert from 'node:assert/strict';
import { HANDS, act, blindsFor, corner, createBout, dealStreet, legal, scoreRound, settle, startHand, totals, fightSense } from '../public/js/engine/bout.js';
import { makeCard } from '../public/js/engine/cards.js';
import { decide } from '../public/js/engine/bot.js';
import { playBout, someone } from '../tools/balance.js';

const two = (o = {}) => createBout({ fighters: [{ name: 'A', isHero: true }, { name: 'B', trait: someone('tag').trait }], rounds: 4, random: () => 0, ...o });
const foldRound = t => { while (t.phase !== 'corner' && !t.outcome) { startHand(t); act(t, { type: 'fold' }); settle(t); } };
const card = s => makeCard({ A: 14, K: 13, Q: 12, J: 11, T: 10 }[s[0]] || Number(s[0]), s[1]);
/** Cards come off the end: button's two, big blind's two, then the board. */
const stacked = (button, big, board) => [...button, ...big, ...board].map(card).reverse();

test('health is conserved inside a round and only grows in the corner', () => {
  for (let i = 0; i < 25; i++) {
    const t = createBout({ fighters: [someone(), someone()], rounds: 3 });
    let sum = 200;
    while (!t.outcome) {
      if (t.phase === 'act') act(t, decide(t, t.turn, Math.random, { samples: 25 }));
      else if (t.phase === 'deal') dealStreet(t);
      else if (t.phase === 'showdown') settle(t);
      else if (t.phase === 'corner') sum += corner(t).reduce((a, b) => a + b);
      else startHand(t);
      assert.equal(t.players[0].stack + t.players[1].stack + t.pot, sum);
      assert.ok(t.players.every(p => p.stack >= 0));
    }
  }
});

test('a round is six hands and both fighters get the button equally', () => {
  const t = two();
  const buttons = [0, 0];
  while (t.phase !== 'corner') { startHand(t); buttons[t.dealer]++; act(t, { type: 'fold' }); settle(t); }
  assert.equal(t.hand, HANDS);
  assert.deepEqual(buttons, [3, 3]);
  assert.deepEqual(t.cards, [[10, 10]]);
});

test('whoever loses less health wins the round', () => {
  assert.deepEqual(scoreRound(12, [0, 0]), [10, 9]);
  assert.deepEqual(scoreRound(-1, [0, 0]), [9, 10]);
  assert.deepEqual(scoreRound(-60, [1, 0]), [8, 10]);
  assert.deepEqual(scoreRound(5, [1, 0]), [10, 9]); // got up and won it anyway
  assert.deepEqual(scoreRound(0, [0, 0]), [10, 10]);
});

test('losing everything is a knockout', () => {
  const t = two();
  startHand(t, { deck: stacked(['As', 'Ah'], ['Ks', 'Kh'], ['2c', '7d', '9s', 'Jc', '3h']) });
  const button = t.dealer;
  act(t, { type: 'raise', to: 100 });
  act(t, { type: 'call' });
  while (t.phase === 'deal') dealStreet(t);
  settle(t);
  assert.equal(t.outcome.method, 'KO');
  assert.equal(t.outcome.winner, button);
  assert.equal(t.outcome.round, 1);
});

test('losing 40 in one hand is a knockdown and costs an extra point', () => {
  const t = two();
  startHand(t, { deck: stacked(['As', 'Ah'], ['Ks', 'Kh'], ['2c', '7d', '9s', 'Jc', '3h']) });
  const down = t.bbIdx;
  act(t, { type: 'raise', to: 45 });
  act(t, { type: 'call' });
  while (t.phase !== 'showdown') { if (t.phase === 'deal') dealStreet(t); else act(t, { type: 'check' }); }
  assert.equal(settle(t).down, true);
  foldRound(t);
  assert.equal(t.cards[0][down], 8);
});

test('the corner gives back 5 to 15, more when badly hurt', () => {
  for (let i = 0; i < 40; i++) {
    const t = two();
    foldRound(t);
    t.players[1].stack = 40;
    const [a, b] = corner(t);
    assert.ok(a >= 5 && a <= 15 && b >= 17 && b <= 27);
    assert.equal(t.round, 2);
    assert.equal(t.hand, 0);
  }
});

test('backing off again and again puts you on the ropes', () => {
  const t = createBout({ fighters: [{ name: 'A' }, { name: 'B' }], rounds: 4 }), shots = [];
  const total = t.players[0].stack + t.players[1].stack;
  const until = seat => { // seat folds whenever it can, the other one raises
    while (t.phase === 'act') act(t, t.turn === seat ? { type: 'fold' } : { type: 'raise', to: 6 });
    return settle(t).shot;
  };
  for (let i = 0; i < 5; i++) { startHand(t); shots.push(until(0)); }
  assert.deepEqual(shots, [0, 4, 8, 12, 12]);
  assert.equal(t.players[0].stack + t.players[1].stack, total);
  t.players[0].stack = 3; t.players[1].stack = total - 3; // a last shot can finish it
  startHand(t);
  until(0);
  assert.equal(t.outcome.method, 'KO');
  assert.equal(t.outcome.winner, 1);
});

test('playing a hand gets you off the ropes', () => {
  const t = createBout({ fighters: [{ name: 'A' }, { name: 'B' }], rounds: 4 });
  t.players[0].backing = 3;
  startHand(t);
  while (t.phase !== 'showdown') { if (t.phase === 'deal') dealStreet(t); else act(t, { type: 'call' }); }
  assert.equal(settle(t).shot, 0);
  assert.equal(t.players[0].backing, 0);
});

test('level cards: professionals draw, amateurs do not', () => {
  const pro = two({ rounds: 1 }), am = two({ rounds: 1, amateur: true });
  foldRound(pro);
  foldRound(am);
  assert.equal(pro.outcome.method, 'Draw');
  assert.equal(am.outcome.winner >= 0, true);
  assert.deepEqual(totals(pro), [10, 10]);
});

test('blinds follow the weight class', () => {
  assert.deepEqual(blindsFor('light', 9, 12, false), [1, 2]);
  assert.deepEqual(blindsFor('middle', 6, 12, false), [1, 2]);
  assert.deepEqual(blindsFor('middle', 7, 12, false), [1, 3]);
  assert.deepEqual(blindsFor('heavy', 1, 4, false), [1, 3]);
  assert.deepEqual(blindsFor('heavy', 1, 3, true), [1, 2]);
});

test('behind on the cards in the last round means going for the knockout', () => {
  const t = two();
  t.cards = [[10, 9], [10, 9], [10, 9]];
  t.round = 4;
  startHand(t);
  assert.ok(fightSense(t, 1).chase >= 0.4);
  assert.ok(fightSense(t, 0).protect >= 0.5);
});

test('a bot never uses cards it cannot see', () => {
  const t = two({ random: () => 0.9 });
  startHand(t);
  if (t.turn === 0) act(t, { type: 'call' });
  const seed = () => { let x = 7; return () => (x = (x * 16807) % 2147483647) / 2147483647; };
  const a = decide(t, 1, seed());
  t.players[0].hole = [card('2c'), card('3d')].filter(c => !t.players[1].hole.some(h => h.id === c.id));
  while (t.players[0].hole.length < 2) t.players[0].hole.push(card('4h'));
  t.deck.reverse();
  assert.deepEqual(decide(t, 1, seed()), a);
});

test('smart fighters beat dull ones more often than not', () => {
  let w = 0;
  const n = 800, hi = ['tag', 'gto', 'trapper', 'thief'], lo = ['station', 'passive', 'maniac', 'rat'];
  for (let i = 0; i < n; i++) { // they win about 57%, so this many fights leaves little to luck
    const { winner } = playBout({ fighters: [someone(hi[i % 4]), someone(lo[(i >> 2) % 4])], rounds: 8 }).outcome;
    w += winner === 0 ? 1 : winner < 0 ? 0.5 : 0;
  }
  assert.ok(w / n > 0.5, `${w} of ${n}`);
});
