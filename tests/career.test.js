import test from 'node:test';
import assert from 'node:assert/strict';
import { createCareer, spendWeek, sign, isFightWeek, openBout, closeBout, canTurnPro, turnPro, age, cupsAhead, enterCup, canDo, rankOf, beltsOf, hire, scoutReport, refreshOffers, retire, wages, winStreak, redCorner, movedOf } from '../public/js/career/career.js';
import { byId, ranking, ME } from '../public/js/career/world.js';

const make = () => createCareer({ first: 'Jan', last: 'Novak', nick: 'Test', country: 'CZ', division: 'welter', look: {} });
/** Decide a bout without playing it. */
const finish = (c, winner, method = 'Decision') => {
  const t = openBout(c);
  t.outcome = { winner, method, round: method === 'KO' ? 1 : t.rounds, hand: 1, totals: [30, 27] };
  return closeBout(c);
};
const camp = c => { let i = 0; while (!isFightWeek(c)) spendWeek(c, ['road', 'spar', 'rest'][i++ % 3]); };

test('you start at 16 as an amateur with fights on offer', () => {
  const c = make();
  assert.equal(age(c), 16);
  assert.equal(c.pro, false);
  assert.equal(c.offers.length, 3);
  assert.ok(c.offers.every(o => o.rounds === 3 && o.weeks >= 1 && byId(c.world, o.foe)));
});

test('one action takes one week, and fight week only allows the fight', () => {
  const c = make();
  sign(c, { ...c.offers[2], weeks: 3 });
  camp(c);
  assert.equal(c.week, 3);
  assert.equal(canDo(c, 'road'), false);
  assert.deepEqual(spendWeek(c, 'road'), []);
  assert.equal(c.week, 3);
  finish(c, 0);
  assert.equal(c.week, 4);
  assert.equal(c.me.w, 1);
  assert.equal(c.fight, null);
});

test('a knockout loss keeps you out for a while', () => {
  const c = make();
  sign(c, { ...c.offers[0], weeks: 1 });
  camp(c);
  finish(c, 1, 'KO');
  assert.equal(sign(c, c.offers[0]), false);
  assert.equal(canDo(c, 'spar'), false);
  for (let i = 0; i < 4; i++) spendWeek(c, 'rest');
  assert.equal(sign(c, c.offers[0]), true);
});

test('championships: win three bouts for gold, and it opens the next one', () => {
  const c = make();
  c.me.w = 3;
  while (!cupsAhead(c).some(k => k.id === 'region')) spendWeek(c, 'road');
  assert.ok(enterCup(c, 'region'));
  for (let i = 0; i < 3; i++) { camp(c); finish(c, 0); }
  assert.deepEqual(c.medals.map(m => m.medal), ['gold']);
  while (!cupsAhead(c).some(k => k.id === 'nation')) spendWeek(c, 'road');
  assert.equal(cupsAhead(c).find(k => k.id === 'nation').open, true);
});

test('professional from 18, all the way to a world title and back', () => {
  const c = make();
  assert.equal(canTurnPro(c), false);
  while (age(c) < 18) spendWeek(c, 'work');
  assert.ok(turnPro(c) >= 1000);
  assert.ok(c.offers.every(o => o.purse > 0 && o.rounds >= 4));
  let fights = 0;
  while (!beltsOf(c).includes('world') && fights++ < 80) {
    const o = c.offers.find(x => x.titles.length) || c.offers.at(-1);
    sign(c, o);
    camp(c);
    finish(c, 0);
  }
  assert.ok(beltsOf(c).includes('world'), 'winning everything leads to the world title');
  assert.ok(fights >= 14 && fights <= 45, `took ${fights} fights`);
  assert.ok(c.earned > 100000);
  while (!c.offers.some(o => o.titles.includes('world'))) refreshOffers(c);
  sign(c, c.offers.find(o => o.titles.includes('world')));
  const foe = c.fight.foe;
  camp(c);
  assert.deepEqual(finish(c, 1).lost, ['world']);
  assert.equal(c.world.champs.world, foe);
  assert.notEqual(c.reigns.find(r => r.title === 'world').to, null);
});

test('the division keeps going for thirty years', () => {
  const c = make();
  for (let i = 0; i < 1600 && !c.retired; i++) { c.money = 1000; spendWeek(c, 'rest'); }
  assert.equal(c.retired, true);
  assert.equal(c.world.list.filter(f => f.pro).length >= 120, true);
  for (const k of ['nat', 'cont', 'world']) assert.ok(byId(c.world, c.world.champs[k]), k);
  assert.equal(new Set(c.world.list.map(f => f.id)).size, c.world.list.length);
  const top = ranking(c.world);
  assert.ok(top[0].pts > 1650 && top[0].pts < 2700, `top is ${top[0].pts}`);
  assert.ok(JSON.stringify({ ...c, world: { ...c.world, past: 0 } }).length < 200000, 'saved after every action, so it stays small');
  assert.ok(JSON.stringify(c.world.past).length < 1400000, 'the past fits in browser storage');
});

test('staff cost wages and leave when you are broke', () => {
  const c = make();
  assert.equal(hire(c, 'cutman', 2), false);
  c.money = 300;
  assert.equal(hire(c, 'cutman', 1), true);
  assert.equal(wages(c), 60);
  c.money = 10;
  spendWeek(c, 'rest');
  assert.equal(c.staff.cutman, 0);
});

test('film reveals more with every session', () => {
  const c = make(), f = byId(c.world, c.offers[0].foe);
  for (let i = 0; i <= 4; i++) assert.equal(scoutReport(f, i).length, i);
  assert.equal(rankOf(c), 0);
  retire(c);
  assert.equal(c.retired, true);
  assert.ok(!Object.values(c.world.champs).includes(ME));
});

test('title shots need a run of wins', () => {
  const c = make();
  while (age(c) < 18) spendWeek(c, 'work');
  turnPro(c);
  c.me.pts = 1450; c.me.w = 10;
  const shots = results => {
    c.history = [...results].map(result => ({ result, pro: true, foe: 'x' }));
    let n = 0;
    for (let i = 0; i < 60; i++) { refreshOffers(c); n += c.offers.some(o => o.titles.length); }
    return n;
  };
  assert.equal(shots('LWWWW'), 0);
  assert.equal(shots('WLWWW'), 0);
  assert.ok(shots('WWL') > 0);
  assert.equal(winStreak(c), 2);
});

test('nobody on the offer list is gone, and every title offered is really there', () => {
  const c = make();
  while (!c.retired && c.week < 1100) {
    c.money = 1000;
    if (canTurnPro(c)) turnPro(c);
    if (c.pro) { c.me.pts = 1700; c.me.w = 9; c.history = [1, 2, 3].map(() => ({ result: 'W', pro: true, foe: 'x' })); refreshOffers(c); }
    spendWeek(c, 'rest');
    for (const o of c.offers) {
      const f = byId(c.world, o.foe);
      assert.ok(f && f.pro === c.pro);
      for (const t of o.titles) assert.equal(c.world.champs[t], o.foe);
    }
  }
});

test('a week that changes nothing about you still counts', () => {
  const c = make();
  for (let i = 0; i < 40; i++) {
    c.stamina = c.sharp = c.fatigue = 0;
    const week = c.week;
    assert.ok(spendWeek(c, 'rest').length);
    assert.equal(c.week, week + 1);
  }
});

test('an opponent has had his rest by fight night, and rests after it', () => {
  const c = make();
  for (let i = 0; i < 400 && !c.retired; i++) {
    c.money = 1000;
    c.banned = 0;
    if (canTurnPro(c)) turnPro(c);
    assert.ok(c.offers.length);
    for (const o of c.offers) assert.ok(!(byId(c.world, o.foe).free > c.week + o.weeks) && o.weeks > 0);
    if (i % 4 === 0) {
      const { foe, weeks } = c.offers[0];
      sign(c, c.offers[0]);
      for (let k = 0; k < weeks; k++) spendWeek(c, 'rest');
      assert.ok(isFightWeek(c));
      openBout(c);
      c.bout.outcome = { winner: 0, method: 'KO', round: 1, hand: 1, totals: [10, 9] };
      const night = c.week;
      closeBout(c);
      const f = byId(c.world, foe);
      if (f) assert.ok(f.free > night + 1);
    } else spendWeek(c, 'rest');
  }
});

test('the champion or the higher-ranked man has the red corner, and amateurs draw for it', () => {
  const c = createCareer({ first: 'A', last: 'B', nick: '', country: 'GB', division: 'welter', look: null });
  c.fight = { foe: c.world.list[0].id, titles: [] };
  assert.deepEqual([redCorner(c, () => 0.1), redCorner(c, () => 0.9)], [0, 1]);
  c.pro = c.me.pro = true;
  const foe = c.world.list.find(f => f.pro), other = c.world.list.find(f => f.pro && f !== foe);
  c.fight = { foe: foe.id, titles: [] };
  Object.assign(c.world.champs, { nat: null, cont: null, world: other.id });
  c.me.pts = foe.pts + 50;
  assert.equal(redCorner(c), 0);
  c.me.pts = foe.pts - 50;
  assert.equal(redCorner(c), 1);
  c.fight.titles = ['world'];
  c.world.champs.world = 'me'; // the belt counts for more than the ranking
  assert.equal(redCorner(c), 0);
  c.world.champs.world = foe.id;
  c.me.pts = foe.pts + 50;
  assert.equal(redCorner(c), 1);
  c.world.champs.world = null; // vacant: back to the ranking
  assert.equal(redCorner(c), 0);
});

test('champions have their place in the rankings, you included', () => {
  const c = make(), w = c.world, pros = w.list.filter(f => f.pro).sort((a, b) => a.pts - b.pts);
  Object.assign(w.champs, { world: pros[0].id, cont: pros[1].id, nat: pros[2].id }); // the three worst of them all
  const order = ranking(w), at = id => order.findIndex(f => f.id === id) + 1;
  assert.deepEqual([at(pros[0].id), at(pros[1].id), at(pros[2].id)], [1, 10, 20]);
  assert.equal(new Set(order).size, pros.length);
  c.pro = c.me.pro = true;
  c.me.pts = 900;
  w.champs.world = ME;
  assert.equal(rankOf(c), 1);
  w.champs.nat = pros.at(-1).id; // a belt never pulls anyone down
  assert.equal(ranking(w, c.me)[1], pros.at(-1));
});

test('the rankings remember who moved in the last four weeks', () => {
  const c = make(), top = () => ranking(c.world).map(f => f.id), seen = [top()];
  assert.equal(movedOf(c, seen[0][0], 1), 0, 'nothing to compare with yet');
  for (let i = 0; i < 7; i++) { spendWeek(c, 'rest'); seen.push(top()); }
  assert.equal(c.ranks.length, 5);
  assert.deepEqual(c.ranks[0], seen[3]);
  seen[7].forEach((id, i) => assert.equal(movedOf(c, id, i + 1), seen[3].includes(id) ? seen[3].indexOf(id) - i : 'new'));
});
