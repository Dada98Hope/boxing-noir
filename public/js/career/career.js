// Your career, one action a week. No DOM and no storage here: a career is a plain
// object, these functions change it, and the UI saves it afterwards.
import { divisionOf } from '../data/divisions.js';
import { NATIONS } from '../data/nations.js';
import { createBout } from '../engine/bout.js';
import { createBoxing, punchOf } from '../engine/box.js';
import { feints, habitPull } from '../engine/boxbot.js';
import { ANSWER, CRAFT, MOVES, MOVE_NAMES, habitText, planText } from '../data/ringcraft.js';
import { ME, ORGS, TITLES, YEAR, ageOf, byId, createWorld, crown, eligible, expected, foundOrgs, fullName, idOf, isUndisputed, isWorld, logFight, news, openReign, orgsIn, ranking, titleWords, worldBelts, rested, roundsFor, sendHome, seqOf, traitFor, vacate, worldWeek } from './world.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const pick = (a, r) => a[Math.floor(r() * a.length)];

export const START_AGE = 16, PRO_AGE = 18, LAST_AGE = 45;
export const FIRST_YEAR = 2027;
export const JOB_PAY = 260, LIVING = 120;

/** Amateur championships, the same weeks every year. You need to win three bouts, a week apart. */
export const CUPS = {
  region: { name: 'Regional Championships', week: 14, boost: 0, need: 'Win 3 amateur bouts first', bonus: 500 },
  nation: { name: 'National Championships', week: 28, boost: 40, need: 'Needs a medal at this year’s Regionals', bonus: 2500 },
  world: { name: 'World Youth & Amateur Championships', week: 42, boost: 90, need: 'Needs a medal at this year’s Nationals', bonus: 12000 }
};
export const MEDALS = ['gold', 'silver', 'bronze'];
const CUP_ROUNDS = ['Quarter-final', 'Semi-final', 'Final'];

export const STAFF = {
  cutman: { name: 'Cutman', what: n => `+${n} health at every rest between rounds`, wage: [0, 60, 350, 1800] },
  coach: { name: 'Strength coach', what: n => `Roadwork and sparring work ${n * 20}% better`, wage: [0, 60, 300, 1500] },
  scout: { name: 'Film analyst', what: n => `Every film session tells you ${n} more`, wage: [0, 50, 280] }
};

export const TRAINING = {
  road: { name: 'Roadwork', gain: 'Stamina', why: 'Stamina decides how much health you get back between rounds.' },
  spar: { name: 'Sparring', gain: 'Sharpness', why: 'Sharpness decides how much health you start the fight with.' },
  film: { name: 'Study film', gain: 'Scouting', why: 'Learn how your opponent plays: style, temper, numbers, then how to beat him.' },
  rest: { name: 'Rest', gain: 'Fatigue', why: 'Walk in tired and you start with less health.' },
  work: { name: 'Work a job', gain: 'Money', why: 'Pays the bills until boxing does.' }
};

/* ----------------------------------------------------------------- creation */

export function createCareer({ first, last, nick, country, division, look, random = Math.random }) {
  const c = {
    v: 1, id: globalThis.crypto.randomUUID(), week: 0, division, pro: false, retired: false,
    me: { id: ME, first, last, nick, country, look, born: -START_AGE * YEAR, pro: false, pts: 1000, w: 0, l: 0, d: 0, ko: 0 },
    amateur: null, money: 200, earned: 0, stamina: 30, sharp: 40, fatigue: 0,
    staff: { cutman: 0, coach: 0, scout: 0 }, scouted: {}, met: {}, banned: 0,
    tend: { hands: 0, vpip: 0, pfr: 0, aggActs: 0, callActs: 0 },
    offers: [], fight: null, cup: null, medals: [], history: [], reigns: [], best: 0,
    world: createWorld({ country, division, random }), bout: null
  };
  refreshOffers(c, random);
  return c;
}

/* ------------------------------------------------------------------ queries */

export const age = c => ageOf(c.me, c.week);
export const yearOf = week => FIRST_YEAR + Math.floor(week / YEAR);
export const weekOf = week => ((week % YEAR) + YEAR) % YEAR + 1;
export const dateText = week => `Week ${weekOf(week)}, ${yearOf(week)}`;
export const canTurnPro = c => !c.pro && !c.retired && !c.fight && age(c) >= PRO_AGE;
export const rankOf = c => (c.pro ? ranking(c.world, c.me).indexOf(c.me) + 1 : 0);
/** Weeks the arrows in the rankings look back. */
export const MOVE_WEEKS = 4;
/** Places gained (+) or lost (−) lately by the man now at `rank`; 'new' if he wasn't ranked, 0 if nobody kept track. */
export function movedOf(c, id, rank) {
  const old = c.ranks?.[0];
  if (!Array.isArray(old)) return 0;
  const was = old.indexOf(id) + 1;
  return was ? was - rank : 'new';
}
export const beltsOf = (c, id = ME) => Object.keys(TITLES).filter(k => c.world.champs[k] === id);
export const topStamina = c => clamp(100 - Math.max(0, age(c) - 33) * 6, 40, 100);
export const wages = c => Object.entries(STAFF).reduce((s, [k, v]) => s + v.wage[c.staff[k]], 0);
export const foeOf = c => c.fight && byId(c.world, c.fight.foe);
export const isFightWeek = c => !!c.fight && c.week >= c.fight.week;

/** What your condition is worth on the night. */
export function condition(c) {
  const sharp = Math.round((c.sharp - 50) / 5), tired = Math.round(Math.max(0, c.fatigue - 40) / 3);
  return { sharp, tired, health: 100 + sharp - tired, stamina: Math.floor(c.stamina / 20), cutman: c.staff.cutman, corner: Math.floor(c.stamina / 20) + c.staff.cutman };
}

/** Opponents have camps too, better ones the higher you go. */
export function foeCondition(f, short = false) {
  const level = f.pro ? clamp((f.pts - 950) / 1050, 0, 1) : clamp((f.pts - 950) / 700, 0, 0.5);
  return { health: Math.round(97 + level * 11) - (short ? 4 : 0), corner: Math.round(1 + level * 5) - (short ? 1 : 0), level };
}

/* ------------------------------------------------------------------- offers */

const nice = n => { const unit = 10 ** Math.max(1, Math.floor(Math.log10(n)) - 1); return Math.round(n / unit) * unit; };
const TITLE_PAY = { nat: 1.7, cont: 2.2, world: 4 };

/** Every world belt after the first makes the night bigger. */
export function purseFor(c, foe, titles = []) {
  const level = (c.me.pts * 0.55 + foe.pts * 0.45);
  return nice(700 * Math.exp((level - 1000) / 165) * divisionOf(c.division).pay * (!titles.length ? 1 : isWorld(titles[0]) ? TITLE_PAY.world * (1 + (titles.length - 1) * 0.25) : TITLE_PAY[titles[0]]));
}

function venue(c, foe, r) {
  const level = Math.max(c.me.pts, foe.pts);
  const nation = NATIONS[c.pro && r() > 0.7 ? foe.country : c.me.country];
  return `${pick(nation.cities, r)}, ${pick(nation.venues[!c.pro || level < 1100 ? 0 : level < 1450 ? 1 : level < 1800 ? 2 : 3], r)}`;
}

/** Weeks until you may box again. You can sign for a later date before that. */
export const layoffOf = c => Math.max(0, (c.me.free || 0) - c.week);

/** Someone near `target` points who you haven't just fought. */
function opponentNear(c, target, r, skip, by = c.week + Math.max(3, layoffOf(c))) {
  const recent = new Set(c.history.slice(0, 3).map(h => h.foe));
  const near = c.world.list.filter(f => f.pro === c.pro && !skip.has(f.id) && !recent.has(f.id) && rested(f, by) && (!c.pro || !Object.values(c.world.champs).includes(f.id)))
    .sort((a, b) => Math.abs(a.pts - target) - Math.abs(b.pts - target)).slice(0, 5);
  const f = pick(near, r);
  skip.add(f.id);
  return f;
}

/** Wins in a row it takes to be offered each belt. */
export const SHOT_STREAK = { nat: 2, cont: 3, world: 3 };

/** Professional wins since the last loss or draw. */
export function winStreak(c) {
  const pro = c.history.filter(h => h.pro), end = pro.findIndex(h => h.result !== 'W');
  return end < 0 ? pro.length : end;
}

/** What it says on the poster of a title fight. */
function billing(c, titles, foe) {
  const has = id => titles.some(t => c.world.champs[t] === id), mine = has(ME), kind = mine && !has(foe) ? 'defence' : 'fight';
  if (isUndisputed(titles, orgsIn(c.world))) return `Undisputed title ${kind}`;
  return mine && has(foe) ? 'Unification fight' : `${titles.length > 1 ? 'Unified' : TITLES[titles[0]]} title ${kind}`; // the belts are shown beside it
}

/** The phone rings: a new set of fights to choose from. Each is good for three weeks. */
export function refreshOffers(c, random = Math.random) {
  const r = random, skip = new Set(), offers = [];
  c.offersUntil = c.week + 3;
  c.offers = offers;
  if (c.retired) return;
  if (!c.pro) {
    for (const [shift, camp] of [[-45, 1 + Math.floor(r() * 2)], [10, 2 + Math.floor(r() * 3)], [70, 3 + Math.floor(r() * 3)]]) {
      const weeks = Math.max(camp, layoffOf(c)), foe = opponentNear(c, c.me.pts + shift, r, skip, c.week + weeks);
      offers.push({ foe: foe.id, rounds: 3, weeks, purse: 0, venue: venue(c, foe, r), event: 'Amateur club show', titles: [] });
    }
    return;
  }
  const mine = beltsOf(c), world = worldBelts(c.world, ME), rank = rankOf(c), rated = ranking(c.world, c.me);
  for (const shift of [-90, 50, 190]) {
    let foe = opponentNear(c, c.me.pts + shift, r, skip), titles = [];
    if (mine.length && shift > -90) {
      // Champions defend: against someone who has earned it.
      const title = mine.at(-1);
      const pool = rated.filter(f => f !== c.me && !skip.has(f.id) && eligible(f, title, c.me.country) && !beltsOf(c, f.id).length && f.id !== c.history[0]?.foe);
      foe = pick(pool.slice(...(shift > 100 ? [0, 4] : [3, 12])), r) || foe;
      skip.add(foe.id);
      titles = world.length ? world : [title]; // a world champion puts up all he has
    }
    const short = r() < 0.2 && layoffOf(c) < 3, rounds = titles.length ? (titles[0] === 'nat' ? 10 : 12) : roundsFor(Math.max(c.me.pts, foe.pts - 80));
    const weeks = Math.max((foe.free || 0) - c.week, layoffOf(c), short ? 1 + Math.floor(r() * 2) : Math.round(rounds / 2) + 1 + Math.floor(r() * 4));
    offers.push({ foe: foe.id, rounds, weeks, short, purse: nice(purseFor(c, foe, titles) * (short ? 1.6 : 1)), venue: venue(c, foe, r), event: titles.length ? billing(c, titles, foe.id) : short ? 'Short notice' : 'Professional bout', titles });
  }
  // A shot at a belt, once you've earned a place in the queue: enough wins in a row, and the ranking to match.
  const streak = winStreak(c), kings = rated.filter(f => f !== c.me && worldBelts(c.world, f.id).length), queue = rank - kings.length;
  const shot = (title, ok) => {
    const champ = title === 'world' ? pick(kings, r) : byId(c.world, c.world.champs[title]);
    if (!ok || !champ || mine.includes(title) || skip.has(champ.id)) return false;
    const titles = title === 'world' ? [...world, ...worldBelts(c.world, champ.id)] : [title];
    offers.unshift({ foe: champ.id, rounds: title === 'nat' ? 10 : 12, weeks: Math.max((champ.free || 0) - c.week, layoffOf(c), 7 + Math.floor(r() * 5)), purse: purseFor(c, champ, titles), venue: venue(c, champ, r), event: billing(c, titles, champ.id), titles });
    offers.length = Math.min(offers.length, 4);
    return true;
  };
  // A champion can meet the others for their belts right after a win.
  shot('world', world.length ? streak >= 1 && r() < 0.4 : queue <= 3 && streak >= SHOT_STREAK.world && r() < (queue <= 1 ? 0.9 : 0.5))
    || shot('cont', c.me.pts >= 1480 && streak >= SHOT_STREAK.cont && !world.length && r() < 0.6)
    || shot('nat', c.me.pts >= 1280 && streak >= SHOT_STREAK.nat && c.me.w >= 6 && !mine.length && r() < 0.6);
}

/** Whether an offer still holds: he is still around, and somebody in it has the belt. */
function stands(c, { foe, titles, weeks }) {
  const f = byId(c.world, foe);
  return !!f && f.pro === c.pro && rested(f, c.week + weeks) && titles.every(t => [foe, ME].includes(c.world.champs[t]))
    && (!titles.some(isWorld) || worldBelts(c.world, foe).every(t => titles.includes(t))); // he may have won another since
}

/** Championships you could enter in the coming weeks, and why not if you can't. */
export function cupsAhead(c) {
  if (c.pro) return [];
  const year = Math.floor(c.week / YEAR), now = c.week % YEAR;
  const medal = id => c.medals.some(m => m.cup === id && m.year === year);
  return Object.entries(CUPS).filter(([, k]) => k.week - now > 0 && k.week - now <= 10).map(([id, k]) => ({
    id, ...k, weeks: k.week - now, open: id === 'region' ? c.me.w >= 3 : id === 'nation' ? medal('region') : medal('nation')
  }));
}

export function sign(c, offer) {
  if (c.fight || offer.weeks < layoffOf(c)) return false;
  c.fight = { ...offer, week: c.week + offer.weeks, signed: c.week };
  c.offers = [];
  return true;
}

export function enterCup(c, id, random = Math.random) {
  const k = cupsAhead(c).find(x => x.id === id);
  if (!k?.open || c.fight || k.weeks < layoffOf(c)) return false;
  c.cup = { id, round: 0, met: [] };
  cupBout(c, k.weeks, random);
  c.offers = [];
  return true;
}

function cupBout(c, weeks, random) {
  const { id, round, met } = c.cup, k = CUPS[id];
  // The draw gets harder: stronger field at bigger championships, stronger men in later rounds.
  const foe = opponentNear(c, Math.max(1000, c.me.pts - 40) + k.boost + round * 45, random, new Set(met), c.week + weeks);
  met.push(foe.id);
  const city = pick(NATIONS[id === 'world' ? pick(Object.keys(NATIONS), random) : c.me.country].cities, random);
  c.cup.city ||= city;
  c.fight = { foe: foe.id, rounds: 3, weeks, week: c.week + weeks, signed: c.week, purse: 0, venue: c.cup.city, event: `${k.name}, ${CUP_ROUNDS[round].toLowerCase()}`, titles: [], cup: id };
}

/* -------------------------------------------------------------- week by week */

export const canDo = (c, action) => {
  if (c.retired || isFightWeek(c)) return false;
  if (action === 'film') return !!c.fight && (c.scouted[c.fight.foe] || 0) < 4;
  if (action === 'spar') return c.week >= c.banned;
  return true;
};

/** One week, one action. Returns lines describing what came of it. */
export function spendWeek(c, action, random = Math.random) {
  if (!canDo(c, action)) return [];
  const out = [], before = { stamina: c.stamina, sharp: c.sharp, fatigue: c.fatigue };
  const better = 1 + c.staff.coach * 0.2;
  // The fitter you are, the harder it is to improve; and tired men learn little.
  const gain = (base, at, top) => Math.max(0, base * better * (1 - at / (top * 1.12)) * (c.fatigue > 70 ? 0.4 : c.fatigue > 45 ? 0.75 : 1) * (0.85 + random() * 0.3));
  c.stamina -= 1.5;
  c.sharp -= 2.5;
  c.fatigue -= 6;
  if (action === 'road') { c.stamina += gain(19, c.stamina, topStamina(c)); c.fatigue += 17; }
  if (action === 'spar') { c.sharp += gain(23, c.sharp, 100); c.fatigue += 21; }
  if (action === 'rest') c.fatigue -= 32;
  if (action === 'work') { c.money += JOB_PAY; c.fatigue += 12; out.push(`Earned $${JOB_PAY}`); }
  if (action === 'film') {
    c.scouted[c.fight.foe] = Math.min(4, (c.scouted[c.fight.foe] || 0) + 1 + c.staff.scout);
    out.push(`You know more about ${foeOf(c).last}`);
  }
  c.stamina = clamp(c.stamina, 0, topStamina(c));
  c.sharp = clamp(c.sharp, 0, 100);
  c.fatigue = clamp(c.fatigue, 0, 100);
  for (const [k, name] of [['stamina', 'Stamina'], ['sharp', 'Sharpness'], ['fatigue', 'Fatigue']]) {
    const d = Math.round(c[k]) - Math.round(before[k]);
    if (d) out.push(`${name} ${d > 0 ? '+' : '−'}${Math.abs(d)}`);
  }
  passWeek(c, random, out);
  if (!out.length) out.push('A quiet week'); // an empty list means the week never happened
  return out;
}

function passWeek(c, random, out = []) {
  c.money -= wages(c) + (c.pro ? LIVING : 0);
  if (c.money < 0) {
    // Nobody works for nothing.
    for (const k of Object.keys(STAFF)) if (c.staff[k]) { c.staff[k] = 0; out.push(`Your ${STAFF[k].name.toLowerCase()} left: you couldn’t pay`); }
    c.money = Math.max(c.money, -500);
  }
  c.week++;
  // Whoever is on your offer list waits for your answer, unless he has a belt of his own to defend.
  const busy = c.fight ? [c.fight.foe] : c.offers.map(o => o.foe).filter(id => !beltsOf(c, id).length);
  c.ranks ||= [ranking(c.world, c.pro ? c.me : null).map(f => f.id)]; // careers from before 1.6.0 start here
  worldWeek(c.world, { week: c.week, country: c.me.country, busy, random });
  c.ranks.push(ranking(c.world, c.pro ? c.me : null).map(f => f.id));
  c.ranks = c.ranks.slice(-MOVE_WEEKS - 1); // this week's and the four before it
  if (age(c) >= LAST_AGE && !c.fight) return retire(c);
  // The phone rings off: he retired, turned professional or lost the belt you were offered.
  c.offers = c.offers.filter(o => stands(c, o));
  if (!c.fight && (c.week >= c.offersUntil || !c.offers.length)) refreshOffers(c, random);
}

export function hire(c, k, level) {
  if (level < 0 || level >= STAFF[k].wage.length || (level > c.staff[k] && c.money < STAFF[k].wage[level] * 4)) return false;
  c.staff[k] = level;
  return true;
}

export function turnPro(c, random = Math.random) {
  if (!canTurnPro(c)) return 0;
  const worth = { gold: 3, silver: 2, bronze: 1 };
  const bonus = c.medals.reduce((s, m) => s + CUPS[m.cup].bonus * worth[m.medal] / 3, 1000);
  c.amateur = { w: c.me.w, l: c.me.l, d: 0, ko: c.me.ko };
  // A good amateur career lets you skip the very first rungs.
  c.me.pts = Math.round(1000 + clamp((c.me.pts - 1000) * 0.4, 0, 100) + Math.min(80, c.medals.length * 14));
  Object.assign(c.me, { pro: true, w: 0, l: 0, d: 0, ko: 0 });
  c.pro = true;
  c.money += Math.round(bonus);
  news(c.world, c.week, `${fullName(c.me)} turns professional.`);
  refreshOffers(c, random);
  return Math.round(bonus);
}

export function retire(c) {
  c.retired = true;
  c.offers = [];
  c.fight = c.cup = c.bout = null;
  for (const k of beltsOf(c)) dropBelt(c, k);
  news(c.world, c.week, `${fullName(c.me)} retires at ${age(c)}.`);
}

function dropBelt(c, title) {
  vacate(c.world, title, c.week);
  const reign = c.reigns.findLast(x => x.title === title && x.to === null);
  if (reign) reign.to = c.week;
}

/* -------------------------------------------------------------- fight night */

/**
 * Who gets the red corner: 0 you, 1 him. It goes to the champion when his belt is on the line,
 * the one with more of them if both are, otherwise to the higher-ranked man. Amateurs have no ranking, so theirs is drawn.
 */
export function redCorner(c, random = Math.random) {
  if (!c.pro) return random() < 0.5 ? 0 : 1;
  const has = id => c.fight.titles.filter(t => c.world.champs[t] === id).length, mine = has(ME), his = has(c.fight.foe);
  if (mine !== his) return mine > his ? 0 : 1;
  const rated = ranking(c.world, c.me);
  return rated.indexOf(c.me) < rated.findIndex(f => f.id === c.fight.foe) ? 0 : 1;
}

/** Ring walk: turn both camps into a bout. `style` is how it's fought: 'poker' or 'box'. */
export function openBout(c, random = Math.random, style = 'poker') {
  const f = foeOf(c), mine = condition(c), his = foeCondition(f, c.fight.short || (c.fight.weeks <= 1 && !c.fight.cup));
  const trait = traitFor(f);
  // Better opponents have watched your fights before the first bell.
  const studied = Math.round((c.met[f.id] || 0) + (c.pro ? his.level * trait.iq * 45 : 0));
  const box = style === 'box';
  c.bout = (box ? createBoxing : createBout)({
    fighters: [
      { name: c.me.last, isHero: true, health: mine.health, corner: mine.corner },
      { name: f.last, ref: f.id, trait, health: his.health, corner: his.corner, met: studied }
    ],
    rounds: c.fight.rounds, power: divisionOf(c.division).power, amateur: !c.pro, history: { ...(box ? c.moves : c.tend) }, scouted: c.scouted[f.id] || 0, random
  });
  c.bout.red = redCorner(c, random);
  return c.bout;
}

/** Book the result, hand over belts and medals, and go back to the gym. Returns the summary for the result screen. */
export function closeBout(c, random = Math.random) {
  const t = c.bout, f = foeOf(c), { fight } = c, o = t.outcome;
  const result = o.winner === 0 ? 'W' : o.winner === 1 ? 'L' : 'D', ko = o.method === 'KO', stopped = ko || o.method === 'Retired';
  const out = { result, method: o.method, round: o.round, rounds: t.rounds, totals: o.totals, purse: fight.purse, foe: fullName(f), foeId: f.id, won: [], lost: [], medal: null, next: null, ptsBefore: c.me.pts, rankBefore: rankOf(c) };

  // Points, with a little extra for a stoppage.
  const e = expected(c.me.pts, f.pts), got = result === 'W' ? 1 : result === 'D' ? 0.5 : 0;
  const d = Math.round((c.pro ? 62 : 44) * (got - e) * (stopped && result === 'W' ? 1.2 : 1));
  c.me.pts = Math.max(950, c.me.pts + d);
  f.pts = Math.max(900, f.pts - Math.round(d * 0.5));
  if (result === 'W') { c.me.w++; f.l++; if (stopped) c.me.ko++; } else if (result === 'L') { c.me.l++; f.w++; if (stopped) f.ko++; } else { c.me.d++; f.d++; }
  c.money += fight.purse;
  c.earned += fight.purse;

  if (c.pro) {
    const [a, b] = result === 'L' ? [f.id, ME] : [ME, f.id], has = id => fight.titles.some(t => c.world.champs[t] === id);
    logFight(c.world, { week: c.week, a, b, method: o.method, round: o.round, rounds: t.rounds, titles: fight.titles, held: (has(a) ? 1 : 0) + (has(b) ? 2 : 0) });
  }

  // A draw leaves the belt where it was.
  for (const title of fight.titles) {
    const mine = c.world.champs[title] === ME;
    if (result === 'W' && !mine) {
      crown(c.world, title, ME, c.week);
      c.reigns.push({ title, from: c.week, to: null, defences: 0 });
      out.won.push(title);
    } else if (result === 'L' && mine) {
      dropBelt(c, title);
      crown(c.world, title, f.id, c.week);
      out.lost.push(title);
    } else if (mine) {
      const reign = c.reigns.findLast(x => x.title === title && x.to === null);
      if (reign) reign.defences++;
      const kept = openReign(c.world, title);
      if (kept) kept.def++;
    } else {
      const kept = openReign(c.world, title); // he beat you, or drew, and keeps it
      if (kept) kept.def++;
    }
  }

  sendHome(f, { week: c.week, stopped: result === 'W' && stopped, champion: beltsOf(c, f.id).length > 0, random });
  sendHome(c.me, { week: c.week, stopped: result === 'L' && stopped, champion: beltsOf(c).length > 0, random });
  if (c.me.free > c.week + 2) out.layoff = c.me.free - c.week - 1;

  out.undisputed = out.won.some(isWorld) && isUndisputed(beltsOf(c), orgsIn(c.world));
  if (out.won.length) news(c.world, c.week, out.undisputed ? `${fullName(c.me)} is the undisputed world champion!` : `${fullName(c.me)} wins the ${titleWords(out.won)}!`);
  if (out.lost.length) news(c.world, c.week, `${fullName(f)} takes the ${titleWords(out.lost)} from ${fullName(c.me)}.`);
  if (out.lost.some(isWorld)) for (const t of ['nat', 'cont']) if (c.world.champs[t] === f.id) vacate(c.world, t, c.week); // he has moved up

  c.history.unshift({ week: c.week, foe: f.id, name: fullName(f), country: f.country, result, method: o.method, round: o.round, rounds: t.rounds, totals: o.totals, event: fight.event, purse: fight.purse, pro: c.pro, titles: fight.titles });
  if (t.style === 'box') {
    c.moves ||= {};
    for (const [m, n] of Object.entries(t.players[0].did)) c.moves[m] = (c.moves[m] || 0) + n;
  } else for (const k of Object.keys(c.tend)) c.tend[k] += t.read[k];
  c.met[f.id] = (c.met[f.id] || 0) + t.handNum;
  c.fatigue = clamp(c.fatigue + 12 + t.round * 3, 0, 100);
  c.sharp = clamp(c.sharp - 4, 0, 100);
  if (result === 'L' && stopped) { c.banned = c.week + 5; out.banned = 4; }
  c.fight = c.bout = null;

  if (c.cup) {
    const { id, round } = c.cup, year = Math.floor(c.week / YEAR);
    if (result === 'W' && round < 2) {
      c.cup.round++;
      cupBout(c, 1, random);
      out.next = CUP_ROUNDS[round + 1];
      // A cup week leaves time to recover and nothing else.
      c.fatigue = Math.max(0, c.fatigue - 24);
    } else {
      out.medal = result === 'W' ? 'gold' : round === 2 ? 'silver' : round === 1 ? 'bronze' : null;
      if (out.medal) c.medals.push({ cup: id, year, medal: out.medal });
      out.cup = CUPS[id].name;
      c.cup = null;
    }
  }
  passWeek(c, random);
  if (!c.fight && !c.retired) refreshOffers(c, random);
  out.pts = c.me.pts;
  out.rank = rankOf(c);
  if (c.pro) c.best = c.best ? Math.min(c.best, out.rank) : out.rank;
  return out;
}

/* ----------------------------------------------------------------- scouting */

const share = v => `${Math.round(v * 100)}%`;
const TILT = { spew: 'throws wild when hurt', call: 'won’t back off when hurt', scared: 'goes into his shell when hurt' };

/** What the film shows, one entry per level already watched. It depends on how you'll fight him. */
export function scoutReport(f, level, style = 'poker') {
  const tr = traitFor(f), out = [];
  if (style === 'box') return boxReport(tr, level);
  if (level >= 1) out.push({ title: tr.name, text: tr.desc });
  if (level >= 2) out.push({ title: 'Temper', text: `${tr.temper[0].toUpperCase()}${tr.temper.slice(1)}, and ${TILT[tr.onTilt]}. ${tr.tiltSens > 1 ? 'Easy to rattle.' : tr.tiltSens < 0.35 ? 'Almost impossible to rattle.' : 'Takes a few good shots to rattle.'}` });
  if (level >= 3) out.push({ title: 'Numbers', stats: [['Tight', share(tr.tight)], ['Aggressive', share(tr.agg)], ['Bluffs', share(tr.bluff)], ['Calls', share(tr.call)], ['Traps', share(tr.slow)], ['Ring IQ', share(tr.iq)]] });
  if (level >= 4) out.push({ title: 'How to beat him', text: gamePlan(tr).join(' ') });
  return out;
}

/** What his temper does to his boxing. */
const leanText = lean => {
  const m = lean && Object.keys(lean).reduce((a, b) => (lean[b] > lean[a] ? b : a));
  return m ? ` It shows in the ring: ${{ jab: 'he’s busy with the jab', power: 'he swings hard', body: 'he keeps going to the body', block: 'he covers up early', slip: 'he likes to make you miss', clinch: 'he holds a lot' }[m]}.` : '';
};

function boxReport(tr, level) {
  const x = CRAFT[tr.id], out = [], sum = x.mix.reduce((a, b) => a + b, 0), fav = MOVES[x.mix.indexOf(Math.max(...x.mix))];
  if (level >= 1) out.push({ title: x.name, text: x.desc });
  if (level >= 2) out.push({ title: 'Temper', text: `${tr.temper[0].toUpperCase()}${tr.temper.slice(1)}, and ${TILT[tr.onTilt]}. ${tr.tiltSens > 1 ? 'Easy to rattle.' : tr.tiltSens < 0.35 ? 'Almost impossible to rattle.' : 'Takes a few good shots to rattle.'}${leanText(tr.lean)}` });
  if (level >= 3) out.push({ title: 'What he likes to do', stats: MOVES.map((m, i) => [MOVE_NAMES[m], share(x.mix[i] / sum)]) });
  if (level >= 4) out.push({ title: 'How to beat him', text: [
    `${habitText(x.habit)} ${ANSWER[x.habit[1]]}.`,
    planText(x),
    habitPull(tr) > 0.4 ? 'He can’t help himself.' : habitPull(tr) < 0.3 ? 'He’s clever enough to break the habit, so don’t count on it.' : '',
    feints(tr) > 0.3 ? 'He feints a lot. Don’t trust what he shows you.' : feints(tr) < 0.2 ? 'He rarely feints: what you see is what you get.' : '',
    punchOf(tr) > 1.12 ? 'He hits harder than most.' : '',
    fav !== x.habit[1] ? `Mostly he likes to ${{ jab: 'jab', power: 'swing big', body: 'work the body', block: 'cover up', slip: 'slip and counter', clinch: 'hold' }[fav]}. ${ANSWER[fav]}.` : ''
  ].filter(Boolean).slice(0, 5).join(' ') });
  return out;
}

export function gamePlan(tr) {
  const p = [];
  if (tr.quirk === 'cbet') p.push('He bets every flop after raising. Call once and he often gives up.');
  if (tr.quirk === 'steal') p.push('He raises almost anything from the button. Raise him back.');
  if (tr.quirk === 'limptrap') p.push('Careful when he just calls before the flop: it can be a big pair.');
  if (tr.quirk === 'checkraise') p.push('His check is bait. Don’t bet thin into it.');
  if (tr.quirk === 'river') p.push('Expect a bomb on the river. Decide on the turn if you can take it.');
  if (tr.quirk === 'front') p.push('Get ahead early: he shrinks when he is losing.');
  if (tr.quirk === 'scared') p.push('Big bets frighten him off almost anything.');
  if (tr.quirk === 'defend') p.push('He never gives up his big blind. Raise it with real hands only.');
  if (tr.call > 0.62) p.push('He won’t fold. Bet good hands big and never bluff.');
  else if (tr.call < 0.38) p.push('He lets go under pressure. Bluff him.');
  if (tr.bluff > 0.3) p.push('Plenty of his bets are air: call him down with a decent pair.');
  else if (tr.bluff < 0.12) p.push('He almost never bluffs. When he bets big, get out of the way.');
  if (tr.slow > 0.42) p.push('Beware when he goes quiet with action behind.');
  if (tr.tight > 0.56) p.push('He waits for hands, so take the small pots.');
  if (tr.iq > 0.82) p.push('He adjusts to you. Change your rhythm.');
  if (!p.length) p.push('No glaring hole. Play your own fight and win the small exchanges.');
  return p.slice(0, 3);
}

/* ------------------------------------------------------------- older careers */

/**
 * Careers from before the world had a past get one now. It is lived by other men and
 * ends where yours begins; the fighters you know keep the records you know them by.
 */
export function upgrade(c, random = Math.random) {
  if (!c.world.past) givePast(c, random);
  if ('world' in c.world.champs) splitTitle(c);
  return c;
}
/** Whether a career still has to be brought up to date. */
export const outdated = c => !c.world.past || 'world' in c.world.champs;

/** Careers from before there were four world belts: whoever has the one title now has them all. */
function splitTitle(c) {
  const mine = c.world.champs.world === ME, all = titles => (titles.includes('world') ? [...ORGS] : titles);
  if (mine) dropBelt(c, 'world');
  if (mine) c.world.champs.world = ME;
  foundOrgs(c.world, c.week);
  if (mine) for (const title of ORGS) c.reigns.push({ title, from: c.week, to: null, defences: 0, split: 1 });
  for (const o of [...c.offers, ...(c.fight ? [c.fight] : [])]) {
    if (o.titles.includes('world')) Object.assign(o, { titles: all(o.titles), event: o.event.replace('World title', 'Undisputed title') });
  }
}

function givePast(c, random) {
  const w = c.world;
  const old = createWorld({ country: c.me.country, division: c.division, random }), shift = 1e6;
  const move = seq => (seq ? seq + shift : 0), moveId = id => idOf(move(seqOf(id)));
  for (const f of old.list.filter(x => x.pro)) old.past.people.push({ ...f, end: 0, best: f.best || 0 });
  w.past = {
    from: old.past.from, gap: c.week,
    people: old.past.people.map(({ id, first, last, nick, country, city, style, temper, born, best, end, am }) => ({ id: moveId(id), first, last, nick, country, city, style, temper, born, best, end, am })),
    fights: old.past.fights.map((n, i) => (i % 4 === 1 || i % 4 === 2 ? move(n) : n)),
    reigns: old.past.reigns.map(r => ({ ...r, id: moveId(r.id), to: r.to ?? 0 }))
  };
  w.ko = old.ko;
  // Your own fights are known one by one. What the others did before today is only a total.
  const mine = {};
  for (const h of [...c.history].reverse()) if (h.pro) {
    const won = h.result !== 'L', foe = byId(w, h.foe), t = (mine[h.foe] ||= { w: 0, l: 0, d: 0, ko: 0 });
    if (!foe && !w.past.people.some(p => p.id === h.foe)) w.past.people.push({ id: h.foe, first: '', last: h.name, nick: '', country: h.country, born: h.week - 30 * YEAR, best: 0, end: h.week });
    logFight(w, { week: h.week, a: won ? ME : h.foe, b: won ? h.foe : ME, method: h.method, round: h.round, rounds: h.rounds, titles: h.titles || [] });
    if (h.result === 'L') { t.w++; if (h.method !== 'Decision') t.ko++; } else if (h.result === 'W') t.l++; else t.d++;
  }
  for (const f of w.list) if (f.pro) f.base = ['w', 'l', 'd', 'ko'].map(k => Math.max(0, f[k] - (mine[f.id]?.[k] || 0)));
  for (const r of c.reigns) w.past.reigns.push({ t: r.title, id: ME, from: r.from, to: r.to, def: r.defences });
  for (const [t, id] of Object.entries(w.champs)) if (id && id !== ME) w.past.reigns.push({ t, id, from: c.week, to: null, def: 0 });
  w.past.reigns.sort((a, b) => a.from - b.from);
}
