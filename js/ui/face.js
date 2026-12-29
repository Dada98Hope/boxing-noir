// Draws a fighter from the chest up, in Poker Noir's flat style. The less health
// left, the more it shows.
import { NATIONS } from '../data/nations.js';
import { hash } from '../engine/people.js';

const SKIN = ['#EFD3BC', '#E6C2A2', '#DDB18D', '#D09F78', '#C18D65', '#AF7A53', '#9A6744', '#855636', '#71472B', '#5F3A23', '#4D2E1C', '#3C2416'];
const HAIR = ['#17120F', '#2A1C14', '#4A2F1D', '#7A5230', '#B98A4C', '#8E3F20', '#8B8C8E'];
export const HAIRS = 8, BEARDS = 5;

const mix = (hex, to, x) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - x) + parseInt(to.slice(i, i + 2), 16) * x).toString(16).padStart(2, '0')).join('');

/** What someone looks like follows from their id and country; the player's look is saved. */
export function lookOf(seed, country, age = 25) {
  const h = s => hash(`${s}:${seed}`), [lo, hi] = NATIONS[country].tone;
  const skin = lo + Math.round(h('skin') * (hi - lo));
  return {
    skin, hair: Math.floor(h('hair') * HAIRS), beard: age < 19 ? 0 : Math.floor(h('beard') * BEARDS),
    color: age > 36 && h('grey') < 0.5 ? 6 : skin > 6 ? Math.floor(h('color') * 2) : Math.floor(h('color') * 6),
    jaw: Math.floor(h('jaw') * 3), brow: Math.floor(h('brow') * 3), nose: Math.floor(h('nose') * 3)
  };
}

const JAWS = [
  'M18 27C18 13 46 13 46 27C46.500 37 43 45 38 49C34 52 30 52 26 49C21 45 17.500 37 18 27Z',
  'M17.500 27C17.500 13 46.500 13 46.500 27C46.500 36 46 42 42 47C37 51.500 27 51.500 22 47C18 42 17.500 36 17.500 27Z',
  'M17 28C17 13 47 13 47 28C47 40 41 50 32 50C23 50 17 40 17 28Z'
];
const hairPath = (n, c) => [
  '', // shaved
  `<path d="M18 26C17 10 47 10 46 26C43 19 39 17.500 32 17.500C25 17.500 21 19 18 26Z" fill="${c}" opacity=".78"/>`,
  `<path d="M17.500 26C15 7 49 7 46.500 26C45 20 42 18 32 18.500C22 18 19 20 17.500 26Z" fill="${c}"/>`,
  `<path d="M18 25L18.500 6.500C26 3.500 38 3.500 45.500 6.500L46 25C43 18.500 21 18.500 18 25Z" fill="${c}"/>`,
  `<g fill="${c}"><circle cx="21" cy="17" r="6.500"/><circle cx="28" cy="12.500" r="7"/><circle cx="36" cy="12.500" r="7"/><circle cx="43" cy="17" r="6.500"/><path d="M18 25C20 17 44 17 46 25V16H18Z"/></g>`,
  `<path d="M28 20C27 12 28 4 32 2C36 4 37 12 36 20Z" fill="${c}"/><path d="M18.500 24C19 13 45 13 45.500 24C42 19 22 19 18.500 24Z" fill="${c}" opacity=".35"/>`,
  `<path d="M17.500 27C14 8 38 3 47 13C49 18 47 23 46.500 27C45.500 21 42 19 36 18C29 21 21 19 17.500 27Z" fill="${c}"/>`,
  `<g stroke="${c}" stroke-width="3.200" stroke-linecap="round"><path d="M21 21C22 16 24 13 27 11M26.500 18.500C27.500 14 29 12 31 10M32 18V10M37.500 18.500C36.500 14 35 12 33 10M43 21C42 16 40 13 37 11"/></g>`
][n];
const beardPath = (n, c) => [
  '',
  `<path d="M19 36C20 46 26 51 32 51C38 51 44 46 45 36C41 41 38 40 32 40C26 40 23 41 19 36Z" fill="${c}" opacity=".32"/>`,
  `<path d="M25.500 39.500C28 37.500 36 37.500 38.500 39.500L38 41C35 39.800 29 39.800 26 41Z" fill="${c}"/>`,
  `<path d="M26 39.500C28 37.500 36 37.500 38 39.500L38.500 46C36 51.500 28 51.500 25.500 46Z" fill="${c}"/><path d="M28.500 42H35.500V44H28.500Z" fill="#7A3B35"/>`,
  `<path d="M18 32C18.500 47 25 53 32 53C39 53 45.500 47 46 32C43 39 39 37.500 32 37.500C25 37.500 21 39 18 32Z" fill="${c}"/><path d="M28 41.500H36V43.500H28Z" fill="#7A3B35"/>`
][n];

/**
 * @param {object} l look
 * @param {{side?: 'red'|'blue', guard?: boolean, health?: number}} o `guard` puts an amateur's headguard on
 */
export function face(l, { side = 'red', guard = false, health = 100 } = {}) {
  const skin = SKIN[l.skin], dark = mix(skin, '#1A0D0A', 0.28), hair = HAIR[l.color], kit = side === 'red' ? '#C8322F' : '#2F66CC', kitDark = side === 'red' ? '#8E1F1E' : '#1E4793';
  const hurt = health <= 20 ? 4 : health <= 40 ? 3 : health <= 60 ? 2 : health <= 80 ? 1 : 0;
  const bruise = '#7B2E4E', blood = '#B3151B';
  const eye = (x, shut) => (shut
    ? `<ellipse cx="${x}" cy="31" rx="5.500" ry="4.200" fill="${mix(skin, bruise, 0.62)}"/><path d="M${x - 4} 31.500Q${x} 33 ${x + 4} 31.500" stroke="#1B0B10" stroke-width="1.400" stroke-linecap="round" fill="none"/>`
    : `<ellipse cx="${x}" cy="31" rx="3.500" ry="${hurt >= 2 ? 1.7 : 2.2}" fill="#F3EEE8"/><circle cx="${x}" cy="31" r="1.700" fill="#16100D"/>`);
  const brow = [`M20.500 27.500L29 28M43.500 27.500L35 28`, `M20.500 26.500L29 28.700M43.500 26.500L35 28.700`, `M20.500 27.500Q25 25 29 27.500M43.500 27.500Q39 25 35 27.500`][l.brow];
  const nose = ['M32 31V37M30 37.500H34', 'M31 31L30 37L34.500 37.500', 'M32 31L33 36.500M29 37.500Q32 39 35 37.500'][l.nose];
  return `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true"><rect width="64" height="64" fill="${side === 'red' ? '#241315' : '#121A2B'}"/>
    <path d="M6 64C8 53 20 50 26 48H38C44 50 56 53 58 64Z" fill="${skin}"/><path d="M26 45H38V51C36 54 28 54 26 51Z" fill="${dark}"/>
    ${l.hair === 4 && !guard ? hairPath(4, hair) : ''}<ellipse cx="17.500" cy="31" rx="3" ry="4.500" fill="${dark}"/><ellipse cx="46.500" cy="31" rx="3" ry="4.500" fill="${dark}"/>
    <path d="${JAWS[l.jaw]}" fill="${skin}"/>
    ${hurt >= 1 ? `<ellipse cx="41" cy="37" rx="4.500" ry="3" fill="${bruise}" opacity="${0.18 + hurt * 0.09}"/>` : ''}${hurt >= 3 ? `<ellipse cx="22.500" cy="38" rx="4" ry="3" fill="${bruise}" opacity=".42"/>` : ''}
    ${guard ? '' : l.hair === 4 ? `<path d="M18 25C20 17 44 17 46 25C42 20 22 20 18 25Z" fill="${hair}"/>` : hairPath(l.hair, hair)}${beardPath(l.beard, hair)}
    ${hurt === 2 ? `<ellipse cx="39" cy="33" rx="5.500" ry="3.400" fill="${bruise}" opacity=".45"/>` : ''}
    ${eye(25, hurt >= 4)}${eye(39, hurt >= 3)}
    <path d="${brow}" stroke="${mix(hair, '#000000', 0.2)}" stroke-width="2.200" stroke-linecap="round"/><path d="${nose}" stroke="${dark}" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/>
    ${l.beard < 3 ? `<path d="${hurt >= 3 ? 'M28 43.500Q32 41.500 36 43.500' : 'M28 43Q32 44.200 36 43'}" stroke="#7A3B35" stroke-width="2" stroke-linecap="round"/>` : ''}
    ${hurt >= 2 ? `<path d="M21.500 25.500L26 24" stroke="${blood}" stroke-width="1.600" stroke-linecap="round"/>` : ''}
    ${hurt >= 3 ? `<path d="M22 26C20.500 30 21 34 20.500 38" stroke="${blood}" stroke-width="1.500" stroke-linecap="round"/><path d="M33.500 38.500V41.500" stroke="${blood}" stroke-width="1.500" stroke-linecap="round"/>` : ''}
    ${hurt >= 4 ? `<path d="M36 44C37 47 36.500 49 37 51" stroke="${blood}" stroke-width="1.500" stroke-linecap="round"/>` : ''}
    ${guard ? `<path d="M15 34C12 6 52 6 49 34L48.500 42C46 41 44.500 38 44.500 34L45 25C42 21.500 22 21.500 19 25L19.500 34C19.500 38 18 41 15.500 42Z" fill="${kit}"/><path d="M26 13H38" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".85"/><path d="M19 25C22 21.500 42 21.500 45 25" stroke="${kitDark}" stroke-width="1.600"/>` : ''}
    <g fill="${kit}" stroke="${kitDark}" stroke-width="1.200"><path d="M3 66C1 55 6 49 13 50C20 50.500 22 56 21 66Z"/><path d="M61 66C63 55 58 49 51 50C44 50.500 42 56 43 66Z"/></g><path d="M7 63H19M45 63H57" stroke="#fff" stroke-width="2" opacity=".75"/></svg>`;
}
