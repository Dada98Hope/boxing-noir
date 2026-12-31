// Settings, and the sheet for choosing the app icon.
import { app } from '../app.js';
import { ICONS } from '../data/icons.js';
import { THEMES } from '../data/themes.js';
import { FIGHTS, SKILLS, SPEEDS } from '../prefs.js';
import { ICON } from './dom.js';
import { openSheet, refreshSheet } from './sheet.js';

const plain = THEMES.filter(t => !t.group), ofGroup = g => THEMES.filter(t => t.group === g);
const THEME_GROUPS = [['Theme', plain.filter(t => !t.light)], ['Theme, dark and simple', ofGroup('simple')], ['Theme, light', plain.filter(t => t.light)], ['Theme, holidays', ofGroup('holiday')]];

const TOGGLES = [
  ['hints', 'Corner tips', 'Your corner calls out the answer to what he shows you, and says why a move worked'],
  ['sound', 'Sound effects', ''],
  ['ambience', 'Crowd noise', 'The hall murmurs while you’re in the ring'],
  ['shotClock', 'Turn clock', '20 seconds to choose, or you cover up'],
  ['chat', 'Trash talk', '']
];

const nameOf = (list, id) => list.find(x => x.id === id).name;

/** @param {{back?: () => void, changed?: () => void}} [opts] `back` opens the sheet this came from */
export function openSettings({ back, changed = () => {} } = {}) {
  const set = patch => { app.set(patch); refreshSheet(); changed(); };
  const self = () => openSettings({ back, changed });
  openSheet({
    title: 'Settings', back,
    render() {
      const c = app.cfg;
      return `${THEME_GROUPS.map(([title, themes]) => `<div class="group"><h3>${title}</h3><div class="choices themes">${themes.map(t => `
        <button class="choice" data-do="theme" data-v="${t.id}" aria-pressed="${c.theme === t.id}"><div class="swatches">${t.dots.map(d => `<i style="background:${d}"></i>`).join('')}</div><b>${t.name}</b></button>`).join('')}</div></div>`).join('')}
      <div class="group"><h3>App icon</h3><button class="pick-row" data-do="icons"><span class="looks" aria-hidden="true">${iconPic(c.icon)}</span>
        <span><b>${nameOf(ICONS, c.icon)}</b><small>For your home screen</small></span>${ICON.next}</button></div>
      <div class="group"><h3>How you fight</h3><div class="seg">${FIGHTS.map(([id, n]) => `<button data-do="fight" data-v="${id}" aria-pressed="${c.fight === id}">${n}</button>`).join('')}</div><p class="hint">Secret moves: both pick one of six at once. Cards: you build a deck and take turns attacking. Live: dodge and punch in real time.</p></div>
      <div class="group"><h3>Live fights</h3><div class="seg">${SKILLS.map(([id, n]) => `<button data-do="skill" data-v="${id}" aria-pressed="${c.skill === id}">${n}</button>`).join('')}</div><p class="hint">How much time you have to react. Easy also shows you which way to move.</p></div>
      <div class="group"><h3>Speed of the other fights</h3><div class="seg tight">${SPEEDS.map(s => `<button data-do="speed" data-v="${s}" aria-pressed="${c.speed === s}">${s}×</button>`).join('')}</div></div>
      <div>${TOGGLES.map(([k, name, sub]) => `<button class="toggle" role="switch" data-do="flip" data-v="${k}" aria-checked="${c[k]}"><span><b>${name}</b>${sub ? `<small>${sub}</small>` : ''}</span><i></i></button>`).join('')}</div>`;
    },
    on: { fight: v => set({ fight: v }), skill: v => set({ skill: v }), theme: v => set({ theme: v }), speed: v => set({ speed: Number(v) }), flip: k => set({ [k]: !app.cfg[k] }), icons: () => openIcons(self, set) }
  });
}

const iconPic = id => `<img class="app-icon" src="icons/${id}.svg" alt="">`;
/** Whether this is the copy on the home screen, which can't change its own icon. */
const installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

function openIcons(back, set) {
  const steps = installed()
    ? ['You’re in the home screen app, and a phone never changes an icon it already has. Open the game in your browser, choose the icon there and add it again.']
    : ['Choose one, then add the game to your home screen. On an iPhone: Share, then Add to Home Screen. On Android: the browser menu, then Add to Home screen.', 'An icon that is already there stays as it is. To change it, add the game again. On Android, remove the old one first.'];
  openSheet({
    title: 'App icon', back,
    render: () => `<div class="picks" style="--cols:3">${ICONS.map(x => `<button class="pick" data-do="icon" data-v="${x.id}" aria-pressed="${app.cfg.icon === x.id}">${iconPic(x.id)}${x.name}</button>`).join('')}</div>
      ${steps.map(s => `<p class="hint">${s}</p>`).join('')}
      <div class="message">On an iPhone the home screen app keeps a career of its own. Before you delete the old app, open More, then “Saved game: move to another device”, and take your career along.</div>
      <button class="btn primary" data-back>Done</button>`,
    on: { icon: v => set({ icon: v }) }
  });
}
