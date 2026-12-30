// The other people in your division: who they are, who beats whom while you're
// busy in the gym, and who holds the belts. Plain data; the player is ME.
// A world is lived through from its first fight, 75 to 110 years before your
// career, and remembers every professional bout and reign in `past`.
import { NATIONS } from '../data/nations.js';
import { PERSONALITIES, TEMPERS } from '../data/styles.js';
import { NICKNAMES, divisionOf } from '../data/divisions.js';
import { STOPPED } from '../engine/bout.js';
import { hash, iqOf, traitOf, weighted } from '../engine/people.js';

export const ME = 'me';
export const PROS = 120, AMATEURS = 40;
/** The fewest from your own country: a few professionals for the national title, and enough amateurs for the club shows and championships at home. */
export const HOME = { pro: 5, amateur: 14 };
const SHARES = Object.values(NATIONS).reduce((s, n) => s + n.share, 0);
/** How many professionals a country has when nobody helps. */
export const fairShare = country => Math.max(HOME.pro, Math.round(PROS * NATIONS[country].share / SHARES));
export const YEAR = 52;
export const PAST_YEARS = [75, 110];
// From the least to the greatest. There was one world title until the sanctioning bodies split it.
export const TITLES = { nat: 'National', cont: 'Continental', world: 'World', wbo: 'WBO', ibf: 'IBF', wbc: 'WBC', wba: 'WBA' };
export const ORGS = ['wba', 'wbc', 'ibf', 'wbo'];
const ORG_YEAR = { wba: 1963, wbc: 1963, ibf: 1983, wbo: 1988 };
export const isWorld = t => t === 'world' || ORGS.includes(t);
/** The world belts there are today. */
export const orgsIn = w => ORGS.filter(t => t in w.champs);
/** The world belts someone holds. */
export const worldBelts = (w, id) => ['world', ...ORGS].filter(t => id && w.champs[t] === id);
/** Whether these belts are all the world belts there are, and there is more than one. */
export const isUndisputed = (belts, orgs) => orgs.length > 1 && orgs.every(t => belts.includes(t));

export const andList = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
/** "WBA and IBF titles", "national title" */
export const titleWords = list => `${andList(list.map(t => (ORGS.includes(t) ? TITLES[t] : TITLES[t].toLowerCase())))} title${list.length > 1 ? 's' : ''}`;
/** What to call the holder of these belts. */
export function championWord(belts, orgs) {
  const top = ORGS.filter(t => belts.includes(t)), rest = ['world', 'cont', 'nat'].filter(t => belts.includes(t)).map(t => `${TITLES[t]} champion`);
  if (top.length) rest.unshift(isUndisputed(top, orgs) ? 'Undisputed world champion' : `${andList(top.map(t => TITLES[t]))} champion`);
  return rest.join(', ');
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const pick = (a, r) => a[Math.floor(r() * a.length)];
const bell = r => r() + r() + r() - 1.5; // roughly −1.5 to 1.5, mostly near 0

export const ageOf = (f, week) => Math.floor((week - f.born) / YEAR);
export const fullName = f => `${f.first} ${f.last}`;
export const recordText = f => `${f.w}–${f.l}${f.d ? `–${f.d}` : ''}`;
/** The record with the wins that came early. */
export const fullRecord = f => `${recordText(f)}, ${f.ko || 0} KO`;
export const traitFor = f => traitOf(f.style, f.temper, f.id);

/**
 * How much of what is in him has come out by now. Some are finished men at 22 and
 * others bloom at 30; some fade at 32 and others hold on to 37.
 */
const growth = (f, years) => {
  const slow = hash(`bloom:${f.id}`), last = 32 + hash(`fade:${f.id}`) * 5;
  return clamp((years - 17.5) / (3.5 + slow * 8), 0.1, 1) * (years > last ? 1 - (years - last) * 0.05 : 1);
};
/** The points his talent deserves at this age. */
const worth = (f, years) => 990 + f.gift * growth(f, years);

/** Rounds for an ordinary bout at this level. */
export const roundsFor = pts => (pts < 1090 ? 4 : pts < 1230 ? 6 : pts < 1430 ? 8 : 10);

/* ----------------------------------------------------------------- the past */

/** Fighters are numbered as they arrive; you are 0. */
export const seqOf = id => (id === ME ? 0 : Number(id.slice(1)));
export const idOf = seq => (seq ? `f${seq}` : ME);
export const BELTS = [null, 'nat', 'cont', 'world'];
export const METHODS = ['Decision', 'KO', 'Retired', 'Draw'];
const emptyPast = from => ({ from, people: [], fights: [], reigns: [] });

/**
 * Four numbers a bout: week, winner, loser, and the rest packed into one.
 * `held` is 1 if the winner (or first man, in a draw) came in as a champion, 2 if the other did, 3 if both.
 */
export function logFight(w, { week, a, b, method, round, rounds, titles = [], held = 0 }) {
  const level = !titles.length ? 0 : BELTS.indexOf(isWorld(titles[0]) ? 'world' : titles[0]);
  const orgs = ORGS.reduce((n, t, i) => n | (titles.includes(t) ? 1 << i : 0), 0);
  w.past?.fights.push(week, seqOf(a), seqOf(b), METHODS.indexOf(method) | level << 2 | round << 4 | rounds << 8 | held << 12 | orgs << 14);
}
/** `title` is the level of the fight, `belts` what exactly was at stake. */
export function unpack(code) {
  const title = BELTS[code >> 2 & 3] || null, orgs = ORGS.filter((t, i) => code >> 14 & 1 << i);
  return { method: METHODS[code & 3], title, belts: orgs.length ? orgs : title ? [title] : [], round: code >> 4 & 15, rounds: code >> 8 & 15, held: code >> 12 & 3 };
}

export const openReign = (w, title) => w.past?.reigns.findLast(r => r.t === title && r.to === null);
export function vacate(w, title, week) {
  const reign = openReign(w, title);
  if (reign) reign.to = week;
  w.champs[title] = null;
}
export function crown(w, title, id, week) {
  vacate(w, title, week);
  w.champs[title] = id;
  w.past?.reigns.push({ t: title, id, from: week, to: null, def: 0 });
}

/** The world title splits as the sanctioning bodies are founded. Whoever has it then keeps every piece. */
export function foundOrgs(w, week) {
  const due = ORGS.filter(t => !(t in w.champs) && week >= (ORG_YEAR[t] - 2027) * YEAR);
  if (!due.length) return;
  const champ = w.champs.world;
  if ('world' in w.champs) { vacate(w, 'world', week); delete w.champs.world; }
  for (const t of due) {
    w.champs[t] = null;
    if (!champ) continue;
    crown(w, t, champ, week);
    const reign = openReign(w, t);
    if (reign) reign.split = 1; // his by birthright, not another title won
  }
}

/** Leaves the division and enters the books, if he ever boxed for money. */
function leave(w, f, week) {
  w.list.splice(w.list.indexOf(f), 1);
  for (const title of Object.keys(w.champs)) if (w.champs[title] === f.id) vacate(w, title, week);
  if (f.pro && w.past) w.past.people.push({ id: f.id, first: f.first, last: f.last, nick: f.nick, country: f.country, city: f.city, style: f.style, temper: f.temper, born: f.born, best: f.best || 0, end: week, am: f.am, base: f.base });
}

/** Names already in the books, so two men rarely share one. Rebuilt when a career is loaded. */
const names = new WeakMap();
function namesOf(w) {
  if (!names.has(w)) names.set(w, new Set([...(w.past?.people || []), ...w.list].map(fullName)));
  return names.get(w);
}

/* ---------------------------------------------------------------- the living */

/** Someone new. `domestic` forces a country, so every national scene has fighters in it. */
export function makeFighter(w, { pro, week, domestic, age, random }) {
  const country = domestic || weighted(Object.entries(NATIONS).map(([k, n]) => [k, n.share]), random());
  const nation = NATIONS[country], id = `f${++w.seq}`, taken = namesOf(w);
  let first, last, tries = 0;
  do { first = pick(nation.first, random); last = pick(nation.last, random); } while (taken.has(`${first} ${last}`) && ++tries < 30);
  taken.add(`${first} ${last}`);
  const nicks = new Set(w.list.map(f => f.nick)), free = NICKNAMES.filter(n => !nicks.has(n));
  const style = pick(PERSONALITIES, random).id, temper = pick(TEMPERS, random).id, skill = iqOf(style, id);
  const years = age ?? 16 + Math.floor(random() * 4);
  const f = { id, first, last, nick: random() < 0.8 ? pick(free, random) : '', country, city: pick(nation.cities, random), style, temper, pro, born: week - years * YEAR - Math.floor(random() * YEAR), w: 0, l: 0, d: 0, ko: 0 };
  f.gift = Math.round((skill * 0.75 + 0.3 + bell(random) * 0.22) * 1000);
  f.pts = Math.max(pro ? 960 : 930, Math.round(pro ? worth(f, years) : 1000 + (skill - 0.25) * 260 + bell(random) * 70));
  if (!pro) {
    // Boys' tournaments nobody kept the papers of. A professional record is always made fight by fight.
    const bouts = Math.round(6 + random() * 24);
    f.w = Math.round(bouts * clamp(0.5 + (f.pts - 1060) / 500, 0.25, 0.97));
    f.l = Math.max(0, bouts - f.w);
    f.ko = Math.round(f.w * clamp(STOPPED.amateur + bell(random) * 0.1, 0, 0.6));
  }
  return f;
}

/** A new world: a division founded generations ago, lived through week by week up to today. */
export function createWorld({ country, division = 'welter', random = Math.random, years = PAST_YEARS[0] + Math.floor(random() * (PAST_YEARS[1] - PAST_YEARS[0] + 1)) }) {
  const from = -years * YEAR;
  const w = { seq: 0, list: [], champs: { nat: null, cont: null, world: null }, news: [], ko: STOPPED[divisionOf(division).power], past: emptyPast(from) };
  for (let i = 0; i < PROS; i++) w.list.push(makeFighter(w, { pro: true, week: from, random, age: 18 + Math.floor(random() * 13), domestic: i < HOME.pro ? country : null }));
  for (let i = 0; i < AMATEURS; i++) w.list.push(makeFighter(w, { pro: false, week: from, random, domestic: i < HOME.amateur ? country : null }));
  for (let week = from + 1; week <= 0; week++) worldWeek(w, { week, country, random });
  crownVacant(w, country, 0);
  return w;
}

export const byId = (w, id) => w.list.find(f => f.id === id);
/** The lowest a champion can be ranked while he has the belt. */
export const BELT_RANK = { cont: 10, nat: 20 };
/** Professionals from the top down: world champions first, most belts first, then by points. The player is slotted in if given. */
export function ranking(w, me = null) {
  const belts = {};
  for (const t of ['world', ...ORGS]) if (w.champs[t]) belts[w.champs[t]] = (belts[w.champs[t]] || 0) + 1;
  const all = [...w.list.filter(f => f.pro), ...(me ? [me] : [])].sort((a, b) => (belts[b.id] || 0) - (belts[a.id] || 0) || b.pts - a.pts);
  for (const [title, lowest] of Object.entries(BELT_RANK)) { // from the top, so nobody placed is pushed down again
    const at = w.champs[title] ? all.findIndex(f => f.id === w.champs[title]) : -1;
    if (at >= lowest) all.splice(lowest - 1, 0, ...all.splice(at, 1));
  }
  return all;
}

export const eligible = (f, title, country) =>
  isWorld(title) || (title === 'nat' ? f.country === country : NATIONS[f.country].region === NATIONS[country].region);

export function news(w, week, text) {
  w.news.unshift({ week, text });
  w.news.length = Math.min(w.news.length, 24);
}

/** Give any belt nobody holds to the best man who doesn't already have a bigger one. */
function crownVacant(w, country, week, busy = []) {
  if (w.past && week < w.past.from + 30) return; // a new division needs some results first
  for (const title of ['world', ...ORGS, 'cont', 'nat']) {
    if (w.champs[title] !== null) continue; // taken, or no such belt in these years
    const held = new Set(Object.values(w.champs));
    const next = ranking(w).find(f => !held.has(f.id) && !busy.includes(f.id) && eligible(f, title, country));
    if (!next) continue;
    crown(w, title, next.id, week);
    news(w, week, `${fullName(next)} wins the vacant ${titleWords([title])}.`);
  }
}

const REACH = 40; // how far down the list, among those ready to box, a man looks for an opponent

/** Chance that a beats b, from points. */
export const expected = (a, b) => 1 / (1 + 10 ** ((b - a) / 400));

/** Whether he has had his rest by a given week. */
export const rested = (f, week) => !(f.free > week);
/** Full weeks off after a bout: at least 11 once a man has been stopped, otherwise 4 for professionals. */
export const LAYOFF = { bout: 4, stopped: 11 };
/** After a bout nobody boxes for a while, you included. Champions usually take 4 to 8 weeks more. */
export function sendHome(f, { week, stopped = false, champion = false, random = Math.random }) {
  const extra = stopped ? Math.floor(random() * 4) : champion && random() < 0.8 ? 4 + Math.floor(random() * 5) : 0;
  f.free = week + 1 + (stopped ? LAYOFF.stopped : f.pro ? LAYOFF.bout : 1) + extra;
}

/** A week in the division without you: a few fights, birthdays, retirements, new faces. `busy` have a date with you, or an offer. */
export function worldWeek(w, { week, country, busy = [], random = Math.random }) {
  foundOrgs(w, week);
  const pros = ranking(w), holds = f => (worldBelts(w, f.id).length ? 3 : w.champs.cont === f.id ? 2 : w.champs.nat === f.id ? 1 : 0);
  const ready = f => !busy.includes(f.id) && rested(f, week);
  const champs = Object.values(w.champs), pool = pros.filter(f => ready(f) && !champs.includes(f.id));
  for (let i = 0; i < 5 && pool.length > 1; i++) {
    const at = Math.floor(random() * (pool.length - 1)), below = Math.min(REACH, pool.length - 1 - at);
    const [b] = pool.splice(at + 1 + Math.floor(random() ** 1.5 * below), 1), [a] = pool.splice(at, 1); // mostly someone further down: that's how records are built
    simFight(w, a, b, { week, random });
  }
  // Champions defend about three times a year. A smaller champion can move up, and leaves his old belt behind.
  // A world champion puts up every world belt he has, and now and then meets another champion for theirs.
  const kings = pros.filter(f => holds(f) === 3);
  for (const champ of kings) {
    const mine = worldBelts(w, champ.id);
    if (!mine.length || !ready(champ) || random() > 1 / 8) continue;
    const rivals = kings.filter(f => f !== champ && ready(f) && holds(f) === 3), unify = rivals.length && random() < 0.15;
    const foe = pick(unify ? rivals : pros.filter(f => ready(f) && holds(f) < 3).slice(0, 8), random);
    if (foe) titleFight(w, champ, foe, [...mine, ...worldBelts(w, foe.id)], { week, random });
  }
  for (const title of ['cont', 'nat']) {
    const champ = byId(w, w.champs[title]);
    if (!champ || !ready(champ) || random() > 1 / 8) continue;
    const foe = pick(pros.filter(f => ready(f) && holds(f) < BELTS.indexOf(title) && eligible(f, title, country)).slice(0, 6), random);
    if (foe) titleFight(w, champ, foe, [title], { week, random });
  }
  const amateurs = w.list.filter(f => !f.pro);
  for (let i = 0; i < 3; i++) {
    const pool = amateurs.filter(ready), a = pick(pool, random), b = pick(pool, random);
    if (a !== b) simFight(w, a, b, { week, random });
  }
  if (week % 4 === 0) turnover(w, { week, country, busy, random });
}

/** The winner takes every belt at stake. In a draw everyone keeps his own. */
function titleFight(w, champ, foe, titles, { week, random }) {
  const { winner, loser } = simFight(w, champ, foe, { week, random, titles }), won = [];
  for (const t of titles) {
    const reign = openReign(w, t);
    if (!winner || w.champs[t] === winner.id) { if (reign) reign.def++; continue; }
    crown(w, t, winner.id, week);
    won.push(t);
  }
  if (won.length) for (const t of ['nat', 'cont']) if (!won.includes(t) && w.champs[t] === winner.id) vacate(w, t, week);
  if (won.length && won.every(isWorld) && isUndisputed(titles, orgsIn(w))) news(w, week, `${fullName(winner)} beats ${fullName(loser)} and is the undisputed world champion.`);
  else if (won.length) news(w, week, `${fullName(winner)} beats ${fullName(loser)} and takes the ${titleWords(won)}.`);
  else if (isWorld(titles[0])) news(w, week, winner ? `${fullName(champ)} keeps the ${titleWords(titles)} against ${fullName(foe)}.` : `${fullName(champ)} and ${fullName(foe)} draw for the ${titleWords(titles)}.`);
}

/** What he can really do on the night. A gifted youngster is better than his ranking, so he climbs with a good record. */
const ability = f => (f.pro ? f.pts * 0.4 + (990 + f.gift) * 0.6 : f.pts);

function simFight(w, a, b, { week, random, titles = [] }) {
  const title = titles[0] || null, has = f => titles.some(t => w.champs[t] === f.id);
  const held = first => (title ? (has(first) ? 1 : 0) + (has(first === a ? b : a) ? 2 : 0) : 0);
  // A champion is a little harder to beat for his own belt.
  const ea = expected(ability(a) + (title && !has(b) ? 60 : 0), ability(b)), r = random(), drawn = a.pro && random() < 0.04;
  // World title fights went fifteen rounds until 1988.
  const rounds = isWorld(title) && week < (1988 - 2027) * YEAR ? 15 : title === 'nat' ? 10 : title ? 12 : roundsFor(Math.max(a.pts, b.pts));
  if (drawn) {
    a.d++; b.d++;
    for (const f of [a, b]) sendHome(f, { week, champion: has(f), random });
    logFight(w, { week, a: a.id, b: b.id, method: 'Draw', round: rounds, rounds, titles, held: held(a) });
    return { winner: null };
  }
  const winner = r < ea ? a : b, loser = winner === a ? b : a;
  const ko = random() < (a.pro ? w.ko || 0.5 : STOPPED.amateur);
  winner.w++; loser.l++;
  if (ko) winner.ko++;
  sendHome(winner, { week, champion: !!title, random });
  sendHome(loser, { week, stopped: ko, random });
  const swing = Math.round((title ? 48 : 24) * (1 - (winner === a ? ea : 1 - ea)));
  winner.pts += swing;
  loser.pts = Math.max(900, loser.pts - swing);
  if (a.pro) logFight(w, { week, a: winner.id, b: loser.id, method: !ko ? 'Decision' : random() < 0.12 ? 'Retired' : 'KO', round: ko ? 1 + Math.floor(random() * rounds) : rounds, rounds, titles, held: held(winner) });
  return { winner, loser, ko };
}

function turnover(w, { week, country, busy, random }) {
  ranking(w).slice(0, 60).forEach((f, i) => { if (f.w > 2 && !(f.best <= i + 1)) f.best = i + 1; });
  const count = pro => w.list.filter(f => f.pro === pro).length, home = pro => w.list.filter(f => f.pro === pro && f.country === country).length;
  for (const f of w.list.slice()) {
    if (busy.includes(f.id)) continue;
    const age = ageOf(f, week);
    if (f.pro) {
      const belt = Object.values(w.champs).includes(f.id), pull = (worth(f, age) - f.pts) * 0.07;
      f.pts += Math.round(belt && pull < 0 ? pull / 3 : pull); // results come first, but talent tells in the end; a champion's name fades slower
      // Age gets everyone; losing gets most of them sooner.
      const quit = (age >= 34 ? (age - 33) * 0.02 : 0) + (age >= 24 && f.l > f.w && f.l > 8 ? 0.045 : 0);
      if (random() < (belt ? quit * 0.4 : quit)) {
        if (f.pts > 1650) news(w, week, `${fullName(f)} retires at ${age}, ${fullRecord(f)}.`);
        leave(w, f, week);
      }
    } else if (age >= 19 && random() < 0.12) {
      // Amateurs you met on the way up can be waiting for you as professionals. When the paid ranks are full, some go home;
      // so do most from your country, which has far more amateurs here than its share.
      if (count(true) < PROS && (f.country !== country || home(true) < fairShare(country))) Object.assign(f, { pro: true, pts: Math.round(1000 + Math.max(0, f.pts - 1000) * 0.6), am: fullRecord(f), w: 0, l: 0, d: 0, ko: 0 });
      else if (age >= 22) leave(w, f, week);
    }
  }
  // Nobody can box every mandatory challenger: the more world belts a man has, the sooner he gives one up. You keep yours.
  for (const f of w.list.filter(x => !busy.includes(x.id))) {
    const mine = worldBelts(w, f.id);
    if (mine.length < 2 || random() > (mine.length - 1) * 0.08) continue;
    const t = pick(mine, random);
    vacate(w, t, week);
    news(w, week, `${fullName(f)} gives up the ${titleWords([t])}.`);
  }
  while (count(true) < PROS) w.list.push(makeFighter(w, { pro: true, week, random, age: 19 + Math.floor(random() * 4), domestic: home(true) < HOME.pro ? country : null }));
  while (count(false) < AMATEURS) w.list.push(makeFighter(w, { pro: false, week, random, age: 16, domestic: home(false) < HOME.amateur ? country : null }));
  crownVacant(w, country, week, busy);
}
