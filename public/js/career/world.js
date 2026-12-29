// The other people in your division: who they are, who beats whom while you're
// busy in the gym, and who holds the belts. Plain data; the player is ME.
import { NATIONS } from '../data/nations.js';
import { NICKNAMES } from '../data/divisions.js';
import { PERSONALITIES, TEMPERS } from '../data/styles.js';
import { iqOf, traitOf, weighted } from '../engine/people.js';

export const ME = 'me';
export const PROS = 70, AMATEURS = 30;
export const YEAR = 52;
export const TITLES = { nat: 'National', cont: 'Continental', world: 'World' };

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const pick = (a, r) => a[Math.floor(r() * a.length)];
const bell = r => r() + r() + r() - 1.5; // roughly −1.5 to 1.5, mostly near 0

export const ageOf = (f, week) => Math.floor((week - f.born) / YEAR);
export const fullName = f => `${f.first} ${f.last}`;
export const recordText = f => `${f.w}–${f.l}${f.d ? `–${f.d}` : ''}`;
export const traitFor = f => traitOf(f.style, f.temper, f.id);

/** How much of a career is behind a professional: a teenager has shown a tenth of what he has. */
const growth = years => clamp((years - 18) / 9, 0.1, 1) * (years > 34 ? 1 - (years - 34) * 0.05 : 1);
/** The points his talent deserves at this age. */
const worth = (f, years) => 990 + f.gift * growth(years);

/** Someone new. `domestic` forces a country, so every national scene has fighters in it. */
export function makeFighter(w, { pro, week, domestic, age, random }) {
  const country = domestic || weighted(Object.entries(NATIONS).map(([k, n]) => [k, n.share]), random());
  const nation = NATIONS[country], id = `f${++w.seq}`;
  const taken = new Set(w.list.map(fullName));
  let first, last, tries = 0;
  do { first = pick(nation.first, random); last = pick(nation.last, random); } while (taken.has(`${first} ${last}`) && ++tries < 30);
  const nicks = new Set(w.list.map(f => f.nick)), free = NICKNAMES.filter(n => !nicks.has(n));
  const style = pick(PERSONALITIES, random).id, temper = pick(TEMPERS, random).id, skill = iqOf(style, id);
  const years = age ?? (pro ? 20 + Math.floor(random() * 15) : 16 + Math.floor(random() * 4));
  const f = { id, first, last, nick: free.length && random() < 0.8 ? pick(free, random) : '', country, city: pick(nation.cities, random), style, temper, pro, born: week - years * YEAR - Math.floor(random() * YEAR), w: 0, l: 0, d: 0, ko: 0 };
  f.gift = Math.round((skill * 0.75 + 0.3 + bell(random) * 0.22) * 1000);
  const grown = pro ? growth(years) : 1;
  f.pts = Math.round(pro ? worth(f, years) : 1000 + (skill - 0.25) * 260 + bell(random) * 70);
  f.pts = Math.max(pro ? 960 : 930, f.pts);
  const bouts = pro ? Math.round(3 + grown * 22 + bell(random) * 6) : Math.round(6 + random() * 24);
  const share = clamp(0.5 + (f.pts - (pro ? 1250 : 1060)) / (pro ? 1500 : 500), 0.25, 0.97);
  f.w = Math.round(bouts * share);
  f.l = Math.max(0, bouts - f.w);
  f.d = pro && f.l && random() < 0.3 ? 1 : 0;
  f.ko = Math.round(f.w * clamp((pro ? 0.5 : 0.2) + bell(random) * 0.18, 0, 0.95));
  return f;
}

export function createWorld({ country, week = 0, random = Math.random }) {
  const w = { seq: 0, list: [], champs: { nat: null, cont: null, world: null }, news: [] };
  for (let i = 0; i < PROS; i++) w.list.push(makeFighter(w, { pro: true, week, random, domestic: i < 9 ? country : null }));
  for (let i = 0; i < AMATEURS; i++) w.list.push(makeFighter(w, { pro: false, week, random, domestic: i < 14 ? country : null }));
  crownVacant(w, country, week);
  w.news = [];
  return w;
}

export const byId = (w, id) => w.list.find(f => f.id === id);
/** Professionals from the top down. The player is slotted in by points if given. */
export const ranking = (w, me = null) => [...w.list.filter(f => f.pro), ...(me ? [me] : [])].sort((a, b) => b.pts - a.pts);

export const eligible = (f, title, country) =>
  title === 'world' || (title === 'nat' ? f.country === country : NATIONS[f.country].region === NATIONS[country].region);

export function news(w, week, text) {
  w.news.unshift({ week, text });
  w.news.length = Math.min(w.news.length, 24);
}

/** Give any belt nobody holds to the best man who doesn't already have a bigger one. */
function crownVacant(w, country, week) {
  for (const title of ['world', 'cont', 'nat']) {
    if (w.champs[title]) continue;
    const held = new Set(Object.values(w.champs));
    const next = ranking(w).find(f => !held.has(f.id) && eligible(f, title, country));
    if (!next) continue;
    w.champs[title] = next.id;
    news(w, week, `${fullName(next)} wins the vacant ${TITLES[title].toLowerCase()} title.`);
  }
}

/** Chance that a beats b, from points. */
export const expected = (a, b) => 1 / (1 + 10 ** ((b - a) / 400));

/** A week in the division without you: a few fights, birthdays, retirements, new faces. */
export function worldWeek(w, { week, country, busy = null, random = Math.random }) {
  const pros = ranking(w);
  for (let i = 0; i < 3; i++) {
    const at = Math.floor(random() * (pros.length - 4)), a = pros[at], b = pros[Math.min(pros.length - 1, at + 1 + Math.floor(random() ** 1.5 * 40))]; // mostly someone further down: that's how records are built
    if (a.id === busy || b.id === busy || Object.values(w.champs).includes(a.id) || Object.values(w.champs).includes(b.id)) continue;
    simFight(w, a, b, random);
  }
  // Champions defend about three times a year.
  for (const title of Object.keys(w.champs)) {
    const champ = byId(w, w.champs[title]);
    if (!champ || champ.id === busy || random() > 1 / 17) continue;
    const held = new Set(Object.values(w.champs));
    const foe = pick(pros.filter(f => f.id !== busy && !held.has(f.id) && eligible(f, title, country)).slice(0, 6), random);
    if (!foe) continue;
    const res = simFight(w, champ, foe, random);
    if (res.winner === foe) {
      w.champs[title] = foe.id;
      news(w, week, `${fullName(foe)} beats ${fullName(champ)} and takes the ${TITLES[title].toLowerCase()} title.`);
    } else if (title === 'world') news(w, week, `${fullName(champ)} keeps the world title against ${fullName(foe)}.`);
  }
  const amateurs = w.list.filter(f => !f.pro);
  for (let i = 0; i < 2; i++) {
    const a = pick(amateurs, random), b = pick(amateurs, random);
    if (a !== b && a.id !== busy && b.id !== busy) simFight(w, a, b, random);
  }
  if (week % 4 === 0) turnover(w, { week, country, busy, random });
}

/** What he can really do on the night. A gifted youngster is better than his ranking, so he climbs with a good record. */
const ability = f => (f.pro ? f.pts * 0.4 + (990 + f.gift) * 0.6 : f.pts);

function simFight(w, a, b, random) {
  const ea = expected(ability(a), ability(b)), r = random(), drawn = a.pro && random() < 0.04;
  const winner = drawn ? null : r < ea ? a : b, loser = drawn ? null : winner === a ? b : a;
  if (drawn) { a.d++; b.d++; return { winner }; }
  const ko = random() < (a.pro ? 0.5 : 0.2);
  winner.w++; loser.l++;
  if (ko) winner.ko++;
  const swing = Math.round(24 * (1 - (winner === a ? ea : 1 - ea)));
  winner.pts += swing;
  loser.pts = Math.max(900, loser.pts - swing);
  return { winner, loser, ko };
}

function turnover(w, { week, country, busy, random }) {
  for (const f of w.list.slice()) {
    if (f.id === busy) continue;
    const age = ageOf(f, week);
    if (f.pro) {
      f.pts += Math.round((worth(f, age) - f.pts) * 0.07); // results come first, but talent tells in the end
      if (age >= 34 && random() < (age - 33) * 0.02) {
        w.list.splice(w.list.indexOf(f), 1);
        for (const title of Object.keys(w.champs)) if (w.champs[title] === f.id) w.champs[title] = null;
        if (f.pts > 1650) news(w, week, `${fullName(f)} retires at ${age}, ${recordText(f)}.`);
      }
    } else if (age >= 19 && random() < 0.12) {
      // Amateurs you met on the way up can be waiting for you as professionals.
      Object.assign(f, { pro: true, pts: Math.round(1000 + Math.max(0, f.pts - 1000) * 0.6), am: `${f.w}–${f.l}`, w: 0, l: 0, d: 0, ko: 0 });
    }
  }
  const count = pro => w.list.filter(f => f.pro === pro).length;
  const home = pro => w.list.filter(f => f.pro === pro && f.country === country).length;
  while (count(true) < PROS) w.list.push(makeFighter(w, { pro: true, week, random, age: 19 + Math.floor(random() * 4), domestic: home(true) < 9 ? country : null }));
  while (count(false) < AMATEURS) w.list.push(makeFighter(w, { pro: false, week, random, age: 16, domestic: home(false) < 14 ? country : null }));
  crownVacant(w, country, week);
}
