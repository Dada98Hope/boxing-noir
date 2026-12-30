import test from 'node:test';
import assert from 'node:assert/strict';
import { createCareer, spendWeek, sign, isFightWeek, openBout, closeBout, canTurnPro, turnPro, age, cupsAhead, enterCup, canDo, rankOf, beltsOf, hire, scoutReport, refreshOffers, retire, wages, winStreak, redCorner, movedOf, upgrade, layoffOf } from '../public/js/career/career.js';
import { HOME, ME, ORGS, PROS, byId, crown, fairShare, isWorld, ranking, worldBelts } from '../public/js/career/world.js';

const make = () => createCareer({ first: 'Jan', last: 'Novak', nick: 'Test', country: 'CZ', division: 'welter', look: {} });
/** Decide a bout without playing it. */
const finish = (c, winner, method = 'Decision') => {
  const t = openBout(c);
  t.outcome = { winner, method, round: method === 'KO' ? 1 : t.rounds, hand: 1, totals: [30, 27] };
  return closeBout(c);
};
const camp = c => { let i = 0; assert.ok(c.fight); while (!isFightWeek(c)) spendWeek(c, ['road', 'spar', 'rest'][i++ % 3]); };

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
  assert.equal(sign(c, { ...c.offers[0], weeks: 10 }), false); // amateurs too
  assert.equal(canDo(c, 'spar'), false);
  for (let i = 0; i < 4; i++) spendWeek(c, 'rest');
  assert.equal(canDo(c, 'spar'), true);
  assert.equal(sign(c, { ...c.offers[0], weeks: 6 }), false);
  for (let i = 0; i < 10; i++) spendWeek(c, 'rest');
  assert.equal(sign(c, { ...c.offers[0], weeks: 1 }), true);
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
  while (!beltsOf(c).some(isWorld) && fights++ < 80) {
    const o = c.offers.find(x => x.titles.length) || c.offers.at(-1);
    sign(c, o);
    camp(c);
    finish(c, 0);
  }
  assert.ok(beltsOf(c).some(isWorld), 'winning everything leads to the world title');
  assert.ok(fights >= 14 && fights <= 45, `took ${fights} fights`);
  assert.ok(c.earned > 100000);
  const had = worldBelts(c.world, ME), defence = o => /defence/.test(o.event) && o.titles.some(isWorld);
  while (!c.offers.some(defence)) refreshOffers(c);
  sign(c, c.offers.find(defence));
  assert.deepEqual(c.fight.titles, had, 'he puts up all he has');
  const foe = c.fight.foe;
  camp(c);
  assert.deepEqual(finish(c, 1).lost, had);
  assert.ok(had.every(t => c.world.champs[t] === foe));
  assert.ok(c.reigns.filter(r => isWorld(r.title)).every(r => r.to !== null));
});

test('the division keeps going for thirty years', () => {
  const c = make();
  for (let i = 0; i < 1600 && !c.retired; i++) { c.money = 1000; spendWeek(c, 'rest'); }
  assert.equal(c.retired, true);
  assert.equal(c.world.list.filter(f => f.pro).length >= 120, true);
  for (const k of ['nat', 'cont', ...ORGS]) assert.ok(byId(c.world, c.world.champs[k]), k);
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
    if (canTurnPro(c)) turnPro(c);
    assert.ok(c.offers.length);
    for (const o of c.offers) assert.ok(!(byId(c.world, o.foe).free > c.week + o.weeks) && o.weeks > 0 && o.weeks >= layoffOf(c));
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
  Object.assign(c.world.champs, { nat: null, cont: null, wba: other.id, wbc: other.id, ibf: null, wbo: null });
  c.me.pts = foe.pts + 50;
  assert.equal(redCorner(c), 0);
  c.me.pts = foe.pts - 50;
  assert.equal(redCorner(c), 1);
  c.fight.titles = ['wba', 'wbc'];
  Object.assign(c.world.champs, { wba: 'me', wbc: 'me' }); // the belt counts for more than the ranking
  assert.equal(redCorner(c), 0);
  c.world.champs.wba = foe.id; // one each: the ranking decides
  c.me.pts = foe.pts - 50;
  assert.equal(redCorner(c), 1);
  c.world.champs.wbc = foe.id;
  c.me.pts = foe.pts + 50;
  assert.equal(redCorner(c), 1);
  Object.assign(c.world.champs, { wba: null, wbc: null }); // vacant: back to the ranking
  assert.equal(redCorner(c), 0);
});

test('champions have their place in the rankings, you included', () => {
  const c = make(), w = c.world, pros = w.list.filter(f => f.pro).sort((a, b) => a.pts - b.pts);
  Object.assign(w.champs, { wba: pros[0].id, wbc: pros[0].id, ibf: pros[0].id, wbo: pros[3].id, cont: pros[1].id, nat: pros[2].id }); // the three worst of them all
  const order = ranking(w), at = id => order.findIndex(f => f.id === id) + 1;
  assert.deepEqual([at(pros[0].id), at(pros[3].id), at(pros[1].id), at(pros[2].id)], [1, 2, 10, 20]);
  assert.equal(new Set(order).size, pros.length);
  c.pro = c.me.pro = true;
  c.me.pts = 900;
  w.champs.ibf = w.champs.wbc = ME;
  assert.equal(rankOf(c), 1);
  w.champs.nat = pros.at(-1).id; // a belt never pulls anyone down
  assert.equal(ranking(w, c.me)[3].pts, pros.at(-1).pts);
});

test('the rankings remember who moved in the last four weeks', () => {
  const c = make(), top = () => ranking(c.world).map(f => f.id), seen = [top()];
  assert.equal(movedOf(c, seen[0][0], 1), 0, 'nothing to compare with yet');
  for (let i = 0; i < 7; i++) { spendWeek(c, 'rest'); seen.push(top()); }
  assert.equal(c.ranks.length, 5);
  assert.deepEqual(c.ranks[0], seen[3]);
  seen[7].forEach((id, i) => assert.equal(movedOf(c, id, i + 1), seen[3].includes(id) ? seen[3].indexOf(id) - i : 'new'));
});

test('champions meet for each other\'s belts, up to all four', () => {
  const c = make(), w = c.world, [a, b] = ranking(w).filter(f => !(f.free > 0));
  c.pro = c.me.pro = true;
  c.me.pts = 1800;
  c.history = [{ result: 'W', pro: true, foe: 'x' }];
  Object.assign(w.champs, { wba: ME, wbc: ME, ibf: a.id, wbo: a.id, nat: null, cont: null });
  c.reigns = ['wba', 'wbc'].map(title => ({ title, from: 0, to: null, defences: 0 }));
  let o;
  while (!o) { refreshOffers(c); o = c.offers.find(x => x.foe === a.id); }
  assert.deepEqual([...o.titles].sort(), [...ORGS].sort());
  assert.equal(o.event, 'Undisputed title fight');
  w.champs.wbo = b.id;
  c.offers = [];
  for (o = null; !o; refreshOffers(c)) o = c.offers.find(x => x.foe === b.id);
  assert.deepEqual([o.titles, o.event], [['wba', 'wbc', 'wbo'], 'Unification fight']);
  sign(c, { ...o, weeks: 1 });
  camp(c);
  let out = finish(c, 0);
  assert.deepEqual([out.won, out.undisputed], [['wbo'], false]);
  assert.deepEqual(c.reigns.map(r => r.defences), [1, 1, 0]);
  c.offers = [];
  c.me.free = 0;
  sign(c, { ...o, foe: w.champs.ibf, titles: [...ORGS], weeks: 1 });
  camp(c);
  out = finish(c, 0);
  assert.deepEqual([out.won, out.undisputed, worldBelts(w, ME).length], [['ibf'], true, 4]);
  for (let i = 0; i < 60; i++) { c.money = 1000; spendWeek(c, 'rest'); }
  assert.equal(worldBelts(w, ME).length, 4, 'nobody takes them from you outside the ring');
});

test('the one world title of an older career becomes four belts in the same hands', () => {
  for (const mine of [true, false]) {
    const c = make(), w = c.world, foe = ranking(w)[0].id, champ = mine ? ME : foe;
    c.pro = c.me.pro = true;
    for (const t of ORGS) delete w.champs[t];
    w.champs.world = champ;
    w.past.reigns = w.past.reigns.filter(r => !ORGS.includes(r.t));
    w.past.reigns.push({ t: 'world', id: champ, from: -30, to: null, def: 2 });
    if (mine) c.reigns.push({ title: 'world', from: -30, to: null, defences: 2 });
    c.fight = { foe, rounds: 12, weeks: 3, week: 3, signed: 0, purse: 1, venue: 'x', event: mine ? 'World title defence' : 'World title fight', titles: ['world'] };
    c.offers = [];
    upgrade(c); upgrade(c);
    assert.deepEqual(worldBelts(w, champ), ORGS);
    assert.ok(!('world' in w.champs));
    assert.deepEqual([c.fight.titles, c.fight.event], [ORGS, mine ? 'Undisputed title defence' : 'Undisputed title fight']);
    assert.equal(c.reigns.filter(r => r.to === null).length, mine ? 4 : 0);
    camp(c);
    const out = finish(c, 0);
    assert.equal(out.won.length, mine ? 0 : 4);
    assert.equal(worldBelts(w, ME).length, 4);
  }
});

test('you rest too: 4 weeks after a decision, 11 after being stopped, longer as a champion', () => {
  const night = (outcome, belts = []) => {
    const c = make();
    c.pro = c.me.pro = true;
    c.world.champs.nat = null;
    for (const t of belts) { crown(c.world, t, ME, 0); c.reigns.push({ title: t, from: 0, to: null, defences: 0 }); }
    c.fight = { foe: ranking(c.world)[30].id, rounds: 8, weeks: 1, week: 0, signed: 0, purse: 1, venue: 'x', event: 'x', titles: belts };
    openBout(c).outcome = { round: 8, hand: 6, totals: [77, 75], ...outcome };
    return [c, closeBout(c)];
  };
  for (const winner of [0, 1, -1]) {
    const [c, out] = night({ winner, method: winner < 0 ? 'Draw' : 'Decision' });
    assert.equal(out.layoff, 4);
    assert.equal(layoffOf(c), 4);
    assert.ok(c.offers.length && c.offers.every(o => o.weeks >= 4));
    assert.equal(sign(c, { ...c.offers[0], weeks: 3 }), false);
    assert.equal(sign(c, c.offers[0]), true); // the lay-off is the camp
  }
  for (const method of ['KO', 'Retired']) {
    const [c, out] = night({ winner: 1, method });
    assert.ok(out.layoff >= 11 && out.layoff <= 14);
    assert.ok(c.offers.every(o => o.weeks >= 11) && !canDo(c, 'spar'));
  }
  const champs = Array.from({ length: 25 }, () => night({ winner: 0, method: 'Decision' }, ['wba'])[1].layoff);
  assert.ok(champs.every(n => n >= 4 && n <= 12) && champs.filter(n => n >= 8).length > 10, champs.join());
});

test('your country gets its fair share of professionals, and a national champion only defends against his own', () => {
  for (const country of ['CZ', 'US']) {
    const c = createCareer({ first: 'A', last: 'B', nick: '', country, division: 'welter', look: null }), fair = fairShare(country);
    const men = c.world.list.filter(f => f.pro && f.country === country).length, past = c.world.past.people;
    assert.ok(men >= HOME.pro && men <= fair + 8, `${country}: ${men}, fair ${fair}`);
    assert.ok(past.filter(p => p.country === country).length / past.length < fair / PROS + 0.08);
    assert.equal(byId(c.world, c.world.champs.nat).country, country);
    Object.assign(c.me, { pro: true, pts: byId(c.world, c.world.champs.nat).pts, w: 12 });
    Object.assign(c, { pro: true });
    c.world.champs.nat = c.me.id;
    let defences = 0;
    for (let i = 0; i < 40; i++) {
      refreshOffers(c);
      for (const o of c.offers.filter(x => x.titles.includes('nat'))) { defences++; assert.equal(byId(c.world, o.foe).country, country); }
    }
    assert.ok(defences >= 20, `${defences}`);
    c.me.pts += 900;
    for (let i = 0; i < 20; i++) { refreshOffers(c); assert.ok(c.offers.length >= 3 && !c.offers.some(o => o.titles.includes('nat')), 'he has outgrown them'); }
  }
});
