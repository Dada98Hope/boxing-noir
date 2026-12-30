// Fight night on screen. The same loop as Poker Noir's table: ask the engine what's
// next, wait for you or the bot, and show what it did.
import { app } from '../app.js';
import { closeBout, foeOf, scoutReport } from '../career/career.js';
import { TITLES, andList, fullName, titleWords } from '../career/world.js';
import { LINES } from '../data/lines.js';
import { decide, thinkTime } from '../engine/bot.js';
import { act, allInWord, corner, dealStreet, health, legal, limitFor, retire, ropes, roundNet, settle, startHand, totals } from '../engine/bout.js';
import { RANK_PLURAL, RANK_STR, bestHand, equities, handRank } from '../engine/cards.js';
import { boxCorner, exchange, startExchange } from '../engine/box.js';
import { plan, remember } from '../engine/boxbot.js';
import { acrossHtml, boxAdvice, clash, countText, describe, dockHtml, foeFacts, guideHtml, introHtml, line, roundLine, tellHtml, upText } from './boxing.js';
import { cardBack, cardFace } from './cardView.js';
import { belt, beltPics, $, ICON, brief, chipCard, esc, faceOf, moved, plural, setHTML, signed, toast } from './dom.js';
import { confirm, openGym, openRules } from './gym.js';
import { openSettings } from './settings.js';
import { closeSheet, isSheetOpen, openSheet } from './sheet.js';
import { sfx } from './sfx.js';
import { openStart } from './start.js';

let t = null, foe = null;  // the bout, and who is in the other corner
let run = 0;               // bumped to cancel whatever the loop is doing
let skip = null;           // ends the current pause early
let answer = null;         // resolves with your action
let armed = null;          // 'fold' | 'call', chosen ahead of time
let raiseTo = 0;
let ui;

const fresh = () => ({ eq: null, dealing: false, flipFrom: 9, thinking: false });
const c = () => app.career;
const sideOf = seat => (seat === (t.red ?? 0) ? 'red' : 'blue'); // your corner depends on the rankings
const hero = () => t.players[0];
const him = () => t.players[1];
const boxing = () => t.style === 'box';
const ahead = net => (net > 0 ? `${net} up` : net < 0 ? `${-net} down` : 'level');
const still = () => document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches;

/* --------------------------------------------------------------- lifecycle */

export function bindRing() {
  $('btn-menu').innerHTML = ICON.menu;
  $('raise-close').innerHTML = ICON.close;
  $('btn-menu').onclick = openMenu;
  $('btn-score').onclick = openScore;
  $('btn-sound').onclick = () => { app.set({ sound: !app.cfg.sound }); sfx.crowd(true); drawChrome(); };
  $('dock').onclick = e => { const b = e.target.closest('[data-do]'); if (b) DOCK[b.dataset.do]?.(b.dataset.v); };
  $('raise-presets').innerHTML = [['min', 'Min'], [0.33, '⅓'], [0.5, '½'], [0.75, '¾'], [1, 'Pot'], ['max', 'Max']].map(([v, n]) => `<button class="btn" data-v="${v}">${n}</button>`).join('');
  $('raise-presets').onclick = e => { const b = e.target.closest('[data-v]'); if (b) preset(b.dataset.v); };
  $('raise-slider').oninput = e => setRaise(fromSlider(e.target.value));
  $('raise-minus').onclick = () => setRaise(raiseTo - 1);
  $('raise-plus').onclick = () => setRaise(raiseTo + 1);
  $('raise-close').onclick = closeRaise;
  $('corner-foe').onclick = openFoe;
  $('guide-btn').onclick = openGuide;
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', () => { if (t) sfx.crowd(!document.hidden); });
}

/** @param {boolean} [entrance] coming in from the gym rather than back to a saved fight */
export function openRing(entrance = false) {
  t = c().bout;
  foe = foeOf(c());
  ui = fresh();
  armed = null;
  for (const [id, seat] of [['corner-you', 0], ['corner-foe', 1]]) for (const x of ['red', 'blue']) $(id).classList.toggle(x, sideOf(seat) === x);
  $('arena').querySelector('.canvas').classList.toggle('swap', sideOf(0) === 'blue');
  $('ring').classList.toggle('boxing', boxing());
  $('ring').classList.remove('in-trouble');
  if (boxing()) for (const x of ['pot', 'foe-cards', 'hero-cards', 'hero-meta', 'rank-bar']) setHTML($(x), '');
  feed('');
  $('start').hidden = $('gym').hidden = true;
  $('ring').hidden = false;
  $('say').hidden = true;
  $('fx').innerHTML = '';
  if ($('toast').matches(':popover-open')) $('toast').hidePopover();
  closeRaise();
  $('arena').querySelectorAll('.count, .round-card').forEach(x => x.remove()); // left over if you went out during a count
  sfx.crowd(true);
  if (t.runout && t.phase !== 'idle') odds();
  draw();
  if (entrance && !t.handNum) return openTape();
  loop();
}

function leave(to = openGym) {
  run++;
  stopClock();
  closeRaise();
  t = answer = skip = null;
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
      ${intro}<p class="hint" style="text-align:center">${t.rounds} rounds of ${t.hands} ${boxing() ? 'exchanges' : `hands · blinds ${t.sb}/${t.bb}`} · ${esc(fight.venue)}</p>
      ${app.cfg.chat ? `<p class="quote" style="text-align:center">${esc(quote)}</p>` : ''}
      <button class="btn primary" data-do="go">Touch gloves</button>`,
    on: { go: () => { closeSheet(); sfx.bell(1); loop(); } }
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

async function loop() {
  const id = ++run;
  if (boxing()) return boxLoop(id);
  while (id === run) {
    if (t.between) return openCorner();
    if (t.phase === 'act') {
      const p = t.players[t.turn], action = p.isHero ? await heroTurn(id) : await botTurn(p, id);
      if (id !== run) return;
      ui.thinking = false;
      const ev = act(t, action);
      show(ev);
      app.save();
      if (ev.runout) {
        odds();
        draw();
        sfx.allin();
        feed(t.players.some(p => p.allIn && !p.aside) ? 'All in' : 'They stand and trade');
        if (!await wait(1300, id)) return;
      } else {
        draw();
        if (!await wait(p.isHero && ev.type !== 'fold' ? 320 : 600, id)) return;
      }
    } else if (t.phase === 'deal') {
      ui.flipFrom = dealStreet(t);
      app.save();
      if (t.runout) odds();
      feed('');
      sfx.deal();
      draw();
      ui.flipFrom = 9;
      const sweat = t.runout && t.community.length === 4 && !ui.eq.includes(100);
      if (sweat) sfx.heartbeat(3);
      if (!await wait(sweat ? 2800 : t.runout ? 1600 : 700, id)) return;
    } else if (t.phase === 'showdown') {
      if (!await land(id)) return;
    } else if (t.outcome) {
      return finish(id);
    } else if (t.phase === 'corner') {
      corner(t);
      t.between = true;
      app.save();
    } else {
      startHand(t);
      app.save();
      ui = { ...fresh(), dealing: true };
      armed = null;
      sfx.deal();
      feed('');
      draw();
      ui.dealing = false;
      if (!await wait(560, id)) return;
    }
  }
}

/** The same loop for a boxing fight: both choose, both land. */
async function boxLoop(id) {
  while (id === run) {
    if (t.between) return openCorner();
    if (t.phase === 'act') {
      feed(tellHtml(t, foe));
      if (hero().stack <= 25) sfx.heartbeat(2);
      if (t.hand === t.hands) sfx.clapper();
      navigator.vibrate?.(15);
      const move = await new Promise(resolve => { answer = resolve; startClock(id); draw(); });
      stopClock();
      if (id !== run) return;
      const before = t.players.map(p => p.prev?.move), r = exchange(t, move);
      remember(t, before);
      app.save();
      if (!await blows(id, r)) return;
    } else if (t.outcome) return finish(id);
    else if (t.phase === 'corner') {
      boxCorner(t);
      t.between = true;
      app.save();
    } else {
      if (t.hand === 0 && !await roundCard(id)) return;
      startExchange(t, [null, plan(t, 1)]);
      app.save();
    }
  }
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
  feed(describe(t, foe));
  if (!r.damage[0] && !r.damage[1]) sfx.fold();
  r.damage.forEach((d, seat) => { if (d) hit(seat, d, Math.min(1, d / 34)); });
  const worst = Math.max(...r.damage);
  if (worst >= 16) sfx.roar(Math.min(1, worst / 34));
  if (r.down >= 0 || worst >= 17 && Math.random() < 0.6 || worst >= 10 && Math.random() < 0.15) say(LINES[foe.temper][r.hurt === 1 ? 'hurt' : 'hit'], 500);
  if (!await wait(r.down >= 0 ? 1000 : worst || r.feint ? 1500 : 1000, id)) return false;
  if (r.down >= 0 && !await count(id, r.down, r.ko)) return false;
  if (!r.bell) return id === run;
  sfx.bell(t.outcome ? 3 : 1);
  feed(t.outcome ? 'The final bell' : `End of round ${t.round}`);
  return wait(1100, id);
}

/** Sound and movement for an action just taken, before the ring is redrawn. */
function show(ev) {
  if (ev.type === 'fold') { sfx.fold(); muckCards(ev.seat); }
  else if (ev.type === 'check') { sfx.check(); knock(ev.seat); }
  else {
    if (!ev.runout) sfx.chip();
    flyChips(ev.seat, ev.type === 'raise' ? 3 : 2);
  }
}

function odds() {
  ui.eq = equities(t.players.map(p => p.hole), t.community);
}

/** The hand is over: somebody gets hit. Returns false if the loop was cancelled. */
async function land(id) {
  const r = settle(t);
  app.save();
  ui.eq = null;
  const name = i => (i === 0 ? 'You' : esc(foe.last)), took = r.winner === 0 ? 'land' : 'lands';
  const note = r.shot ? `${r.hurt === 0 ? 'You’re' : `${esc(foe.last)} is`} on the ropes: ${r.shot} extra` : esc(r.label);
  feed(r.winner < 0 ? `Split pot<small>${esc(r.label)}</small>` : `${name(r.winner)} ${took} ${r.damage}${note ? `<small>${note}</small>` : ''}`);
  if (r.hurt >= 0) hit(r.hurt, r.damage);
  draw();
  if (r.damage >= t.bb * 8 && Math.random() < 0.75) say(LINES[foe.temper][r.hurt === 1 ? 'hurt' : 'hit'], 700);
  else if (r.damage >= t.bb * 4 && Math.random() < 0.2) say(LINES[foe.temper][r.hurt === 1 ? 'hurt' : 'hit'], 700);
  const hold = !app.cfg.autoDeal && !t.outcome && !r.bell; // the next hand waits for you
  if ((!hold || r.down) && !await wait(r.uncontested ? 1500 : 3100, id)) return false;
  if (r.ko) return count(id, r.hurt, true);
  if (r.down && !await count(id, r.hurt, false)) return false;
  if (r.bell) {
    sfx.bell(t.outcome ? 3 : 1);
    feed(t.outcome ? 'The final bell' : `End of round ${t.round}`);
    return wait(1200, id);
  }
  if (hold && !app.cfg.autoDeal) {
    ui.hold = true;
    drawDock();
    await new Promise(resolve => { skip = resolve; });
    ui.hold = false;
    skip = null;
  }
  return id === run;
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
    el.innerHTML = `<strong>Knockout</strong><b>Round ${t.outcome.round}</b>`;
    sfx.bell(3);
    if (seat === 1) sfx.cheer();
  } else el.querySelector('b').textContent = upText(seat);
  const on = await wait(out ? 2200 : 900, id);
  el.remove();
  return on;
}

/* --------------------------------------------------------------- your turn */

async function heroTurn(id) {
  const { toCall } = legal(t, 0);
  if (armed) {
    const type = armed === 'call' ? 'call' : toCall ? 'fold' : 'check';
    armed = null;
    draw();
    await wait(220, id);
    return { type };
  }
  sfx.turn();
  navigator.vibrate?.(20);
  feed('');
  draw();
  const move = await new Promise(resolve => { answer = resolve; startClock(id); draw(); });
  stopClock();
  closeRaise();
  return move;
}

const CLOCK = 20;
let ticking = null;
function startClock(id) {
  stopClock();
  if (!app.cfg.shotClock) return;
  ui.clock = CLOCK;
  ticking = setInterval(() => {
    if (id !== run) return stopClock();
    if (isSheetOpen() || document.hidden) return;
    if (--ui.clock <= 0) {
      if (boxing()) { toast('Out of time: you cover up'); return choose('block'); }
      const { toCall } = legal(t, 0);
      toast(toCall ? 'Out of time: folded' : 'Out of time: checked');
      return choose({ type: toCall ? 'fold' : 'check' });
    }
    if (ui.clock <= 5) sfx.tick();
    const el = $('corner-you').querySelector('.clock'); // only this, so nothing around it moves
    if (!el) return;
    el.textContent = ui.clock;
    el.classList.toggle('late', ui.clock <= 5);
  }, 1000);
}
function stopClock() {
  clearInterval(ticking);
  ui.clock = 0;
}

/** Something changed in Settings while the fight was on. */
function changed() {
  sfx.crowd(true);
  if (answer && !app.cfg.shotClock) stopClock();
  else if (answer && !ui.clock) startClock(run);
  if (ui.hold && app.cfg.autoDeal) skip?.();
  draw();
}

function choose(action) {
  const done = answer;
  answer = null;
  done?.(action);
}

async function botTurn(p, id) {
  ui.thinking = true;
  draw();
  const level = p.trait.iq, move = decide(t, p.id, Math.random, { samples: Math.round(220 + level * 260) }); // a clearer head for the better ones
  const on = await wait(Math.min(9000, thinkTime(t, p, move)), id);
  return on ? move : null;
}

/* -------------------------------------------------------------- bet sizing */

const fromSlider = v => {
  const { minTo, maxTo } = legal(t, 0), x = v / 1000;
  return x >= 1 ? maxTo : Math.round(minTo * (maxTo / minTo) ** x);
};
function setRaise(v, move = false) {
  const { minTo, maxTo } = legal(t, 0);
  raiseTo = Math.max(minTo, Math.min(maxTo, Math.round(v)));
  if (move || document.activeElement !== $('raise-slider')) $('raise-slider').value = maxTo > minTo ? (Math.log(raiseTo / minTo) / Math.log(maxTo / minTo)) * 1000 : 1000;
  $('raise-value').textContent = raiseTo;
  drawDock();
}
function preset(v) {
  const { toCall, minTo, maxTo } = legal(t, 0);
  sfx.tick();
  setRaise(v === 'min' ? minTo : v === 'max' ? maxTo : t.currentBet + (t.pot + toCall) * Number(v), true); // a pot-sized raise counts the call first
}
function raisePressed() {
  if (!$('raise-tray').hidden) return choose({ type: 'raise', to: raiseTo });
  const { minTo, maxTo } = legal(t, 0);
  if (minTo >= maxTo) return choose({ type: 'raise', to: maxTo });
  setHTML($('raise-hand'), hero().hole.map(chipCard).join(''));
  $('raise-tray').hidden = false;
  setRaise(t.currentBet === 0 ? t.pot * 0.66 : t.street === 0 && t.raises === 0 ? t.bb * 2.5 : t.currentBet * 3, true);
}
function closeRaise() {
  if ($('raise-tray').hidden) return;
  $('raise-tray').hidden = true;
  if (t) drawDock();
}

/* ----------------------------------------------------------------- drawing */

const feed = html => setHTML($('feed'), html);

function drawChrome() {
  setHTML($('btn-sound'), app.cfg.sound ? ICON.sound : ICON.mute);
  const done = t.phase === 'idle' || t.phase === 'corner' ? t.hand : t.hand - 1;
  setHTML($('bar-info'), `<b>Round ${t.round} of ${t.rounds}</b><div class="pips" role="img" aria-label="${boxing() ? 'Exchange' : 'Hand'} ${t.hand} of ${t.hands}">${Array.from({ length: t.hands }, (_, i) => `<i class="${i < done ? 'done' : i === done ? 'now' : ''}"></i>`).join('')}${boxing() ? '' : `<span class="tabular">${t.sb}/${t.bb}</span>`}</div>`);
  const [a, b] = totals(t);
  setHTML($('btn-score'), `<b class="tabular">${t.cards.length ? `${a}–${b}` : '0–0'}</b>Cards`);
}

function draw() {
  if (!t) return;
  drawChrome();
  drawFighter($('corner-you'), hero(), c().me);
  drawFighter($('corner-foe'), him(), foe);
  if (boxing()) {
    $('ring').classList.toggle('in-trouble', hero().stack <= 25 && !t.outcome);
    setHTML($('board'), clash(t, foe));
    return drawDock();
  }
  setHTML($('pot'), t.pot ? `At stake<b class="tabular">${t.pot}</b>` : '');
  const r = t.result, glow = x => (r?.winIds.length ? (r.winIds.includes(x.id) ? 'win' : 'dim') : '');
  setHTML($('board'), Array.from({ length: 5 }, (_, i) => {
    const x = t.community[i];
    return x ? cardFace(x, `${glow(x)} ${i >= ui.flipFrom ? 'flip' : ''}`, undefined, `--n:${i - ui.flipFrom}`) : '<div class="card slot"></div>';
  }).join(''));
  const seen = t.revealed.includes(1), theirs = him();
  setHTML($('foe-cards'), theirs.hole.length && !theirs.folded ? theirs.hole.map(x => (seen ? cardFace(x, glow(x)) : cardBack(ui.dealing ? 'deal' : ''))).join('') : '');
  setHTML($('hero-cards'), hero().hole.map(x => cardFace(x, `${hero().folded ? 'dim' : glow(x)} ${ui.dealing ? 'deal' : ''}`)).join(''));
  setHTML($('hero-meta'), heroMeta());
  const rank = app.cfg.handBar && hero().hole.length ? handRank(hero().hole, t.community) : 0;
  setHTML($('rank-bar'), rank ? Array.from({ length: 10 }, (_, i) => `<i class="${i < rank ? 'on' : ''}" style="--i:${i}"></i>`).join('') : '');
  drawDock();
}

function heroMeta() {
  const h = hero();
  if (!h.hole.length) return '';
  const [a, b] = h.hole.slice().sort((x, y) => y.r - x.r);
  const label = t.community.length >= 3 ? bestHand([...h.hole, ...t.community]).label : a.r === b.r ? `Pocket ${RANK_PLURAL[a.r]}` : `${RANK_STR[a.r]}-${RANK_STR[b.r]} ${a.s === b.s ? 'suited' : 'offsuit'}`;
  return `<span>${h.folded ? 'Folded' : label}</span>${ui.eq ? `<span class="equity tabular">${ui.eq[0]}%</span>` : ''}`;
}

function drawFighter(el, p, f) {
  const turn = t.phase === 'act' && t.turn === p.id, net = roundNet(t, p.id), hp = health(p), low = hp + p.bet <= 30;
  el.classList.toggle('turn', turn);
  setHTML(el.querySelector('.face'), faceOf(f, c().week, { side: sideOf(p.id), health: hp + (t.phase === 'idle' || t.phase === 'corner' ? 0 : p.totalBet) }));
  el.querySelector('.who-name').textContent = p.id ? f.last : 'You';
  const num = el.querySelector('.health');
  num.textContent = hp;
  num.classList.toggle('low', low);
  // Up to 100 fills the bar; anything above shows as gold on top.
  const w = `${Math.min(100, hp)}%`;
  for (const k of ['.lag', '.now']) el.querySelector(k).style.setProperty('--w', w);
  el.querySelector('.extra').style.setProperty('--w', `${Math.max(0, Math.min(100, hp - 100))}%`);
  if (boxing()) {
    const gas = el.querySelector('.gas');
    gas.style.setProperty('--w', `${p.gas}%`);
    gas.classList.toggle('low', p.gas < 40);
    gas.setAttribute('aria-label', `Stamina ${p.gas}`);
    el.querySelector('.gas-num').textContent = p.gas;
  }
  const last = p.last && t.phase !== 'idle' ? `<span class="badge ${p.last.type}">${p.last.verb}${p.last.amount ? ` ${p.last.amount}` : ''}</span>` : '';
  setHTML(el.querySelector('.who-foot'), `${t.dealer === p.id && p.hole.length ? '<span class="btn-puck" title="Button">D</span>' : ''}${!p.id && ui.clock ? `<span class="clock tabular ${ui.clock <= 5 ? 'late' : ''}" aria-label="${ui.clock} seconds left">${ui.clock}</span>` : ''}${turn && ui.thinking ? '<span class="thinking" aria-label="Thinking"><i></i><i></i><i></i></span>' : last}${p.id && ui.eq ? `<span class="equity tabular">${ui.eq[1]}%</span>` : ''}${net ? `<span class="tagline tabular ${net > 0 ? 'up' : 'down'}">${ahead(net)} this round</span>` : ''}`);
}

function drawDock() {
  if (boxing()) return setHTML($('dock'), dockHtml(t, t.phase === 'act' && !!answer));
  const h = hero(), btn = (d, label, cls = '', attrs = '') => `<button class="btn ${cls}" data-do="${d}" ${attrs}>${label}</button>`;
  const two = (a, b) => `<span>${a}<small class="tabular">${b}</small></span>`;
  let html;
  if (t.phase === 'act' && t.turn === 0 && answer) {
    const { toCall, callAmount, canRaise, maxTo } = legal(t, 0), sizing = !$('raise-tray').hidden, open = t.currentBet === 0;
    const extra = toCall ? ropes(t, 0) : 0;
    html = btn('fold', extra ? two('Fold', `−${extra} extra`) : 'Fold', '', toCall ? '' : 'disabled') + btn('call', toCall ? two(callAmount >= h.stack ? allInWord(h) : 'Call', callAmount) : 'Check')
      + (canRaise ? btn('raise', sizing ? two(raiseTo >= maxTo ? allInWord(h) : open ? 'Bet' : 'Raise to', raiseTo) : open ? 'Bet' : 'Raise', 'primary raise') : '');
  } else if (t.phase !== 'idle' && !h.folded && !h.allIn && !t.runout && t.phase !== 'showdown' && t.phase !== 'corner') {
    html = btn('armFold', 'Check or fold', 'pre', `aria-pressed="${armed === 'fold'}"`) + btn('armCall', 'Call any', 'pre', `aria-pressed="${armed === 'call'}"`) + btn('skip', ICON.skip, 'fit', 'aria-label="Skip ahead"');
  } else html = btn('skip', ui.hold ? 'Next hand' : `${ICON.skip} Continue`, ui.hold ? 'primary' : '');
  setHTML($('dock'), html);
}

const DOCK = {
  fold: () => choose({ type: 'fold' }), call: () => choose({ type: 'call' }), raise: raisePressed,
  armFold: () => { armed = armed === 'fold' ? null : 'fold'; drawDock(); },
  armCall: () => { armed = armed === 'call' ? null : 'call'; drawDock(); },
  skip: () => skip?.(), move: v => choose(v)
};

function onKey(e) {
  if (!t || $('ring').hidden || isSheetOpen() || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.key === 'Escape') return closeRaise();
  if (boxing() && /^[1-6]$/.test(e.key)) return $('dock').querySelectorAll('[data-do="move"]')[e.key - 1]?.click();
  if ((e.key === ' ' || e.key === 'Enter') && e.target.closest('button')) return;
  const key = { f: ['fold', 'armFold'], c: ['call', 'armCall'], r: ['raise'], ' ': ['skip', 'call'], Enter: ['raise', 'skip'] }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  const b = key?.map(k => $('dock').querySelector(`[data-do="${k}"]:not(:disabled)`)).find(Boolean);
  if (b) { e.preventDefault(); b.click(); }
}

/* ----------------------------------------------------------------- effects */

const point = el => { const a = $('fx').getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - a.left + r.width / 2, y: r.top - a.top + r.height / 2 }; };
const cornerOf = seat => $(seat === 0 ? 'corner-you' : 'corner-foe');

function flyChips(seat, n) {
  if (still()) return;
  const a = point(cornerOf(seat).querySelector('.face')), b = point($('pot'));
  for (let i = 0; i < n; i++) {
    const el = document.createElement('div');
    el.className = `chip ${sideOf(seat)}`;
    $('fx').append(el);
    const at = p => `translate(${p.x - 8}px, ${p.y - 8}px)`;
    el.animate([{ transform: at(a) }, { transform: at(b), opacity: 0.5 }], { duration: 430, delay: i * 55, easing: 'cubic-bezier(.25,.85,.35,1)', fill: 'both' }).finished.catch(() => {}).finally(() => el.remove());
  }
}

/** Folding: the cards slide face down into the middle. */
function muckCards(seat) {
  if (still()) return;
  const box = $('fx').getBoundingClientRect(), to = { x: box.width / 2, y: box.height * 0.38 };
  [...$(seat === 0 ? 'hero-cards' : 'foe-cards').children].forEach((card, i) => {
    const from = point(card), size = seat === 0 ? 0.45 : 0.95, turn = (i ? 1 : -1) * 20 + (from.x < to.x ? 120 : -120);
    const w = card.offsetWidth;
    $('fx').insertAdjacentHTML('beforeend', cardBack());
    const el = $('fx').lastElementChild;
    el.style.setProperty('--w', `${w}px`);
    const at = (p, s, r) => `translate(${p.x - el.offsetWidth / 2}px, ${p.y - el.offsetHeight / 2}px) rotate(${r}deg) scale(${s})`;
    const end = { x: to.x + (i ? 7 : -7), y: to.y + (i ? 3 : -3) };
    el.animate([{ transform: at(from, 1, 0), opacity: 1 }, { transform: at(end, size, turn), opacity: 0.9, offset: 0.72 }, { transform: at(end, size * 0.94, turn), opacity: 0 }],
      { duration: 560 * Math.min(1.8, app.pace()), delay: i * 45, easing: 'cubic-bezier(.2,.75,.3,1)', fill: 'both' }).finished.catch(() => {}).finally(() => el.remove());
  });
}

/** Checking: two taps on the canvas. */
function knock(seat) {
  if (still()) return;
  const face = cornerOf(seat).querySelector('.face'), box = $('fx').getBoundingClientRect(), from = point(face);
  const dx = box.width / 2 - from.x, dy = box.height * 0.45 - from.y, reach = (face.offsetWidth * 0.95) / Math.hypot(dx, dy);
  face.animate([0, 3, 0, 3, 0].map(y => ({ translate: `0 ${y}px` })), { duration: 280, easing: 'ease-in-out' });
  for (const delay of [40, 180]) {
    const el = document.createElement('div');
    el.className = 'knock';
    $('fx').append(el);
    const at = s => `translate(${from.x + dx * reach - el.offsetWidth / 2}px, ${from.y + dy * reach - el.offsetHeight / 2}px) scale(${s})`;
    el.animate([{ transform: at(0.25), opacity: 0.75 }, { transform: at(1), opacity: 0 }], { duration: 480, delay, easing: 'ease-out', fill: 'both' })
      .finished.catch(() => {}).finally(() => el.remove());
  }
}

/** Damage lands: the face rocks back, and the number says how badly. */
function hit(seat, damage, x = Math.min(1, damage / 60)) {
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

/** What a good trainer would have noticed. */
function advice() {
  if (boxing()) return boxAdvice(t);
  const [a, b] = totals(t), p = him(), left = t.rounds - t.round + 1, out = [];
  if (left === 1 && a - b <= -2) out.push('You’re behind. Points won’t save you now: go and knock him out.');
  else if (left === 1 && a - b >= 2) out.push('It’s yours if you stay on your feet. No heroics.');
  else if (left === 1) out.push('It comes down to this round. Take it.');
  else if (hero().stack <= limitFor(t.rounds, t.amateur)) out.push('You’re hurt, and one big hand can finish you. Pick your spots.');
  else if (p.stack <= limitFor(t.rounds, t.amateur)) out.push('He’s hurt! One big hand can finish him.');
  if (t.lost?.[0]) out.push('You’re backing off too much. I can’t patch you up if you won’t fight.');
  if (p.faced >= 5 && p.gaveUp / p.faced > 0.5) out.push(`He backs off: he’s folded to ${p.gaveUp} of your ${p.faced} bets after the flop. Keep them coming.`);
  else if (p.faced >= 5 && p.gaveUp / p.faced < 0.25) out.push('He won’t go away when you bet. Save it for the real hands.');
  else if (p.hands >= 6 && p.vpip / p.hands < 0.4) out.push('He’s waiting for big hands. Steal the small ones.');
  else if (p.hands >= 6 && p.pfr / p.hands > 0.55) out.push('He raises everything. He can’t have it every time.');
  else if (p.aggActs > 3 && p.aggActs > p.callActs * 2) out.push('He does all the punching. Let him walk onto one.');
  else if (p.hands >= 6 && p.callActs > p.aggActs * 2 + 2) out.push('He just calls. If he suddenly raises, believe him.');
  if (!out.length) out.push('Good. Nice and steady, same again.');
  return out.slice(0, 2).join(' ');
}

function openCorner() {
  const i = t.cards.length - 1, [x, y] = t.cards[i];
  const talk = esc(advice()), across = boxing() ? acrossHtml(t, foe) : '';
  draw();
  const col = (f, p) => `<div><div class="face ${sideOf(p.id)}">${faceOf(f, c().week, { health: p.stack, side: sideOf(p.id) })}</div><b>${p.id ? esc(foe.last) : 'You'}</b><div class="big tabular">${p.stack}</div><b class="up tabular">+${t.rest[p.id]}</b>${boxing() ? `<span class="muted tabular">Stamina ${p.gas}</span>` : ''}</div>`;
  openSheet({
    title: `Round ${i + 1}: ${x > y ? 'yours' : x < y ? 'his' : 'even'}, ${x}–${y}`, locked: true,
    render: () => `<div class="duel">${col(c().me, hero())}${col(foe, him())}</div>
      ${(t.lost || []).map((n, seat) => (n ? `<p class="hint" style="text-align:center">Backing off cost ${seat ? esc(foe.last) : 'you'} ${n} in the corner.</p>` : '')).join('')}
      <div class="message corner-talk">${boxing() ? '<small>Your corner</small>' : ''}${talk}</div>${across}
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

function openScore() {
  openSheet({ title: 'Scorecard', render: () => `${t.cards.length ? scorecard() : '<p class="muted">Nothing on the cards until the first bell.</p>'}<p class="hint">This round so far: ${ahead(roundNet(t, 0))}. Knockdowns: you ${t.knockdowns[0]}, ${esc(foe.last)} ${t.knockdowns[1]}.</p>` });
}

function openFoe() {
  const p = him(), pc = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '–'), known = scoutReport(foe, c().scouted[foe.id] || 0, t.style);
  const mood = p.tilt >= 55 ? 'Rattled' : p.confidence >= 72 ? 'Confident' : p.confidence <= 32 ? 'Doubting himself' : 'Composed';
  openSheet({
    title: fullName(foe),
    render: () => `${boxing() ? `<div class="message">${mood}. Stamina ${p.gas}.</div>${foeFacts(t)}` : `<div class="facts"><div><b>${mood}</b><span>Mood</span></div><div><b class="tabular">${pc(p.vpip, p.hands)}</b><span>Hands played</span></div><div><b class="tabular">${pc(p.pfr, p.hands)}</b><span>Raises first</span></div><div><b class="tabular">${pc(p.gaveUp, p.faced)}</b><span>Folds to a bet</span></div><div><b class="tabular">${p.aggActs}</b><span>Bets after the flop</span></div><div><b class="tabular">${p.callActs}</b><span>Calls after the flop</span></div></div>`}
      <div class="film stack">${known.map(x => `<div><b>${x.title}</b>${x.text ? `<p>${esc(x.text)}</p>` : `<div class="facts">${x.stats.map(([k, v]) => `<div><b class="tabular">${v}</b><span>${k}</span></div>`).join('')}</div>`}</div>`).join('') || '<p class="hint">You didn’t study any film of him.</p>'}</div>`
  });
}

const openGuide = () => openSheet({ title: 'What beats what', render: () => `<p class="hint">You both choose at once. Guess what he’ll do and pick the move that beats it.</p>${guideHtml()}` });

function openMenu() {
  openSheet({
    title: 'Fight menu',
    render: () => `<button class="btn" data-do="settings">Settings</button><button class="btn" data-do="log">${boxing() ? 'Fight log' : 'Hand log'}</button><button class="btn" data-do="rules">The rules</button><button class="btn" data-do="out">Back to main menu</button><p class="hint" style="text-align:center">The fight is saved. You can go on from here later.</p><button class="btn danger" data-do="towel">Throw in the towel</button>`,
    on: {
      settings: () => openSettings({ back: openMenu, changed }), rules: () => openRules(t.style || 'poker'), out: () => leave(openStart),
      log: () => openSheet({ title: boxing() ? 'Fight log' : 'Hand log', render: () => `<div class="list">${t.log.slice().reverse().map(l => `<div class="${l.startsWith('—') ? 'hand-rule' : ''}">${esc(l)}</div>`).join('')}</div>` }),
      towel: () => confirm('Throw in the towel?', 'It counts as a stoppage loss.', 'Give up', () => { retire(t); app.save(); answer = null; closeRaise(); finish(++run); })
    }
  });
}
