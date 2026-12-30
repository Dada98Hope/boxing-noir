import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBout, createCareer, isFightWeek, openBout, sign, spendWeek, turnPro, outdated, upgrade, yearOf } from '../public/js/career/career.js';
import { FORMULA, boutsOf, countryTable, everyone, goatPoints, goats, ledger, lineage, personOf, recordBook, statsOf, yearbook } from '../public/js/career/legacy.js';
import { ME, ORGS, YEAR, createWorld, fullName, isWorld, logFight, ranking, unpack } from '../public/js/career/world.js';
import { NATIONS } from '../public/js/data/nations.js';
import { FEATURES, face, lookOf } from '../public/js/ui/face.js';

const make = () => createCareer({ first: 'Jan', last: 'Novak', nick: 'Test', country: 'CZ', division: 'welter', look: {} });
const c = make();
const proFight = (career, winner, title = null) => {
  career.me.free = 0; // no lay-offs here
  sign(career, { ...career.offers.at(-1), weeks: 1, titles: title ? Object.keys(career.world.champs).filter(t => isWorld(t) && career.world.champs[t] === career.world.champs[title]) : [], ...(title ? { foe: career.world.champs[title] } : {}) });
  while (!isFightWeek(career)) spendWeek(career, 'rest');
  const foe = career.fight.foe, t = openBout(career);
  t.outcome = { winner, method: 'KO', round: 2, hand: 1, totals: [10, 9] };
  closeBout(career);
  return foe;
};

test('every world has its own past of 75 years or more', () => {
  const other = make();
  for (const x of [c, other]) assert.ok(x.world.past.from <= -75 * YEAR && x.world.past.from >= -110 * YEAR);
  assert.notEqual(fullName(goats(c)[0].f), fullName(goats(other)[0].f));
  const all = everyone(c);
  assert.ok(all.length > 600, `${all.length} professionals`);
  assert.equal(new Set(all.map(f => f.id)).size, all.length);
  assert.ok(new Set(all.map(f => f.style)).size === 60 && new Set(all.map(f => f.temper)).size === 22);
});

test('records are made fight by fight, and the books agree with them', () => {
  const map = ledger(c);
  for (const f of ranking(c.world)) {
    const s = map.get(f.id);
    assert.deepEqual(s ? [s.w, s.l, s.d, s.ko] : [0, 0, 0, 0], [f.w, f.l, f.d, f.ko], fullName(f));
  }
  const { fights } = c.world.past;
  for (let i = 4; i < fights.length; i += 4) assert.ok(fights[i] >= fights[i - 4], 'in order');
  const s = goats(c)[0];
  assert.equal(boutsOf(c, s.id).length, s.n);
});

test('reigns follow on from each other', () => {
  assert.ok(lineage(c, 'world').length > 5 && lineage(c, 'world')[0].to === (1963 - 2027) * YEAR, 'one title until 1963');
  for (const t of ['nat', 'cont', ...ORGS]) {
    const reigns = lineage(c, t).reverse();
    assert.ok(reigns.length > 20, `${t}: ${reigns.length}`);
    reigns.forEach((r, i) => {
      assert.ok(personOf(c, r.id));
      if (i) assert.ok(reigns[i - 1].to !== null && reigns[i - 1].to <= r.from);
    });
    assert.equal(reigns.at(-1).id, c.world.champs[t]);
    assert.equal(reigns.at(-1).to, null);
    if (t === 'nat') assert.ok(reigns.every(r => personOf(c, r.id).country === 'CZ'));
  }
});

test('the GOAT ladder adds up its formula', () => {
  const list = goats(c), s = list[0];
  assert.equal(s.pts, Math.round(FORMULA.reduce((n, x) => n + x.of(s) * x.each, 0)));
  for (let i = 1; i < list.length; i++) assert.ok(list[i - 1].pts >= list[i].pts);
  assert.ok(goatPoints({ ...s, world: { won: s.world.won + 1, def: s.world.def } }) > s.pts);
  assert.ok(list.slice(0, 10).every(x => x.world.won), 'the very best were world champions');
});

test('record book, yearbooks and nations hold together', () => {
  for (const [name, list] of recordBook(c)) assert.ok(list.length, name);
  let n = 0;
  for (let y = yearOf(c.world.past.from); y <= yearOf(c.week); y++) n += yearbook(c, y).n;
  assert.equal(n, c.world.past.fights.length / 4);
  assert.equal(countryTable(c).reduce((s, x) => s + x.men, 0), ledger(c).size);
});

test('your own fights and titles go into the books', () => {
  const x = make();
  while (x.week < 2 * YEAR) spendWeek(x, x.fatigue > 40 ? 'rest' : 'work');
  assert.equal(statsOf(x, ME), undefined);
  turnPro(x);
  const beaten = proFight(x, 0);
  assert.equal(statsOf(x, ME).w, 1);
  assert.equal(boutsOf(x, beaten)[0].foe, ME);
  assert.equal(boutsOf(x, beaten)[0].result, 'L');
  const champ = x.world.champs.wbc;
  proFight(x, 0, 'wbc');
  const me = statsOf(x, ME);
  assert.deepEqual([me.w, me.world.won, me.champs, me.titleW], [2, 1, 1, 1]);
  assert.equal(lineage(x, 'wbc')[1].id, champ);
  assert.notEqual(lineage(x, 'wbc')[1].to, null);
  // Lose it again: a defence that failed is no defence.
  x.me.free = 0;
  sign(x, { ...x.offers.at(-1), weeks: 1, titles: ORGS.filter(t => x.world.champs[t] === ME) });
  while (!isFightWeek(x)) spendWeek(x, 'rest');
  const t = openBout(x);
  t.outcome = { winner: 1, method: 'Decision', round: 12, hand: 1, totals: [110, 118] };
  closeBout(x);
  assert.equal(statsOf(x, ME).world.def, 0);
  assert.equal(lineage(x, 'wbc')[0].id, x.world.champs.wbc);
});

test('a career from before the past existed gets one and loses nothing', () => {
  const x = make();
  while (x.week < 2 * YEAR) spendWeek(x, 'rest');
  turnPro(x);
  proFight(x, 0); proFight(x, 1);
  delete x.world.past;
  for (const f of x.world.list) if (f.pro) { f.w += 5; f.l += 3; } // records as they used to be made up
  const before = ranking(x.world).map(f => [f.id, f.w, f.l]);
  upgrade(x);
  assert.deepEqual(ranking(x.world).map(f => [f.id, f.w, f.l]), before);
  const map = ledger(x);
  for (const f of ranking(x.world)) assert.deepEqual([map.get(f.id).w, map.get(f.id).l, map.get(f.id).ko], [f.w, f.l, Math.max(f.ko, map.get(f.id).ko)], fullName(f));
  assert.deepEqual([statsOf(x, ME).w, statsOf(x, ME).l], [1, 1]);
  assert.equal(lineage(x, 'wba')[0].id, x.world.champs.wba);
  for (let i = 0; i < 60; i++) spendWeek(x, 'rest');
  assert.ok(ledger(x).size > 600);
});

test('every nation has plenty of its own names, towns and halls', () => {
  for (const [k, n] of Object.entries(NATIONS)) {
    assert.ok(n.first.length >= 70 && n.last.length >= 80 && n.cities.length >= 10, k);
    assert.equal(n.venues.length, 4, k);
    assert.ok([...n.first, ...n.last, ...n.cities, ...n.venues.flat()].every(x => x && !/[_|]/.test(x)), k);
    assert.equal(new Set(n.first).size, n.first.length, k);
    // Only Korea repeats surnames, on purpose: Kim, Lee and Park are that common.
    const twice = [...new Set(n.last.filter((x, i) => n.last.indexOf(x) !== i))].sort();
    assert.deepEqual(twice, k === 'KR' ? ['Choi', 'Jung', 'Kang', 'Kim', 'Lee', 'Park', 'Yoon'] : [], k);
  }
});

test('every choice of every feature draws a face, old saves included', () => {
  const old = { skin: 3, hair: 2, color: 2, beard: 0, jaw: 0, brow: 0, nose: 0 };
  assert.ok(!/undefined|NaN/.test(face(old)));
  for (const x of FEATURES) for (let i = 0; i < x.n; i++) for (const guard of [false, true]) {
    const svg = face({ ...old, [x.key]: i }, { guard, health: i % 2 ? 100 : 15 });
    assert.ok(!/undefined|NaN/.test(svg), `${x.name} ${i}`);
  }
  for (let i = 0; i < 300; i++) assert.ok(!/undefined|NaN/.test(face(lookOf(`f${i}`, Object.keys(NATIONS)[i % 28], 17 + i % 25))));
});

test('everyone has his weeks off: 4 after a fight, 11 after being stopped', () => {
  const w = createWorld({ country: 'CZ', years: 75 }), last = {}, off = {}, year = {}, { fights } = w.past;
  for (let i = 0; i < fights.length; i += 4) for (const id of [fights[i + 1], fights[i + 2]]) {
    if (id in last) assert.ok(fights[i] - last[id] > off[id], `${fights[i] - last[id]} weeks, ${off[id]} off`);
    last[id] = fights[i];
    off[id] = id === fights[i + 2] && ['KO', 'Retired'].includes(unpack(fights[i + 3]).method) ? 11 : 4;
    const key = `${id} ${Math.floor(fights[i] / 52)}`;
    assert.ok((year[key] = (year[key] || 0) + 1) <= 13);
  }
  assert.ok(fights.length / 4 / 75 > 200, 'there is still plenty of boxing');
});

test('the log remembers which belts were at stake', () => {
  const w = { past: { fights: [] } };
  logFight(w, { week: 5, a: 'f1', b: 'f2', method: 'KO', round: 7, rounds: 12, titles: ['wba', 'wbo'], held: 3 });
  logFight(w, { week: 6, a: 'f1', b: 'f2', method: 'Draw', round: 15, rounds: 15, titles: ['world'], held: 1 });
  logFight(w, { week: 7, a: 'f1', b: 'f2', method: 'Decision', round: 8, rounds: 8 });
  assert.deepEqual([3, 7, 11].map(i => unpack(w.past.fights[i])), [
    { method: 'KO', title: 'world', belts: ['wba', 'wbo'], round: 7, rounds: 12, held: 3 },
    { method: 'Draw', title: 'world', belts: ['world'], round: 15, rounds: 15, held: 1 },
    { method: 'Decision', title: null, belts: [], round: 8, rounds: 8, held: 0 }]);
});

test('collecting belts is one time as champion, and undisputed counts once', () => {
  const at = (t, from, to, more) => ({ t, id: 'f1', from, to, def: 0, ...more });
  const f = { id: 'f1', first: 'A', last: 'B', country: 'CZ', born: -2000, pro: true };
  const book = reigns => ledger({ id: String(Math.random()), week: 200, pro: false, world: { list: [f], past: { from: 0, people: [], fights: [1, 1, 2, 1 << 0 | 8 << 4 | 8 << 8], reigns: reigns[0].t === 'world' ? reigns : [...ORGS.map(t => ({ t, id: 'f9', from: 0, to: 10, def: 0 })), ...reigns] } } }).get('f1');
  let s = book([at('wba', 10, 100), at('wbc', 30, 100), at('ibf', 50, 100), at('wbo', 50, 60), at('wbo', 120, null)]);
  assert.deepEqual([s.world.won, s.extra, s.undisputed, s.worldWeeks, s.longest], [2, 3, 1, 170, 90]);
  assert.deepEqual(s.belts, { wba: 1, wbc: 1, ibf: 1, wbo: 2 });
  s = book([at('world', 10, 80), ...ORGS.map(t => at(t, 80, null, { split: 1 }))]); // the old title splits in his hands
  assert.deepEqual([s.world.won, s.extra, s.undisputed, s.worldWeeks], [1, 0, 0, 190]);
});

test('a career from the poker days goes on: a fight under way starts again, a finished one counts', () => {
  const make = () => {
    const c = createCareer({ first: 'Jan', last: 'Novak', nick: '', country: 'CZ', division: 'welter', look: {} });
    sign(c, { ...c.offers[0], weeks: 1 });
    while (!isFightWeek(c)) spendWeek(c, 'rest');
    // What a poker fight looked like in a save.
    c.tend = { hands: 9, vpip: 5, pfr: 2, aggActs: 3, callActs: 2 };
    delete c.moves;
    const p = id => ({ id, isHero: !id, name: 'x', stack: 60, startStack: 100, corner: 0, cards: [], bet: 0, totalBet: 4, folded: false, confidence: 55, tilt: 0 });
    c.bout = { v: 1, rounds: 3, hands: 6, round: 2, hand: 3, handNum: 9, cards: [[10, 9]], nets: [5], phase: 'act', deck: [], board: [], outcome: null, players: [p(0), p(1)], log: [], red: 0, knockdowns: [0, 0], downs: [0, 0] };
    return c;
  };
  const c = make(), foe = c.fight.foe;
  assert.ok(outdated(c));
  upgrade(c);
  assert.ok(!outdated(c) && !('tend' in c));
  assert.deepEqual([c.bout, c.fight.foe, isFightWeek(c)], [null, foe, true]);
  assert.equal(openBout(c).style, 'box');

  const done = make();
  done.bout.outcome = { winner: 0, method: 'KO', round: 2, hand: 3, totals: [10, 9] };
  upgrade(done);
  assert.ok(!outdated(done));
  closeBout(done);
  assert.deepEqual([done.me.w, done.me.ko, done.fight, done.bout], [1, 1, null, null]);
});
