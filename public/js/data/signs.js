// What gives a man away in a live fight: the small thing he does before a combination.
// `see` finishes "he ..." in the film room and in your corner. ui/stage.js draws each of them.
export const SIGNS = {
  tap: 'taps his gloves together',
  dropL: 'lets his left hand hang',
  dropR: 'lets his right hand hang',
  roll: 'rolls his shoulders',
  sink: 'sinks into his knees',
  back: 'leans back',
  hop: 'hops on the spot',
  tilt: 'tilts his head',
  look: 'looks down at your belt',
  chin: 'tucks his chin behind his shoulder',
  flare: 'sticks out his elbows',
  grin: 'grins at you',
  step: 'takes a little step to the side',
  high: 'lifts both gloves up high'
};
export const SIGN_IDS = Object.keys(SIGNS);

/** His punches. `side` is where it comes from as you see it: 1 is your right, his left hand. */
export const HIS = {
  jab: { name: 'jab', side: 1, tele: 0.78, dmg: 3.6, gas: 1.6, way: 'straight' },
  cross: { name: 'right hand', side: -1, tele: 0.95, dmg: 6.6, gas: 3, way: 'straight' },
  lhook: { name: 'left hook', side: 1, tele: 1.02, dmg: 7.4, gas: 3.4, way: 'hook' },
  rhook: { name: 'right hook', side: -1, tele: 1.08, dmg: 7.8, gas: 3.6, way: 'hook' },
  upper: { name: 'uppercut', side: -1, tele: 1.14, dmg: 8.6, gas: 4, way: 'upper' }
};
/** Your punches: seconds until it lands, seconds to get back, damage, stamina. `side` is the hand, -1 for your left. */
export const YOURS = {
  jab: { name: 'Jab', side: -1, hit: 0.1, back: 0.16, dmg: 2.1, gas: 2 },
  cross: { name: 'Cross', side: 1, hit: 0.15, back: 0.24, dmg: 3.6, gas: 3.7 },
  lhook: { name: 'Left hook', side: -1, hit: 0.17, back: 0.26, dmg: 4.1, gas: 4.3 },
  rhook: { name: 'Right hook', side: 1, hit: 0.18, back: 0.28, dmg: 4.4, gas: 4.6 },
  upper: { name: 'Uppercut', side: 1, hit: 0.21, back: 0.32, dmg: 5.2, gas: 5.6 }
};

/** What gets you out of the way of a punch: 'left', 'right' and 'duck'. A block is never wrong, but never free. */
export function escapes({ p, body }) {
  const { way, side } = HIS[p];
  if (way === 'hook') return [side > 0 ? 'left' : 'right', ...(body ? [] : ['duck'])]; // away from it, or under it
  return way === 'straight' && !body ? ['left', 'right', 'duck'] : ['left', 'right'];
}
export const punchText = ({ p, body }) => `${HIS[p].name}${body ? ' to the body' : ''}`;
export const comboText = steps => steps.map(punchText).join(', ');
const WAYS = { left: 'slip left', right: 'slip right', duck: 'duck' };
/** The answer in words, best first: ducking beats most, and a slip is all that beats the rest. */
export const answerText = step => {
  const can = escapes(step);
  return can.includes('duck') && HIS[step.p].way === 'hook' ? WAYS.duck : can.includes('left') && can.includes('right') ? 'slip' : WAYS[can[0]];
};
