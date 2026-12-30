// The title screen and the form for a new fighter.
import { app } from '../app.js';
import { createCareer } from '../career/career.js';
import { firstYear } from '../career/legacy.js';
import { DIVISIONS, POWER_NOTE, divisionOf } from '../data/divisions.js';
import { NATIONS } from '../data/nations.js';
import { FEATURES, face, randomLook } from './face.js';
import { $, ICON, esc, flag, toast } from './dom.js';
import { openGym, openRules } from './gym.js';
import { openGreats } from './books.js';
import { openSaves } from './saves.js';
import { sfx } from './sfx.js';

let draft = null;

export function openStart() {
  $('gym').hidden = $('ring').hidden = true;
  $('start').hidden = false;
  $('start').innerHTML = `<div class="scroll"><div class="brand"><h1>Poke-Box-Er</h1><p>Your chips are your health. Start at sixteen, win the world title at the card table.</p></div>
    <button class="btn primary" data-do="new">New career</button><button class="btn" data-do="greats">Your greatest fighters</button><button class="btn" data-do="saves">Load a save</button><button class="btn" data-do="rules">The rules</button></div>`;
}

function openForm() {
  const region = navigator.language.split('-')[1]?.toUpperCase(), lang = { cs: 'CZ', sk: 'SK', de: 'DE', fr: 'FR', pl: 'PL', es: 'ES', it: 'IT', uk: 'UA', ja: 'JP' }[navigator.language.slice(0, 2)];
  const country = NATIONS[region] ? region : lang || 'GB';
  draft = { first: '', last: '', nick: '', country, division: 'welter', look: randomLook(country, 16) };
  const opts = (list, at) => list.map(([v, n]) => `<option value="${v}" ${v === at ? 'selected' : ''}>${n}</option>`).join('');
  $('start').innerHTML = `<form class="scroll" id="new-form" autocomplete="off"><h1 class="verdict" style="margin:4px 0">New fighter</h1>
    <div class="looks"><div class="face l red" id="my-face"></div><div class="stack"><p class="hint">Millions of faces. Roll one, or change it piece by piece below.</p><button class="btn" type="button" data-do="roll">Another face</button></div></div>
    <details class="editor"><summary>Change the face</summary><div id="features"></div></details>
    <div class="two"><label class="labelled">First name<input class="field" name="first" maxlength="14" required autocapitalize="words"></label><label class="labelled">Last name<input class="field" name="last" maxlength="16" required autocapitalize="words"></label></div>
    <label class="labelled">Nickname (optional)<input class="field" name="nick" maxlength="16" autocapitalize="words"></label>
    <label class="labelled">Country<select class="field" name="country">${opts(Object.entries(NATIONS).map(([k, n]) => [k, `${flag(k)} ${esc(n.name)}`]).sort((a, b) => (NATIONS[a[0]].name < NATIONS[b[0]].name ? -1 : 1)), country)}</select></label>
    <label class="labelled">Weight class<select class="field" name="division">${opts(DIVISIONS.map(d => [d.id, `${d.name}, ${d.limit}`]), 'welter')}</select></label>
    <p class="hint" id="power-note"></p>
    <button class="btn primary">Go to the gym</button><button class="btn" type="button" data-do="back">Back</button></form>`;
  drawFace();
}

function drawFace() {
  $('my-face').innerHTML = face(draft.look, { side: 'red' });
  $('features').innerHTML = FEATURES.map(x => `<div class="feature"><button class="icon-btn" type="button" data-do="turn" data-v="${x.key}:-1" aria-label="${x.name}: previous">${ICON.back}</button><span>${x.name}<small class="tabular">${draft.look[x.key] + 1} of ${x.n}</small></span><button class="icon-btn" type="button" data-do="turn" data-v="${x.key}:1" aria-label="${x.name}: next">${ICON.next}</button></div>`).join('');
  $('power-note').textContent = `As a professional: ${POWER_NOTE[divisionOf(draft.division).power]}`;
}

const DO = {
  new: openForm, rules: openRules, saves: openSaves, greats: openGreats, back: openStart,
  roll: () => { draft.look = randomLook(draft.country, 16); drawFace(); },
  turn: v => { const [key, by] = v.split(':'), { n } = FEATURES.find(x => x.key === key); draft.look[key] = (draft.look[key] + Number(by) + n) % n; drawFace(); }
};

export function bindStart() {
  $('start').addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) DO[b.dataset.do](b.dataset.v); });
  $('start').addEventListener('input', e => { if (e.target.name) { draft[e.target.name] = e.target.value; drawFace(); } });
  $('start').addEventListener('submit', e => {
    e.preventDefault();
    const clean = s => s.trim().replace(/\s+/g, ' ');
    const d = { ...draft, first: clean(draft.first), last: clean(draft.last), nick: clean(draft.nick) };
    if (!d.first || !d.last) return;
    app.career = createCareer(d);
    app.save();
    sfx.bell(3);
    openGym();
    toast(`The division goes back to ${firstYear(app.career)}. Now it’s your turn.`, 4000);
  });
}
