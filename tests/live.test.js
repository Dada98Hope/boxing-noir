import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCareer, closeBout, isFightWeek, openBout, outdated, practiceBout, sign, spendWeek } from '../public/js/career/career.js';
import { PERSONALITIES } from '../public/js/data/styles.js';
import { HIS, SIGNS, YOURS, answerText, escapes } from '../public/js/data/signs.js';
import { ROUND, createLive, guard, habitsOf, liveCorner, press, rise, startLive, step, tapsToRise } from '../public/js/engine/live.js';
import { bookOf, paceOf } from '../public/js/engine/livebook.js';
import { traitOf } from '../public/js/engine/people.js';
import { PLAYERS, WAYS, human, playLive, setting } from '../tools/balance-live.js';

const look = { skin: 1, jaw: 0, hair: 2, color: 1, beard: 0, brow: 0, nose: 0 };
const bout = (o = {}) => { const t = createLive({ ...setting(0.3), ...o }); startLive(t); t.players[1].wait = 99; return t; };
/** He throws this punch right now. */
const coming = (t, p, body = false, end = 0.2) => { t.players[1].act = { k: 'wind', combo: { kind: 'power', sign: 'tap', steps: [{ p, body }] }, i: 0, step: { p, body }, feint: false, t: 0, end }; };
const run = (t, secs) => { const out = []; for (let i = 0; i < Math.round(secs * 60); i++) out.push(...step(t, 1 / 60)); return out; };
const moves = { left: { k: 'slip', d: -1 }, right: { k: 'slip', d: 1 }, duck: { k: 'duck' } };

test('every punch can be dodged in just the ways the guide says', () => {
  for (const p of Object.keys(HIS)) for (const body of [false, true]) for (const [name, move] of Object.entries(moves)) {
    const t = bout();
    coming(t, p, body);
    press(t, move);
    const out = run(t, 0.25), got = out.some(e => e.e === 'miss');
    assert.equal(got, escapes({ p, body }).includes(name), `${p} ${body} ${name}`);
    assert.equal(out.some(e => e.e === 'hit' && e.seat === 0), !got);
  }
  assert.equal(answerText({ p: 'upper', body: false }), 'slip');
  assert.equal(answerText({ p: 'lhook', body: true }), 'slip left');
});

test('a miss leaves him open, and that is when you hurt him', () => {
  const t = bout();
  coming(t, 'cross');
  press(t, moves.left);
  run(t, 0.25);
  assert.equal(t.players[1].act.k, 'open');
  const before = t.players[1].stack;
  press(t, { k: 'cross', body: false });
  const hit = run(t, 0.3).find(e => e.e === 'hit');
  assert.ok(hit.how === 'open' && t.players[1].stack < before);
});

test('gloves stop a punch where they are, and not where they aren’t', () => {
  const done = (cover, body) => { let sum = 0; for (let i = 0; i < 60; i++) { const t = bout(); Object.assign(t.players[1], { cover, swap: 99 }); press(t, { k: 'lhook', body }); run(t, 0.3); sum += t.took[1]; } return sum; };
  assert.ok(done('head', false) * 2 < done('head', true));
  assert.ok(done('body', true) * 2 < done('body', false));
});

test('blocking takes the sting out of it, but never all', () => {
  const took = on => { const t = bout(); guard(t, on); coming(t, 'rhook'); run(t, 0.25); return t.took[0]; };
  assert.ok(took(true) > 0 && took(true) * 2.5 < took(false));
});

test('a button counts for a moment only, and you can’t dodge out of a punch you are throwing', () => {
  const t = bout();
  press(t, { k: 'upper' });
  run(t, 1 / 60);
  press(t, moves.left);
  run(t, 3 / 60);
  assert.equal(t.players[0].act.k, 'upper');
  t.players[0].act = { k: 'stun', t: 0, end: 0.5 };
  press(t, { k: 'jab' });
  run(t, 0.6);
  assert.equal(t.players[0].act, null);
});

test('a style shares its sign, but no two men share their combinations', () => {
  for (const { id } of PERSONALITIES) {
    const books = ['f1', 'f2', 'f3', 'f4'].map(seed => bookOf(traitOf(id, 'dry', seed), 0.9, seed));
    assert.equal(new Set(books.map(b => b[0].sign)).size, 1);
    assert.equal(new Set(books.map(b => JSON.stringify(b.map(x => x.steps)))).size, 4, id);
    for (const b of books) {
      assert.ok(b.length === 4 && new Set(b.map(x => x.sign)).size === 4);
      for (const x of b) assert.ok(SIGNS[x.sign] && x.steps.length >= 1 && x.steps.length <= 5 && x.steps.every(s => HIS[s.p]));
    }
  }
  const tr = traitOf('gto', 'dry', 'f9');
  assert.deepEqual(bookOf(tr, 0.5, 'f9'), bookOf(tr, 0.5, 'f9'));
  assert.deepEqual(bookOf(tr, 0.2, 'f9')[0].steps, bookOf(tr, 0.9, 'f9')[0].steps.slice(0, bookOf(tr, 0.2, 'f9')[0].steps.length)); // he only learns to go on longer
});

test('better men are faster, show less, and the best change their plan halfway', () => {
  const tr = traitOf('tag', 'dry', 'f5'), low = paceOf(tr, 0, 'f5'), top = paceOf(tr, 1, 'f5');
  assert.ok(top.tele < low.tele && top.show < low.show && top.sign < low.sign && top.open < low.open && top.wait < low.wait);
  const t = createLive({ ...setting(0.9), rounds: 8 }), first = JSON.stringify(habitsOf(t).book);
  t.round = 5;
  assert.notEqual(JSON.stringify(habitsOf(t).book), first);
  assert.deepEqual(habitsOf(t).book.map(x => x.sign), JSON.parse(first).map(x => x.sign));
});

test('a round ends at the bell with whole numbers, and can be saved at any moment', () => {
  let t = createLive(setting(0.3));
  t.chin = 0; // nobody goes down by chance
  startLive(t);
  t = JSON.parse(JSON.stringify((run(t, 5), t)));
  t.players[0].stack = 100;
  for (let i = 0; i < 3000 && t.phase === 'live'; i++) { step(t, 1 / 60); t.players[0].stack = Math.max(60, t.players[0].stack); }
  assert.equal(t.phase, 'corner');
  assert.ok(t.cards.length === 1 && t.took.every(Number.isInteger) && t.players.every(p => Number.isInteger(p.stack) && Number.isInteger(p.gas)));
  liveCorner(t);
  assert.ok(t.round === 2 && t.clock === ROUND && t.phase === 'idle');
});

test('knocked down: up again, or out, and the third in a round is always the end', () => {
  const fall = () => { const t = bout(); t.players[0].stack = 0.5; coming(t, 'rhook'); run(t, 0.25); return t; };
  let t = fall();
  assert.ok(t.phase === 'down' && t.fall.seat === 0 && tapsToRise(t) > 5);
  const first = tapsToRise(t);
  rise(t, true);
  assert.ok(t.phase === 'live' && t.players[0].stack >= 9);
  t.players[0].stack = 0.5; coming(t, 'rhook'); run(t, 0.25);
  assert.ok(tapsToRise(t) > first);
  rise(t, true);
  t.players[0].stack = 0.5; coming(t, 'rhook'); run(t, 0.25);
  assert.ok(t.fall.over);
  rise(t, true);
  assert.deepEqual([t.outcome.winner, t.outcome.method], [1, 'KO']);
  t = fall();
  rise(t, false);
  assert.equal(t.outcome.method, 'KO');
});

test('playing well pays: reactions beat mashing, and champions are harder than beginners', () => {
  const wins = (n, make, control) => { let w = 0; for (let i = 0; i < n; i++) if (playLive(make(), control()).outcome.winner === 0) w++; return w / n; };
  assert.ok(wins(40, () => setting(0.3, { rounds: 4 }), () => human(PLAYERS.usual)) > 0.65);
  assert.ok(wins(40, () => setting(0.3, { rounds: 4 }), WAYS.mashes) < 0.3);
  assert.ok(wins(40, () => setting(0.3, { rounds: 4 }), WAYS['only blocks']) < 0.1);
  assert.ok(wins(40, () => setting(1), () => human(PLAYERS.usual)) < wins(40, () => setting(0), () => human(PLAYERS.usual)));
});

test('a career can fight live, and sparring changes nothing', () => {
  const c = createCareer({ first: 'A', last: 'B', nick: '', country: 'CZ', division: 'middle', look });
  const was = JSON.stringify(c), { bout: spar, foe } = practiceBout(c, 'easy');
  startLive(spar);
  run(spar, 3);
  assert.ok(foe.last && spar.rounds === 2 && JSON.stringify(c) === was);
  sign(c, { ...c.offers[0], weeks: 1 });
  while (!isFightWeek(c)) spendWeek(c, 'rest');
  const t = openBout(c, Math.random, 'live', 'hard');
  assert.ok(t.style === 'live' && t.skill === 'hard' && !outdated(JSON.parse(JSON.stringify(c))));
  const play = human(PLAYERS.usual);
  while (!t.outcome) { if (t.phase === 'corner') liveCorner(t); else if (t.phase === 'idle') startLive(t); else if (t.phase === 'down') rise(t, t.fall.up); else { play(t, 1 / 60); step(t, 1 / 60); } }
  const out = closeBout(c);
  assert.ok('WLD'.includes(out.result) && c.history.length === 1 && !c.bout && c.history[0].totals.every(Number.isInteger));
  assert.ok(Object.keys(YOURS).length === 5);
});
