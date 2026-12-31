// The live fight on screen: your thumbs, the clock that drives it, and what your corner and the film
// room say about it. The rules are in engine/live.js, the picture in stage.js; ring.js runs the evening.
import { app } from '../app.js';
import { foeCondition } from '../career/camp.js';
import { traitFor } from '../career/world.js';
import { HIS, SIGNS, YOURS, answerText, comboText, escapes, punchText } from '../data/signs.js';
import { bookOf, paceOf } from '../engine/livebook.js';
import { guard, habitsOf, press, step, tapsToRise } from '../engine/live.js';
import { $ } from './dom.js';
import { pic } from './boxing.js';
import { isSheetOpen } from './sheet.js';
import { sfx } from './sfx.js';

const upper = s => s[0].toUpperCase() + s.slice(1);
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* --------------------------------------------------------------- controls */

const FIST = '<path d="M15 16h15a8 8 0 018 8v2a8 8 0 01-8 8H15z" fill="currentColor" fill-opacity=".25"/>';
const PUNCH_PIC = {
  jab: pic(`${FIST}<path d="M8 17v16"/>`), cross: pic(`${FIST}<path d="M8 17v16M43 18v14"/>`),
  lhook: pic('<path d="M10 38C8 20 18 10 33 12M27 5l8 7-8 7"/>'), rhook: pic('<path d="M38 38C40 20 30 10 15 12M21 5l-8 7 8 7"/>'),
  upper: pic('<path d="M24 42V10M14 20L24 9l10 11"/>')
};
const KEYS = { q: 'lhook', w: 'upper', e: 'rhook', a: 'jab', d: 'cross' };
let aim = 'head', bound = false;

export const controlsHtml = () => {
  const b = k => `<button class="punch" data-punch="${k}">${PUNCH_PIC[k]}<span>${YOURS[k].name}</span></button>`;
  return `<div class="pad" id="pad" role="application" aria-label="Defence: hold to block, swipe left or right to slip, swipe down to duck"><i class="to-l">‹</i><i class="to-r">›</i><i class="to-d">⌄</i><b>Hold to block</b><span>Swipe to dodge</span></div>
    <div class="punches">${b('lhook')}${b('upper')}${b('rhook')}${b('jab')}<button class="punch aim" data-aim aria-pressed="${aim === 'body'}"><small>Aim</small><span>${upper(aim)}</span></button>${b('cross')}</div>`;
};
function setAim(to) {
  aim = to;
  const b = $('dock').querySelector('[data-aim]');
  if (!b) return;
  b.setAttribute('aria-pressed', aim === 'body');
  b.querySelector('span').textContent = upper(aim);
}

let bout = null, thumb = null;
const FAR = 20; // pixels that make a swipe
const punch = k => bout && press(bout, { k, body: aim === 'body' });
const dodge = (k, d) => {
  if (!bout) return;
  press(bout, { k, d });
  const pad = $('pad');
  if (pad) { pad.dataset.go = k === 'duck' ? 'd' : d < 0 ? 'l' : 'r'; setTimeout(() => { if (pad.dataset.go) delete pad.dataset.go; }, 160); }
};
const block = on => { if (bout) guard(bout, on); $('pad')?.classList.toggle('held', on); };

/** Everything reacts the moment a finger touches, not when it lets go. */
export function bindLive() {
  if (bound) return;
  bound = true;
  const dock = $('dock');
  dock.addEventListener('pointerdown', e => {
    const p = e.target.closest('[data-punch]'), pad = e.target.closest('#pad');
    if (p) { e.preventDefault(); punch(p.dataset.punch); p.classList.add('hit'); setTimeout(() => p.classList.remove('hit'), 110); }
    else if (e.target.closest('[data-aim]')) { e.preventDefault(); setAim(aim === 'head' ? 'body' : 'head'); }
    else if (pad) { e.preventDefault(); thumb = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { pad.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ } block(true); }
  });
  dock.addEventListener('pointermove', e => {
    if (thumb?.id !== e.pointerId) return;
    const dx = e.clientX - thumb.x, dy = e.clientY - thumb.y;
    if (Math.max(Math.abs(dx), dy) < FAR) return;
    if (dy > Math.abs(dx)) dodge('duck'); else dodge('slip', Math.sign(dx));
    Object.assign(thumb, { x: e.clientX, y: e.clientY }); // the next swipe starts here, without letting go
  });
  for (const x of ['pointerup', 'pointercancel']) dock.addEventListener(x, e => { if (thumb?.id === e.pointerId) { thumb = null; block(false); } });
  // Keyboards and screen readers press buttons without a finger.
  dock.addEventListener('click', e => { if (e.detail) return; const p = e.target.closest('[data-punch]'); if (p) punch(p.dataset.punch); else if (e.target.closest('[data-aim]')) setAim(aim === 'head' ? 'body' : 'head'); });
  dock.addEventListener('contextmenu', e => { if (bout) e.preventDefault(); });
  document.addEventListener('keydown', e => {
    if (!bout || isSheetOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'arrowup' || k === ' ') { e.preventDefault(); return block(true); }
    if (e.repeat) return;
    if (KEYS[k]) punch(KEYS[k]);
    else if (k === 's') setAim(aim === 'head' ? 'body' : 'head');
    else if (k === 'arrowleft') dodge('slip', -1);
    else if (k === 'arrowright') dodge('slip', 1);
    else if (k === 'arrowdown') { e.preventDefault(); dodge('duck'); }
  });
  document.addEventListener('keyup', e => { if (e.key === 'ArrowUp' || e.key === ' ') block(false); });
}

/* ----------------------------------------------------------------- engine */

/**
 * Runs from the walk to the ring until you leave it. The picture never stops; the fight only moves
 * while a round is on and nothing covers the ring.
 * @param {{t, stage, onEvent: (ev) => void, tell: (text: string) => void}} o
 */
export function createRunner({ t, stage, onEvent, tell }) {
  let alive = true, done = null, last = performance.now(), hold = 0, slow = 0, away = false, shown = '';
  const known = new Set(known4(t.scouted).map(i => habitsOf(t).book[i]?.sign));

  function hud() {
    const n = t.players.map(p => [Math.ceil(p.stack), Math.round(p.gas)]), sec = Math.ceil(t.clock), key = `${n} ${sec}`;
    if (key === shown) return;
    shown = key;
    n.forEach(([hp, gas], i) => {
      const el = $(i ? 'corner-foe' : 'corner-you'), num = el.querySelector('.health'), g = el.querySelector('.gas');
      num.textContent = hp;
      num.classList.toggle('low', hp <= 30);
      for (const x of ['.lag', '.now']) el.querySelector(x).style.setProperty('--w', `${Math.min(100, hp)}%`);
      el.querySelector('.extra').style.setProperty('--w', `${Math.max(0, Math.min(100, hp - 100))}%`);
      g.style.setProperty('--w', `${gas}%`);
      g.classList.toggle('low', gas < 40);
      el.querySelector('.gas-num').textContent = gas;
    });
    $('ring').classList.toggle('in-trouble', n[0][0] <= 25 && !t.outcome);
    const clock = $('clock');
    if (clock) { clock.textContent = `0:${String(sec).padStart(2, '0')}`; clock.classList.toggle('late', sec <= 10); }
    if (done && sec === 10) sfx.clapper();
  }

  function react(ev) {
    stage.react(ev);
    if (ev.e === 'hit') {
      sfx.punch(Math.min(1, ev.hard / (ev.seat ? 7 : 12)));
      if (ev.seat === 0) navigator.vibrate?.(30 + Math.min(120, ev.hard * 10));
      if (ev.seat === 1 && ev.how === 'open' && ev.hard > 3) slow = 0.05;
    } else if (ev.e === 'block') sfx.block();
    else if (ev.e === 'miss') { sfx.miss(); if (ev.perfect) { slow = 0.16; navigator.vibrate?.(12); } } else if (ev.e === 'slipped' || ev.e === 'air') sfx.miss();
    else if (ev.e === 'down') slow = 0.5;
    else if (ev.e === 'sign' && app.cfg.hints && known.has(ev.combo.sign)) { const s = ev.combo.steps[0]; tell(`${upper(punchText(s))}: ${answerText(s)}!`); }
    onEvent(ev);
  }

  function frame(now) {
    if (!alive) return;
    requestAnimationFrame(frame);
    let dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    const covered = isSheetOpen() || document.hidden;
    if (covered) { if (done && !away) { away = true; block(false); app.save(); } return; }
    if (away) { away = false; hold = 1.1; tell('Ready?'); }
    if (slow > 0) { slow -= dt; dt *= 0.25; }
    if (done && hold > 0) hold -= dt;
    else if (done) {
      // Small steps, so that a slow phone plays the same fight.
      for (let left = dt; left > 1e-6 && t.phase === 'live'; left -= 1 / 60) for (const ev of step(t, Math.min(left, 1 / 60))) react(ev);
      if (t.phase !== 'live') { const end = done; done = null; bout = null; block(false); end(t.phase === 'down' ? 'down' : 'bell'); }
    }
    const a = t.players[1].act;
    stage.draw(t, { dt, show: habitsOf(t).pace.show, calm: still(), cue: t.skill === 'easy' && a?.k === 'wind' && !a.feint && t.phase === 'live' ? escapes(a.step) : null });
    hud();
  }
  const size = new ResizeObserver(() => stage.resize());
  size.observe($('stage'));
  stage.resize();
  requestAnimationFrame(frame);
  return {
    /** Box until the bell or a knockdown. */
    round(ready = 0.7) { hold = ready; bout = t; return new Promise(resolve => { done = resolve; }); },
    refresh() { shown = ''; stage.repaint(); },
    stop() { alive = false; done = bout = null; size.disconnect(); }
  };
}

/* ------------------------------------------------------------ getting up */

/** You are down: tap until you're back on your feet, before the referee gets to ten. Returns whether you made it. */
export async function getUp(t, wait, lineFor) {
  const el = document.createElement('button'), need = tapsToRise(t), over = t.fall.over;
  let got = 0;
  el.className = 'count rising';
  el.innerHTML = `<strong>1</strong><b>${lineFor(1)}</b>${over ? '' : '<span class="rise"><i></i></span><em>Tap, tap, tap to get up!</em>'}`;
  const bar = el.querySelector('.rise i');
  const tap = e => { if (e.type === 'keydown' ? e.key !== ' ' || e.repeat : false) return; e.preventDefault(); got++; navigator.vibrate?.(8); };
  if (!over) { el.addEventListener('pointerdown', tap); document.addEventListener('keydown', tap); }
  $('arena').parentNode.append(el);
  let up = false, on = true;
  for (let n = 1; n <= 10 && on && !up; n++) {
    const s = el.querySelector('strong');
    s.textContent = n;
    el.querySelector('b').innerHTML = lineFor(n);
    s.classList.remove('beat'); void s.offsetWidth; s.classList.add('beat');
    sfx.count();
    for (let i = 0; i < 8 && on && !up; i++) {
      on = await wait(90);
      got = Math.max(0, got - 0.09);
      bar?.style.setProperty('width', `${Math.min(100, got / need * 100)}%`);
      up = !over && got >= need && n >= 3; // nobody jumps up at one
    }
  }
  document.removeEventListener('keydown', tap);
  el.remove();
  return on ? up : null;
}

/* ------------------------------------------------------------------ words */

/** Which of his four combinations you know after so many film sessions. */
const known4 = n => [0, 1, 2, 3].slice(0, [0, 1, 2, 4, 4][Math.min(4, n)]);
const answers = steps => { const list = steps.map(answerText); return list.filter((x, i) => x !== list[i - 1]).join(', then '); };
const habitHtml = c => `<div><b>He ${SIGNS[c.sign]}</b><p>${upper(comboText(c.steps))}. ${upper(answers(c.steps))}.</p></div>`;

/** The film room, for someone you fight live. */
export function liveFilm(f, level) {
  if (!level) return '';
  const trait = traitFor(f), at = foeCondition(f).level, book = bookOf(trait, at, f.id), pace = paceOf(trait, at, f.id);
  const facts = [pace.tele < 0.78 ? 'Fast hands: his punches are hard to see.' : pace.tele > 0.86 ? 'Slow hands: you have time.' : '', pace.uneven > 0.5 ? 'No rhythm to him at all.' : pace.uneven < 0.3 ? 'He boxes to a steady beat.' : '',
    pace.counter > 0.26 ? 'Don’t hit his gloves: he punches back at once.' : '', pace.feint > 0.16 ? 'He feints: wait for the real one.' : '', pace.cover > 0.24 ? 'He often covers head and body at once.' : '',
    pace.late ? 'Halfway through, he changes what comes after each sign.' : ''].filter(Boolean);
  return `<div class="group"><h3>His signs<span>${known4(level).length}/4</span></h3><div class="film stack">${known4(level).map(i => habitHtml(book[i])).join('')}</div></div>${level >= 4 && facts.length ? `<div class="film"><div><b>How he boxes</b><p>${facts.join(' ')}</p></div></div>` : ''}`;
}

/** What your corner saw this round, best first. */
export function liveTips(t) {
  const [me, him] = t.players, { book, pace } = habitsOf(t), tips = [], seen = me.faced ? me.dodged / me.faced : 1;
  if (me.faced >= 5 && seen < 0.4) tips.push(['late', 'You’re moving too late or too often. Wait until his hand goes back, then go.']);
  if (me.thrown >= 12 && me.landed / me.thrown < 0.35) tips.push(['gloves', 'You’re hitting his gloves. Look where they are, and go where they aren’t. Best of all, make him miss first.']);
  if (me.gas < 45) tips.push(['gas', 'You’re throwing too much. Two or three good ones when he misses, then wait.']);
  const signs = book.map((c, i) => [`sign${i}`, `When he ${SIGNS[c.sign]}, ${/^[aeiou]/.test(HIS[c.steps[0].p].name) ? 'an' : 'a'} ${punchText(c.steps[0])} comes next. ${upper(answerText(c.steps[0]))}!`]);
  signs.sort(() => Math.random() - 0.5);
  tips.push(...signs.slice(0, 2));
  if (pace.late && t.round - 1 === Math.floor(t.rounds / 2)) tips.unshift(['changed', 'He’s changing things. The same signs, but other punches behind them. Watch him again.']);
  if (him.gas < 40) tips.push(['his gas', 'He’s blowing. Go to the body and he’s finished.']);
  me.faced = me.dodged = 0;
  return tips;
}

/** What the pad and the punches do. */
export const liveGuide = () => `<div class="stack live-guide">
  <div><b>Left thumb: defence</b><p>Hold to block. Swipe left or right to slip, down to duck. You can keep your thumb on the pad.</p></div>
  <div><b>Right thumb: punches</b><p>Five punches, and a button that switches between head and body.</p></div>
  <div><b>Make him miss, then hit him</b><p>When he misses the last punch of a combination he’s wide open for a second. That’s when you score. At any other moment look at his gloves and hit him where they aren’t.</p></div>
  <div><b>What gets you out of the way</b><div class="ways">
    <span>Straight punch</span><b>Slip either way, or duck</b>
    <span>Hook</span><b>Duck, or slip away from it</b>
    <span>Uppercut</span><b>Slip. Never duck</b>
    <span>Body punch</span><b>Slip. Never duck</b></div></div>
  <div><b>Learn his signs</b><p>Everyone does some small thing before each of his combinations. Study film and you’ll know them before the first bell.</p></div>
  <p class="hint">Move at the last moment for a perfect dodge: he’s open for longer. On a keyboard: arrows to dodge, space to block, Q W E A D to punch, S to change your aim.</p></div>`;

export const liveRules = () => `
  <div><b>It all happens in real time.</b> A round takes about half a minute.</div><div>${liveGuide()}</div>
  <div><b>Blocking is safe, not free.</b> A little always comes through, most of all from uppercuts, and you lose the round.</div>
  <div><b>Watch your stamina.</b> Every punch costs some, and it comes back when you don’t punch. Tired arms hardly hurt anyone.</div>
  <div><b>Go down and you have to get up:</b> tap as fast as you can before the count of ten. It takes more taps each time. Three knockdowns in a round end the fight.</div>
  <div><b>Whoever does more damage wins the round</b> 10–9. After the last bell the points decide.</div>
  <div><b>Better men are faster,</b> show smaller signs and throw longer combinations. The best change them halfway through the fight.</div>`;

export const liveScore = t => { const [a, b] = t.players; return `<p class="hint">Punches landed this round: you ${a.landed} of ${a.thrown}, he ${b.landed} of ${b.thrown}.</p>`; };
