import test from 'node:test';
import assert from 'node:assert/strict';
import { STOPPED, corner, createBout, endRound, restFor, retire, scoreRound } from '../public/js/engine/bout.js';

const bout = (o = {}) => createBout({ fighters: [{ name: 'A', isHero: true }, { name: 'B' }], rounds: 4, hands: 6, ...o });

test('whoever does more damage wins the round', () => {
  assert.deepEqual(scoreRound(12, [0, 0]), [10, 9]);
  assert.deepEqual(scoreRound(-1, [0, 0]), [9, 10]);
  assert.deepEqual(scoreRound(-60, [1, 0]), [8, 10]);
  assert.deepEqual(scoreRound(5, [1, 0]), [10, 9]); // got up and won it anyway
  assert.deepEqual(scoreRound(0, [0, 0]), [10, 10]);
});

test('corners give back more in long fights', () => {
  assert.deepEqual([4, 6, 8, 10, 12].map(restFor), [[6, 18], [6, 18], [8, 20], [10, 22], [12, 24]]);
});

test('the corner gives back more when badly hurt, and never more than you came with', () => {
  const within = (lo, hi, stack, rounds = 4) => {
    for (let i = 0; i < 60; i++) {
      const t = bout({ rounds });
      endRound(t);
      t.players[1].stack = stack;
      const x = corner(t)[1];
      assert.deepEqual([t.round, t.hand, t.took], [2, 0, [0, 0]]);
      assert.ok(x >= lo && x <= hi, `${x} not in ${lo}–${hi}`);
    }
  };
  within(26, 38, 40);
  within(30, 42, 40, 10);
  within(3, 3, 97);
  assert.throws(() => corner(bout()));
});

test('level cards: professionals draw, amateurs do not', () => {
  const last = amateur => { const t = bout({ rounds: 1, amateur }); t.players[0].stack = 60; t.players[1].stack = 55; endRound(t); return t.outcome; };
  assert.deepEqual([last(false).method, last(false).winner], ['Draw', -1]);
  assert.deepEqual([last(true).method, last(true).winner], ['Decision', 0]);
});

test('a towel is a loss, whatever the cards say', () => {
  const t = bout();
  t.took = [0, 30];
  endRound(t);
  retire(t);
  assert.deepEqual([t.outcome.method, t.outcome.winner, t.outcome.totals], ['Retired', 1, [10, 9]]);
});

test('knockout rates follow real boxing', () => {
  assert.ok(STOPPED.light < STOPPED.middle && STOPPED.middle < STOPPED.heavy && STOPPED.amateur < 0.15);
});
