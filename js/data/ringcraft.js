// How each of the sixty styles boxes when the fight is boxing instead of poker.
// `mix` is how often he likes each move, in the order of MOVES. `habit` is what gives him
// away: after the first thing he tends to do the second. How strong it is depends on his ring IQ.
// Some have a second plan: from a certain moment (PLAN_B) they like some moves more and others less.
export const MOVES = ['jab', 'power', 'body', 'block', 'slip', 'clinch'];
export const MOVE_NAMES = { jab: 'Jab', power: 'Power', body: 'Body', block: 'Block', slip: 'Slip', clinch: 'Clinch' };

const s = (name, desc, mix, when, does, from = null, shift = null) => ({ name, desc, mix, habit: [when, does], from, shift });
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
  front: s('Front-Runner', 'Fearless while he’s winning. Shrinks when he’s hurt.', [30, 26, 18, 12, 10, 4], 'hurt', 'block'),

  finisher: s('Finisher', 'Patient, until you’re hurt. Then he doesn’t stop.', [32, 16, 14, 18, 16, 4], 'block', 'jab', 'foeHurt', { power: 2.6, body: 1.8, block: 0.3, clinch: 0.1 }),
  oldfox: s('Old Fox', 'Knows every trick, and that his legs won’t last. Holds more as the night goes on.', [26, 14, 14, 20, 18, 8], 'jab', 'clinch', 'deep', { clinch: 2.4, block: 1.5, power: 0.6 }),
  engine: s('Marathon Man', 'The same pace in round twelve as in round one. He waits for you to wilt.', [38, 12, 24, 12, 10, 4], 'clinch', 'jab', 'foeTired', { power: 2.2, body: 1.6, block: 0.5 }),
  sprinter: s('Three-Round Man', 'Wants to be home early. Very dangerous at first, much less so later.', [20, 38, 20, 8, 10, 4], 'open', 'body', 'early', { power: 1.6, body: 1.3, block: 0.5 }),
  spoiler: s('Spoiler', 'Smothers, leans and grabs. Nobody ever looked good against him.', [24, 8, 16, 24, 8, 20], 'jab', 'clinch', 'ahead', { clinch: 1.6, block: 1.4 }),
  peekaboo: s('Peek-a-Boo', 'Gloves high, head moving, then a hook out of nowhere.', [18, 28, 18, 16, 18, 2], 'slip', 'body'),
  roller: s('Shoulder Roller', 'Rolls with the big ones and answers over the top.', [26, 20, 8, 14, 30, 2], 'landed', 'slip'),
  dancer: s('Dancer', 'On his toes, all angles, gone before you turn round.', [44, 10, 8, 8, 28, 2], 'jab', 'slip', 'deep', { slip: 0.6, block: 1.8, clinch: 2 }),
  wall: s('The Wall', 'You can hit him all night. He’s hardly there to be hurt.', [30, 12, 12, 36, 6, 4], 'power', 'block'),
  liver: s('Liver Hunter', 'One clean jab to lift your guard, then the hook to the liver.', [32, 10, 38, 10, 8, 2], 'jab', 'body'),
  mauler: s('Mauler', 'Head on your chest, all elbows and short hooks.', [14, 22, 38, 10, 4, 12], 'clinch', 'body'),
  lumber: s('Lumberjack', 'Chops at the body first and goes for the head once the tree leans.', [20, 18, 32, 16, 8, 6], 'body', 'power', 'foeTired', { power: 2.4, body: 0.7, block: 0.5 }),
  awkward: s('Awkward Customer', 'Wrong angles, odd rhythm. Nothing comes from where it should.', [22, 22, 18, 12, 20, 6], 'clinch', 'power'),
  gambler: s('High Roller', 'Boxes sensibly while it’s going well. Behind on the cards, he bets the house.', [30, 18, 14, 18, 16, 4], 'open', 'slip', 'behind', { power: 2.6, body: 1.3, block: 0.4, clinch: 0.2 }),
  banker: s('The Banker', 'Gets a lead and puts it in the safe.', [36, 14, 14, 16, 14, 6], 'landed', 'jab', 'ahead', { block: 1.8, clinch: 1.8, jab: 1.3, power: 0.3 }),
  student: s('The Student', 'Spends the first rounds taking notes. Then come the answers.', [30, 16, 14, 18, 18, 4], 'open', 'block', 'early', { block: 1.6, jab: 1.3, power: 0.5 }),
  barroom: s('Barroom Brawler', 'No plan and no jab, but plenty of bad intentions.', [10, 44, 26, 8, 4, 8], 'landed', 'power'),
  volume: s('Volume Puncher', 'Not one hard shot, just a hundred of them.', [46, 8, 30, 6, 8, 2], 'body', 'jab'),
  ambusher: s('Ambusher', 'Looks asleep for a minute, then jumps on you.', [20, 28, 14, 26, 8, 4], 'block', 'body', 'foeTired', { power: 1.8 }),
  matador: s('Matador', 'Lets you charge past and sticks you on the way through.', [34, 10, 6, 8, 38, 4], 'slip', 'slip', 'foeHurt', { power: 2, slip: 0.8 }),
  bully: s('The Bully', 'Pushes you around while it works. Hit back and he wants to hold.', [24, 34, 20, 8, 6, 8], 'power', 'body', 'hurt', { clinch: 3, block: 2.4, power: 0.3 }),
  survivor: s('Survivor', 'Down, never out. Knows how to get through a bad minute.', [30, 16, 16, 18, 10, 10], 'hurt', 'slip', 'hurt', { clinch: 2.2, slip: 1.6, block: 1.5, power: 0.5 }),
  metronome: s('Metronome', 'Tick, tock. The same rhythm all night, and very hard to upset.', [36, 18, 20, 14, 8, 4], 'power', 'jab'),
  trickster: s('Trickster', 'Half of what he shows you is a lie. The other half hurts.', [26, 22, 16, 10, 24, 2], 'slip', 'body'),
  outside: s('Long Range', 'Keeps you on the end of a long left hand and hates company up close.', [50, 14, 4, 10, 16, 6], 'landed', 'slip', 'foeHurt', { power: 1.8 }),
  bulldozer: s('Bulldozer', 'One gear, one direction, no brakes.', [22, 34, 32, 8, 2, 2], 'hurt', 'power'),
  loose: s('Loose Cannon', 'Nobody knows what he’ll do next, him least of all.', [20, 24, 20, 12, 18, 6], 'late', 'slip'),
  lion: s('Wounded Lion', 'At his most dangerous when he’s hurt.', [28, 20, 16, 20, 12, 4], 'late', 'body', 'hurt', { power: 3, body: 1.6, block: 0.3, clinch: 0.2 }),
  strongman: s('Strongman', 'Wins the clinches, shoves you about and clubs away.', [18, 30, 16, 14, 4, 18], 'clinch', 'power'),
  olympian: s('Golden Boy', 'A drawer full of amateur medals. Quick, neat and by the book.', [40, 20, 10, 14, 14, 2], 'open', 'power', 'deep', { power: 1.7, body: 1.6 })
};

/** When a second plan starts, and how the corner puts it. */
export const PLAN_B = {
  early: 'In the first rounds', deep: 'Late in the fight', ahead: 'Once he’s ahead on the cards', behind: 'When he’s behind on the cards',
  hurt: 'When he’s hurt', foeHurt: 'As soon as you’re hurt', foeTired: 'When you run out of breath'
};
const MORE = { jab: 'jabs more', power: 'swings for the knockout', body: 'digs to the body', block: 'covers up', slip: 'slips more', clinch: 'holds on' };
/** His second plan in words, or nothing if he has none. */
export const planText = ({ from, shift }) => (from ? `${PLAN_B[from]} he ${MORE[Object.keys(shift).reduce((a, b) => (shift[b] > shift[a] ? b : a))]}.` : '');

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
