// The title screen and the form for a new fighter.
import { app } from '../app.js';
import { createCareer } from '../career/career.js';
import { DIVISIONS, POWER_NOTE, divisionOf } from '../data/divisions.js';
import { NATIONS } from '../data/nations.js';
import { BEARDS, HAIRS, face, lookOf } from './face.js';
import { $, esc, flag } from './dom.js';
import { openGym, openRules } from './gym.js';
import { sfx } from './sfx.js';

let draft = null;

export function openStart() {
  $('gym').hidden = $('ring').hidden = true;
  $('start').hidden = false;
  $('start').innerHTML = `<div class="scroll"><div class="brand"><h1>Poke-Box-Er</h1><p>Your chips are your health. Start at sixteen, win the world title at the card table.</p></div>
    <button class="btn primary" data-do="new">New career</button><button class="btn" data-do="rules">The rules</button></div>`;
}

function openForm() {
  const region = navigator.language.split('-')[1]?.toUpperCase(), lang = { cs: 'CZ', sk: 'SK', de: 'DE', fr: 'FR', pl: 'PL', es: 'ES', it: 'IT', uk: 'UA', ja: 'JP' }[navigator.language.slice(0, 2)];
  const country = NATIONS[region] ? region : lang || 'GB';
  draft = { first: '', last: '', nick: '', country, division: 'welter', look: { ...lookOf(`me${Math.random()}`, country, 16), beard: 0 } };
  const opts = (list, at) => list.map(([v, n]) => `<option value="${v}" ${v === at ? 'selected' : ''}>${n}</option>`).join('');
  $('start').innerHTML = `<form class="scroll" id="new-form" autocomplete="off"><h1 class="verdict" style="margin:4px 0">New fighter</h1>
    <div class="looks"><div class="face l red" id="my-face"></div><div class="stack"><button class="btn" type="button" data-do="skin">Skin</button><button class="btn" type="button" data-do="hair">Hair</button><button class="btn" type="button" data-do="jaw">Face</button></div></div>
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
  $('power-note').textContent = `As a professional: ${POWER_NOTE[divisionOf(draft.division).power]}`;
}

const DO = {
  new: openForm, rules: openRules, back: openStart,
  skin: () => { draft.look.skin = (draft.look.skin + 1) % 12; drawFace(); },
  hair: () => { const l = draft.look; l.hair = (l.hair + 1) % HAIRS; if (!l.hair) l.color = (l.color + 1) % 7; drawFace(); },
  jaw: () => { const l = draft.look, n = (l.jaw + 3 * l.brow + 9 * l.nose + 27 * l.beard + 1) % (27 * BEARDS); Object.assign(l, { jaw: n % 3, brow: Math.floor(n / 3) % 3, nose: Math.floor(n / 9) % 3, beard: Math.floor(n / 27) }); drawFace(); }
};

export function bindStart() {
  $('start').addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) DO[b.dataset.do](); });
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
  });
}
