// What a fighter says, by temperament. `intro` at the weigh-in, `hit` after landing
// something big, `hurt` after taking it, `bell` between rounds.
export const LINES = {
  friendly: {
    intro: ['Good luck in there. I mean it.', 'Beers after, whoever wins?', 'No hard feelings, whatever happens.', 'How are the kids?', 'You look sharp. Nervous? Me too.', 'Let’s give them a good one.'],
    hit: ['Sorry, mate.', 'You okay?', 'Ooh, that one landed.', 'Ice that later, yeah?', 'Didn’t want to do that. Well, I did.', 'You’ll be fine, you’ll be fine.', 'Good chin, though!'],
    hurt: ['Lovely shot, that.', 'Ha! Good one.', 'Where did that come from? Lovely.', 'You’ve been practising!', 'That’s going in my scrapbook.', 'Okay, that hurt a bit.', 'Teach me that one later.'],
    bell: ['Fun, isn’t it?', 'You’re good, you know.', 'Good round! Good round.', 'Same again?', 'Drink some water, mate.', 'My mum’s watching. Wave!']
  },
  dry: {
    intro: ['We both know how this goes.', 'I have a train at eleven.', 'Try not to bleed on me. These are new.', 'I read about you. It was a short article.', 'Shall we?', 'I’ve had worse Tuesdays.'],
    hit: ['That happens.', 'Noted?', 'I’ll put that on the invoice.', 'Yes, that was me.', 'You were saying?', 'Physics.', 'As expected.'],
    hurt: ['Hm.', 'Fine.', 'Noted.', 'I’ll file a complaint.', 'That was my good side.', 'Unnecessary.', 'Point taken.'],
    bell: ['One of us is enjoying this.', 'Is it still raining out?', 'Riveting.', 'I’ve paid for worse shows.', 'Remind me what we’re paid for this.', 'Still here, then.']
  },
  cocky: {
    intro: ['Remember my name. You’ll be asked.', 'I’ve warmed up on better.', 'Take a photo. It’s the closest you’ll get.', 'I’ve already booked the party.', 'They should have sent two of you.', 'Which round do you want to sleep in?'],
    hit: ['Too easy!', 'Did you see that? I did.', 'Write that down!', 'You’re welcome.', 'Somebody film this!', 'I do that in my sleep.', 'Boom. Next!'],
    hurt: ['Lucky punch.', 'Didn’t feel a thing.', 'I let you have that.', 'My gran hits harder.', 'Is that all?', 'I slipped.', 'You’ll never do that again.'],
    bell: ['I’m only in second gear.', 'Tell your corner to bring a pillow.', 'Are you even trying?', 'I haven’t taken my robe off yet, really.', 'Want an autograph?', 'This is my warm-up.']
  },
  grumpy: {
    intro: ['Let’s get it over with.', 'They woke me up for this?', 'Turn that music down.', 'I had a nice sofa at home.', 'Don’t talk to me.', 'I hate this hall.'],
    hit: ['Stay down.', 'About time.', 'That’s for the parking.', 'Now leave me alone.', 'Finally.', 'See what you made me do?', 'Go home.'],
    hurt: ['Every single time.', 'Typical.', 'Oh, wonderful.', 'Just what I needed.', 'Who let you in here?', 'My day keeps getting better.', 'I’m too old for this.'],
    bell: ['My feet hurt.', 'Who picked this music?', 'How long is a round these days?', 'This stool is broken.', 'The water’s warm.', 'Nobody asked me about any of this.']
  },
  chill: {
    intro: ['Easy does it.', 'Whatever happens, happens.', 'Nice place, this.', 'No stress, man.', 'Let’s just see where it goes.', 'I had a good nap.'],
    hit: ['There it is.', 'Breathe.', 'Flow.', 'Smooth.', 'Just like that.', 'There’s your weather report.', 'Easy.'],
    hurt: ['All good.', 'Okay, okay.', 'That’s fair.', 'Life goes on.', 'Deep breath.', 'Yeah, I felt that.', 'No worries.'],
    bell: ['Nice pace.', 'No rush.', 'Good energy tonight.', 'Stretch it out.', 'We’re all friends here.', 'Lovely lights, aren’t they?']
  },
  joker: {
    intro: ['Knock knock.', 'I told my mum you’d go easy.', 'Did you order a knuckle sandwich?', 'I’ve got two left hands. Guess which one’s coming.', 'Do you want the good news or the bad news?', 'Smile, we’re on television.'],
    hit: ['Special delivery!', 'Mind the step!', 'Sign here, please!', 'Was that your nose?', 'Tag! You’re it.', 'Knock knock. Who’s there? Me.', 'No refunds!'],
    hurt: ['I meant to do that.', 'Which one of you hit me?', 'Can I speak to the manager?', 'Ow. Ha. Ow.', 'I felt that in my shoe size.', 'Do that again, I wasn’t looking.', 'Stars! So many stars!'],
    bell: ['Same time next minute?', 'Is this seat taken?', 'Anyone got a snack?', 'I’m here all week.', 'You should see the other guy. Oh, it’s you.', 'Shall we swap corners?']
  },
  nervous: {
    intro: ['Is it hot in here?', 'I’m fine. I’m fine.', 'Did anyone see my gumshield?', 'You’re bigger than on the poster.', 'My hands are shaking. Is that normal?', 'Please don’t be good.'],
    hit: ['Oh! It worked.', 'Did I do that?', 'Sorry! I mean, not sorry!', 'It landed? It landed!', 'Don’t get angry.', 'Was that legal?', 'Wow. Okay. Wow.'],
    hurt: ['Oh no.', 'Not again, not again.', 'I knew it, I knew it.', 'Is it bleeding? Tell me it’s not bleeding.', 'I want my corner.', 'Ow ow ow.', 'This was a bad idea.'],
    bell: ['How many more of these?', 'Water. Please.', 'Am I winning? Who’s winning?', 'My legs feel funny.', 'Did they say how many rounds?', 'Don’t look at him. Don’t look at him.']
  },
  superstitious: {
    intro: ['I put the left boot on first. We’re good.', 'I dreamt about this.', 'There was a black cat by the bus.', 'I’m wearing my grandfather’s socks.', 'Don’t wish me luck. It’s bad luck.', 'Seven steps to the ring. Always seven.'],
    hit: ['I knew it. Full moon.', 'Lucky trunks!', 'The stars said Thursday!', 'That was the socks.', 'Grandad, that one was for you!', 'I kissed the glove first.', 'It was written.'],
    hurt: ['Who whistled in the dressing room?', 'It’s the thirteenth, isn’t it.', 'Somebody opened an umbrella.', 'I knew I should have turned around twice.', 'It’s the new laces.', 'A magpie. I saw one magpie.', 'You’ve cursed me!'],
    bell: ['Don’t step on the line.', 'Third time’s the charm.', 'Knock on wood.', 'Don’t say the number of the round!', 'Left foot first. Left foot first.', 'I need to touch the post.']
  },
  polite: {
    intro: ['An honour to share the ring.', 'May the better man win.', 'Good evening. Lovely to meet you.', 'I do hope we give them a good show.', 'After you.', 'My compliments to your trainer.'],
    hit: ['Pardon me.', 'Nothing personal.', 'Do forgive me.', 'I’m terribly sorry about that.', 'I trust that wasn’t too hard.', 'With respect.', 'You left the door open, sir.'],
    hurt: ['Well struck, sir.', 'Very good.', 'Splendid punch.', 'I deserved that.', 'Thank you, that was instructive.', 'Beautifully timed.', 'I shall remember that one.'],
    bell: ['Well boxed.', 'Thank you for the round.', 'A pleasure so far.', 'Might I have some water, please?', 'Marvellous crowd this evening.', 'Do take your time.']
  },
  dramatic: {
    intro: ['Tonight, one of us becomes a story.', 'I have waited my whole life for this.', 'Destiny has a seat at ringside tonight.', 'Look at them. They came for blood.', 'Remember this moment. I will.', 'My whole life was a road to this ring.'],
    hit: ['Feel THAT!', 'And the crowd goes silent!', 'Destiny!', 'Weep, for it has begun!', 'Did you hear it? That was history!', 'Bow!', 'The heavens themselves felt it!'],
    hurt: ['Is this how it ends?!', 'My face! My beautiful face!', 'Betrayed! By my own chin!', 'Tell my story!', 'The darkness… no. Not yet!', 'Oh, cruel world!', 'I have known pain, but THIS?'],
    bell: ['I can hear the bells already.', 'They will write songs about this.', 'And so the curtain rises again.', 'My corner weeps for you.', 'This is the chapter where I return.', 'Silence! I am suffering.']
  }
};
