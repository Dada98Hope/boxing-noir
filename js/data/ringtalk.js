// Everything that gets said and written during a boxing fight. ui/boxing.js picks a line that
// suits the moment, and doesn't repeat one until the others have had their turn.
// {foe} is his name, {n} the damage you did, {p} the damage you took (always in that order), {r} the round.
// One line of text per line; blank ones don't count.
const lines = s => s.trim().split('\n').map(x => x.trim()).filter(Boolean);

/** What gives him away. Each must point to its own move and no other. They show in gold. */
export const TELLS = {
  jab: lines(`
    His left hand twitches
    He finds his range with the lead hand
    He flicks his left glove out and back
    His lead shoulder rolls forward
    He pumps his left without throwing it
    He edges in behind his lead foot
    He measures you with an open left glove
    His left elbow lifts, just a little
    He gets up on his toes, left hand out
    He’s pawing at the air with his left
    His left glove drifts out in front of him
    He pokes at your gloves with his left
    His front hand is itching
    He points his left at your nose
    His left fist opens and closes
    He slides his front foot half a step closer
    He taps your lead glove with his
    He holds his left out like a stick
    His left shoulder comes up to his cheek
    He blinks, and his left hand jumps
    He bounces in and out behind his left
    He turns side on, left hand leading
    His left glove is doing all the talking
    He wipes his left glove on his shorts
    He lifts his left hand level with your eyes
    He leans over his front knee, left hand high
    He shows you the back of his left glove
    He’s counting time with his left hand
    His left comes up from his waist, slowly
    He stretches out his left arm and sizes you up
    His lead hand draws small circles
    He’s looking at you down the length of his left arm
    His left wrist loosens up
    Two little steps in, left hand first
    He nudges the air with his front hand
    His left glove hovers in front of your face`),
  power: lines(`
    He loads up the right
    He plants his feet
    His right shoulder drops back
    He grits his teeth and winds up
    His back heel digs into the canvas
    His right glove slides down to his hip
    He twists at the waist like a spring
    He’s staring straight at your chin
    He cocks his right glove by his ear
    All his weight goes onto the back foot
    He swings his right arm loose behind him
    His right hand balls up tight
    He takes half a step back to get a run at it
    His knuckles turn over on the right hand
    You can see him counting down to something big
    His right elbow flares out wide
    He draws his right hand back like a bowstring
    He sucks in air and holds it
    He’s forgotten his left hand. The right is all he wants
    His hips turn away from you, coiled up
    His jaw sets hard
    He glances at his own right hand
    He stamps his front foot down
    His right hand drops out of sight
    His neck tightens up
    He wants to end it with one punch
    He’s winding up from somewhere near the floor
    There’s murder in his eyes
    He pulls his right shoulder back behind his ear
    His right boot scrapes backwards
    The muscles jump in his right arm
    He opens up his chest for a haymaker
    He’s putting his whole back into the next one
    His right glove is shaking, he’s squeezing it so hard
    He leans back on his right leg like a pitcher
    His nostrils flare and his right arm goes back`),
  body: lines(`
    He bends his knees
    He looks at your ribs
    His eyes drop to your belt
    He gets low and tucks his elbows in
    He’s crouching, gloves at waist height
    He’s eyeing the gap under your elbow
    He dips and steps to the side
    His head comes down to your chest
    He’s measuring your midsection
    He sinks into his hips, looking low
    He ducks his head under your eye line
    He’s staring at your trunks
    His gloves drop to the height of your ribs
    He bends in the middle
    He looks at your stomach and licks his lips
    He’s shrinking in front of you
    His knees fold and his gloves go down
    He tilts to one side, eyes on your hip
    He’s peeking under your elbows
    He lowers his level
    His chin is down by your chest
    He’s after your wind, you can tell
    He counts your ribs with his eyes
    He crouches like a man under a low door
    He gets his head down by your shoulder
    He looks low, looks up, looks low again
    He’s circling toward your liver
    He stoops as if he dropped something
    His back rounds and he creeps in low
    His forehead is level with your collarbone
    He’s aiming somewhere above your belt
    His left hook hangs down by his thigh
    He squats an inch, then another inch
    He’s hunting for the soft spot under your heart
    He dips at the knees, gloves at your waistline
    His eyes slide down your side`),
  block: lines(`
    His gloves come up
    He tucks his chin in
    He pulls his elbows tight to his ribs
    He peers out between two gloves
    He goes back into his shell
    His forearms close like a door
    He plants himself behind a high guard
    He hunches his shoulders up to his ears
    There’s nothing to see but gloves
    He braces himself for something
    Both gloves go up to his temples
    All you can see is the top of his head
    He shuts up shop
    His elbows meet in front of his belly
    He pulls the gloves in and waits for rain
    He squeezes his arms against his body
    He’s built a wall and he’s standing behind it
    His shoulders come up and his head goes down
    His gloves are glued to his cheeks
    He ducks in behind his forearms
    He sets his feet square and covers up
    He looks like a man in a hailstorm
    He closes the gap between his gloves
    His gloves go up like shutters
    He’s curling up like a hedgehog
    He crosses his arms in front of his face
    He’s hiding behind his own fists
    He tightens up from head to belt
    He presses his gloves to his forehead
    He digs in behind his guard
    He’s not going to throw. He’s going to hide
    He pulls the drawbridge up
    He squints at you through a crack in his guard
    Everything he owns is behind those gloves
    He stiffens up behind his arms
    His guard snaps shut`),
  slip: lines(`
    He sways at the waist
    He leans back, waiting
    His head moves from side to side
    He drops his hands and dares you
    His weight rocks from heel to heel
    He rolls his shoulders, loose as you like
    He sticks his chin out and grins
    He’s bobbing, just out of reach
    He’s light on his feet, watching your hands
    He offers you his chin, a bit too kindly
    His hands hang low and his eyes are wide open
    He’s swaying like a snake
    He’s begging you to throw one
    His hips are loose and his hands are down
    He tips his head to the left, then the right
    He taps his own chin and smiles
    He’s dancing on the balls of his feet
    He leaves the door open a little too wide
    His knees go soft and springy
    He’s rocking back out of range
    He keeps his head off the centre line
    He wiggles his shoulders at you
    He puts his hands behind his back for a second
    He’s watching your right hand like a cat
    He pulls his head back an inch at a time
    His head draws little circles
    He’s weaving under a rope that isn’t there
    He nods at your gloves: go on, then
    He pretends to look away
    His upper body floats like a cork
    He dips one shoulder, then the other, nice and slow
    He leans on air and grins at you
    He’s gone quiet and very loose
    He’s all elastic, waiting for you to miss
    He lets his guard fall on purpose
    He twitches his head at every move you make`),
  clinch: lines(`
    He steps in close
    His arms open up
    He walks forward with his gloves apart
    He wants to lean on you
    He reaches for your arms
    He’s falling in, chest first
    He’s looking for something to hold on to
    His gloves come up empty and wide
    He wants a hug, not a fight
    He leans toward you, elbows wide
    He stumbles in with his arms out
    He’s trying to get inside your arms
    He’s reaching round your back
    His gloves go out like he’s catching a barrel
    He tries to rest his head on your shoulder
    He comes in chest to chest
    He hooks one glove behind your elbow
    He’s looking for a place to rest
    His arms stretch out, palms toward you
    He’s ready to grab the first thing that moves
    He walks in like he’s greeting an old friend
    He shuffles in tight, arms loose and long
    He paws at your elbows
    He’s about to hang on you like a wet coat
    He slides his arms over yours
    He crowds you, hands open
    He wants to smother you
    He lunges in with nothing behind it but his arms
    He falls toward you with both arms open
    He’s too close to punch, and he likes it there
    He tries to pin your arms to your sides
    He ties himself round you like a scarf
    His gloves reach past you, not at you
    He’s glancing at the referee, arms already out
    He wants to waltz
    He drapes an arm over your neck`)
};

/** What the corner shouts when it sees one of those. Always the answer to that move. */
export const SHOUTS = {
  jab: lines(`
    Looks like a jab. Block it!
    Jab coming! Gloves up!
    There’s the jab. Catch it on the glove!
    He’s going to jab. Block and answer!
    Left hand! Block!
    Jab! Hands high!`),
  power: lines(`
    Looks like a power punch. Slip it and counter!
    Big one coming! Slip!
    He’s swinging for the fences. Slip it!
    Here comes the right. Make him miss!
    Slip that and he’s yours!
    Don’t stand there! Slip!`),
  body: lines(`
    Looks like a body shot. Beat him to it with the jab!
    He’s going low. Jab him!
    Body shot! Jab first!
    He’s open up top. Jab!
    Stick the jab in his face as he dips!
    Watch your ribs! Jab him off!`),
  block: lines(`
    Looks like a block. Go to the body!
    He’s covering up. Dig to the ribs!
    Go under the gloves! Body!
    Hands are high, so go low!
    Knock on the door downstairs! Body!
    He’s all gloves. Hit the body!`),
  slip: lines(`
    Looks like a slip. Jab him!
    He wants the big one. Just jab!
    Don’t swing, jab!
    He’s baiting you. Quick jab!
    Short and straight! Jab!
    He’s waiting to counter. Jab him!`),
  clinch: lines(`
    Looks like a clinch. Go to the body!
    He wants to hold. Dig to the ribs!
    Don’t let him rest! Body!
    Body, before he ties you up!
    Hit the ribs as he comes in!`)
};

/** When he shows you nothing. None of these may look like a tell. */
export const QUIET = {
  any: lines(`
    What’s he going to do?
    {foe} gives nothing away
    You circle. He circles
    Eyes locked, nobody blinks
    He’s impossible to read right now
    Two gloves, two eyes, no clues
    You watch him. He watches you
    The canvas creaks under your boots
    He wipes his nose and keeps his face blank
    You both wait for the other to go first
    Your corner is shouting, and so is his
    A bead of sweat runs down his cheek
    You can hear him breathe
    Neither of you wants to guess first
    He nods at you. You nod back
    The ring feels very small
    A flash goes off at ringside
    Somebody drops a glass. Nobody looks
    He taps his gloves together
    You trade places in the middle of the ring
    He mutters something you can’t hear
    There’s a lull. It won’t last
    The lights are hot. He’s just a shape and two gloves
    He’s thinking. You can see that much
    No clues. Trust your gut`),
  open: lines(`
    The bell! You meet in the middle
    Fresh round. Who goes first?
    Off the stool and straight at it
    You touch gloves and step back
    Out you come. He’s already waiting
    The stools are out, the round is on
    {foe} walks out, rolling his neck
    Back to the centre of the ring`),
  close: lines(`
    Ten seconds left in the round!
    The clapper sounds. One more exchange
    Last chance to steal this round
    The timekeeper reaches for the bell
    The round is nearly over. Finish it well
    A few seconds left. Make them count`),
  foeTired: lines(`
    {foe}’s mouth hangs open
    He’s breathing like an old bus
    His arms look heavy
    He’s flat-footed now
    He’s wiping his gloves on his trunks, buying time
    He takes a deep breath, and then another
    His legs are asking questions
    He’s blowing hard`),
  foeHurt: lines(`
    {foe}’s legs aren’t quite his own
    His eye is swelling shut
    He’s blinking, trying to clear his head
    He looks to his corner for help
    There’s blood on his lip
    He’s holding himself up by pride
    He’s still here, but only just
    He shakes his head. That hurt`),
  meTired: lines(`
    Your arms feel like wet sand
    Your lungs are burning
    You can’t get enough air
    Your gloves weigh twice what they did
    Your legs won’t dance any more
    Every breath tastes of leather`),
  meHurt: lines(`
    The lights are swimming
    There are two of him. Pick one
    Your ears are ringing
    Your knees don’t feel right
    You taste blood
    The crowd sounds far away
    You’re not sure what round it is`)
};

/** What the corner has to say when there's nothing to read. */
export const CORNER = {
  start: lines(`
    The number on each move is stamina`),
  any: lines(`
    Hands up, eyes open!
    Don’t admire your work!
    Keep him guessing!
    Watch his shoulders!
    Relax your shoulders. Breathe!
    Don’t do the same thing twice!
    Move your feet!
    Stay in the middle!
    Chin down!
    Nice and loose!
    Think first, then punch!
    Look at him, not at us!`),
  up: lines(`
    You’re winning this round!
    This one’s yours. Keep it tidy!
    You’re ahead. No need to rush!
    That’s our round if you stay smart!
    Lovely. More of that!
    You’re in charge. Stay in charge!
    He’s chasing you now. Let him!`),
  down: lines(`
    You’re losing this round!
    We need something here!
    He’s nicking it. Answer him!
    Come on, you’re behind!
    Don’t let him have this one!
    Wake up! He’s taking the round!
    We need a good one before the bell!`),
  meTired: lines(`
    Get your breath back! Block or hold!
    Slow it down!
    No big swings. You’re empty!
    Hold him! Take a rest!
    Breathe through your nose!`),
  meHurt: lines(`
    Hold on! Tie him up!
    Gloves up! Get through this!
    Don’t trade with him now!
    Survive! Just survive!
    Stay away from the big ones!`),
  foeTired: lines(`
    He’s blowing! Make him work!
    He’s got nothing left. Push him!
    His tank is empty. Go on!
    He can’t hurt you like that. Press him!`),
  foeHurt: lines(`
    He’s hurt! Go and get him!
    He’s ready to go!
    One more and he’s gone!
    Don’t let him off the hook!
    Finish it! But don’t get careless!`)
};

/**
 * What just happened. The first word is who came out of it better: you or he.
 * `Clean`, `Flush` and `Partly` say how a punch came through; the rest are special cases.
 */
export const CALL = {
  youJab: lines(`
    Your jab lands: {n}
    Stiff jab, right in his face: {n}
    You snap his head back with the jab: {n}
    Jab! He didn’t see it: {n}
    You sting him with the left: {n}
    Straight down the middle: {n}
    Your jab beats him to it: {n}
    Quick left, clean as a whistle: {n}
    You touch him up with the left: {n}
    Pop! Right on the nose: {n}
    Your left finds a home: {n}
    He blinks, and your jab is there: {n}
    You split his gloves with the jab: {n}
    In and out before he can answer: {n}
    A jab that makes his eyes water: {n}
    You keep him honest with the left: {n}`),
  youPower: lines(`
    Your power punch lands: {n}
    You bury the right hand: {n}
    A big right gets through: {n}
    That one shook him: {n}
    You put everything into it: {n}
    Heavy leather, and he felt it: {n}
    Your right hand crashes home: {n}
    You catch him with the big one: {n}
    You throw it from the floor and it lands: {n}
    His legs dip as your right lands: {n}
    You let the big one go. Contact: {n}
    You hit him so hard the front row winces: {n}
    Sweat flies off his head: {n}
    Your right hand goes through his guard like a train: {n}
    He takes it on the jaw and takes a step back: {n}
    All of your weight behind that one: {n}`),
  youBody: lines(`
    Your body shot lands: {n}
    You dig one into his ribs: {n}
    Under the elbow, into the side: {n}
    He folds a little. Good body shot: {n}
    You sink one below the heart: {n}
    A thud to the ribs: {n}
    You go downstairs and it lands: {n}
    Right in the breadbasket: {n}
    You hook him to the liver: {n}
    His elbows came down too late: {n}
    You make him breathe out: {n}
    A good, nasty dig to the side: {n}
    You bend him in the middle: {n}
    He’ll feel that one in round ten: {n}
    You go under and in: {n}
    Your glove disappears into his ribs: {n}`),
  youFlush: lines(`
    Right on the button: {n}!
    Flush on the chin: {n}!
    Oh, what a shot: {n}!
    You catch him perfectly: {n}!
    That lifted him off his heels: {n}!
    Picture-book punch: {n}!
    His head spins round: {n}!
    You hit him with everything but the ring post: {n}!
    His gumshield nearly came out: {n}!
    The best punch you’ve thrown all night: {n}!
    You felt that one all the way to your shoulder: {n}!
    His eyes go somewhere else for a moment: {n}!
    That echoed round the hall: {n}!
    Perfect timing, perfect place: {n}!`),
  youCounter: lines(`
    He misses, you counter: {n}
    You slip it and make him pay: {n}
    He swings at air, you don’t: {n}
    Under his punch and back up top: {n}
    He walks right onto it: {n}
    You read that like a book: {n}
    He overreaches, and you’re waiting: {n}
    Now you see it, now you don’t. Bang: {n}
    You let him fall in, then you hit him: {n}
    He punches a hole in the air. You punch him: {n}
    An inch to the left, and bang: {n}
    He never saw where you went: {n}
    You roll under it and come up swinging: {n}
    You make him look silly: {n}
    Miss, and pay for it: {n}
    His own weight does half the work: {n}`),
  youBlockJab: lines(`
    You catch his jab and answer: {n} for {p}
    Off the glove, and one back: {n} for {p}
    You block the jab and touch him up: {n} for {p}
    His jab hits leather, yours hits him: {n} for {p}
    You pick off the jab and pop him one: {n} for {p}
    Catch, and fire back: {n} for {p}
    His jab dies on your glove. Yours doesn’t: {n} for {p}
    You bat it away and touch his chin: {n} for {p}
    Glove, then chin: {n} for {p}`),
  youSlipBody: lines(`
    You ride the body shot and hit back: {n} for {p}
    You turn with it and answer: {n} for {p}
    You half slip it and clip him: {n} for {p}
    You roll your hips and tag him: {n} for {p}
    It catches you half turned, and you clip his ear: {n} for {p}
    You give a little ground and hit back: {n} for {p}
    You take a bit on the ribs and pay him back: {n} for {p}`),
  youBlocked: lines(`
    He blocks most of it: {n}
    It thuds into his guard: {n}
    Mostly gloves: {n}
    You hit his elbows more than him: {n}
    He takes it on the arms: {n}
    His guard eats most of that: {n}
    You move his gloves, not much else: {n}
    Loud, but mostly leather: {n}
    He had his hands up. A little gets through: {n}
    You’re knocking, but he’s not opening: {n}`),
  youHeld: lines(`
    He smothers it: {n}
    He’s too close for it to count: {n}
    You cuff him in the clinch: {n}
    No room to punch. A bit gets in: {n}
    He falls on your punch: {n}
    You get a short one in before he grabs you: {n}
    He hangs on, and you tap his side: {n}
    He wraps you up before it gets going: {n}`),
  youGrazed: lines(`
    He half slips it: {n}
    You graze his ribs: {n}
    It skims off his side: {n}
    He turns, and it slides off his hip: {n}
    Close. You get a piece of him: {n}
    He’s halfway out of there when it lands: {n}
    A glancing blow: {n}`),
  heJab: lines(`
    {foe}’s jab lands: {p}
    He sticks one in your face: {p}
    A stinging left from {foe}: {p}
    You walk onto his jab: {p}
    He tags you with the left: {p}
    His jab was quicker: {p}
    He pops your head back: {p}
    {foe} flicks one onto your nose: {p}
    You see the glove, then the ceiling lights: {p}
    His left is in and out before you move: {p}
    He pokes one through your guard: {p}
    That left hand again: {p}
    Your eyes water. Jab from {foe}: {p}
    He keeps you at the end of his left: {p}
    A straight left stops you in your tracks: {p}
    He makes you eat a jab: {p}`),
  hePower: lines(`
    {foe}’s power punch lands: {p}
    He catches you with the right: {p}
    A heavy right gets through: {p}
    That one rattled your teeth: {p}
    He lands the big one: {p}
    You feel that in your knees: {p}
    He clubs you with the right: {p}
    {foe} puts his whole body into it: {p}
    You hear that one before you feel it: {p}
    A right hand from {foe} moves you sideways: {p}
    Your mouth tastes like pennies: {p}
    He throws the big one, and you’re in the way: {p}
    It lands high on your head, and it hurts: {p}
    That one shook the rust off you: {p}
    He hits like a man with bills to pay: {p}
    Your head snaps to the side: {p}`),
  heBody: lines(`
    {foe}’s body shot lands: {p}
    He digs into your ribs: {p}
    He finds the gap under your elbow: {p}
    A hook to the side takes your wind: {p}
    That one lands under the heart: {p}
    He’s working downstairs: {p}
    Ooof. Right in the ribs: {p}
    {foe} goes to your ribs: {p}
    The air leaves you all at once: {p}
    He bangs one in under your heart: {p}
    You bend, and you didn’t mean to: {p}
    A short hook lands on your side: {p}
    He rips one into your belly: {p}
    Your ribs won’t thank you tomorrow: {p}
    He sneaks one in above the belt: {p}
    {foe} is chopping at the tree: {p}`),
  heFlush: lines(`
    {foe} catches you flush: {p}!
    Right on your chin: {p}!
    You never saw it: {p}!
    The whole room tilts: {p}!
    That one had your name on it: {p}!
    A thunderbolt from {foe}: {p}!
    Bells, but not the one at ringside: {p}!
    You forget what day it is: {p}!
    {foe} lands the punch of his life: {p}!
    Your knees have a talk with each other: {p}!
    Everything goes white for a second: {p}!
    Clean as they come, right on your jaw: {p}!
    Your corner looks away: {p}!
    That one came with its own weather: {p}!`),
  heCounter: lines(`
    You miss, and he counters: {p}
    You swing at a ghost. He doesn’t: {p}
    He slips it and makes you pay: {p}
    You walk right onto it: {p}
    He was waiting for that: {p}
    You overreach, and he’s there: {p}
    He makes you miss, then makes you sorry: {p}
    He leans back, and your punch falls short. His doesn’t: {p}
    He saw that coming last week: {p}
    You hit the air, he hits you: {p}
    You gave him your chin, and he took it: {p}
    He moves an inch and lands a mile: {p}
    He dips, and you’re wide open: {p}
    {foe} lets you miss, then says hello: {p}
    You fell for it: {p}`),
  heBlockJab: lines(`
    He catches your jab and answers: {n} for {p}
    Your jab hits gloves, his doesn’t: {n} for {p}
    He blocks it and sends one back: {n} for {p}
    He picks off your jab and pops you one: {n} for {p}
    Your jab dies on his glove: {n} for {p}
    He swats your left away and answers: {n} for {p}
    {foe} catches it, then throws his own: {n} for {p}
    Glove, then your nose: {n} for {p}`),
  heSlipBody: lines(`
    He rides your body shot and hits back: {n} for {p}
    He turns with it and clips you: {n} for {p}
    He half slips it and answers: {n} for {p}
    {foe} rolls with it and tags you: {n} for {p}
    He takes a little to the ribs and clips your chin: {n} for {p}
    You reach his side, he reaches your head: {n} for {p}
    He gives ground and hits you on the way: {n} for {p}`),
  heBlocked: lines(`
    You block most of it: {p}
    It thuds into your gloves: {p}
    You take it on the arms: {p}
    Good guard. Only a bit gets in: {p}
    Your elbows do their job: {p}
    Your arms sting, but your chin doesn’t: {p}
    He hits the gloves, and you barely move: {p}
    You shut the door in time: {p}
    {foe} bangs away at your guard: {p}
    Most of that stays outside: {p}`),
  heHeld: lines(`
    You smother it: {p}
    You’re too close for him to swing: {p}
    He cuffs you in the clinch: {p}
    You tie up his arms. A bit gets in: {p}
    You grab him before it gets going: {p}
    He thumps your back while you hold: {p}
    You fall in on his punch: {p}
    {foe} gets half a punch out, no more: {p}`),
  heGrazed: lines(`
    You half slip it: {p}
    It grazes your ribs: {p}
    You turn away and it skims off: {p}
    You turn your hips, and it slides by: {p}
    He gets a piece of you: {p}
    A glancing one from {foe}: {p}
    You’re nearly out of there when it lands: {p}`),
  tradeWon: lines(`
    You trade: {n} for {p}
    You both land, yours is better: {n} for {p}
    Toe to toe, and you win it: {n} for {p}
    He gets one in, you get a better one: {n} for {p}
    Leather both ways: {n} for {p}
    You take one to give one: {n} for {p}
    A proper exchange, and it’s yours: {n} for {p}
    He lands, but you land harder: {n} for {p}
    You’d take that deal all night: {n} for {p}
    Two punches, one winner, and it’s you: {n} for {p}
    You eat one and give him a bigger plate: {n} for {p}
    Both heads snap, his a bit further: {n} for {p}
    You meet in the middle, and he regrets it: {n} for {p}
    You get there first, he gets there late: {n} for {p}`),
  tradeLost: lines(`
    You trade: {n} for {p}
    You both land, his is better: {n} for {p}
    Toe to toe, and he wins it: {n} for {p}
    You get one in, he gets a better one: {n} for {p}
    You come off worse: {n} for {p}
    He takes yours and gives more back: {n} for {p}
    That was a bad deal: {n} for {p}
    You land, but he lands harder: {n} for {p}
    You meet in the middle, and you regret it: {n} for {p}
    Two punches, one winner, and it’s him: {n} for {p}
    Both heads snap, yours a bit further: {n} for {p}
    {foe} would take that deal all night: {n} for {p}
    You paid too much for that one: {n} for {p}
    You touch him, he thumps you: {n} for {p}`),
  tradeEven: lines(`
    You trade, {n} each
    Dead even: {n} each
    Same punch, same pain: {n} each
    Nothing between you: {n} each
    You hit him, he hits you: {n} each
    Tit for tat: {n} each
    Two punches land as one: {n} each
    Neither of you will blink: {n} each
    Call that one a draw: {n} each`),
  youWhiff: lines(`
    You hit nothing but air
    Your punch sails past
    Swing and a miss
    Nobody home where you punched
    You fan the front row
    He’s not there any more
    You swat a fly nobody else can see
    That one goes over the top rope`),
  heWhiff: lines(`
    He hits nothing but air
    His punch sails past you
    He swings and misses
    You feel the wind of it, nothing more
    He punches a hole in the smoke
    {foe} hits the spot where you used to be
    His glove goes past your ear
    All that work, and he hits nothing`),
  hold: lines(`
    The referee breaks you up
    You lean on each other. The referee steps in
    A hug nobody enjoys
    “Break!” says the referee
    You both take a breather
    Arms everywhere, no punches
    The crowd whistles. The referee pulls you apart
    You’re tangled up like old coats
    A slow dance in the middle of the ring
    The referee has to pull you apart
    Heads together, arms locked
    You can hear him breathing in your ear
    Somebody in the crowd starts humming a waltz
    The referee squeezes in between you`),
  wait: lines(`
    You circle each other
    Nobody throws
    You both wait for the other
    Two men, no punches
    Plenty of thinking, no hitting
    A feint, a shuffle, nothing
    You look at each other over your gloves
    The crowd wants more than this
    Caution all round
    You both expected something there
    You give him a look. He gives it back
    Feet shuffle, gloves twitch, nothing comes
    You’re both waiting for the other man’s mistake
    A staring contest breaks out
    The clock works harder than either of you
    You step left, he steps left
    Everyone in the hall leans in, for nothing
    Neither of you likes the look of it`)
};

/** Why it went that way, whichever of the two did what. Moves in alphabetical order. */
export const WHY = {
  'power slip': ['A slip beats a power punch', 'Big swings miss a man who slips', 'That’s what slipping is for'],
  'jab slip': ['A jab catches a man who slips', 'You can’t slip a quick jab', 'A jab is too quick to slip'],
  'block body': ['A body shot goes under a block', 'High gloves leave the ribs open', 'A block doesn’t cover the body'],
  'body clinch': ['A body shot beats a clinch', 'Holding leaves the ribs open', 'You can still hit the body in a clinch'],
  'block power': ['A block takes most of a power punch', 'Good guard against a big swing', 'All that effort, mostly into gloves'],
  'block jab': ['A block stops a jab', 'A jab won’t get through a guard', 'Jabs bounce off a good guard'],
  'body jab': ['A jab gets there before a body shot', 'Going low leaves the face open to a jab', 'The jab is quicker than the body shot'],
  'body slip': ['A slip takes the edge off a body shot', 'You can only half slip a body shot'],
  'jab power': ['A power punch outdoes a jab', 'The bigger punch wins that trade'],
  'body power': ['A power punch outdoes a body shot', 'Up top hurts more than downstairs'],
  'clinch jab': ['A clinch smothers a jab', 'No room for a jab in there'],
  'clinch power': ['A clinch smothers a power punch', 'You can’t swing with a man on your chest']
};

/** Colour from ringside, for the line under what happened. */
export const RINGSIDE = {
  feint: lines(`
    That was a feint
    He sold you a feint
    He showed you one thing and did another
    A feint! Don’t buy everything he sells
    That was only for show`),
  big: lines(`
    The front row winces
    “Ooooh!” goes the crowd
    You could hear that in the car park
    The whole hall felt that one
    Sweat flies into the third row
    The crowd jumps to its feet
    His own mother heard that
    Someone spills a beer
    Ringside goes quiet for a second
    The photographers got that one`),
  goodYou: lines(`
    Your corner bangs on the canvas
    They’re chanting your name up there
    The crowd likes that
    He didn’t like that
    He pretends it didn’t hurt
    He gives you a new kind of look
    That’ll score
    The judges are writing
    You feel ten feet tall`),
  goodHim: lines(`
    His corner bangs on the canvas
    His fans have found their voice
    He looks pleased with himself
    You pretend it didn’t hurt
    Shake it off
    The judges are writing
    Your trainer covers his eyes
    You’ll feel that one tomorrow
    He’s growing in confidence`),
  dull: lines(`
    Somebody boos
    A slow handclap starts at the back
    “Hit him!” somebody shouts. Good idea
    The referee tells you both to get on with it
    A man at ringside checks his watch
    A baby cries somewhere
    The man with the round card yawns`),
  windHim: ['That took his breath away', 'He’s gasping after that one', 'You can see the air leave him', 'That’s money in the bank for later', 'His legs will remember that'],
  windYou: ['That took your breath away', 'You’re gasping after that one', 'All the air goes out of you', 'That will cost you later', 'Your legs go heavy'],
  yoursFlush: ['Yours was right on the button', 'Yours was the peach', 'What a punch that was'],
  hisFlush: ['His was right on the button', 'His was the peach', 'He timed that one perfectly']
};

/** While the referee counts. Nobody knows yet how it ends. */
export const COUNT = {
  you: ['You’re down', 'Clear your head', 'Find your feet', 'Look at your corner', 'Get up. Get up!', 'One knee first', 'The ropes. Grab the ropes', 'Come on!', 'Up! Now!', 'Is it too late?'],
  him: ['{foe} is down', 'He’s flat on his back', 'He rolls over', 'He looks for his corner', 'He’s on one knee', 'He reaches for the ropes', 'The crowd counts along', 'He’s trying', 'His legs won’t listen', 'Is that it?'],
  youUp: ['You’re up', 'You beat the count', 'Back on your feet', 'You wave the referee away: fight on'],
  himUp: ['He’s up', 'He beats the count', 'He’s back on his feet', 'He nods to the referee: fight on']
};

/** Under the round number, as the bell is about to go. */
export const ROUND_CARD = {
  any: lines(`
    Seconds out
    The crowd settles down
    Gumshields in
    The stools come out of the ring
    A last sip of water
    The hall lights go down again
    Your trainer slaps your back
    The bell keeper is ready
    You knock your gloves together
    One round at a time`),
  first: ['Touch gloves and come out fighting', 'Here we go', 'All those weeks of training, for this', 'The first bell of the night', 'No more talking'],
  last: ['The last round. Touch gloves', 'Three more minutes. Leave nothing in the tank', 'This is what the roadwork was for', 'Everything you’ve got left', 'The last one. The crowd is standing'],
  close: ['It’s too close to call', 'There’s nothing between you on the cards', 'Anybody’s fight'],
  ahead: ['You’re ahead, and he knows it', 'He has to come to you now', 'The cards are on your side'],
  behind: ['You’re behind, and you know it', 'The cards aren’t kind to you', 'You have to go and take it now']
};

/** Before the first bell. {where} is the hall, {rounds} the length. */
export const ANNOUNCER = {
  any: lines(`
    “Ladies and gentlemen, {rounds} rounds of boxing!”
    “From {where}: are you ready?”
    “In the {mine} corner, {me}! And in the {his} corner, {foe}!”
    “Two men, {rounds} rounds, one winner. Make some noise!”
    “Good evening, {where}! Let’s have a fight!”`),
  title: lines(`
    “Ladies and gentlemen, this is for the title!”
    “There’s gold on the line tonight. {rounds} rounds, one champion!”
    “This is the one you came for. The title fight!”`),
  amateur: lines(`
    “{rounds} rounds of amateur boxing. Give them a big hand!”
    “Next up, {me} against {foe}!”
    “Headguards on, gentlemen. {rounds} rounds!”`)
};
export const HALL = lines(`
  The hall smells of liniment and spilt beer.
  You can feel the bass of the music in your ribs.
  Your trainer says something. You only see his lips move.
  Your hands are taped so tight you can feel your pulse.
  The canvas is still damp from the last fight.
  Someone up there is shouting your name.
  The lights go down, then all at once they come up.
  Your mouth is dry. It always is.
  He won’t look at you. Or he’s looking right through you.
  Cameras flash like a thunderstorm.
  Your robe comes off. It’s colder than you thought.
  The referee’s hand is warm and heavy on your shoulder.`);

/** The minute on the stool. First how it's going, then what to do about it. */
export const STOOL = {
  wonBig: lines(`
    That’s how you do it! He never got into that round.
    Beautiful. That was all you.
    What a round! Do it again.
    You made him look slow. Lovely work.
    That one wasn’t even close, champ.
    You took him to school there.`),
  won: lines(`
    That was your round. Close, but yours.
    Good. You did enough there.
    We’ll take that. Your round.
    You edged it. I’d have it ten-nine.
    Nice work. Not pretty, but it counts.
    You had the better of that one.`),
  even: lines(`
    That one could go either way.
    Nothing in that round. Take the next one clearly.
    Even. You both looked half asleep.
    I couldn’t split you there, and nor could they.`),
  lost: lines(`
    He took that one. Not by much.
    We gave that round away.
    That was his. Forget it, next one.
    He was a bit busier than you there.
    He nicked it. Take it straight back.
    Not your best. You know it, I know it.`),
  lostBig: lines(`
    That was a bad round. Look at me. It’s over. Next one.
    He did what he wanted in there.
    What was that? You were standing right in front of him!
    I didn’t like that at all. Wake up!
    He gave you a hiding there. We change something now.
    You walked onto everything he had.`),
  youDown: lines(`
    You were on the floor out there. How many fingers? Good.
    You got up. That’s what counts. Now stay up.
    How’s your head? Look at me. Good, you’re here.`),
  himDown: lines(`
    You had him down! He won’t have forgotten it.
    He’s been on the floor. He knows you can hurt him now.
    You put him on his back! Same punch again when it’s there.`),
  meHurt: lines(`
    You’re hurt. Gloves up, make him miss, and hold if you have to.
    That eye is closing. No wars, please.
    You can’t take many more of those. Box clever.
    I’ve got my hand on this towel. Show me something.
    Get through the next minute first. Then we’ll think.`),
  himHurt: lines(`
    He’s hurt! Go and get him.
    Look over there. He can’t hold his head up.
    One good one and he’s gone. Set it up, don’t rush it.
    His corner’s arguing. They want to pull him out.
    He’s hanging on. Take his hands off the ledge.`),
  meTired: lines(`
    You’re blowing hard. Block and hold until you get your breath back.
    Deep breaths. No big swings for a bit.
    Your tank’s nearly empty. Every big punch costs you double now.
    Let him do the work this round. You need air.`),
  himTired: lines(`
    He’s got nothing left in the tank. Make him work.
    Hear that? That’s him breathing, over there.
    His arms are gone. His punches won’t hurt so much now.
    Go to the body. He’ll fold.`),
  chase: lines(`
    You’re behind. Points won’t save you now: go and knock him out.
    Listen. We need a knockout. Nothing else will do.
    It’s all or nothing. Let your hands go.`),
  protect: lines(`
    It’s yours if you stay on your feet. No heroics.
    You’re miles ahead. Three minutes, don’t do anything stupid.
    Just box him. He needs a miracle, so don’t give him one.`),
  decider: lines(`
    It comes down to this round. Take it.
    It’s on a knife edge. Whoever wants this more gets it.
    Three minutes. You’ll remember them all your life.`),
  leading: lines(`
    You’re ahead on my card. Keep it that way.
    You’re in front. Make him come to you.
    We’re winning this. Steady.`),
  trailing: lines(`
    You’re behind on my card. We need rounds.
    We’re losing this at the moment. Pick it up.
    He’s in front. We can’t give away another one.`),
  level: lines(`
    It’s level on my card.
    There’s nothing in it so far.
    I’ve got it even. Next round is big.`),
  feints: lines(`
    He’s selling you feints. Don’t buy everything he shows you.
    Half of what he shows you is a lie. Wait a beat.
    When he makes it look easy to read, he’s fooling you.`),
  honest: lines(`
    He can’t hide a thing. When you see it, believe it.
    He tells you everything before he does it. Keep watching.
    No feints from him so far. Trust your eyes.`),
  habit: ['I’ve seen something.', 'Listen, I’ve got him worked out.', 'Here’s his secret.', 'He keeps doing it.', 'I’d bet my house on this.'],
  same: lines(`
    And mix it up: he’s reading your {move}.
    And enough with the {move}. He knows it’s coming.
    And show him something other than your {move}.`),
  misses: lines(`
    You’re missing too much. Pick your shots.
    You’re punching holes in the air. Wait for him.
    Less swinging, more looking.`),
  sharp: lines(`
    You’re hardly missing. Keep picking them like that.
    Your eye’s in. Everything’s landing.
    Sharp work. You’re hitting what you aim at.`),
  body: lines(`
    Those body shots are adding up. Keep digging.
    You’ve hurt him downstairs. Go back there.`),
  steady: lines(`
    Nice and steady, same again.
    Watch his hands and shoulders. They’ll tell you what’s coming.
    Don’t be in a hurry. He’ll make mistakes.
    Win the small ones and the big ones will come.
    Think about what he expects, and do the other thing.
    If you don’t know what he’ll do, jab. It’s cheap.
    Tired? Block. Lost? Block. Block is your friend.
    Save the big right for when you’re sure.`)
};
/** Across the ring, on the other stool. */
export const OTHER_STOOL = {
  fresh: ['{foe} doesn’t even sit down.', '{foe} looks as if he’s just arrived.', '{foe} is chatting with his corner.', '{foe} smiles across the ring at you.', '{foe} is bouncing on his toes already.'],
  tired: ['{foe} drops onto his stool like a sack.', '{foe} is sucking in air.', 'They’re pouring water down {foe}’s neck.', '{foe} has his eyes closed.', '{foe} can’t find his gumshield. He’s holding it.'],
  hurt: ['The doctor is looking at {foe}.', 'They’re working on {foe}’s eye with a cold iron.', '{foe}’s trainer is shouting at him. He isn’t listening.', '{foe} is staring at the floor.', 'There’s blood on {foe}’s towel.'],
  angry: ['{foe} is glaring at you. You’ve got under his skin.', '{foe} pushes his water bottle away.', '{foe} is up again already, and he’s furious.'],
  calm: ['{foe} sits still and listens to his trainer.', '{foe} nods slowly. He’s learning you.', '{foe} rinses, spits and nods.', '{foe} is watching you, not his corner.']
};
