// The cards of a card fight: what you can throw, and what you can do about it.
//
// Attacks:   name | angle | stamina | tier | effects | text
// Defences:  name | kind  | stamina | tier | what it covers | effects | text
//
// Damage is not written here. It follows from the stamina, the tier and what the effects are worth
// (powerOf, coverOf), so no card is simply better than another of its tier. Angles are s(traight),
// h(ook), u(ppercut) and b(ody); a defence's cover is four weights in that order. Negative stamina
// gives some back. A card is saved under its name in small letters, so a name never changes.
export const ANGLES = ['s', 'h', 'u', 'b'];
export const ANGLE_NAMES = { s: 'Straight', h: 'Hook', u: 'Uppercut', b: 'Body' };
export const TIERS = ['', 'Basic', 'Skilled', 'Elite'];

/** What each effect says on the card. */
export const EFFECTS = {
  drain: n => `Lands: he loses ${n} stamina`, pierce: n => `Ignores ${n} of his cover`, setup: n => `Your next attack +${n}`,
  daze: n => `Lands: his next cover −${n}`, flush: n => `${n}% chance of 1.5× damage`, finish: n => `+${n} if he’s under 40 health`, risk: n => `If stopped, you take ${n}`,
  counter: n => `Stops it all: he takes ${n}`, tire: n => `He loses ${n} stamina`
};
/** The same, on a card that's his. */
export const HIS_EFFECTS = {
  drain: n => `Lands: you lose ${n} stamina`, pierce: n => `Ignores ${n} of your cover`, setup: n => `His next attack +${n}`,
  daze: n => `Lands: your next cover −${n}`, flush: EFFECTS.flush, finish: n => `+${n} if you’re under 40 health`, risk: n => `If stopped, he takes ${n}`,
  counter: n => `Stops it all: you take ${n}`, tire: n => `You lose ${n} stamina`
};
const ATTACK_PRICE = { drain: 0.3, pierce: 0.6, setup: 0.6, daze: 0.6, flush: 0.09, finish: 0.35, risk: -0.4 };
const DEFENCE_PRICE = { counter: 0.7, tire: 0.6, setup: 1 };
const price = (fx, list) => Object.entries(fx).reduce((s, [k, n]) => s + n * list[k], 0);
const powerOf = (cost, tier, fx) => Math.max(3, Math.round(4.2 + cost * 0.72 + tier * 0.9 - price(fx, ATTACK_PRICE)));
const coverOf = (cost, tier, fx, shape) => { const all = 17 + cost * 1.15 + tier * 2.2 - price(fx, DEFENCE_PRICE), sum = shape.reduce((a, b) => a + b, 0); return shape.map(w => Math.round(all * w / sum)); };

const effects = s => Object.fromEntries((s.match(/[a-z]+\d+/g) || []).map(x => [x.match(/[a-z]+/)[0], Number(x.match(/\d+/)[0])]));
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const rows = s => s.trim().split('\n').map(l => l.split('|').map(x => x.trim()));

export const ATTACKS = rows(`
Jab|s|3|1||The first thing they teach you
Stiff Jab|s|5|1||Straight from the shoulder, no love in it
Range Finder|s|3|1|setup2|Not to hurt him. To measure him
Flicker Jab|s|4|1|flush15|From the hip, like a whip
Blinding Jab|s|4|1|daze2|Leave the glove in his face a moment
Straight Right|s|9|1||The second thing they teach you
Straight Left|s|8|1|flush15|For when he forgets you have two hands
One-Two|s|10|1||As old as boxing, and still works
Pawing Lead|s|2|1|setup1|Keeps him busy, keeps you fresh
Lunging Right|s|11|1|risk5|All or nothing, from too far away
Double Jab|s|6|1|setup2|He blocks the first and forgets the second
Step-In Jab|s|6|2||With your whole weight behind it
Up-Jab|s|5|2|pierce3|Through the middle, from below his eyes
Counter Jab|s|4|2|daze2|There before his gets there
Piston Jab|s|7|2|drain5|Again, and again, and again
Split-Guard Right|s|11|2|pierce4|Right between the gloves
Sneaky Right|s|10|2|flush25|He never saw the shoulder move
One-Two-One|s|12|2|setup3|Ends where it started, with the jab
Right-Hand Lead|s|9|2|risk4|Cheeky. No jab, no warning
Long Cross|s|13|2||From the back foot all the way to his chin
Triple Jab|s|8|2|daze4|He’s blinking by the third
Postman’s Jab|s|6|3|pierce4|Always delivers
Shotgun Jab|s|8|3|flush25|You can hear it in the cheap seats
Laser Right|s|12|3|pierce5|A straight line with a full stop
Check Right|s|10|3|daze4|Meets him on his way in
Needle|s|5|3|daze3|Same spot. Every single time
Goodnight Cross|s|16|3|finish8|For when he’s already half asleep
Champion’s One-Two|s|14|3|setup4|Ten thousand mornings in two punches
Lead Hook|h|7|1||Short, tight, off the front foot
Rear Hook|h|9|1||A wide road, but a heavy load
Hook Off the Jab|h|8|1|setup2|Same hand, two problems
Clubbing Right|h|10|1||Not pretty
Haymaker|h|15|1|risk7|It started last Tuesday
Looping Left|h|9|1|flush20|Comes from around the corner
Cuffing Hook|h|5|1||A slap with a reason
Overhand Right|h|12|1|flush20|Over the top and down the chimney
Swinging Lead|h|11|1|risk4|Close your eyes and hope
Ear Clip|h|6|1|daze2|His balance is never quite the same
Short Hook|h|6|1|pierce2|Hardly moves. Still hurts
Check Hook|h|8|2|daze3|Hit him and be somewhere else
Left Hook Upstairs|h|10|2||The one that made men famous
Double Hook|h|12|2|daze3|The second is for the hand that dropped
Temple Shot|h|9|2|flush30|A small target with a big switch
Shovel Hook Up|h|9|2|pierce3|Under the elbow and up
Leaping Hook|h|14|2|flush25|Both feet off the floor
Hook and Go|h|7|2|setup3|A calling card on the way out
Casting Punch|h|13|2|pierce4|Thrown like a fishing line, over the guard
Hook Behind the Glove|h|11|2|pierce5|Round the high guard and in
Rear Hook Follow-Up|h|10|2|finish6|When he’s going, help him along
Whip Hook|h|8|2|flush25|Loose arm, hard fist
Philly Hook|h|9|3|flush30|From a town that never apologises
Gazelle Hook|h|15|3|pierce4|Springs up out of nowhere
Blind-Side Hook|h|11|3|daze5|From where he isn’t looking
Lights-Out Hook|h|17|3|finish8|Somebody call his corner
Four-Hook Flurry|h|14|3|drain8|He runs out of arms before you do
Overhand Hammer|h|16|3|pierce5|Drives his own glove into his face
Rear Uppercut|u|10|1||Up through the middle
Lead Uppercut|u|8|1||Quick, short, from below
Lifting Left|u|7|1|setup2|Raises his chin for the next one
Scooping Right|u|9|1|flush20|Like digging a hole, upwards
Inside Upper|u|6|1|daze2|No room to swing, so don’t
Wild Upper|u|14|1|risk6|If it lands, he flies. If
Chin Check|u|5|1||Just to see if he’s awake
Shovel Punch|u|8|1|pierce2|Half hook, half uppercut, all trouble
Clinch Breaker|u|7|1|drain4|Remind him what holding costs
Double Upper|u|12|2||One to lift, one to leave
Bolo Punch|u|13|2|flush30|A windmill with bad intentions
Uppercut Off the Ropes|u|11|2|daze3|He thought you were in trouble
Phone-Booth Upper|u|8|2|pierce4|Six inches is plenty
Splitting Upper|u|12|2|pierce5|Opens the guard like a letter
Rising Lead|u|7|2|setup4|Head up, please
Counter Upper|u|9|2|flush25|He leans in. You were waiting
Upper-Hook|u|13|2|daze4|Straightens him up, then turns him round
Pop-Up Shot|u|6|2|daze3|There and gone
Elevator|u|15|3|flush30|Ground floor to lights out
Corkscrew Upper|u|12|3|pierce5|Turns over at the last moment
Skyhook|u|14|3|daze5|He’ll be looking at the rafters
Mercy Upper|u|13|3|finish9|The kind thing to do
Trap Uppercut|u|9|3|setup5|He ducks exactly where you want him
Matador’s Upper|u|10|3|flush35|He charges. You’re already below
Last Train|u|18|3|risk8|Nobody gets on after this one
Body Jab|b|4|1|drain4|Straight to the belt buckle
Right to the Ribs|b|8|1|drain6|Put it in the bank
Left to the Liver|b|9|1|drain5|A cold feeling, then a colder one
Belly Tap|b|2|1|drain3|Just enough to bring the hands down
Hook Downstairs|b|7|1||Under the elbow
Solar Plexus|b|10|1|drain8|The air goes out of the room
Digging Right|b|9|1||From the hip, into the hip
Kidney Neighbour|b|6|1|drain5|Just this side of legal
Low Road|b|5|1|setup2|He looks down. Now look up
Rib Tickler|b|6|1|drain8|Nobody is laughing
Charging Body Shot|b|11|1|risk5|Head down, both hands going
Liver Shot|b|11|2|drain9|Takes a second. Then takes everything
Body-Body|b|10|2|drain12|Same rib, twice
Rib Roaster|b|12|2||Low heat, long time
Down and Up|b|8|2|setup4|The first floor pays for the second
Heart Punch|b|9|2|daze4|Everything stops for a moment
Sinking Hook|b|10|2|pierce4|Finds the gap under his arm
Belt-Line Dig|b|7|2|drain10|He’ll remember it in the late rounds
Investment|b|5|2|drain9|Pays out later, with interest
Step-Round Body Shot|b|9|2|flush25|From the side he forgot to cover
Spear to the Gut|b|7|2|pierce3|Long, straight and rude
Breadbasket|b|13|2|drain10|Lunch is over
Mexican Liver Hook|b|13|3|drain12|Passed down from father to son
Rib Cracker|b|15|3|pierce5|You both heard that
Empty the Tank|b|9|3|drain16|He came with a plan and a full set of lungs
Slow Death|b|7|3|drain14|No hurry at all
Short Dig|b|8|3|pierce5|No swing, no warning, no breath
Body Snatcher|b|16|3|finish8|Takes the legs, leaves the rest
Fake High, Go Low|b|10|3|daze5|His hands went up. Bless him
`).map(([name, angle, cost, tier, fx, text]) => {
  const e = effects(fx), c = Number(cost), t = Number(tier);
  return { id: slug(name), side: 'atk', name, angle, cost: c, tier: t, fx: e, text, power: powerOf(c, t, e), kind: angle === 'b' ? 'body' : c <= 7 ? 'jab' : 'power' };
});

const KIND = { b: 'block', s: 'slip', c: 'clinch' };
export const KIND_NAMES = { block: 'Guard', slip: 'Movement', clinch: 'Holding' };
export const DEFENCES = rows(`
High Guard|b|0|1|5 5 2 1||Both gloves up, chin down
Low Guard|b|0|1|2 1 3 6||Elbows home
Tight Shell|b|2|1|4 4 3 2||Nothing gets in, nothing goes out
Catch the Jab|b|-1|1|8 2 1 1||Your palm, his problem
Glove on the Ear|b|0|1|1 8 1 1||The phone is ringing. Don’t answer
Elbow Drop|b|-1|1|1 1 2 8||Let him break his hand on it
Chin Tuck|b|-3|1|4 4 4 1||Bite down and take it on the forehead
Peek Between|b|1|1|6 3 3 1||You see him, he sees leather
Double Forearms|b|3|1|6 3 5 2||Close the shutters
Half Guard|b|-4|1|3 3 2 2||Good enough. You need the rest
Palm Down|b|0|1|1 1 8 1||Push it back where it came from
Cover the Ribs|b|2|1|1 4 1 7||One arm up, one arm down
Slip Left|s|3|1|8 2 2 1|counter3|An inch is a mile
Slip Right|s|3|1|7 1 4 1|counter3|Past the ear, thank you
Duck|s|4|1|3 9 0 1||His arm goes over, your head doesn’t
Lean Back|s|2|1|3 5 5 1||Let him fall short
Step Back|s|3|1|4 3 3 4||Out of range, out of trouble
Side Step|s|4|1|7 2 3 3|setup2|He punches where you were
Pull Away|s|1|1|3 3 7 0||Chin on a string
Circle Out|s|2|1|3 4 2 4||Away from the big hand
Shuffle Away|s|1|1|4 3 2 3||The feet do the defending
Bend the Knees|s|2|1|5 7 0 1|setup1|Down, and up again somewhere else
Hop Back|s|3|1|3 2 4 6||The belly follows last
Tie Him Up|c|-5|1|2 3 4 3||Hug it out
Grab an Arm|c|-4|1|1 6 3 1||He can’t throw what you’re holding
Lean on Him|c|-6|1|2 2 3 3|tire4|You’re heavy when you want to be
Hold and Breathe|c|-8|1|2 2 3 2||The referee will get there eventually
Smother|c|-3|1|1 4 5 3||Too close to hurt you
Push Off|c|-1|1|5 2 3 2|setup1|Make some room
Head on the Chest|c|-5|1|3 4 1 3||Listen to his heart going
Wrap the Waist|c|-4|1|1 2 2 7||Like an old friend
Lock the Elbows|c|-2|1|1 5 5 2||Try swinging now
Parry|b|1|2|9 2 1 1|counter4|A tap, and it goes past
Cross-Arm Guard|b|3|2|4 6 6 2||Old school, still open
Shoulder Block|b|1|2|7 5 1 1|setup2|Off the shoulder and into the crowd
Catch and Hold|b|-3|2|6 3 2 2||Keep his glove as a souvenir
Elbow Shield|b|1|2|1 3 3 8|tire4|That will need ice
Brick Wall|b|5|2|5 5 4 4||Come back with a hammer
Forearm Frame|b|2|2|3 3 9 1||No lift today
Reach and Smother|b|1|2|8 4 2 1|tire3|Stopped before it’s a punch
Glue Guard|b|0|2|3 8 2 2||Gloves stuck to your cheeks
Turtle|b|-5|2|3 3 3 2||Nobody home
Belly Armour|b|0|2|1 1 4 9||A thousand sit-ups say no
Block and Answer|b|3|2|4 7 1 2|counter5|Excuse me, I wasn’t finished
Traffic Cop|b|2|2|7 2 5 2|setup2|Stop. You go there
Long Guard|b|1|2|7 6 2 0||An arm’s length is the best defence
Roll Under|s|4|2|2 10 0 2|setup3|Under the swing and up the other side
Slip Inside|s|4|2|9 2 2 1|counter6|Inside his arm is a very good place
Pull Counter|s|5|2|8 3 6 0|counter6|Give him the chin, take it back
Pivot|s|3|2|5 6 2 4|setup2|He turns. You’re gone
Bob and Weave|s|5|2|7 8 1 2||A cork in rough water
Swaying Lean|s|2|2|4 4 8 0||All in the hips
Dance|s|4|2|5 5 4 4|tire4|Let him chase the music
Fade Back|s|3|2|5 4 7 1|counter4|There, there, and not there
Quick Exit|s|2|2|4 3 2 6||In the door, out of the window
Head Movement|s|3|2|7 6 3 0||A target that won’t sit still
Half Step|s|1|2|7 3 3 3||As little as possible, and enough
Drop Level|s|4|2|7 7 0 2|counter4|He hits the air above your hair
Turn Him|s|3|2|2 7 3 4|tire5|By the elbow, like at a dance
Hip Swivel|s|2|2|1 2 3 9||The ribs were just here
Lazy Hug|c|-7|2|2 3 3 2|tire4|Rest is a skill too
Bear Hug|c|-4|2|1 4 3 5|tire6|Friendly, but firm
Overhook|c|-3|2|2 8 2 2||His hook is yours now
Underhook|c|-3|2|1 2 8 4||Your arm under his, end of story
Forearm in the Neck|c|-2|2|5 5 3 1|tire5|The referee has seen worse
Walk Him Back|c|-2|2|4 3 3 5|tire6|All the way to the ropes
Dead Weight|c|-6|2|2 3 3 4|tire5|Carry me
Pin the Glove|c|-3|2|7 2 3 1||One hand less to worry about
Spin Out|c|-1|2|3 5 4 3|setup3|Now he has the ropes
Dirty Clinch|c|-2|2|2 4 4 3|counter5|Nobody saw that, right
Philly Shell|b|3|3|9 6 2 1|counter5|Shoulder up, smile on
Shoulder Roll|b|4|3|10 5 2 1|counter7|It slides off you like rain
Iron Forearms|b|4|3|3 6 8 2|tire6|He’s hurting himself on you
Fortress|b|7|3|6 6 5 5||They gave up and went home
Catch and Shoot|b|3|3|9 2 3 2|counter7|One motion. Two results
Cage Door|b|2|3|2 9 5 2||It only opens from the inside
Rib Cage|b|2|3|1 3 3 10|counter5|His fist, your elbow, bad luck
Patient Guard|b|-4|3|4 4 3 3||You have all night
Read and React|b|3|3|6 6 6 2|setup2|You’ve seen this film
Ghost Step|s|5|3|7 7 5 1|counter6|Where did he go
Matrix Lean|s|4|3|6 4 10 0|counter5|The crowd gasps. You don’t
Slip Both|s|6|3|10 6 2 1|counter8|Left, right, and there he stands
Limbo|s|4|3|5 11 0 1|counter6|How low can you go
Angle Out|s|4|3|6 6 3 5|setup5|He’s punching at a memory
Hummingbird|s|6|3|7 7 7 2|tire6|Everywhere and nowhere
Rope-a-Dope|s|1|3|4 5 3 4|tire9|Let the ropes do the work
Draw and Punish|s|5|3|5 5 5 4|counter9|You wanted him to do that
Matador Turn|s|4|3|3 9 4 4|setup4|Olé
Float|s|3|3|5 4 4 5||Like the man said
Snake Hips|s|3|3|1 3 5 9|counter6|Nothing there but air
Master Clinch|c|-6|3|3 4 4 4|tire7|He won’t get free before the bell
Steal a Breath|c|-10|3|2 3 3 2||Longer than it should be
Wrestler’s Lock|c|-3|3|2 6 6 4|tire8|Not in the rule book
Veteran’s Hug|c|-7|3|4 3 3 3||Twenty years of hiding in plain sight
Arm Drag|c|-1|3|6 5 3 2|setup5|Pull, turn, hello
Shoulder in the Chin|c|-2|3|4 4 5 2|counter6|By accident, of course
Drain the Clock|c|-8|3|3 3 2 4|tire5|Tick, tock
Body Lock|c|-4|3|1 3 4 9||He can’t find his own belt
Break and Bait|c|-1|3|4 6 2 4|counter7|Step back slowly. Wait for it
Stare Him Down|b|1|3|5 4 4 4|tire7|He pulls the punch himself
`).map(([name, kind, cost, tier, shape, fx, text]) => {
  const e = effects(fx), c = Number(cost), t = Number(tier), cover = coverOf(c, t, e, shape.split(' ').map(Number));
  return { id: slug(name), side: 'def', name, kind: KIND[kind], cost: c, tier: t, fx: e, text, cover: Object.fromEntries(ANGLES.map((a, i) => [a, cover[i]])), angle: ANGLES[cover.indexOf(Math.max(...cover))] };
});

/** When you'd rather not play a card: a breather, or just hands up. */
export const BREATHERS = {
  atk: { id: 'rest', side: 'atk', name: 'Catch your breath', angle: null, cost: -14, tier: 0, fx: {}, text: 'No punch this time', power: 0, kind: 'rest' },
  def: { id: 'rest', side: 'def', name: 'Just cover up', angle: null, cost: -7, tier: 0, fx: {}, text: 'Hands up and hope', cover: { s: 3, h: 3, u: 3, b: 3 }, kind: 'block' }
};

const byId = new Map([...ATTACKS, ...DEFENCES].map(x => [x.id, x]));
export const cardOf = (id, side) => (id === 'rest' ? BREATHERS[side] : byId.get(id));
