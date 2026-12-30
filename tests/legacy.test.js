import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBout, createCareer, isFightWeek, openBout, sign, spendWeek, turnPro, upgrade, yearOf } from '../public/js/career/career.js';
import { FORMULA, boutsOf, countryTable, everyone, goatPoints, goats, ledger, lineage, personOf, recordBook, statsOf, yearbook } from '../public/js/career/legacy.js';
import { ME, YEAR, createWorld, fullName, ranking } from '../public/js/career/world.js';
import { NATIONS } from '../public/js/data/nations.js';
import { FEATURES, face, lookOf } from '../public/js/ui/face.js';

const make = () => createCareer({ first: 'Jan', last: 'Novak', nick: 'Test', country: 'CZ', division: 'welter', look: {} });
const c = make();
const proFight = (career, winner, title = null) => {
  sign(career, { ...career.offers.at(-1), weeks: 1, titles: title ? [title] : [], ...(title ? { foe: career.world.champs[title] } : {}) });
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
  assert.ok(new Set(all.map(f => f.style)).size === 30 && new Set(all.map(f => f.temper)).size === 10);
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
  for (const t of ['nat', 'cont', 'world']) {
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
  const champ = x.world.champs.world;
  proFight(x, 0, 'world');
  const me = statsOf(x, ME);
  assert.deepEqual([me.w, me.world.won, me.champs, me.titleW], [2, 1, 1, 1]);
  assert.equal(lineage(x, 'world')[1].id, champ);
  assert.notEqual(lineage(x, 'world')[1].to, null);
  // Lose it again: a defence that failed is no defence.
  sign(x, { ...x.offers.at(-1), weeks: 1, titles: ['world'] });
  while (!isFightWeek(x)) spendWeek(x, 'rest');
  const t = openBout(x);
  t.outcome = { winner: 1, method: 'Decision', round: 12, hand: 1, totals: [110, 118] };
  closeBout(x);
  assert.equal(statsOf(x, ME).world.def, 0);
  assert.equal(lineage(x, 'world')[0].id, x.world.champs.world);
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
  assert.equal(lineage(x, 'world')[0].id, x.world.champs.world);
  for (let i = 0; i < 60; i++) spendWeek(x, 'rest');
  assert.ok(ledger(x).size > 600);
});

test('every nation has plenty of its own names, towns and halls', () => {
  for (const [k, n] of Object.entries(NATIONS)) {
    assert.ok(n.first.length >= 70 && n.last.length >= 80 && n.cities.length >= 10, k);
    assert.equal(n.venues.length, 4, k);
    assert.ok([...n.first, ...n.last, ...n.cities, ...n.venues.flat()].every(x => x && !/[_|]/.test(x)), k);
    assert.equal(new Set(n.last).size, n.last.length, k);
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

test('nobody boxes twice within a month, and nobody boxes every week', () => {
  const w = createWorld({ country: 'CZ', years: 75 }), last = {}, year = {}, { fights } = w.past;
  for (let i = 0; i < fights.length; i += 4) for (const id of [fights[i + 1], fights[i + 2]]) {
    if (id in last) assert.ok(fights[i] - last[id] >= 4, `${fights[i] - last[id]} weeks`);
    last[id] = fights[i];
    const key = `${id} ${Math.floor(fights[i] / 52)}`;
    assert.ok((year[key] = (year[key] || 0) + 1) <= 13);
  }
  assert.ok(fights.length / 4 / 75 > 200, 'there is still plenty of boxing');
});
