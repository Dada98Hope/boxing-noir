// How each of the thirty styles boxes when the fight is boxing instead of poker.
// `mix` is how often he likes each move, in the order of MOVES. `habit` is what gives him
// away: after the first thing he tends to do the second. How strong it is depends on his ring IQ.
export const MOVES = ['jab', 'power', 'body', 'block', 'slip', 'clinch'];
export const MOVE_NAMES = { jab: 'Jab', power: 'Power', body: 'Body', block: 'Block', slip: 'Slip', clinch: 'Clinch' };

const s = (name, desc, mix, when, does) => ({ name, desc, mix, habit: [when, does] });
export const CRAFT = {
  nit: s('The Shell', 'Hides behind his gloves and only punches when he is sure.', [24, 6, 8, 44, 10, 8], 'hurt', 'block'),
  tag: s('Pressure Boxer', 'Everything behind the jab, always coming forward, no wasted steps.', [34, 22, 16, 13, 11, 4], 'landed', 'power'),
  lag: s('Swarmer', 'Throws from everywhere and never lets you settle.', [28, 28, 24, 6, 12, 2], 'jab', 'body'),
  station: s('Iron Chin', 'Walks through punches to land his own. Defence is for others.', [36, 20, 26, 12, 4, 2], 'hurt', 'jab'),
  maniac: s('Wild Swinger', 'Every punch is meant to end the fight. Tires quickly.', [20, 42, 24, 6, 6, 2], 'power', 'power'),
  trapper: s('Counterpuncher', 'Waits for you to swing big, and makes you pay.', [22, 14, 8, 18, 34, 4], 'block', 'slip'),
  tilt: s('Hothead', 'Boxes well until you hurt him. Then it’s a brawl.', [30, 26, 18, 14, 10, 2], 'hurt', 'power'),
  rat: s('Puncher’s Chance', 'Behind on every card, and always one big right hand away.', [26, 30, 16, 16, 8, 4], 'late', 'power'),
  gto: s('The Technician', 'A bit of everything, never the same twice. Hard to read.', [28, 18, 17, 17, 16, 4], 'open', 'jab'),
  short: s('One-Punch Man', 'Saves himself for one perfect shot.', [16, 36, 6, 28, 12, 2], 'block', 'power'),
  click: s('Point Fighter', 'Jab, jab, and another jab. It adds up.', [54, 8, 10, 14, 10, 4], 'jab', 'jab'),
  hero: s('Duellist', 'Sure that he knows what’s coming. Slips and swings.', [20, 24, 12, 8, 34, 2], 'slip', 'power'),
  control: s('Ring General', 'Keeps it calm, wins it small and stays out of trouble.', [38, 10, 12, 22, 12, 6], 'landed', 'block'),
  catcher: s('Slick Defender', 'Makes you miss and picks his moments.', [28, 12, 12, 16, 28, 4], 'power', 'slip'),
  overbet: s('Headhunter', 'Loads up on everything and only aims for the chin.', [22, 48, 6, 12, 10, 2], 'jab', 'power'),
  passive: s('Journeyman', 'Been there, blocked that. Works the body and holds.', [26, 10, 24, 24, 4, 12], 'hurt', 'clinch'),
  snap: s('Fast Hands', 'Quick jabs and gone again before you answer.', [46, 14, 14, 8, 16, 2], 'slip', 'jab'),
  tank: s('Showman', 'Drops his hands, sways and grins. Then he throws.', [22, 24, 12, 10, 28, 4], 'open', 'slip'),
  limper: s('Slow Starter', 'Gives the round away early and comes back for all of it.', [22, 28, 14, 24, 8, 4], 'open', 'block'),
  cbet: s('Combination Man', 'After the jab comes the right hand. Always.', [36, 28, 14, 10, 8, 4], 'jab', 'power'),
  donk: s('Fast Starter', 'Runs out of his corner swinging.', [24, 34, 18, 12, 6, 6], 'open', 'power'),
  thief: s('Hit and Hold', 'Lands one, then ties you up before you can answer.', [34, 14, 14, 10, 12, 16], 'landed', 'clinch'),
  defender: s('Pride Fighter', 'Hit him and he hits right back.', [28, 24, 22, 14, 10, 2], 'hurt', 'body'),
  aces: s('Big Right Hand', 'In love with his right, however often it misses.', [24, 34, 12, 16, 10, 4], 'slip', 'power'),
  suited: s('Body Snatcher', 'Digs to the ribs all night and waits for your legs to go.', [20, 12, 46, 12, 6, 4], 'body', 'body'),
  sets: s('Sniper', 'Patient behind his guard until you’re out of breath.', [28, 22, 10, 26, 12, 2], 'block', 'jab'),
  scared: s('Reluctant Fighter', 'Would rather hold than hit.', [26, 8, 10, 28, 8, 20], 'hurt', 'clinch'),
  checkraise: s('Rope-a-Dope', 'Leans back, lets you punch yourself out, then goes to work.', [18, 24, 16, 28, 12, 2], 'block', 'body'),
  bomber: s('Late Bomber', 'Quiet all round, then he steals it at the end.', [28, 24, 12, 20, 12, 4], 'late', 'power'),
  front: s('Front-Runner', 'Fearless while he’s winning. Shrinks when he’s hurt.', [30, 26, 18, 12, 10, 4], 'hurt', 'block')
};

const WHEN = {
  jab: 'After a jab', power: 'After a power punch', body: 'After a body shot', block: 'After blocking', slip: 'After slipping', clinch: 'After a clinch',
  hurt: 'When he’s just been hit hard', landed: 'After landing clean', open: 'At the start of a round', late: 'At the end of a round'
};
const DOES = { jab: 'he likes to jab', power: 'he loads up', body: 'he goes to the body', block: 'he covers up', slip: 'he slips', clinch: 'he grabs hold' };
export const habitText = ([when, does]) => `${WHEN[when]} ${DOES[does]}.`;

/** What each move is for, what it beats and what beats it. */
export const GUIDE = {
  jab: { why: 'Quick and cheap', beats: ['slip', 'body'], loses: ['power', 'block'] },
  power: { why: 'Hurts the most, tires you the most', beats: ['jab', 'body'], loses: ['slip'] },
  body: { why: 'Also drains his stamina', beats: ['block', 'clinch'], loses: ['jab', 'power'] },
  block: { why: 'Takes most of a power punch, and you catch your breath', beats: ['jab'], loses: ['body'] },
  slip: { why: 'He misses and you hit back hard', beats: ['power'], loses: ['jab'] },
  clinch: { why: 'A rest: smothers jabs and power punches', beats: [], loses: ['body'] }
};

/** What beats what, for the corner and the film room. */
export const ANSWER = { jab: 'Block it', power: 'Slip it and counter', body: 'Beat him to it with the jab', block: 'Go to the body', slip: 'Jab him', clinch: 'Go to the body' };
