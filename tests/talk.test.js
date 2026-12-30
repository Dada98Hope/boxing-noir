import test from 'node:test';
import assert from 'node:assert/strict';
import { CALL, CORNER, QUIET, SHOUTS, STOOL, TELLS, WHY } from '../public/js/data/ringtalk.js';
import { LINES } from '../public/js/data/lines.js';
import { MOVES } from '../public/js/data/ringcraft.js';
import { boxCorner, createBoxing, exchange, startExchange } from '../public/js/engine/box.js';
import { plan, remember } from '../public/js/engine/boxbot.js';
import { someone } from '../tools/balance.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { acrossHtml, boxAdvice, countText, describe, introHtml, line, roundLine, tellHtml } = await import('../public/js/ui/boxing.js');
const { app } = await import('../public/js/app.js');
const foe = { last: 'O’Neil' }, clean = s => { assert.ok(s && !/undefined|NaN|null|\{|\}/.test(s), s); return s; };

test('no line comes back before the others have had their turn', () => {
  const list = ['a', 'b', 'c', 'd'], got = Array.from({ length: 400 }, () => line(list));
  for (let i = 0; i < 400; i += 4) assert.equal(new Set(got.slice(i, i + 4)).size, 4);
  for (let i = 1; i < 400; i++) assert.notEqual(got[i], got[i - 1]);
});

test('a tell belongs to one move only, and nothing else sounds like one', () => {
  const tells = MOVES.flatMap(m => TELLS[m]), quiet = Object.values(QUIET).flat();
  assert.equal(new Set([...tells, ...quiet]).size, tells.length + quiet.length);
  for (const m of MOVES) assert.ok(TELLS[m].length >= 34 && SHOUTS[m].length >= 5, m);
});

test('every punch line shows its numbers, yours first', () => {
  assert.ok(new Set(Object.values(CALL).flat()).size >= 300);
  for (const [key, list] of Object.entries(CALL)) for (const s of list) {
    const want = /^(hold|wait|.*Whiff)$/.test(key) ? '' : /^trade(Won|Lost)$|BlockJab|SlipBody/.test(key) ? 'np' : key.startsWith('he') ? 'p' : 'n';
    assert.equal([...s.matchAll(/\{([np])\}/g)].map(x => x[1]).join(''), want, `${key}: ${s}`);
  }
});

test('whole fights are told without gaps, and with plenty of variety', () => {
  const heads = [], talks = [];
  for (let i = 0; i < 150; i++) {
    app.cfg.hints = i % 3 > 0;
    const t = createBoxing({ fighters: [{ ...someone(), isHero: true }, someone()], rounds: [3, 6, 12][i % 3], power: 'middle', scouted: 2 });
    clean(introHtml(t, { venue: 'York, Hall', titles: i % 2 ? ['nat'] : [] }, { last: 'Me' }, foe, s => (s ? 'red' : 'blue')));
    while (!t.outcome) {
      if (t.phase === 'corner') { boxCorner(t); talks.push(clean(boxAdvice(t))); clean(acrossHtml(t, foe)); continue; }
      if (!t.hand) clean(roundLine(t));
      startExchange(t, [plan(t, 0), plan(t, 1)]);
      const tell = t.tell, said = clean(tellHtml(t, foe)), before = t.players.map(p => p.prev?.move);
      assert.equal(said.includes('class="tell"'), !!tell);
      if (tell) assert.ok(TELLS[tell.move].some(x => said.includes(x)));
      exchange(t, null);
      remember(t, before);
      heads.push(clean(describe(t, foe)).split('<small>')[0].replace(/\d+/g, ''));
    }
  }
  for (let n = 1; n <= 10; n++) { clean(countText(0, n, foe)); clean(countText(1, n, foe)); }
  assert.ok(new Set(heads).size > 110, `${new Set(heads).size}`);
  assert.ok(new Set(talks).size > talks.length * 0.95);
  for (const pair of Object.keys(WHY)) assert.equal(pair, pair.split(' ').sort().join(' '));
  for (const x of [...Object.values(STOOL), ...Object.values(CORNER)]) assert.ok(x.length);
  for (const x of Object.values(LINES)) for (const k of ['intro', 'hit', 'hurt', 'bell']) assert.ok(x[k].length >= 6);
});
