// The fighters you have retired, one short biography each. They outlive their
// careers, so everything a page needs is copied out of the world here.
import { NATIONS } from '../data/nations.js';
import { divisionOf } from '../data/divisions.js';
import { age } from './career.js';
import { boutsOf, goatPoints, goats, personOf } from './legacy.js';
import { ME, TITLES, fullName } from './world.js';

/** What is kept of a career once it's over, or null if he never boxed for money. */
export function biography(c) {
  const all = goats(c), s = all.find(x => x.id === ME);
  if (!s) return null;
  const { f, pts, place, id, ...stats } = s, { first, last, nick, country, city, look, born } = c.me;
  const bouts = boutsOf(c, ME).map(({ week, foe, result, method, round, rounds, title, belts, defence }) => {
    const h = c.history.find(x => x.pro && x.week === week), p = h ? null : personOf(c, foe);
    return { week, name: h?.name || (p?.first ? fullName(p) : p?.last) || 'Unknown', country: h?.country || p?.country || country, result, method, round, rounds, title, belts, defence };
  });
  return {
    id: c.id, week: c.week, age: age(c), division: c.division, me: { first, last, nick, country, city, look, born, pro: true },
    stats, place, of: all.length, bouts, earned: c.earned, amateur: c.amateur || null,
    reigns: c.world.past.reigns.filter(r => r.id === ME).map(({ t, from, to, def }) => ({ t, from, to: to ?? c.week, def })),
    medals: c.medals.map(({ medal, cup, year }) => ({ medal, cup, year }))
  };
}

/** Add biographies to a list; whoever is in it already stays as he is. */
export const addGreats = (list, more) => [...list, ...more.filter((g, i) => g && !list.some(x => x.id === g.id) && more.findIndex(x => x?.id === g.id) === i)];

/** Your fighters, the greatest first, by the same formula as everybody else. */
export const rankGreats = list => list.map(g => ({ ...g, pts: goatPoints(g.stats) })).sort((a, b) => b.pts - a.pts || b.stats.w - a.stats.w).map((g, i) => ({ ...g, rank: i + 1 }));

/** Whether something read from a file or an old browser slot is a biography. */
export function isGreat(g) {
  try {
    const n = Number.isFinite, s = g.stats;
    return typeof g.id === 'string' && [g.week, g.age, g.place, g.of, g.earned].every(n) && !!divisionOf(g.division)
      && !!NATIONS[g.me.country] && [g.me.first, g.me.last].every(x => typeof x === 'string') && !!g.me.look
      && ['n', 'w', 'l', 'd', 'ko', 'stopped', 'rounds', 'streak', 'titleW', 'titleL', 'champs', 'worldWeeks', 'best', 'first', 'last'].every(k => n(s[k]))
      && ['nat', 'cont', 'world'].every(t => n(s[t].won) && n(s[t].def))
      && g.bouts.every(b => n(b.week) && NATIONS[b.country] && typeof b.name === 'string' && (b.belts === undefined || b.belts.every(t => Object.hasOwn(TITLES, t))))
      && g.reigns.every(r => Object.hasOwn(TITLES, r.t) && [r.from, r.to, r.def].every(n)) && Array.isArray(g.medals);
  } catch { return false; }
}
