// Between fights: your week, the phone, the rankings and the people around you.
import { app, SPEEDS } from '../app.js';
import {
  CUPS, JOB_PAY, LIVING, STAFF, age, beltsOf, canDo, canTurnPro, condition, cupsAhead, dateText, enterCup, foeCondition, foeOf, hire, isFightWeek, openBout,
  SHOT_STREAK, rankOf, retire, scoutReport, sign, spendWeek, turnPro, wages, yearOf
} from '../career/career.js';
import { ME, TITLES, ageOf, byId, expected, fullName, ranking, recordText } from '../career/world.js';
import { POWER_NOTE, divisionOf } from '../data/divisions.js';
import { NATIONS } from '../data/nations.js';
import { $, ICON, brief, cash, esc, faceBox, flag, plural, ringName, toast } from './dom.js';
import { closeSheet, openSheet, refreshSheet } from './sheet.js';
import { sfx } from './sfx.js';

let go = {}; // { fight, start }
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
  const status = c().retired ? 'Retired' : c().pro ? `Ranked #${rank}` : 'Amateur';
  $('gym').innerHTML = `<div class="scroll">
    <header class="me">${faceBox(me, c().week, 'm', { health: 100 - c().fatigue * 0.3, guard: false })}
      <div class="about"><h2>${esc(fullName(me))}</h2><p>${me.nick ? `“${esc(me.nick)}” · ` : ''}${status}</p><p>${recordText(me)}${me.ko ? `, ${me.ko} KO` : ''} · age ${age(c())}</p></div>
      <div class="money"><b class="tabular">${brief(c().money)}</b><span>${c().pro || wages(c()) ? `−${cash(wages(c()) + (c().pro ? LIVING : 0))}/wk` : 'Money'}</span></div></header>
    ${belts.length ? `<div class="belts">${belts.map(b => `<span class="belt">${TITLES[b]} champion</span>`).join('')}</div>` : ''}
    ${c().retired ? retiredBox() : `${mainBox()}${weekBox()}`}
    <nav class="nav">${[['ranks', ICON.stats, 'Rankings'], ['record', ICON.trophy, 'Record'], ['team', ICON.people, 'Team'], ['settings', ICON.settings, 'More']].map(([d, i, n]) => `<button class="btn" data-do="${d}">${i}${n}</button>`).join('')}</nav>
    ${c().world.news.length ? `<p class="news-line">${esc(c().world.news[0].text)}</p>` : ''}
  </div>`;
  $('gym').querySelector('.scroll').scrollTop = top;
}

function mainBox() {
  if (c().fight) return fightBox();
  const banned = c().banned - c().week;
  const cups = cupsAhead(c());
  return `${canTurnPro(c()) ? `<section class="card-box gold"><h3><b>You’re 18: you can turn professional</b></h3><p class="hint">Longer fights, real money, no headguard, and no way back to the amateurs.</p><button class="btn primary" data-do="pro">Turn professional</button></section>` : ''}
    ${cups.map(k => `<section class="card-box ${k.open ? 'gold' : ''}"><h3><b>${k.name}</b>in ${plural(k.weeks, 'week')}</h3><p class="hint">${k.open ? 'Three bouts, a week apart. Lose one and you’re out.' : `${k.need}.`}</p>${k.open && banned <= k.weeks ? `<button class="btn" data-do="cup" data-v="${k.id}">Enter</button>` : ''}</section>`).join('')}
    <section class="card-box"><h3><b>Fight offers</b>${banned > 0 ? `<span class="down">Medical break: ${plural(banned, 'week')}</span>` : `new in ${plural(Math.max(1, c().offersUntil - c().week), 'week')}`}</h3>
    <div>${c().offers.map((o, i) => offerRow(o, i)).join('')}</div></section>`;
}

function offerRow(o, i) {
  const f = byId(c().world, o.foe);
  return `<button class="offer" data-do="offer" data-v="${i}">${faceBox(f, c().week, 's')}<div><b>${esc(fullName(f))}</b><span>${recordText(f)} · ${o.rounds} rounds · ${o.weeks} wk</span>${o.titles.length || o.short ? `<span class="${o.titles.length ? 'title' : ''}">${o.event}</span>` : ''}</div><div class="pay">${o.purse ? `<b class="tabular">${brief(o.purse)}</b>` : ''}<span>${oddsWord(f)}</span></div></button>`;
}

function oddsWord(f) {
  const e = expected(c().me.pts, f.pts);
  return e > 0.6 ? 'Favourite' : e > 0.44 ? 'Even' : e > 0.3 ? 'Underdog' : 'Long shot';
}

const conditionFacts = () => {
  const q = condition(c());
  return `<div class="facts"><div><b class="tabular ${q.health < 98 ? 'down' : ''}">${q.health}</b><span>Your health at the bell</span></div><div><b class="tabular">${5 + q.corner}–${15 + q.corner}</b><span>Back each rest</span></div><div><b>${c().scouted[c().fight.foe] || 0}/4</b><span>Scouted</span></div></div>`;
};

function fightBox() {
  const { fight } = c(), f = foeOf(c()), left = fight.week - c().week, all = Math.max(1, fight.weeks);
  return `<section class="card-box hot"><h3><b>${fight.event}</b>${left > 0 ? `${plural(left, 'week')} to go` : 'Fight night'}</h3>
    <button class="vs" data-do="foe">${faceBox(f, c().week, 'm')}<div><b>${esc(ringName(f))}</b><span>${flag(f.country)} ${recordText(f)}${f.ko ? `, ${f.ko} KO` : ''} · age ${ageOf(f, c().week)}</span><span>${fight.rounds} rounds · ${esc(fight.venue)}${fight.purse ? ` · ${brief(fight.purse)}` : ''}</span></div></button>
    ${left > 0 ? `<div class="weeks" role="img" aria-label="${plural(left, 'week')} left">${Array.from({ length: all }, (_, i) => `<i class="${i < all - left ? 'on' : ''}"></i>`).join('')}</div>` : ''}
    ${conditionFacts()}
    ${isFightWeek(c()) ? '<button class="btn primary" data-do="walk">Walk to the ring</button>' : ''}</section>`;
}

function weekBox() {
  if (isFightWeek(c())) return '';
  const { stamina, sharp, fatigue, fight } = c();
  const seen = fight ? c().scouted[fight.foe] || 0 : 0;
  return `<section class="card-box"><h3><b>${dateText(c().week)}</b>one action a week</h3>
    <div class="meters">${meter('Stamina', stamina, 'var(--good)')}${meter('Sharpness', sharp, 'var(--blue)')}${meter('Fatigue', fatigue, fatigue > 40 ? 'var(--bad)' : 'var(--text-2)')}</div>
    <div class="acts">${act('road', 'Roadwork', 'Stamina: more health each rest')}${act('spar', 'Sparring', 'Sharpness: more health at the bell')}
      ${act('film', 'Study film', fight ? (seen >= 4 ? 'You know all there is' : `Learn how ${esc(foeOf(c()).last)} plays`) : 'Needs a signed fight')}${act('rest', 'Rest', 'Less fatigue')}
      ${act('work', 'Work a job', `Earn ${cash(JOB_PAY)}`, 'wide')}</div></section>`;
}

function retiredBox() {
  const { me, reigns, medals, earned, best } = c();
  const count = t => reigns.filter(r => r.title === t).length;
  return `<section class="card-box gold"><h3><b>${reigns.some(r => r.title === 'world') ? 'A world champion' : reigns.length ? 'A champion' : 'A good career'}</b></h3>
    <div class="facts"><div><b>${recordText(me)}</b><span>Record</span></div><div><b>${best ? `#${best}` : '–'}</b><span>Best ranking</span></div><div><b>${brief(earned)}</b><span>Earned</span></div>
    <div><b>${count('world')}</b><span>World titles</span></div><div><b>${reigns.reduce((s, r) => s + r.defences, 0)}</b><span>Defences</span></div><div><b>${medals.length}</b><span>Medals</span></div></div>
    <button class="btn primary" data-do="again">Start a new career</button></section>`;
}

/* ----------------------------------------------------------------- actions */

const ACT = {
  offer: v => openOffer(Number(v)),
  foe: () => openFighter(c().fight.foe),
  cup: v => { if (enterCup(c(), v)) { app.save(); toast('You’re in the draw'); draw(); } },
  pro: () => openSheet({
    title: 'Turn professional?',
    render: () => `<p>You leave the amateurs with ${recordText(c().me)}${c().medals.length ? ` and ${plural(c().medals.length, 'medal')}` : ''}. Your professional record starts at 0–0, and medals bring a signing bonus.</p><p class="muted">Living costs ${cash(LIVING)} a week from now on.</p><button class="btn primary" data-do="yes">Sign the papers</button><button class="btn" data-close>Not yet</button>`,
    on: { yes: () => { const bonus = turnPro(c()); app.save(); closeSheet(); sfx.bell(3); toast(`Professional. Signing bonus ${cash(bonus)}`); draw(); } }
  }),
  walk: () => { openBout(c()); app.save(); go.fight(true); },
  ranks: openRanks, record: openRecord, team: openTeam, settings: openMore,
  again: () => { app.erase(); go.start(); }
};
for (const id of ['road', 'spar', 'film', 'rest', 'work']) ACT[id] = () => {
  const out = spendWeek(c(), id);
  if (!out.length) return;
  app.save();
  sfx.tick();
  draw();
  toast(out.join(' · '));
};

export function bindGym() {
  $('gym').addEventListener('click', e => {
    const b = e.target.closest('[data-do]');
    if (b && !b.disabled) ACT[b.dataset.do]?.(b.dataset.v);
  });
}

/* ------------------------------------------------------------------ sheets */

const filmHtml = (f, level) => {
  const got = scoutReport(f, level);
  return `<div class="film stack">${got.map(x => `<div><b>${x.title}</b>${x.text ? `<p>${esc(x.text)}</p>` : `<div class="facts">${x.stats.map(([k, v]) => `<div><b class="tabular">${v}</b><span>${k}</span></div>`).join('')}</div>`}</div>`).join('')}</div>
    ${level < 4 ? `<p class="hint">${level ? 'Study more film to learn the rest.' : 'You know nothing about how he plays. Study film once the fight is signed.'}</p>` : ''}`;
};

function openOffer(i) {
  const o = c().offers[i], f = byId(c().world, o.foe), camp = foeCondition(f, o.short);
  const banned = c().banned > c().week + 0;
  openSheet({
    title: o.event,
    render: () => `<div class="vs">${faceBox(f, c().week, 'm')}<div><b>${esc(ringName(f))}</b><span>${flag(f.country)} ${NATIONS[f.country].name} · age ${ageOf(f, c().week)}</span><span>${recordText(f)}${f.ko ? `, ${f.ko} KO` : ''}${f.pro ? ` · ranked #${ranking(c().world, c().me).indexOf(f) + 1}` : ''}</span></div></div>
      <div class="facts"><div><b>${o.rounds}</b><span>Rounds</span></div><div><b>${plural(o.weeks, 'week')}</b><span>To prepare</span></div><div><b>${o.purse ? brief(o.purse) : 'None'}</b><span>Purse</span></div></div>
      <div class="list"><div>${esc(o.venue)}</div><div>${{ Favourite: 'You’d be the favourite', Even: 'An even fight', Underdog: 'You’d be the underdog', 'Long shot': 'Almost nobody gives you a chance' }[oddsWord(f)]}. He’ll start with about ${camp.health} health.</div>${c().me.pro ? `<div class="muted">${POWER_NOTE[divisionOf(c().division).power]}</div>` : ''}${o.titles.length ? `<div>${TITLES[o.titles[0]]} title on the line</div>` : ''}</div>
      ${filmHtml(f, c().scouted[f.id] || 0)}
      <button class="btn primary pinned" data-do="sign" ${banned ? 'disabled' : ''}>${banned ? `Medical break: ${plural(c().banned - c().week, 'week')}` : 'Sign the fight'}</button>`,
    on: { sign: () => { if (!sign(c(), o)) return; app.save(); closeSheet(); sfx.bell(); draw(); $('gym').querySelector('.scroll').scrollTop = 0; } }
  });
}

export function openFighter(id) {
  const f = byId(c().world, id);
  if (!f) return toast('He has retired');
  const met = c().history.filter(h => h.foe === id), belts = beltsOf(c(), id);
  openSheet({
    title: fullName(f),
    render: () => `<div class="vs">${faceBox(f, c().week, 'm')}<div><b>${f.nick ? `“${esc(f.nick)}”` : esc(f.last)}</b><span>${flag(f.country)} ${esc(f.city)} · age ${ageOf(f, c().week)}</span><span>${recordText(f)}${f.ko ? `, ${f.ko} KO` : ''}</span></div></div>
      ${belts.length ? `<div class="belts">${belts.map(b => `<span class="belt">${TITLES[b]} champion</span>`).join('')}</div>` : ''}
      ${met.length ? `<div class="message">You’ve met ${met.length === 1 ? 'once' : `${met.length} times`}: ${met.map(h => ({ W: 'won', L: 'lost', D: 'drew' })[h.result]).join(', ')}</div>` : ''}
      ${filmHtml(f, c().scouted[id] || 0)}`
  });
}

function openRanks() {
  const all = ranking(c().world, c().pro ? c().me : null), at = all.indexOf(c().me);
  const champ = f => beltsOf(c(), f.id).map(b => `${TITLES[b]} champion`).join(', ');
  const row = (f, i) => `<button class="table-row ${f.id === ME ? 'you' : ''}" data-do="${f.id === ME ? '' : 'foe'}" data-v="${f.id}"><b class="tabular">${i + 1}</b><span>${flag(f.country)} ${esc(fullName(f))}<small>${champ(f) || (f.nick ? `“${esc(f.nick)}”` : `Age ${ageOf(f, c().week)}`)}</small></span><span class="tabular">${recordText(f)}</span></button>`;
  const show = all.map((f, i) => [f, i]).filter(([, i]) => i < 15 || Math.abs(i - at) <= 3 && at >= 0);
  openSheet({
    title: divisionOf(c().division).name,
    render: () => `<div>${show.map(([f, i], k) => (k && i > show[k - 1][1] + 1 ? '<p class="news-line">···</p>' : '') + row(f, i)).join('')}</div>
      <div class="group"><h3>News</h3><div class="list">${c().world.news.slice(0, 12).map(n => `<div>${esc(n.text)} <span class="muted">${dateText(n.week)}</span></div>`).join('') || '<div class="muted">Quiet so far.</div>'}</div></div>`,
    on: { foe: v => openFighter(v) }
  });
}

function openRecord() {
  const { history, medals, reigns, me, amateur, earned } = c();
  openSheet({
    title: 'Record',
    render: () => `<div class="facts"><div><b>${recordText(me)}</b><span>${c().pro ? 'Professional' : 'Amateur'}</span></div><div><b>${me.ko}</b><span>Knockouts</span></div><div><b>${amateur ? recordText(amateur) : brief(earned)}</b><span>${amateur ? 'As an amateur' : 'Earned'}</span></div></div>
      ${reigns.length ? `<div class="group"><h3>Titles</h3><div class="list">${reigns.map(r => `<div>${TITLES[r.title]} champion, ${yearOf(r.from)}${r.to === null ? ' to today' : yearOf(r.to) !== yearOf(r.from) ? ` to ${yearOf(r.to)}` : ''} <span class="muted">${plural(r.defences, 'defence')}</span></div>`).join('')}</div></div>` : ''}
      ${medals.length ? `<div class="group"><h3>Medals</h3><div class="list">${medals.map(m => `<div>${{ gold: '🥇', silver: '🥈', bronze: '🥉' }[m.medal]} ${CUPS[m.cup].name}, ${yearOf(m.year * 52)}</div>`).join('')}</div></div>` : ''}
      <div class="group"><h3>Fights</h3><div>${history.map(h => `<button class="table-row" data-do="foe" data-v="${h.foe}"><b class="${h.result}">${h.result}</b><span>${flag(h.country)} ${esc(h.name)}<small>${h.event} · ${dateText(h.week)}</small></span><span>${h.method === 'KO' || h.method === 'Retired' ? `${h.method === 'KO' ? 'KO' : 'RTD'} ${h.round}` : h.totals.join('–')}</span></button>`).join('') || '<p class="hint">No fights yet.</p>'}</div></div>`,
    on: { foe: v => openFighter(v) }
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

const RULES = `<div class="list">
  <div><b>Your chips are your health.</b> You start around 100. Lose them all and you’re knocked out.</div>
  <div><b>Six hands make a round.</b> Whoever took health off the other wins it 10–9.</div>
  <div><b>Lose 40 or more in one hand</b> and you go down, which costs another point if you lose the round.</div>
  <div><b>Between rounds</b> each corner gives back 5 to 15 health, plus stamina and cutman, and more if you’re badly hurt.</div>
  <div><b>After the last bell</b> the points decide. Level cards are a draw, except for amateurs.</div>
  <div><b>Heavier men hit harder:</b> bigger blinds, more knockouts.</div>
  <div><b>Title shots go to fighters on a run.</b> Win ${SHOT_STREAK.nat} in a row for a national shot, ${SHOT_STREAK.cont} for a continental or world one, and be ranked high enough.</div></div>`;
export const openRules = () => openSheet({ title: 'The rules', render: () => RULES });

export const settingsHtml = () => `
  <button class="toggle" role="switch" data-do="set" data-v="sound" aria-checked="${app.cfg.sound}"><span><b>Sound</b></span><i></i></button>
  <button class="toggle" role="switch" data-do="set" data-v="chat" aria-checked="${app.cfg.chat}"><span><b>Trash talk</b></span><i></i></button>
  <button class="toggle" role="switch" data-do="deck" aria-checked="${app.cfg.deck === '4color'}"><span><b>Four-colour cards</b><small>Diamonds blue, clubs green</small></span><i></i></button>
  <div class="group"><h3>Fight speed</h3><div class="seg">${SPEEDS.map(s => `<button data-do="speed" data-v="${s}" aria-pressed="${app.cfg.speed === s}">${s}×</button>`).join('')}</div></div>`;
export const settingsOn = {
  set: k => { app.set({ [k]: !app.cfg[k] }); refreshSheet(); },
  deck: () => { app.set({ deck: app.cfg.deck === '4color' ? '2color' : '4color' }); refreshSheet(); },
  speed: v => { app.set({ speed: Number(v) }); refreshSheet(); }
};

function openMore() {
  openSheet({
    title: 'More',
    render: () => `<div>${settingsHtml()}</div><button class="btn" data-do="rules">The rules</button>
      ${c().pro && !c().retired && !c().fight ? '<button class="btn" data-do="retire">Retire from boxing</button>' : ''}
      <button class="btn danger" data-do="erase">Delete this career</button>`,
    on: {
      ...settingsOn, rules: openRules,
      retire: () => confirm('Retire?', `You finish with ${recordText(c().me)}. There’s no comeback.`, 'Retire', () => { retire(c()); app.save(); draw(); }),
      erase: () => confirm('Delete this career?', `${fullName(c().me)} and everything he has done will be gone.`, 'Delete', () => { app.erase(); go.start(); })
    }
  });
}

export function confirm(title, text, yes, fn) {
  openSheet({ title, render: () => `<p>${esc(text)}</p><button class="btn primary" data-close>Go back</button><button class="btn danger" data-do="yes">${yes}</button>`, on: { yes: () => { closeSheet(); fn(); } } });
}
