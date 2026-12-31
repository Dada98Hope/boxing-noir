// Fight night on screen: ask what's next, wait for your move, and show what it did.
import { app } from '../app.js';
import { closeBout, foeOf, scoutReport } from '../career/career.js';
import { TITLES, ageOf, andList, fullName, titleWords } from '../career/world.js';
import { LINES } from '../data/lines.js';
import { retire, roundNet, totals } from '../engine/bout.js';
import { boxCorner, exchange, startExchange } from '../engine/box.js';
import { plan, remember } from '../engine/boxbot.js';
import { cardCorner, playTurn, startTurn } from '../engine/cardfight.js';
import { liveCorner, rise, startLive } from '../engine/live.js';
import { chooseCard } from '../engine/cardbot.js';
import { cardCall, cardClash, cardGuide, cardPrompt, cardTips, handHtml, hisCards } from './cards.js';
import { acrossHtml, boxAdvice, clash, countText, describe, dockHtml, foeFacts, guideHtml, introHtml, line, roundLine, tellHtml, upText } from './boxing.js';
import { belt, beltPics, $, ICON, brief, esc, faceOf, moved, plural, setHTML, signed, toast } from './dom.js';
import { confirm, openGym, openRules } from './gym.js';
import { openSettings } from './settings.js';
import { closeSheet, isSheetOpen, openSheet } from './sheet.js';
import { sfx } from './sfx.js';
import { lookOf } from './face.js';
import { bindLive, controlsHtml, createRunner, getUp, liveFilm, liveGuide, liveScore, liveTips } from './live.js';
import { createStage } from './stage.js';
import { openStart } from './start.js';

let t = null, foe = null;  // the bout, and who is in the other corner
let run = 0;               // bumped to cancel whatever the loop is doing
let skip = null;           // ends the current pause early
let answer = null;         // resolves with your action
let runner = null, practice = false; // the live fight's clockwork; whether this only is a sparring session
let clock = 0;            // seconds left, if there's a clock on

const c = () => app.career;
const sideOf = seat => (seat === (t.red ?? 0) ? 'red' : 'blue'); // your corner depends on the rankings
const hero = () => t.players[0];
const him = () => t.players[1];
const cards = () => t.style === 'cards';
const live = () => t.style === 'live';
const BRAINS = [null, chooseCard];
const ahead = net => (net > 0 ? `${net} up` : net < 0 ? `${-net} down` : 'level');
const still = () => document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches;

/* --------------------------------------------------------------- lifecycle */

export function bindRing() {
  bindLive();
  $('btn-menu').innerHTML = ICON.menu;
  $('btn-menu').onclick = openMenu;
  $('btn-score').onclick = openScore;
  $('btn-sound').onclick = () => { app.set({ sound: !app.cfg.sound }); sfx.crowd(true); drawChrome(); };
  $('dock').onclick = e => { const b = e.target.closest('[data-do]'); if (b) DOCK[b.dataset.do]?.(b.dataset.v); };
  $('corner-foe').onclick = openFoe;
  $('guide-btn').onclick = openGuide;
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', () => { if (t) sfx.crowd(!document.hidden); });
}

/**
 * @param {boolean} [entrance] coming in from the gym rather than back to a saved fight
 * @param {{bout, foe}} [spar] a sparring session, which isn't part of your career
 */
export function openRing(entrance = false, spar = null) {
  practice = !!spar;
  t = spar ? spar.bout : c().bout;
  foe = spar ? spar.foe : foeOf(c());
  if (live()) t.skill = app.cfg.skill;
  clock = 0;
  for (const [id, seat] of [['corner-you', 0], ['corner-foe', 1]]) for (const x of ['red', 'blue']) $(id).classList.toggle(x, sideOf(seat) === x);
  $('arena').querySelector('.canvas').classList.toggle('swap', sideOf(0) === 'blue');
  $('ring').classList.remove('in-trouble');
  $('ring').classList.toggle('with-cards', cards());
  $('ring').classList.toggle('live', live());
  $('stage').hidden = !live();
  $('guide-btn').textContent = cards() ? 'How cards work' : 'What beats what?';
  feed('');
  $('start').hidden = $('gym').hidden = true;
  $('ring').hidden = false;
  $('say').hidden = true;
  $('fx').innerHTML = '';
  if ($('toast').matches(':popover-open')) $('toast').hidePopover();
  $('arena').querySelectorAll('.count, .round-card').forEach(x => x.remove()); // left over if you went out during a count
  sfx.crowd(true);
  draw();
  if (live()) {
    const stage = createStage($('stage'), { me: c().me, foe, sides: [sideOf(0), sideOf(1)], week: c().week, ageOf, lookOf, amateur: t.amateur, power: t.power });
    runner = createRunner({ t, stage, onEvent: onLive, tell: tellLive });
  }
  if (practice) return openPractice();
  if (entrance && !t.handNum) return openTape();
  loop();
}

function leave(to = openGym) {
  run++;
  stopClock();
  runner?.stop();
  t = answer = skip = runner = null;
  clearTimeout(tellTimer);
  $('ring').classList.remove('live');
  sfx.crowd(false);
  $('ring').classList.remove('in-trouble');
  closeSheet();
  to();
}

/** Tale of the tape: who, how long, and what your camp was worth. */
function openTape() {
  const { fight } = c(), side = (f, p) => `<div><p class="corner-name ${sideOf(p.id)}">${sideOf(p.id) === 'red' ? 'Red' : 'Blue'} corner</p><div class="face ${sideOf(p.id)}">${faceOf(f, c().week, { side: sideOf(p.id) })}</div><b>${esc(f.nick ? `“${f.nick}”` : f.first)}</b><b>${esc(f.last)}</b><div class="big tabular">${p.stack}</div><span class="muted">health</span></div>`;
  const quote = line(LINES[foe.temper].intro), intro = introHtml(t, fight, c().me, foe, sideOf);
  openSheet({
    title: fight.event, locked: true,
    render: () => `<div class="duel">${side(c().me, hero())}${side(foe, him())}</div>
      ${intro}<p class="hint" style="text-align:center">${live() ? `${t.rounds} rounds` : `${t.rounds} rounds of ${t.hands} ${cards() ? 'turns' : 'exchanges'}`} · ${esc(fight.venue)}</p>
      ${app.cfg.chat ? `<p class="quote" style="text-align:center">${esc(quote)}</p>` : ''}
      <button class="btn primary" data-do="go">Touch gloves</button>`,
    on: { go: () => { closeSheet(); sfx.bell(1); if (cards() && !c().cards.told) { c().cards.told = true; app.save(); openGuide(); } if (live() && !c().toldLive) { c().toldLive = true; app.save(); openGuide(); } loop(); } }
  });
}

/* --------------------------------------------------------------- main loop */

function wait(ms, id) {
  return new Promise(resolve => {
    let left = ms * app.pace(), last = performance.now();
    const done = () => { clearInterval(timer); if (skip === done) skip = null; resolve(id === run); };
    const timer = setInterval(() => {
      const now = performance.now();
      if (!isSheetOpen() && !document.hidden) left -= now - last; // a sheet on top stops the clock
      last = now;
      if (left <= 0) done();
    }, 40);
    skip = done;
  });
}

/** Both choose in secret, both land at once: a move, or a card. */
async function loop() {
  const id = ++run;
  while (id === run) {
    if (t.between) return openCorner();
    if (t.phase === 'act') {
      feed(cards() ? cardPrompt(t, foe) : tellHtml(t, foe));
      if (hero().stack <= 25) sfx.heartbeat(2);
      if (t.hand === t.hands) sfx.clapper();
      navigator.vibrate?.(15);
      const move = await new Promise(resolve => { answer = resolve; startClock(id); draw(); });
      stopClock();
      if (id !== run) return;
      let r;
      if (cards()) r = playTurn(t, move, BRAINS);
      else {
        const before = t.players.map(p => p.prev?.move);
        r = exchange(t, move);
        remember(t, before);
      }
      app.save();
      if (!await blows(id, r)) return;
    } else if (t.phase === 'live') {
      const how = await runner.round(t.clock > 35 ? 0.35 : 1);
      if (id !== run) return;
      app.save();
      if (how === 'bell') {
        sfx.bell(t.outcome ? 3 : 1);
        tellLive(t.outcome ? 'The final bell' : 'The bell', 1100);
        if (!await wait(1100, id)) return;
      }
    } else if (t.phase === 'down') {
      if (!await liveFall(id)) return;
    } else if (t.outcome) return finish(id);
    else if (t.phase === 'corner') {
      (cards() ? cardCorner : live() ? liveCorner : boxCorner)(t);
      t.between = true;
      app.save();
    } else {
      if (t.hand === 0 && !await roundCard(id)) return;
      if (live()) { startLive(t); sfx.bell(1); draw(); } else if (cards()) startTurn(t, BRAINS); else startExchange(t, [null, plan(t, 1)]);
      app.save();
    }
  }
}

/** Somebody is on the canvas. */
async function liveFall(id) {
  const { seat, up } = t.fall;
  sfx.roar(1);
  say(LINES[foe.temper][seat ? 'hurt' : 'hit'], 600);
  if (!await wait(900, id)) return false;
  let rose = up;
  if (seat) { if (!await count(id, 1, !up)) return false; } else {
    rose = await getUp(t, ms => wait(ms / app.pace(), id), n => countText(0, n, foe));
    if (rose === null) return false;
    if (!rose) { sfx.bell(3); if (!await knockout(id, 0)) return false; }
  }
  rise(t, rose);
  app.save();
  draw();
  return id === run;
}
async function knockout(id, seat) {
  const el = document.createElement('div');
  el.className = 'count ko';
  el.innerHTML = `<strong>Knockout</strong><b>Round ${t.round}</b>`;
  $('arena').append(el);
  if (seat === 1) sfx.cheer();
  const on = await wait(2200, id);
  el.remove();
  return on;
}

let tellTimer;
/** A few words in the ring that go away by themselves. */
function tellLive(text, ms = 1300) {
  clearTimeout(tellTimer);
  feed(`<span class="call">${text}</span>`);
  tellTimer = setTimeout(() => { if (t) feed(''); }, ms);
}
function onLive(ev) {
  if (ev.e === 'hit' && ev.hard > (ev.seat ? 3.4 : 8)) { sfx.roar(0.35); if (Math.random() < 0.16) say(LINES[foe.temper][ev.seat ? 'hurt' : 'hit'], 200); }
}

/** The round number, large, before the first exchange. A tap skips it. */
async function roundCard(id) {
  const el = document.createElement('button');
  el.className = 'round-card';
  el.innerHTML = `<strong>${t.round === t.rounds ? 'Last round' : `Round ${t.round}`}</strong><b>${roundLine(t)}</b>`;
  el.onclick = () => skip?.();
  feed('');
  draw();
  $('arena').append(el);
  const on = await wait(1700, id);
  el.remove();
  return on;
}

/** Show what both threw and who felt it. Returns false if the loop was cancelled. */
async function blows(id, r) {
  draw();
  feed(cards() ? cardCall(t, foe) : describe(t, foe));
  if (!r.damage[0] && !r.damage[1]) sfx.miss();
  r.damage.forEach((d, seat) => { if (d) hit(seat, d, Math.min(1, d / (cards() ? 20 : 34))); });
  const worst = Math.max(...r.damage);
  const loud = cards() ? 11 : 16;
  if (worst >= loud) sfx.roar(Math.min(1, worst / loud / 2));
  if (r.down >= 0 || worst > loud && Math.random() < 0.6 || worst >= loud * 0.6 && Math.random() < 0.15) say(LINES[foe.temper][r.hurt === 1 ? 'hurt' : 'hit'], 500);
  if (!await wait(r.down >= 0 ? 1000 : worst || r.feint || cards() ? 1500 : 1000, id)) return false;
  if (r.down >= 0 && !await count(id, r.down, r.ko)) return false;
  if (!r.bell) return id === run;
  sfx.bell(t.outcome ? 3 : 1);
  feed(t.outcome ? 'The final bell' : `End of round ${t.round}`);
  return wait(1100, id);
}

/** The referee counts. A knockdown gets up somewhere around eight. */
async function count(id, seat, out) {
  const el = document.createElement('div');
  el.className = 'count';
  el.innerHTML = `<strong>1</strong><b>${countText(seat, 1, foe)}</b>`;
  $('arena').append(el);
  const upto = out ? 10 : 4 + Math.floor(Math.random() * 5);
  for (let n = 1; n <= upto; n++) {
    const s = el.querySelector('strong');
    s.textContent = n;
    el.querySelector('b').innerHTML = countText(seat, n, foe);
    s.classList.remove('beat');
    void s.offsetWidth;
    s.classList.add('beat');
    sfx.count();
    if (!await wait(out ? 480 : 420, id)) { el.remove(); return false; }
  }
  if (out) {
    el.classList.add('ko');
    el.innerHTML = `<strong>Knockout</strong><b>Round ${t.round}</b>`;
    sfx.bell(3);
    if (seat === 1) sfx.cheer();
  } else el.querySelector('b').textContent = upText(seat);
  const on = await wait(out ? 2200 : 900, id);
  el.remove();
  return on;
}

/* --------------------------------------------------------------- your turn */

const CLOCK = 20;
let ticking = null;
function startClock(id) {
  stopClock();
  if (!app.cfg.shotClock) return;
  clock = CLOCK;
  ticking = setInterval(() => {
    if (id !== run) return stopClock();
    if (isSheetOpen() || document.hidden) return;
    if (--clock <= 0) {
      toast('Out of time: you cover up');
      return choose(cards() ? 'rest' : 'block');
    }
    if (clock <= 5) sfx.tick();
    const el = $('corner-you').querySelector('.clock'); // only this, so nothing around it moves
    if (!el) return;
    el.textContent = clock;
    el.classList.toggle('late', clock <= 5);
  }, 1000);
}
function stopClock() {
  clearInterval(ticking);
  clock = 0;
}

/** Something changed in Settings while the fight was on. */
function changed() {
  sfx.crowd(true);
  if (live()) { t.skill = app.cfg.skill; runner?.refresh(); return drawChrome(); }
  if (answer && !app.cfg.shotClock) stopClock();
  else if (answer && !clock) startClock(run);
  draw();
}

function choose(move) {
  const done = answer;
  answer = null;
  done?.(move);
}

/* ----------------------------------------------------------------- drawing */

const feed = html => setHTML($('feed'), html);

function drawChrome() {
  setHTML($('btn-sound'), app.cfg.sound ? ICON.sound : ICON.mute);
  if (live()) setHTML($('bar-info'), `<b>Round ${t.round} of ${t.rounds}</b><div class="pips"><b id="clock" class="tabular">0:${String(Math.ceil(t.clock)).padStart(2, '0')}</b></div>`);
  const done = t.phase === 'idle' || t.phase === 'corner' ? t.hand : t.hand - 1;
  if (!live()) setHTML($('bar-info'), `<b>Round ${t.round} of ${t.rounds}</b><div class="pips" role="img" aria-label="${cards() ? 'Turn' : 'Exchange'} ${t.hand} of ${t.hands}">${Array.from({ length: t.hands }, (_, i) => `<i class="${i < done ? 'done' : i === done ? 'now' : ''}"></i>`).join('')}</div>`);
  const [a, b] = totals(t);
  setHTML($('btn-score'), `<b class="tabular">${t.cards.length ? `${a}–${b}` : '0–0'}</b>${cards() || live() ? 'Score' : 'Cards'}`);
}

function draw() {
  if (!t) return;
  drawChrome();
  drawFighter($('corner-you'), hero(), c().me);
  drawFighter($('corner-foe'), him(), foe);
  $('ring').classList.toggle('in-trouble', hero().stack <= 25 && !t.outcome);
  if (live()) { setHTML($('board'), ''); return setHTML($('dock'), controlsHtml()); }
  setHTML($('board'), cards() ? cardClash(t, foe) : clash(t, foe));
  const ready = t.phase === 'act' && !!answer;
  setHTML($('dock'), cards() ? handHtml(t, ready) : dockHtml(t, ready));
}

function drawFighter(el, p, f) {
  const net = Math.round(roundNet(t, p.id)), hp = Math.ceil(p.stack);
  setHTML(el.querySelector('.face'), faceOf(f, c().week, { side: sideOf(p.id), health: hp }));
  el.querySelector('.who-name').textContent = p.id ? f.last : 'You';
  const num = el.querySelector('.health');
  num.textContent = hp;
  num.classList.toggle('low', hp <= 30);
  // Up to 100 fills the bar; anything above shows as gold on top.
  const w = `${Math.min(100, hp)}%`;
  for (const k of ['.lag', '.now']) el.querySelector(k).style.setProperty('--w', w);
  el.querySelector('.extra').style.setProperty('--w', `${Math.max(0, Math.min(100, hp - 100))}%`);
  const gas = el.querySelector('.gas');
  gas.style.setProperty('--w', `${p.gas}%`);
  gas.classList.toggle('low', p.gas < 40);
  gas.setAttribute('aria-label', `Stamina ${p.gas}`);
  el.querySelector('.gas-num').textContent = p.gas;
  setHTML(el.querySelector('.who-foot'), `${!p.id && clock ? `<span class="clock tabular ${clock <= 5 ? 'late' : ''}" aria-label="${clock} seconds left">${clock}</span>` : ''}${net ? `<span class="tagline tabular ${net > 0 ? 'up' : 'down'}">${ahead(net)} this round</span>` : ''}`);
}

const DOCK = { skip: () => skip?.(), move: v => choose(v) };

function onKey(e) {
  if (!t || live() || $('ring').hidden || isSheetOpen() || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (/^[1-6]$/.test(e.key)) return $('dock').querySelectorAll('[data-do="move"]')[e.key - 1]?.click();
  if ((e.key === ' ' || e.key === 'Enter') && e.target.closest('button')) return;
  const b = (e.key === ' ' || e.key === 'Enter') && $('dock').querySelector('[data-do="skip"]');
  if (b) { e.preventDefault(); b.click(); }
}

/* ----------------------------------------------------------------- effects */

const point = el => { const a = $('fx').getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - a.left + r.width / 2, y: r.top - a.top + r.height / 2 }; };
const cornerOf = seat => $(seat === 0 ? 'corner-you' : 'corner-foe');

/** Damage lands: the face rocks back, and the number says how badly. */
function hit(seat, damage, x) {
  sfx.punch(x);
  if (seat === 0) navigator.vibrate?.(30 + x * 150);
  if (still()) return;
  const box = cornerOf(seat).querySelector('.face'), p = point(box), dir = seat === 0 ? 1 : -1, far = 5 + x * 20;
  box.animate([{ transform: 'none' }, { transform: `translate(${far * 0.5}px, ${dir * far}px) rotate(${dir * (4 + x * 14)}deg)`, filter: 'brightness(2.2)', offset: 0.14 }, { transform: `translate(${-far * 0.3}px, ${dir * far * 0.3}px) rotate(${-dir * x * 6}deg)`, offset: 0.45 }, { transform: 'none' }], { duration: 420 + x * 350, easing: 'ease-out' });
  if (x > 0.3) $('arena').querySelector('.canvas').animate([0, -x * 9, x * 7, -x * 4, 0].map((d, i) => ({ transform: `translate(${i % 2 ? d : -d}px, ${d}px)` })), { duration: 340 });
  const burst = document.createElement('div');
  burst.className = 'burst';
  burst.innerHTML = '<svg viewBox="0 0 100 100"><path d="M50 2L59 32L88 14L70 42L98 50L70 58L88 86L59 68L50 98L41 68L12 86L30 58L2 50L30 42L12 14L41 32Z" fill="#fff"/><path d="M50 22L56 40L72 30L62 46L78 50L62 54L72 70L56 60L50 78L44 60L28 70L38 54L22 50L38 46L28 30L44 40Z" fill="#E9BE5A"/></svg>';
  $('fx').append(burst);
  const s = 0.45 + x * 1.1, at = k => `translate(${p.x - 55}px, ${p.y - 55}px) scale(${k})`;
  burst.animate([{ transform: at(s * 0.3), opacity: 1 }, { transform: at(s), opacity: 1, offset: 0.4 }, { transform: at(s * 1.15), opacity: 0 }], { duration: 330, easing: 'ease-out', fill: 'both' }).finished.catch(() => {}).finally(() => burst.remove());
  float(seat, `−${damage}`, x >= 0.42 ? 'big' : '');
}

function float(seat, text, cls) {
  const el = document.createElement('div'), p = point(cornerOf(seat).querySelector('.face'));
  el.className = `damage ${cls}`;
  el.textContent = text;
  $('fx').append(el);
  const at = y => `translate(${p.x - el.offsetWidth / 2 + 6}px, ${p.y - el.offsetHeight / 2 + y}px)`, up = seat === 0 ? -1 : 1;
  el.animate([{ transform: at(0), opacity: 0 }, { transform: at(up * 26), opacity: 1, offset: 0.15 }, { transform: at(up * 46), opacity: 1, offset: 0.75 }, { transform: at(up * 56), opacity: 0 }], { duration: 1500, easing: 'ease-out', fill: 'both' }).finished.catch(() => {}).finally(() => el.remove());
}

let sayTimer;
function say(lines, delay = 0) {
  if (!app.cfg.chat) return;
  clearTimeout(sayTimer);
  sayTimer = setTimeout(() => {
    if (!t) return;
    $('say').hidden = true;
    $('say').textContent = line(lines);
    void $('say').offsetWidth;
    $('say').hidden = false;
    sayTimer = setTimeout(() => { $('say').hidden = true; }, 2600);
  }, delay);
}

/* ------------------------------------------------------------------ sheets */

const scorecard = () => {
  const [a, b] = totals(t);
  return `<div class="scroll-x"><table class="cards-table"><tr><th>Round</th><th>You</th><th>${esc(foe.last)}</th><th>Damage</th></tr>${t.cards.map(([x, y], i) => `<tr><td>${i + 1}</td><td class="${x >= y ? 'won' : 'lost'}">${x}</td><td class="${y >= x ? 'won' : 'lost'}">${y}</td><td>${signed(t.nets[i])}</td></tr>`).join('')}<tr><td>Total</td><td>${a}</td><td>${b}</td><td></td></tr></table></div>`;
};

function openCorner() {
  const i = t.cards.length - 1, [x, y] = t.cards[i];
  const talk = esc(cards() ? boxAdvice(t, cardTips(t)) : live() ? boxAdvice(t, liveTips(t)) : boxAdvice(t)), across = acrossHtml(t, foe);
  draw();
  const col = (f, p) => `<div><div class="face ${sideOf(p.id)}">${faceOf(f, c().week, { health: p.stack, side: sideOf(p.id) })}</div><b>${p.id ? esc(foe.last) : 'You'}</b><div class="big tabular">${p.stack}</div><b class="up tabular">+${t.rest[p.id]}</b><span class="muted tabular">Stamina ${p.gas}${t.breath ? ` <span class="up">+${t.breath[p.id]}</span>` : ''}</span></div>`;
  openSheet({
    title: `Round ${i + 1}: ${x > y ? 'yours' : x < y ? 'his' : 'even'}, ${x}–${y}`, locked: true,
    render: () => `<div class="duel">${col(c().me, hero())}${col(foe, him())}</div>
      <div class="message corner-talk"><small>Your corner</small>${talk}</div>${across}
      ${scorecard()}
      <button class="btn primary pinned" data-do="go">Seconds out: round ${t.round}</button>`,
    on: {
      go: () => {
        delete t.between;
        app.save();
        closeSheet();
        sfx.bell();
        if (Math.random() < 0.6) say(LINES[foe.temper].bell, 300);
        loop();
      }
    }
  });
}

async function finish(id) {
  if (practice) return endPractice();
  const o = t.outcome, card = scorecard(), last = hero().stack, theirs = him().stack, points = o.method === 'Decision' || o.method === 'Draw';
  if (points && !await wait(500, id)) return;
  const f = foe, week = c().week, out = closeBout(c());
  app.save();
  if (out.result === 'W') { sfx.win(); if (points) sfx.cheer(); }
  const how = out.method === 'KO' ? `Knockout, round ${out.round}` : out.method === 'Retired' ? `You retired in round ${out.round}` : `${out.method === 'Draw' ? 'Draw' : 'Points decision'}, ${out.totals.join('–')}`;
  const medal = { gold: '🥇 Gold', silver: '🥈 Silver', bronze: '🥉 Bronze' }[out.medal];
  openSheet({
    title: out.result === 'W' ? 'You won' : out.result === 'L' ? 'You lost' : 'A draw', locked: true,
    render: () => `<div class="duel"><div><div class="face ${sideOf(0)}">${faceOf(c().me, week, { health: last, side: sideOf(0) })}</div><b>You</b><span class="muted tabular">${last} left</span></div><div><div class="face ${sideOf(1)}">${faceOf(f, week, { health: theirs, side: sideOf(1) })}</div><b>${esc(f.last)}</b><span class="muted tabular">${theirs} left</span></div></div>
      <div class="verdict">${how}</div>
      ${out.won.length ? `<div class="new-belt ${out.won[0]}"><div class="pics">${out.won.map(b => belt(b, 'big')).join('')}</div><b>${out.undisputed ? 'Undisputed world champion' : `New ${andList(out.won.map(b => (TITLES[b] === TITLES[b].toUpperCase() ? TITLES[b] : TITLES[b].toLowerCase())))} champion`}</b></div>` : ''}
      ${out.lost.length ? `<div class="message">${beltPics(out.lost)}You lost the ${titleWords(out.lost)}.</div>` : ''}
      ${medal ? `<div class="message">${medal} at the ${out.cup}</div>` : out.next ? `<div class="message">Through to the ${out.next.toLowerCase()}, next week.</div>` : out.cup ? `<div class="message">Out of the ${out.cup}.</div>` : ''}
      ${out.banned ? `<div class="message">Doctor’s orders: no fights for ${plural(out.layoff, 'week')}, and no sparring for ${plural(out.banned, 'week')}.</div>` : out.layoff ? `<p class="hint">You’re off for ${plural(out.layoff, 'week')}. You can sign the next fight and train for it meanwhile.</p>` : ''}
      <div class="facts"><div><b>${c().me.w}–${c().me.l}${c().me.d ? `–${c().me.d}` : ''}</b><span>Record, ${c().me.ko} KO</span></div><div><b>${out.purse ? brief(out.purse) : '–'}</b><span>Purse</span></div><div><b>${c().pro ? `#${out.rank} ${moved(out.rankBefore - out.rank)}` : signed(out.pts - out.ptsBefore)}</b><span>${c().pro ? (out.rankBefore !== out.rank ? `Ranking, was #${out.rankBefore}` : 'Ranking') : 'Rating'}</span></div></div>
      ${t.cards.length ? card : ''}
      <button class="btn primary pinned" data-do="home">Back to the gym</button>`,
    on: { home: () => leave() }
  });
}

/* ---------------------------------------------------------------- practice */

function openPractice() {
  openSheet({
    title: 'Sparring', locked: true,
    render: () => `<p>Two rounds with ${esc(fullName(foe))}. Nothing here counts, so try things out.</p>${liveGuide()}<button class="btn primary pinned" data-do="go">Touch gloves</button>`,
    on: { go: () => { closeSheet(); loop(); } }
  });
}
function endPractice() {
  const [a, b] = totals(t), [me] = t.players;
  openSheet({
    title: 'Sparring is over', locked: true,
    render: () => `<div class="verdict">${t.outcome.method === 'KO' ? (t.outcome.winner ? 'You were stopped' : 'You stopped him') : t.outcome.method === 'Retired' ? 'You called it a day' : `${a}–${b}`}</div>
      <div class="facts"><div><b>${me.did ? Object.values(me.did).reduce((s, x) => s + x, 0) : 0}</b><span>Punches</span></div><div><b>${me.perfect}</b><span>Perfect dodges</span></div><div><b>${t.knockdowns[1]}</b><span>Knockdowns</span></div></div>
      <button class="btn primary pinned" data-do="home">Back to the gym</button>`,
    on: { home: () => leave() }
  });
}

function openScore() {
  openSheet({ title: 'Scorecard', render: () => `${t.cards.length ? scorecard() : '<p class="muted">Nothing on the cards until the first bell.</p>'}<p class="hint">This round so far: ${ahead(Math.round(roundNet(t, 0)))}. Knockdowns: you ${t.knockdowns[0]}, ${esc(foe.last)} ${t.knockdowns[1]}.</p>${live() ? liveScore(t) : ''}` });
}

function openFoe() {
  const p = him(), known = scoutReport(foe, c().scouted[foe.id] || 0).slice(0, cards() || live() ? 2 : 4);
  const mood = p.tilt >= 55 ? 'Rattled' : p.confidence >= 72 ? 'Confident' : p.confidence <= 32 ? 'Doubting himself' : 'Composed';
  openSheet({
    title: fullName(foe),
    render: () => `<div class="message">${mood}. Stamina ${Math.round(p.gas)}.</div>${cards() || live() ? '' : foeFacts(t)}
      <div class="film stack">${known.map(x => `<div><b>${x.title}</b>${x.text ? `<p>${esc(x.text)}</p>` : `<div class="facts">${x.stats.map(([k, v]) => `<div><b class="tabular">${v}</b><span>${k}</span></div>`).join('')}</div>`}</div>`).join('') || '<p class="hint">You didn’t study any film of him.</p>'}</div>${cards() ? hisCards(c(), foe, t) : ''}${live() ? liveFilm(foe, practice ? 0 : t.scouted) : ''}`
  });
}

const openGuide = () => (live() ? openSheet({ title: 'Live fights', render: () => `${liveGuide()}<button class="btn primary pinned" data-close>Got it</button>` }) : cards() ? openSheet({ title: 'How cards work', render: () => `${cardGuide()}<button class="btn primary pinned" data-close>Got it</button>` }) : openSheet({ title: 'What beats what', render: () => `<p class="hint">You both choose at once. Guess what he’ll do and pick the move that beats it.</p>${guideHtml()}` }));

function openMenu() {
  openSheet({
    title: 'Fight menu',
    render: () => `<button class="btn" data-do="settings">Settings</button><button class="btn" data-do="log">Fight log</button><button class="btn" data-do="rules">The rules</button>${practice ? '<button class="btn" data-do="stop">Stop sparring</button>' : '<button class="btn" data-do="out">Back to main menu</button><p class="hint" style="text-align:center">The fight is saved. You can go on from here later.</p><button class="btn danger" data-do="towel">Throw in the towel</button>'}`,
    on: {
      settings: () => openSettings({ back: openMenu, changed }), rules: () => openRules(t.style), out: () => { app.save(); leave(openStart); }, stop: () => leave(),
      log: () => openSheet({ title: 'Fight log', render: () => `<div class="list">${t.log.slice().reverse().map(l => `<div class="${l.startsWith('—') ? 'hand-rule' : ''}">${esc(l)}</div>`).join('')}</div>` }),
      towel: () => confirm('Throw in the towel?', 'It counts as a stoppage loss.', 'Give up', () => { retire(t); app.save(); answer = null; finish(++run); })
    }
  });
}
