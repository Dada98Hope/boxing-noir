// Between fights: your week, the phone, the rankings and the people around you.
import { app } from '../app.js';
import {
  CUPS, JOB_PAY, LIVING, STAFF, age, beltsOf, canDo, canTurnPro, condition, cupsAhead, dateText, enterCup, foeCondition, foeOf, hire, isFightWeek, layoffOf, openBout,
  SHOT_STREAK, movedOf, practiceBout, rankOf, retire, scoutReport, sign, spendWeek, turnPro, wages, yearOf
} from '../career/career.js';
import { statsOf } from '../career/legacy.js';
import { restFor } from '../engine/bout.js';
import { CLINCHES, EXCHANGES } from '../engine/box.js';
import { LAYOFF, ME, TITLES, ageOf, byId, championWord, expected, fullName, fullRecord, isUndisputed, isWorld, orgsIn, ranking, recordText, titleWords } from '../career/world.js';
import { POWER_NOTE, divisionOf } from '../data/divisions.js';
import { NATIONS } from '../data/nations.js';
import { filmHtml, openFighter, openGoats, openHistory, openGreats } from './books.js';
import { openSaves } from './saves.js';
import { $, ICON, belt, beltPics, beltRow, brief, cash, esc, faceBox, flag, moved, plural, ringName, toast } from './dom.js';
import { guideHtml } from './boxing.js';
import { liveGuide, liveRules } from './live.js';
import { cardRules, openDeck, openHisCards, openLesson } from './cards.js';
import { FILM_CARDS, learnChance, seenCards } from '../career/camp.js';
import { DECK } from '../engine/deck.js';
import { FIGHTS } from '../prefs.js';
import { openChangelog } from './changelog.js';
import { openSettings } from './settings.js';
import { closeSheet, openSheet, refreshSheet } from './sheet.js';
import { sfx } from './sfx.js';

let go = {}; // { fight, start, fresh }
const c = () => app.career;
export const initGym = handlers => { go = handlers; };

/* ------------------------------------------------------------------ screen */

export function openGym() {
  $('start').hidden = $('ring').hidden = true;
  $('gym').hidden = false;
  draw();
  $('gym').querySelector('.scroll').scrollTop = 0;
}

const meter = (name, at, col) => `<div class="meter"><span>${name} <b class="tabular">${Math.round(at)}</b></span><i style="--at:${at};--c:${col}"></i></div>`;
const act = (id, name, sub, cls = '') => `<button class="act ${cls}" data-do="${id}" ${canDo(c(), id) ? '' : 'disabled'}><b>${name}</b><span>${sub}</span></button>`;

function draw() {
  const top = $('gym').querySelector('.scroll')?.scrollTop || 0;
  const { me } = c(), rank = rankOf(c()), belts = beltsOf(c());
  const status = c().retired ? 'Retired' : c().pro ? `<span class="nowrap">Ranked #${rank} ${moved(movedOf(c(), ME, rank))}</span>` : 'Amateur';
  $('gym').innerHTML = `<div class="scroll">
    <div class="topbar"><button class="out" data-do="menu">${ICON.back}Main menu</button><button class="icon-btn" data-do="settings" aria-label="Settings">${ICON.settings}</button></div>
    <header class="me">${faceBox(me, c().week, 'm', { health: 100 - c().fatigue * 0.3, guard: false })}
      <div class="about"><h2>${esc(fullName(me))}</h2><p>${me.nick ? `“${esc(me.nick)}” · ` : ''}${status}</p><p>${fullRecord(me)} · age ${age(c())}</p></div>
      <div class="money"><b class="tabular">${brief(c().money)}</b><span>${c().pro || wages(c()) ? `−${cash(wages(c()) + (c().pro ? LIVING : 0))}/wk` : 'Money'}</span></div></header>
    ${beltRow([...belts].reverse(), isUndisputed(belts, orgsIn(c().world)))}
    ${c().retired ? retiredBox() : `${mainBox()}${c().fight ? '' : `<section class="card-box">${styleBox()}</section>`}${weekBox()}`}
    <nav class="nav">${[['ranks', ICON.stats, 'Rankings'], ['goats', ICON.crown, 'GOATs'], ['history', ICON.book, 'History'], ['record', ICON.trophy, 'Record'], ['team', ICON.people, 'Team'], ['more', ICON.menu, 'More']].map(([d, i, n]) => `<button class="btn" data-do="${d}">${i}${n}</button>`).join('')}</nav>
    ${c().world.news.length ? `<p class="news-line">${esc(c().world.news[0].text)}</p>` : ''}
  </div>`;
  $('gym').querySelector('.scroll').scrollTop = top;
}

function mainBox() {
  if (c().fight) return fightBox();
  const off = layoffOf(c());
  const cups = cupsAhead(c());
  return `${canTurnPro(c()) ? `<section class="card-box gold"><h3><b>You’re 18: you can turn professional</b></h3><p class="hint">Longer fights, real money, no headguard, and no way back to the amateurs.</p><button class="btn primary" data-do="pro">Turn professional</button></section>` : ''}
    ${cups.map(k => `<section class="card-box ${k.open ? 'gold' : ''}"><h3><b>${k.name}</b>in ${plural(k.weeks, 'week')}</h3><p class="hint">${k.open ? 'Three bouts, a week apart. Lose one and you’re out.' : `${k.need}.`}</p>${k.open && off <= k.weeks ? `<button class="btn" data-do="cup" data-v="${k.id}">Enter</button>` : ''}</section>`).join('')}
    <section class="card-box"><h3><b>Fight offers</b>${off > 1 ? `<span ${c().week < c().banned ? 'class="down"' : ''}>Lay-off: ${plural(off, 'week')}</span>` : `new in ${plural(Math.max(1, c().offersUntil - c().week), 'week')}`}</h3>
    <div>${c().offers.map((o, i) => offerRow(o, i)).join('')}</div></section>`;
}

/** A professional's place in the rankings, to put before his record. */
const rankText = f => (c().pro && f.pro ? `<b class="place tabular">#${ranking(c().world, c().me).indexOf(f) + 1}</b> ` : '');

function offerRow(o, i) {
  const f = byId(c().world, o.foe);
  return `<button class="offer" data-do="offer" data-v="${i}">${faceBox(f, c().week, 's')}<div><b>${esc(fullName(f))}</b><span>${rankText(f)}${fullRecord(f)}</span><span>${o.rounds} rounds · ${o.weeks} wk</span>${o.titles.length || o.short ? `<span class="${o.titles.length ? `title ${o.titles[0]}` : ''}">${o.titles.map(t => belt(t)).join('')}${o.event}</span>` : ''}</div><div class="pay">${o.purse ? `<b class="tabular">${brief(o.purse)}</b>` : ''}<span>${oddsWord(f)}</span></div></button>`;
}

function oddsWord(f) {
  const e = expected(c().me.pts, f.pts);
  return e > 0.6 ? 'Favourite' : e > 0.44 ? 'Even' : e > 0.3 ? 'Underdog' : 'Long shot';
}

const conditionFacts = () => {
  const q = condition(c()), rest = restFor(c().fight.rounds);
  return `<div class="facts"><div><b class="tabular ${q.health < 98 ? 'down' : ''}">${q.health}</b><span>Your health at the bell</span></div><div><b class="tabular">${rest[0] + q.corner}–${rest[1] + q.corner}</b><span>Back each rest</span></div><div><b>${c().scouted[c().fight.foe] || 0}/4</b><span>Scouted</span></div></div>`;
};

function fightBox() {
  const { fight } = c(), f = foeOf(c()), left = fight.week - c().week, all = Math.max(1, fight.weeks);
  return `<section class="card-box hot"><h3><b>${fight.titles.map(t => belt(t)).join('')}${fight.event}</b>${left > 0 ? `${plural(left, 'week')} to go` : 'Fight night'}</h3>
    <button class="vs" data-do="foe">${faceBox(f, c().week, 'm')}<div><b>${esc(ringName(f))}</b><span>${flag(f.country)} ${rankText(f)}${fullRecord(f)} · age ${ageOf(f, c().week)}</span><span>${fight.rounds} rounds · ${esc(fight.venue)}${fight.purse ? ` · ${brief(fight.purse)}` : ''}</span></div></button>
    ${left > 0 ? `<div class="weeks" role="img" aria-label="${plural(left, 'week')} left">${Array.from({ length: all }, (_, i) => `<i class="${i < all - left ? 'on' : ''}"></i>`).join('')}</div>` : ''}
    ${conditionFacts()}
    ${styleBox()}
    ${isFightWeek(c()) ? '<button class="btn primary" data-do="walk">Walk to the ring</button>' : ''}</section>`;
}

/** Which way you'll fight, and what goes with it. The deck is part of your camp, so you can choose early and change your mind until the walk. */
function styleBox() {
  const at = app.cfg.fight, f = foeOf(c()), { picks, offer } = c().cards;
  return `<div class="stack"><div class="seg" role="group" aria-label="How you fight">${FIGHTS.map(([id, n]) => `<button data-do="how" data-v="${id}" aria-pressed="${at === id}">${n}</button>`).join('')}</div>
    ${at === 'cards' ? `${offer ? `<button class="btn lesson" data-do="lesson">Pick a new card${picks > 1 ? ` (${picks})` : ''}</button>` : ''}<div class="two"><button class="btn" data-do="deck">Your deck</button>${f ? `<button class="btn" data-do="his">His cards<small class="tabular">${seenCards(c(), f).length}/${DECK * 2}</small></button>` : '<button class="btn" data-do="rules">How it works</button>'}</div>` : ''}${at === 'live' ? '<div class="two"><button class="btn" data-do="practice">Practise</button><button class="btn" data-do="guide">How it works</button></div>' : ''}</div>`;
}

function weekBox() {
  if (isFightWeek(c())) return '';
  const { stamina, sharp, fatigue, fight } = c();
  const seen = fight ? c().scouted[fight.foe] || 0 : 0;
  return `<section class="card-box"><h3><b>${dateText(c().week)}</b>one action a week</h3>
    <div class="meters">${meter('Stamina', stamina, 'var(--good)')}${meter('Sharpness', sharp, 'var(--blue)')}${meter('Fatigue', fatigue, fatigue > 40 ? 'var(--bad)' : 'var(--text-2)')}</div>
    <div class="acts">${act('road', 'Roadwork', app.cfg.fight !== 'box' ? 'Stamina: stay fresh in the late rounds' : 'Stamina: more health each rest')}${act('spar', 'Sparring', c().week < c().banned ? `Doctor’s orders: not for ${plural(c().banned - c().week, 'week')}` : app.cfg.fight === 'cards' ? `Sharpness, ${Math.round(learnChance(c()) * 100)}% chance of a new card` : app.cfg.fight === 'live' ? 'Sharpness: more health, faster hands' : 'Sharpness: more health at the bell')}
      ${act('film', 'Study film', fight ? (seen >= 4 ? 'You know all there is' : app.cfg.fight === 'cards' ? `See ${FILM_CARDS * (1 + c().staff.scout)} more of his cards` : app.cfg.fight === 'live' ? 'Learn the signs before his punches' : `Learn how ${esc(foeOf(c()).last)} boxes`) : 'Needs a signed fight')}${act('rest', 'Rest', 'Less fatigue')}
      ${act('work', 'Work a job', `Earn ${cash(JOB_PAY)}`, 'wide')}</div></section>`;
}

function retiredBox() {
  const { me, reigns, medals, earned, best } = c(), books = statsOf(c(), ME); // there a defence counts once, however many belts he had
  return `<section class="card-box gold"><h3><b>${reigns.some(r => isWorld(r.title)) ? 'A world champion' : reigns.length ? 'A champion' : 'A good career'}</b></h3>
    <div class="facts"><div><b>${recordText(me)}</b><span>Record, ${me.ko} KO</span></div><div><b>${best ? `#${best}` : '–'}</b><span>Best ranking</span></div><div><b>${brief(earned)}</b><span>Earned</span></div>
    <div><b>${reigns.filter(r => isWorld(r.title) && !r.split).length}</b><span>World belts won</span></div><div><b>${books ? books.world.def + books.cont.def + books.nat.def : 0}</b><span>Defences</span></div><div><b>${medals.length}</b><span>Medals</span></div></div>
    <button class="btn" data-do="goats">Your place among the greatest</button><button class="btn" data-do="greats">Your greatest fighters</button><button class="btn primary" data-do="again">Start a new career</button></section>`;
}

/* ----------------------------------------------------------------- actions */

const ACT = {
  offer: v => openOffer(Number(v)),
  foe: () => openFighter(c().fight.foe),
  cup: v => { if (enterCup(c(), v)) { app.save(); toast('You’re in the draw'); draw(); } },
  pro: () => openSheet({
    title: 'Turn professional?',
    render: () => `<p>You leave the amateurs with ${fullRecord(c().me)}${c().medals.length ? ` and ${plural(c().medals.length, 'medal')}` : ''}. Your professional record starts at 0–0, and medals bring a signing bonus.</p><p class="muted">Living costs ${cash(LIVING)} a week from now on.</p><button class="btn primary" data-do="yes">Sign the papers</button><button class="btn" data-close>Not yet</button>`,
    on: { yes: () => { const bonus = turnPro(c()); app.save(); closeSheet(); sfx.bell(3); toast(`Professional. Signing bonus ${cash(bonus)}`); draw(); } }
  }),
  walk: () => { openBout(c(), Math.random, app.cfg.fight, app.cfg.skill); app.save(); go.fight(true); },
  practice: () => go.fight(true, practiceBout(c(), app.cfg.skill)),
  guide: () => openSheet({ title: 'Live fights', render: () => `${liveGuide()}<button class="btn primary pinned" data-close>Got it</button>` }),
  goats: openGoats, greats: openGreats, history: openHistory, ranks: openRanks, record: openRecord, team: openTeam, more: openMore, settings: () => openSettings(), menu: () => go.start(),
  how: v => { app.set({ fight: v }); draw(); }, deck: () => openDeck(c(), draw), his: () => openHisCards(c(), foeOf(c())), lesson: () => openLesson(c(), draw), rules: () => openRules('cards'),
  again: () => go.fresh()
};
for (const id of ['road', 'spar', 'film', 'rest', 'work']) ACT[id] = () => {
  const out = spendWeek(c(), id);
  if (!out.length) return;
  app.save();
  sfx.tick();
  draw();
  toast(out.join(' · '));
  if (id === 'spar' && app.cfg.fight === 'cards') openLesson(c(), draw);
};

export function bindGym() {
  $('gym').addEventListener('click', e => {
    const b = e.target.closest('[data-do]');
    if (b && !b.disabled) ACT[b.dataset.do]?.(b.dataset.v);
  });
}

/* ------------------------------------------------------------------ sheets */

const upper = s => s[0].toUpperCase() + s.slice(1);

function openOffer(i) {
  const o = c().offers[i], f = byId(c().world, o.foe), camp = foeCondition(f, o.short);
  const early = o.weeks < layoffOf(c());
  openSheet({
    title: o.event,
    render: () => `<div class="vs">${faceBox(f, c().week, 'm')}<div><b>${esc(ringName(f))}</b><span>${flag(f.country)} ${NATIONS[f.country].name} · age ${ageOf(f, c().week)}</span><span>${fullRecord(f)}${f.pro ? ` · ranked #${ranking(c().world, c().me).indexOf(f) + 1}` : ''}</span></div></div>
      <div class="facts"><div><b>${o.rounds}</b><span>Rounds</span></div><div><b>${plural(o.weeks, 'week')}</b><span>To prepare</span></div><div><b>${o.purse ? brief(o.purse) : 'None'}</b><span>Purse</span></div></div>
      <div class="list"><div>${esc(o.venue)}</div><div>${{ Favourite: 'You’d be the favourite', Even: 'An even fight', Underdog: 'You’d be the underdog', 'Long shot': 'Almost nobody gives you a chance' }[oddsWord(f)]}. He’ll start with about ${camp.health} health.</div>${c().me.pro ? `<div class="muted">${POWER_NOTE[divisionOf(c().division).power]}</div>` : ''}${o.titles.length ? `<div>${beltPics(o.titles)}${upper(titleWords(o.titles))} on the line${o.titles.length > 1 ? ', winner takes all' : ''}</div>` : ''}</div>
      ${filmHtml(f, c().scouted[f.id] || 0)}
      <button class="btn primary pinned" data-do="sign" ${early ? 'disabled' : ''}>${early ? `You can box again in ${plural(layoffOf(c()), 'week')}` : 'Sign the fight'}</button>`,
    on: { sign: () => { if (!sign(c(), o)) return; app.save(); closeSheet(); sfx.bell(); draw(); $('gym').querySelector('.scroll').scrollTop = 0; } }
  });
}

function openRanks() {
  const all = ranking(c().world, c().pro ? c().me : null), at = all.indexOf(c().me);
  const champ = f => championWord(beltsOf(c(), f.id), orgsIn(c().world));
  const row = (f, i) => `<button class="table-row ${f.id === ME ? 'you' : ''}" data-do="${f.id === ME ? '' : 'foe'}" data-v="${f.id}"><b class="tabular">${i + 1}${moved(movedOf(c(), f.id, i + 1))}</b><span>${flag(f.country)} ${esc(fullName(f))}${beltsOf(c(), f.id).reverse().map(t => ` ${belt(t)}`).join('')}<small>${champ(f) || (f.nick ? `“${esc(f.nick)}”` : `Age ${ageOf(f, c().week)}`)}</small></span><span class="tabular">${recordText(f)}<small>${f.ko} KO</small></span></button>`;
  const show = all.map((f, i) => [f, i]).filter(([, i]) => i < 15 || Math.abs(i - at) <= 3 && at >= 0);
  openSheet({
    title: divisionOf(c().division).name,
    render: () => `<p class="hint">Arrows show places gained or lost in the last four weeks. World champions are ranked first, the one with most belts on top.</p><div>${show.map(([f, i], k) => (k && i > show[k - 1][1] + 1 ? '<p class="news-line">···</p>' : '') + row(f, i)).join('')}</div>
      <div class="group"><h3>News</h3><div class="list">${c().world.news.slice(0, 12).map(n => `<div>${esc(n.text)} <span class="muted">${dateText(n.week)}</span></div>`).join('') || '<div class="muted">Quiet so far.</div>'}</div></div>`,
    on: { foe: v => openFighter(v, openRanks) }
  });
}

function openRecord() {
  const { history, medals, reigns, me, amateur, earned } = c();
  openSheet({
    title: 'Record',
    render: () => `<div class="facts"><div><b>${recordText(me)}</b><span>${c().pro ? 'Professional' : 'Amateur'}</span></div><div><b>${me.ko}</b><span>Knockouts</span></div><div><b>${amateur ? recordText(amateur) : brief(earned)}</b><span>${amateur ? `Amateur, ${amateur.ko || 0} KO` : 'Earned'}</span></div></div>
      ${reigns.length ? `<div class="group"><h3>Titles</h3><div class="list">${reigns.map(r => `<div>${TITLES[r.title]} champion, ${yearOf(r.from)}${r.to === null ? ' to today' : yearOf(r.to) !== yearOf(r.from) ? ` to ${yearOf(r.to)}` : ''} <span class="muted">${plural(r.defences, 'defence')}</span></div>`).join('')}</div></div>` : ''}
      ${medals.length ? `<div class="group"><h3>Medals</h3><div class="list">${medals.map(m => `<div>${{ gold: '🥇', silver: '🥈', bronze: '🥉' }[m.medal]} ${CUPS[m.cup].name}, ${yearOf(m.year * 52)}</div>`).join('')}</div></div>` : ''}
      <div class="group"><h3>Fights</h3><div>${history.map(h => `<button class="table-row" data-do="foe" data-v="${h.foe}"><b class="${h.result}">${h.result}</b><span>${flag(h.country)} ${esc(h.name)}<small>${h.event} · ${dateText(h.week)}</small></span><span>${h.method === 'KO' || h.method === 'Retired' ? `${h.method === 'KO' ? 'KO' : 'RTD'} ${h.round}` : h.totals.join('–')}</span></button>`).join('') || '<p class="hint">No fights yet.</p>'}</div></div>`,
    on: { foe: v => openFighter(v, openRecord) }
  });
}

function openTeam() {
  openSheet({
    title: 'Your team',
    render: () => `<p class="hint">Wages go out every week. You have ${cash(c().money)}; hiring needs four weeks’ pay in hand.</p><div>${Object.entries(STAFF).map(([k, s]) => {
      const at = c().staff[k];
      return `<div class="staff"><b>${s.name}</b><span class="tabular">${at ? `${cash(s.wage[at])}/wk` : ''}</span><p>${s.what(at || 1)}${at ? '' : ' to start with'}</p><div class="seg">${s.wage.map((w, i) => `<button data-do="hire" data-v="${k}:${i}" aria-pressed="${i === at}" ${i > at && c().money < w * 4 ? 'disabled' : ''}>${i ? `${brief(w)}/wk` : 'Nobody'}</button>`).join('')}</div></div>`;
    }).join('')}</div>`,
    on: { hire: v => { const [k, n] = v.split(':'); if (hire(c(), k, Number(n))) { app.save(); refreshSheet(); draw(); } } }
  });
}

const CAREER_RULES = `
  <div><b>Everyone rests after a fight.</b> Professionals are off for at least ${LAYOFF.bout} weeks, champions usually longer. Get stopped and it’s ${LAYOFF.stopped} or more, amateurs too, with no sparring for the first four. You can sign your next fight and train for it in the meantime.</div>
  <div><b>Title shots go to fighters on a run.</b> Win ${SHOT_STREAK.nat} in a row for a national shot, ${SHOT_STREAK.cont} for a continental or world one, and be ranked high enough.</div>
  <div><b>There are four world belts:</b> WBA, WBC, IBF and WBO. A champion puts up all he has every time, and can meet the other champions for theirs. Hold all four and you’re undisputed.</div>`;
const BOX_RULES = () => `
  <div><b>You both pick a move in secret,</b> and they land at the same moment. Guess what he’ll do and pick the move that beats it. ${EXCHANGES} exchanges make a round.</div>
  <div>${guideHtml()}</div>
  <div><b>The referee allows</b> ${CLINCHES} clinches a round.</div>
  <div><b>Watch your stamina,</b> the thin bar with its number. Below half your punches get softer, and when it’s nearly gone you get hurt more too.</div>
  <div><b>Watch him.</b> A line in gold means he’s giving away what he’s about to do, more often if you’ve studied his film. It can be a feint. Everyone also has a habit that gives him away, and your corner may spot it.</div>
  <div><b>Whoever does more damage wins the round</b> 10–9. Each knockdown costs another point if you lose the round.</div>
  <div><b>With no health left you go down.</b> You may beat the count, but less likely each time. A big punch can also drop you early, and three knockdowns in a round end the fight.</div>
  <div><b>Between rounds</b> each corner gives back health and stamina, more if you trained your stamina. Your health never goes above what you started with.</div>
  <div><b>After the last bell</b> the points decide. Level cards are a draw, except for amateurs.</div>
  <div><b>Heavier men hit harder,</b> and so do brawlers.</div>`;
/** @param {'box'|'cards'|'live'} [style] which way of fighting to explain first */
export function openRules(style) {
  let at = FIGHTS.some(f => f[0] === style) ? style : app.cfg.fight;
  openSheet({
    title: 'The rules',
    render: () => `<div class="seg">${FIGHTS.map(([id, n]) => `<button data-do="how" data-v="${id}" aria-pressed="${at === id}">${n}</button>`).join('')}</div><div class="list">${at === 'cards' ? cardRules() : at === 'live' ? liveRules() : BOX_RULES()}${CAREER_RULES}</div>`,
    on: { how: v => { at = v; refreshSheet(); } }
  });
}

function openMore() {
  openSheet({
    title: 'More',
    render: () => `<button class="btn" data-do="settings">Settings</button><button class="btn" data-do="greats">Your greatest fighters</button><button class="btn" data-do="saves">Saved game: move to another device</button><button class="btn" data-do="rules">The rules</button><button class="btn" data-do="news">What’s new</button>
      ${c().pro && !c().retired && !c().fight ? '<button class="btn" data-do="retire">Retire from boxing</button>' : ''}
      <button class="btn danger" data-do="erase">Delete this career</button>`,
    on: {
      settings: () => openSettings({ back: openMore }), news: openChangelog, rules: openRules, saves: openSaves, greats: openGreats,
      retire: () => confirm('Retire?', `You finish with ${fullRecord(c().me)}. There’s no comeback.`, 'Retire', () => { retire(c()); app.save(); draw(); }),
      erase: () => confirm('Delete this career?', c().retired && app.greats.some(g => g.id === c().id) ? `The world he boxed in will be gone. ${fullName(c().me)} stays among your greatest fighters.` : `${fullName(c().me)} and everything he has done will be gone. Only retired fighters are kept among your greatest.`, 'Delete', () => { app.erase(); go.start(); })
    }
  });
}

export function confirm(title, text, yes, fn) {
  openSheet({ title, render: () => `<p>${esc(text)}</p><button class="btn primary" data-close>Go back</button><button class="btn danger" data-do="yes">${yes}</button>`, on: { yes: () => { closeSheet(); fn(); } } });
}
