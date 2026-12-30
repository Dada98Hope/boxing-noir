// The books: careers added up from every bout and reign the division remembers,
// the GOAT ladder and its formula, the record book and the yearbooks.
import { FIRST_YEAR, yearOf } from './career.js';
import { ME, ORGS, YEAR, idOf, isUndisputed, isWorld, unpack } from './world.js';

const start = year => (year - FIRST_YEAR) * YEAR;
export const firstYear = c => yearOf(c.world.past.from);

/** Everyone who has boxed professionally, living or long gone. */
export const everyone = c => [...c.world.past.people.map(p => ({ ...p, past: true, pro: true })), ...c.world.list.filter(f => f.pro), ...(c.pro ? [c.me] : [])];
export const personOf = (c, id) => (id === ME ? c.me : c.world.list.find(f => f.id === id) || everyone(c).find(f => f.id === id));

/** The world belts there were before a given week. */
const orgsAt = (reigns, week) => ORGS.filter(t => reigns.some(r => r.t === t && r.from < week));

let cache = { key: '' };
/** Every career in numbers, by fighter id. */
export function ledger(c) {
  const { past } = c.world, key = `${c.id} ${c.week} ${past.fights.length} ${past.reigns.length} ${past.people.length} ${c.pro} ${c.best}`;
  if (cache.key === key) return cache.map;
  const map = new Map(), crowned = {};
  for (const f of everyone(c)) {
    const [w, l, d, ko] = f.base || [0, 0, 0, 0];
    map.set(f.id, { f, id: f.id, w, l, d, ko, n: w + l + d, stopped: 0, rounds: 0, run: 0, streak: 0, start: 0, clean: true, titleW: 0, titleL: 0, champs: 0, worldWeeks: 0, longest: 0, first: null, last: null, best: (f.id === ME ? c.best : f.best) || 0, nat: { won: 0, def: 0 }, cont: { won: 0, def: 0 }, world: { won: 0, def: 0 }, extra: 0, undisputed: 0, belts: {}, champAt: null });
  }
  const reigns = {};
  for (const r of past.reigns) {
    const s = map.get(r.id);
    if (!s) continue;
    if (!r.split) s.belts[r.t] = (s.belts[r.t] || 0) + 1;
    if (isWorld(r.t)) { (reigns[r.id] ||= []).push(r); continue; }
    s[r.t].won++;
    s[r.t].def += r.def;
  }
  // However many belts he collects, he is world champion once until he has lost the last of them.
  for (const [id, list] of Object.entries(reigns)) {
    const s = map.get(id), end = r => r.to ?? c.week;
    let from = null, to = null;
    for (const r of list) {
      if (from !== null && r.from <= to) {
        if (!r.split) s.extra++;
        s.worldWeeks += Math.max(0, end(r) - to);
        to = Math.max(to, end(r));
      } else {
        s.world.won++;
        s.worldWeeks += end(r) - r.from;
        [from, to] = [r.from, end(r)];
      }
      s.longest = Math.max(s.longest, to - from);
      if (r.t === 'world') s.world.def += r.def; // with four belts a defence is counted by the fight, below
    }
    s.champAt = crowned[id] = list[0].from;
    for (const week of new Set(list.filter(r => !r.split).map(r => r.from))) {
      if (isUndisputed(list.filter(r => r.from <= week && (r.to === null || r.to > week)).map(r => r.t), orgsAt(past.reigns, week + 1))) s.undisputed++;
    }
  }
  const { fights } = past;
  for (let i = 0; i < fights.length; i += 4) {
    const week = fights[i], a = map.get(idOf(fights[i + 1])), b = map.get(idOf(fights[i + 2])), x = unpack(fights[i + 3]);
    if (x.belts.some(t => ORGS.includes(t))) {
      if (a && x.held & 1) a.world.def++;
      if (b && x.held & 2 && x.method === 'Draw') b.world.def++;
    }
    for (const s of [a, b]) if (s) { s.n++; s.rounds += x.round; s.first ??= week; s.last = week; }
    if (x.method === 'Draw') {
      for (const s of [a, b]) if (s) { s.d++; s.run = 0; }
      continue;
    }
    const early = x.method !== 'Decision';
    if (a) {
      a.w++;
      if (early) a.ko++;
      a.streak = Math.max(a.streak, ++a.run);
      if (a.clean) a.start++;
      if (x.title) a.titleW++;
      if (b && crowned[b.id] <= week) a.champs++;
    }
    if (b) { b.l++; b.run = 0; b.clean = false; if (early) b.stopped++; if (x.title) b.titleL++; }
  }
  for (const [id, s] of map) if (!s.n) map.delete(id);
  cache = { key, map };
  return map;
}

/* ------------------------------------------------------------------- the GOAT */

/** What a career is worth: how many of each thing, times what one is worth. */
export const FORMULA = [
  { name: 'Fights', each: 0.5, of: s => s.n },
  { name: 'Wins', each: 2, of: s => s.w },
  { name: 'Knockouts', each: 1, of: s => s.ko },
  { name: 'Losses', each: -3, of: s => s.l },
  { name: 'Longest winning streak', each: 1, of: s => s.streak },
  { name: 'World champions beaten', each: 8, of: s => s.champs },
  { name: 'National titles', each: 10, of: s => s.nat.won },
  { name: 'National defences', each: 3, of: s => s.nat.def },
  { name: 'Continental titles', each: 18, of: s => s.cont.won },
  { name: 'Continental defences', each: 6, of: s => s.cont.def },
  { name: 'World champion', each: 50, of: s => Math.min(1, s.world.won) },
  { name: 'World champion again', each: 20, of: s => Math.max(0, s.world.won - 1) },
  { name: 'More world belts won as champion', each: 15, of: s => s.extra || 0 },
  { name: 'Times undisputed', each: 40, of: s => s.undisputed || 0 },
  { name: 'World defences', each: 20, of: s => s.world.def },
  { name: 'Full years as world champion', each: 10, of: s => Math.floor(s.worldWeeks / YEAR) },
  { name: 'Reached No. 1 in the rankings', each: 15, of: s => (s.best === 1 ? 1 : 0) }
];
export const goatPoints = s => Math.max(0, Math.round(FORMULA.reduce((sum, x) => sum + x.of(s) * x.each, 0)));
export const goatRows = s => FORMULA.map(x => ({ name: x.name, n: x.of(s), each: x.each, pts: x.of(s) * x.each })).filter(x => x.n);

/** The greatest first. Everyone's place is his place among all of them. */
export function goats(c) {
  const map = ledger(c);
  if (map.goats) return map.goats;
  const list = [...map.values()].map(s => ({ ...s, pts: goatPoints(s) })).sort((a, b) => b.pts - a.pts || b.w - a.w);
  list.forEach((s, i) => { s.place = i + 1; });
  return (map.goats = list);
}
export const statsOf = (c, id) => goats(c).find(s => s.id === id);

/* ------------------------------------------------------------------ the books */

const bout = (fights, i) => ({ week: fights[i], a: idOf(fights[i + 1]), b: idOf(fights[i + 2]), ...unpack(fights[i + 3]) });

/** One man's bouts, latest first, seen from his corner. */
export function boutsOf(c, id) {
  const { fights } = c.world.past, seq = id === ME ? 0 : Number(id.slice(1)), out = [];
  for (let i = fights.length - 4; i >= 0; i -= 4) if (fights[i + 1] === seq || fights[i + 2] === seq) {
    const x = bout(fights, i), first = x.a === id;
    out.push({ ...x, foe: first ? x.b : x.a, result: x.method === 'Draw' ? 'D' : first ? 'W' : 'L', defence: !!(x.held & (first ? 1 : 2)) });
  }
  return out;
}

/** Every reign with a belt, latest first. */
export const lineage = (c, title) => c.world.past.reigns.filter(r => r.t === title).reverse();

const top = (list, value, n = 5) => list.map(s => ({ s, v: value(s) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v).slice(0, n);
const ageAt = (s, week) => (week - s.f.born) / YEAR;

/** The record book: [name, [{ s, v }], how to write v]. */
export function recordBook(c) {
  const all = goats(c), champs = all.filter(s => s.champAt !== null), years = v => v.toFixed(1);
  const least = (list, value) => list.map(s => ({ s, v: value(s) })).sort((a, b) => a.v - b.v).slice(0, 5);
  return [
    ['Most times world champion', top(all, s => s.world.won)],
    ['Most world belts won', top(all, s => s.world.won + s.extra)],
    ['Most times undisputed', top(all, s => s.undisputed)],
    ['Most world title defences', top(all, s => s.world.def)],
    ['Longest single world reign', top(all, s => s.longest), v => `${years(v / YEAR)} yrs`],
    ['Longest as world champion, all reigns', top(all, s => s.worldWeeks), v => `${years(v / YEAR)} yrs`],
    ['Youngest world champion', least(champs, s => ageAt(s, s.champAt)), v => `age ${Math.floor(v)}`],
    ['Oldest first-time world champion', top(champs, s => ageAt(s, s.champAt)), v => `age ${Math.floor(v)}`],
    ['Most wins', top(all, s => s.w)],
    ['Most knockouts', top(all, s => s.ko)],
    ['Best knockout rate, 20 wins or more', top(all.filter(s => s.w >= 20), s => s.ko / s.w), v => `${Math.round(v * 100)}%`],
    ['Best winning rate, 20 fights or more', top(all.filter(s => s.n >= 20), s => s.w / s.n), v => `${Math.round(v * 100)}%`],
    ['Longest winning streak', top(all, s => s.streak)],
    ['Best unbeaten start, wins', top(all, s => (s.f.base ? 0 : s.start))],
    ['Most world champions beaten', top(all, s => s.champs)],
    ['Most title fights won', top(all, s => s.titleW)],
    ['Most fights', top(all, s => s.n)],
    ['Most rounds boxed', top(all, s => s.rounds)],
    ['Longest career', top(all, s => (s.last - s.first) / YEAR), v => `${years(v)} yrs`]
  ].filter(([, list]) => list.length);
}

/** One year: champions at the end of it, fighter of the year, title fights, comings and goings. */
export function yearbook(c, year) {
  const from = start(year), to = Math.min(from + YEAR, c.week + 1), { fights, reigns } = c.world.past, map = ledger(c);
  const score = {}, titles = [];
  let n = 0, kos = 0, best = null;
  for (let i = 0; i < fights.length; i += 4) {
    if (fights[i] < from) continue;
    if (fights[i] >= to) break;
    const x = bout(fights, i);
    n++;
    if (x.method === 'KO' || x.method === 'Retired') kos++;
    if (x.title) titles.push(x);
    if (x.method === 'Draw') continue;
    const worth = 3 + (x.method === 'Decision' ? 0 : 1) + ({ nat: 4, cont: 7, world: 14 }[x.title] || 0);
    const a = (score[x.a] ||= { id: x.a, v: 0, w: 0, l: 0, ko: 0 }), b = (score[x.b] ||= { id: x.b, v: 0, w: 0, l: 0, ko: 0 });
    a.v += worth; a.w++; if (x.method !== 'Decision') a.ko++; b.v -= 5; b.l++;
  }
  for (const s of Object.values(score)) if (!best || s.v > best.v) best = s;
  // World champions first, the one with most belts on top; everyone once.
  const champs = [];
  for (const t of [...ORGS, 'world', 'cont', 'nat']) {
    const id = reigns.findLast(r => r.t === t && r.from < to && (r.to === null || r.to >= to))?.id, x = champs.find(y => y.id === id);
    if (x) x.belts.push(t); else if (id) champs.push({ id, belts: [t] });
  }
  const size = x => x.belts.filter(isWorld).length;
  champs.sort((a, b) => size(b) - size(a));
  return {
    year, n, kos, titles: titles.reverse(), best,
    champs, orgs: orgsAt(reigns, to),
    left: [...map.values()].filter(s => s.f.past && s.f.end >= from && s.f.end < to && (s.world.won || s.cont.won || s.nat.won)).map(s => s.id)
  };
}

/** Countries by world titles, then wins. */
export function countryTable(c) {
  const by = {};
  for (const s of ledger(c).values()) {
    const x = (by[s.f.country] ||= { country: s.f.country, men: 0, w: 0, champs: 0, titles: 0, def: 0 });
    x.men++; x.w += s.w; x.titles += s.world.won; x.def += s.world.def;
    if (s.world.won) x.champs++;
  }
  return Object.values(by).sort((a, b) => b.champs - a.champs || b.titles - a.titles || b.w - a.w);
}
