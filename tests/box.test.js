import test from 'node:test';
import assert from 'node:assert/strict';
import { CRAFT, GUIDE, MOVES } from '../public/js/data/ringcraft.js';
import { PERSONALITIES, TEMPERS } from '../public/js/data/styles.js';
import { CLINCHES, FULL_GAS, allowed, boxCorner, createBoxing, exchange, impact, riseChance, startExchange } from '../public/js/engine/box.js';
import { feints, plan, remember } from '../public/js/engine/boxbot.js';
import { closeBout, createCareer, isFightWeek, openBout, scoutReport, sign, spendWeek } from '../public/js/career/career.js';
import { someone } from '../tools/balance.js';
import { WAYS, playBoxing } from '../tools/balance-box.js';

const two = (o = {}) => createBoxing({ fighters: [{ name: 'A', isHero: true }, someone('tag')], rounds: 4, power: 'middle', ...o });
const go = (t, mine, his, random = () => 0.5) => { startExchange(t, [null, { move: his }]); return exchange(t, mine, random); };
const net = (a, b) => { const { hurt } = impact(two(), [a, b]); return hurt[1] - hurt[0]; };

test('every move beats something and loses to something', () => {
  assert.ok(net('slip', 'power') > 10 && net('jab', 'slip') > 5 && net('body', 'block') > 5 && net('body', 'clinch') > 5 && net('block', 'jab') > 0 && net('jab', 'body') > 0);
  assert.equal(impact(two(), ['power', 'slip']).hurt[1], 0);
  for (const m of MOVES) assert.ok(MOVES.some(x => net(m, x) < 0), m);
});

test('what the guide says is true', () => {
  for (const [m, { beats, loses }] of Object.entries(GUIDE)) {
    for (const x of beats) assert.ok(net(m, x) > 0, `${m} beats ${x}`);
    for (const x of loses) assert.ok(net(m, x) < 0, `${m} loses to ${x}`);
  }
});

test('big punches tire you, and a tired man hits softer and is hurt more', () => {
  const t = two();
  go(t, 'power', 'jab');
  assert.ok(t.players[0].gas < t.players[1].gas);
  const fresh = impact(two(), ['jab', 'jab']), tired = two();
  tired.players[0].gas = 0;
  const now = impact(tired, ['jab', 'jab']);
  assert.ok(now.hurt[1] < fresh.hurt[1] && now.hurt[0] > fresh.hurt[0]);
  assert.ok(impact(two(), ['body', 'block']).gas[1] > impact(two(), ['jab', 'block']).gas[1]);
});

test('the referee allows two clinches a round', () => {
  const t = two();
  for (let i = 0; i < CLINCHES; i++) go(t, 'clinch', 'block');
  assert.ok(!allowed(t, 0).includes('clinch'));
  startExchange(t, [null, { move: 'jab' }]);
  assert.throws(() => exchange(t, 'clinch'));
  exchange(t, 'jab', () => 0.5);
  while (t.phase !== 'corner') go(t, 'block', 'block');
  boxCorner(t);
  assert.ok(allowed(t, 0).includes('clinch'));
});

test('with no health left you go down, and may beat the count', () => {
  const low = () => { const t = two(); t.players[0].stack = 1; return t; };
  const up = low(), a = go(up, 'jab', 'jab', () => 0.1);
  assert.deepEqual([a.down, a.ko, up.outcome], [0, false, null]);
  assert.ok(up.players[0].stack >= 9);
  const out = low(), b = go(out, 'jab', 'jab', () => 0.99);
  assert.equal(b.ko, true);
  assert.deepEqual([out.outcome.winner, out.outcome.method, out.outcome.round], [1, 'KO', 1]);
  const t = two(), first = riseChance(t, t.players[0]);
  t.knockdowns[0] = 2;
  assert.ok(riseChance(t, t.players[0]) < first);
  const third = low();
  third.downs[0] = 2;
  assert.equal(go(third, 'jab', 'jab', () => 0.1).ko, true);
  const both = two();
  both.players.forEach(p => { p.stack = 1; });
  go(both, 'jab', 'jab', () => 0.99);
  assert.ok(both.outcome.winner >= 0 && both.players[both.outcome.winner].stack > 0);
});

test('whole fights keep to the rules, and can be saved at any moment', () => {
  for (let i = 0; i < 300; i++) {
    let t = createBoxing({ fighters: [someone(), someone()], rounds: [3, 8, 12][i % 3], power: ['light', 'middle', 'heavy'][i % 3], amateur: i % 3 === 0 });
    let steps = 0;
    while (!t.outcome) {
      t = JSON.parse(JSON.stringify(t));
      if (t.phase === 'corner') boxCorner(t);
      else {
        const was = t.players.map(p => p.stack), before = t.players.map(p => p.prev?.move);
        startExchange(t, [plan(t, 0), plan(t, 1)]);
        t = JSON.parse(JSON.stringify(t));
        const r = exchange(t, null);
        remember(t, before);
        t.players.forEach((p, k) => { if (r.down !== k) assert.ok(p.stack <= was[k] && p.stack > 0); });
      }
      assert.ok(t.players.every(p => p.stack >= 0 && p.stack <= 100 && p.gas >= 0 && p.gas <= FULL_GAS && Number.isInteger(p.stack)));
      assert.ok(t.hand <= t.hands && ++steps < 200);
    }
    if (t.outcome.method !== 'KO') assert.equal(t.cards.length, t.rounds);
    if (t.amateur) assert.notEqual(t.outcome.winner, -1);
  }
});

test('all thirty styles know how to box', () => {
  assert.deepEqual(Object.keys(CRAFT).sort(), PERSONALITIES.map(p => p.id).sort());
  assert.equal(new Set(Object.values(CRAFT).map(x => x.name)).size, 60);
  for (const x of Object.values(CRAFT)) assert.ok(x.mix.length === MOVES.length && x.mix.every(n => n > 0) && MOVES.includes(x.habit[1]));
});

test('tells are mostly true, and never about a move nobody made up his mind on', () => {
  let shown = 0, lies = 0;
  for (let i = 0; i < 6000; i++) {
    const t = two({ scouted: 4 }), p = plan(t, 1);
    assert.equal(p.feint || false, p.tell !== null && p.tell !== p.move);
    if (p.tell) { shown++; if (p.feint) lies++; }
  }
  assert.ok(shown > 1200 && shown < 2700, `${shown}`);
  assert.ok(Math.abs(lies / shown - feints(someone('tag').trait)) < 0.12);
});

test('one trick doesn’t beat them, reading them does', () => {
  const rate = way => { let w = 0; for (let i = 0; i < 500; i++) if (playBoxing({ fighters: [{ name: 'you', isHero: true }, someone()], rounds: 8, power: 'middle', scouted: 4 }, WAYS[way]).outcome.winner === 0) w++; return w / 500; };
  for (const m of MOVES.slice(0, 5)) assert.ok(rate(`only ${m}`) < 0.32, m);
  assert.ok(rate('jab, power') < 0.2);
  assert.ok(rate('knows the habit') > rate('random') + 0.15);
});

test('a career takes a boxing fight as well as a poker one', () => {
  const c = createCareer({ first: 'Jan', last: 'Novak', nick: '', country: 'CZ', division: 'welter', look: {} });
  for (const style of ['box', 'poker', 'box']) {
    c.me.free = 0;
    sign(c, { ...c.offers[0], weeks: 1 });
    while (!isFightWeek(c)) spendWeek(c, 'rest');
    const t = openBout(c, Math.random, style);
    assert.equal(t.style === 'box', style === 'box');
    if (style === 'box') { startExchange(t, [null, plan(t, 1)]); exchange(t, 'jab'); }
    t.outcome ||= { winner: 0, method: 'Decision', round: 3, hand: 6, totals: [30, 27] };
    closeBout(c);
  }
  assert.equal(c.moves.jab, 2);
  assert.ok(Object.values(c.tend).every(Number.isFinite));
  for (const f of c.world.list.slice(0, 80)) {
    const film = scoutReport(f, 4, 'box');
    assert.equal(film.length, 4);
    assert.ok(film.every(x => x.stats || x.text.length > 10) && !JSON.stringify(film).includes('undefined'));
  }
});

test('fights end early about as often as in real boxing, at every length', async () => {
  const { playBoxing } = await import('../tools/balance-box.js');
  const { someone: man } = await import('../tools/balance.js');
  const { STOPPED } = await import('../public/js/engine/bout.js');
  for (const [power, rounds] of [['light', 4], ['light', 10], ['middle', 6], ['middle', 12], ['heavy', 8], ['amateur', 3]]) {
    const amateur = power === 'amateur', n = 700;
    let ko = 0;
    for (let i = 0; i < n; i++) if (playBoxing({ fighters: [man(), man()], rounds, power: amateur ? 'middle' : power, amateur }).outcome.method === 'KO') ko++;
    assert.ok(Math.abs(ko / n - STOPPED[power]) < 0.1, `${power} ${rounds}: ${ko / n}`);
  }
});

test('sixty styles and twenty-two temperaments, all of them different', async () => {
  const { LINES } = await import('../public/js/data/lines.js'), { MOVES: moves, PLAN_B, planText } = await import('../public/js/data/ringcraft.js');
  const { planB, weigh } = await import('../public/js/engine/boxbot.js'), { traitOf } = await import('../public/js/engine/people.js');
  const all = Object.values(CRAFT), once = list => assert.equal(new Set(list).size, list.length);
  assert.equal(all.length, 60);
  for (const list of [all.map(x => x.name), all.map(x => x.desc), all.map(x => String(x.mix)), PERSONALITIES.map(p => p.id), PERSONALITIES.map(p => p.name), PERSONALITIES.map(p => p.desc)]) once(list);
  for (const x of all) {
    assert.equal(x.mix.length, moves.length);
    if (x.from) { assert.ok(PLAN_B[x.from] && Object.keys(x.shift).every(m => moves.includes(m)), x.name); assert.ok(!/undefined/.test(planText(x))); }
  }
  assert.deepEqual(TEMPERS.map(t => t.id).sort(), Object.keys(LINES).sort());
  assert.equal(TEMPERS.length, 22);
  for (const p of PERSONALITIES) assert.ok(scoutReport({ id: 'x', style: p.id, temper: 'gloomy' }, 4, 'box').at(-1).text.includes(planText(CRAFT[p.id])), p.id);
  // The Finisher only turns into one when there is something to finish.
  const t = createBoxing({ fighters: [{ name: 'A', isHero: true }, { name: 'B', trait: traitOf('finisher', 'dry', 'B') }], rounds: 6, power: 'middle' });
  const swing = () => { const w = weigh(t, 1); return w.find(x => x[0] === 'power')[1] / w.reduce((s, x) => s + x[1], 0); };
  t.hand = 1;
  const calm = swing();
  t.players[0].stack = 40;
  assert.ok(planB(t, 1) && swing() > calm * 1.3);
});
