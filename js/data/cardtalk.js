// What is said in a card fight. {card} is the punch, {stop} the defence, {n} the damage, {foe} his name.
// One line of text per line; ui/cards.js decides which list fits.
const l = s => s.trim().split('\n').map(x => x.trim());

export const TALK = {
  youLand: l(`
    {card} gets home: {n}
    Clean. {card} for {n}
    He walks right into {card}: {n}
    {card}, and his head turns with it: {n}
    That’s the one you wanted. {card}: {n}
    {n} for {card}, and the front row winces
    {card} lands flush on the target: {n}
    You feel {card} all the way up your arm: {n}
    He never really saw {card}: {n}
    {card}. Textbook: {n}
    {foe} takes {card} full on: {n}
    Nothing in the way of {card}: {n}`),
  heLand: l(`
    {card} gets through to you: {n}
    You see {card} late: {n}
    {card}, and your eyes water: {n}
    He finds the gap with {card}: {n}
    {card} lands clean on you: {n}
    You wear {card}: {n}
    That was {card}, and you’ll know it tomorrow: {n}
    {foe} catches you with {card}: {n}
    {card} rattles your teeth: {n}
    You were looking somewhere else. {card}: {n}
    {card}. The hall says “ooh”: {n}
    He steps in behind {card}: {n}`),
  youBig: l(`
    WHAT a shot! {card} for {n}
    {card} shakes him to his boots: {n}
    His legs do something strange. {card}: {n}
    {card}! They’ll show that one again: {n}
    Sweat flies three rows deep. {card}: {n}
    {foe} grabs at the air. {card}: {n}
    {card}, with everything you have: {n}
    The whole hall stands up for {card}: {n}
    You could hang a picture on {card}: {n}
    {card} moves him a yard sideways: {n}`),
  heBig: l(`
    The lights flicker. {card}: {n}
    {card} nearly takes your head off: {n}
    Your knees ask a question. {card}: {n}
    That one hurt. {card} for {n}
    {card}! Your corner can’t look: {n}
    Everything goes quiet for a moment. {card}: {n}
    {card} lifts you onto your toes: {n}
    You taste copper. {card}: {n}
    {foe} puts his whole camp into {card}: {n}
    The ropes catch you after {card}: {n}`),
  youFlush: l(`
    Right on the button! {card} for {n}
    {card} lands perfectly. You barely felt it: {n}
    You couldn’t throw {card} better if you tried: {n}
    Flush! {card} turns his lights down: {n}
    Sweet spot. {card}: {n}
    {card} finds the one place that matters: {n}
    You hear {card} before you feel it: {n}`),
  heFlush: l(`
    {card} catches you flush: {n}
    On the button. {card} for {n}
    {card} lands perfectly, and it’s on you: {n}
    You didn’t see {card} at all: {n}
    {card} finds the sweet spot. Yours: {n}
    The worst place for {card}: {n}
    For a second you forget what round it is. {card}: {n}`),
  youPart: l(`
    {stop} takes most of it. {n} gets through
    {card} against {stop}: only {n}
    He sees it coming and still feels {n}
    Half of {card} lands: {n}
    {stop} softens it: {n}
    You get a piece of him: {n}
    Not clean, but it counts: {n}
    {card} squeezes past {stop}: {n}
    Through a crack in {stop}: {n}
    {n}. He’s seen worse`),
  hePart: l(`
    {stop} takes the sting out of it: {n}
    {card} against your {stop}: only {n}
    You get most of it. {n} still lands
    A bit of {card} sneaks through: {n}
    It could have been worse: {n}
    {stop} does its job, nearly: {n}
    You ride {card}: {n}
    You feel {n} of it through {stop}
    Not clean. {n} all the same
    {n}, and you’re still in shape to answer`),
  youblock: l(`
    {card} hits nothing but leather
    {stop}: all of it stays outside
    A fine punch, wasted on {stop}
    His gloves eat {card} whole
    {foe} smiles behind {stop}
    You hit the guard. The guard wins
    {stop} was made for that one
    You sting your own knuckles on {stop}`),
  heblock: l(`
    {stop}. Nothing gets in
    {card} thuds into your gloves
    You catch all of it with {stop}
    Is that all? {stop} holds
    {foe} hits the wall you built
    {stop} was exactly right
    Your arms take it. That’s what they’re for
    {card} ends on {stop}. Good night`),
  youslip: l(`
    {card} finds air
    {stop}, and he isn’t there any more
    You swing at where he was
    He makes you miss with {stop}
    {card} goes past his ear
    {foe} lets it sail by
    A lovely {card}, at nobody
    The crowd laughs. {stop}`),
  heslip: l(`
    {card} goes past you
    {stop}. You feel only the wind
    He punches a hole in the air
    You weren’t there. {stop}
    {foe} nearly falls over his own miss
    {stop}, smooth as anything
    {card} hits the memory of you
    You make him look silly with {stop}`),
  youclinch: l(`
    He smothers {card} before it starts
    {stop}, and there’s no room to punch
    {foe} hangs on, and it works
    You can’t get your arm free of {stop}
    {stop}. The crowd whistles
    {card} dies in his arms
    The referee has to pull him off you`),
  heclinch: l(`
    You tie him up before {card} gets going
    {stop}. His punch has nowhere to go
    You hold. It isn’t pretty, it’s enough
    He wrestles with {stop} and gets nothing
    {card} ends in a hug
    You can hear him cursing in {stop}
    “Break!” says the referee. That’ll do nicely`),
  youCounter: l(`
    You make him miss and make him pay: {n}
    {stop}, and straight back at him: {n}
    He throws {card} and gets {n} in return
    That cost him: {n}
    You answer before he’s finished asking: {n}
    {foe} walks onto your counter: {n}
    {stop}. And here’s your change: {n}
    He’ll think twice about {card} now: {n}`),
  heCounter: l(`
    He makes you miss, and then: {n}
    {stop}, and straight back at you: {n}
    You throw {card} and get {n} for it
    That was a trap: {n}
    You overreach, and he’s waiting: {n}
    {foe} slips in the counter: {n}
    {card} leaves you wide open: {n}
    You pay for {card}: {n}`),
  youRest: l(`
    You take a breath and let him wonder
    Nothing from you. Your lungs say thanks
    You circle and fill your chest
    A quiet moment. You needed it
    You look busy and do nothing
    You let the clock work for you
    Deep breath. The next one will be better`),
  heRest: l(`
    He takes a breather
    {foe} lets this one go by
    Nothing comes. He’s blowing hard
    He circles with his mouth open
    You wait for a punch that never comes
    He needs a moment, and takes it
    {foe} dances, but his hands stay home`)
};

/** Your attack is up. */
export const ATTACK_NOW = l(`
  Your turn to throw
  He’s waiting. Give him something
  You step forward
  Now you
  The distance is right. Let it go
  He’s covering up. Where?
  Your hands are free
  You have the centre of the ring
  He blinks. Go
  Time to work
  You set your feet
  He gives you a yard. Take it`);
/** He is about to attack, and you see one thing clearly. */
export const READ_ONE = l(`
  You see it: {a}
  He gives it away. {a}
  No doubt about it: {a}
  His shoulder tells you: {a}
  You’ve seen this on film: {a}
  Written all over him: {a}
  His weight shifts. {a}
  You know that look: {a}`);
/** Or one of two. */
export const READ_TWO = l(`
  {a} or {b}?
  He loads up. {a} or {b}
  Something’s coming: {a} or {b}
  His hips turn. {a}? {b}?
  It’s {a} or {b}. Choose
  He could go {a} or {b}
  Watch his feet: {a} or {b}
  He hides it well. {a} or {b}
  {foe} steps in: {a} or {b}
  Either {a} or {b}. Quick`);
/** What your corner has to say about his cards after a round. */
export const COACH = {
  angle: l(`
    He keeps throwing the same way: {what}. Keep something in hand for it.
    Watch out for the {what}. That’s his bread and butter.
    Most of what he throws is {what}.`),
  hole: l(`
    He has little to stop the {what}. Go there.
    He’s open to the {what}. Make him pay.
    Try the {what}. He hasn’t got much against it.`),
  tired: l(`
    You’re throwing too many big ones. Mix in something cheap.
    Take a breather when he can’t hurt you. You’re running dry.
    Save the heavy cards for when they’ll land.`)
};
