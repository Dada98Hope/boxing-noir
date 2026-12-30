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
  },
  gloomy: {
    intro: ['It’ll probably rain on the way home too.', 'I expect to lose. It saves time.', 'My horoscope just said “no”.', 'Even my shadow stayed at home.', 'Nobody came to see me. I checked.', 'Another night, another ceiling to look at.'],
    hit: ['It won’t last.', 'That’s the best thing that’ll happen to me all year.', 'I’ll pay for that later.', 'Even that didn’t cheer me up.', 'Enjoy it. I can’t.', 'Good things never come in pairs.', 'Oh. A bright spot.'],
    hurt: ['There it is. I was waiting for that.', 'Of course.', 'I said so this morning.', 'It was going too well.', 'That’s about right.', 'My luck, ladies and gentlemen.', 'I’ve felt worse. On Monday.'],
    bell: ['Only more of this to come.', 'The bucket leaks. Naturally.', 'I should have been a postman.', 'It’s always darkest before it gets darker.', 'My corner has stopped smiling.', 'Is it over? No. It never is.']
  },
  menacing: {
    intro: ['I don’t do small talk.', 'Say goodbye to your nose.', 'You should have stayed on the bus.', 'I’ve been thinking about you all week. Not kindly.', 'Look at me. Good. Now you know.', 'They’ll carry you past your own poster.'],
    hit: ['There’s more.', 'Shh.', 'I can do this all night.', 'That was me being gentle.', 'I heard something crack.', 'Stay close. I’m not finished.', 'One down. Plenty to go.'],
    hurt: ['You’ll regret that.', 'Good. Now I’m awake.', 'I’ll remember that one.', 'Do it again. I dare you.', 'That’s your last free one.', 'Now it’s personal.', 'I like the taste.'],
    bell: ['Count your teeth.', 'Rest. You’ll need it.', 'I can smell it on you.', 'The next one is for me.', 'Nobody’s coming to help you.', 'Tick, tock.']
  },
  hyper: {
    intro: ['Let’s go let’s go let’s go!', 'I’ve had four coffees! Five!', 'Is it time? Is it time now?', 'I ran here! From the hotel! Twice!', 'I couldn’t sleep! Didn’t even try!', 'Ring the bell! Ring it ring it!'],
    hit: ['Yes! Yes! Again!', 'Bang! And another! And another!', 'Woo! Did you see that? Woo!', 'That’s what I’m talking about!', 'More! More! More!', 'I can’t stop! Why would I stop?', 'Zoom!'],
    hurt: ['Ha! Wide awake now!', 'Again! Harder!', 'Whoa! Okay! Whoa!', 'Better than coffee!', 'That tickled! No, it didn’t!', 'I’m up! I’m up! Was I down?', 'My ears are singing! I love this song!'],
    bell: ['Why do we have to sit?', 'Can we skip the break?', 'One minute? That’s ages!', 'My knee won’t stop bouncing!', 'Somebody take this stool away!', 'Next round! Next round! Next round!']
  },
  shy: {
    intro: ['Um. Hello.', 'Do we have to look at each other?', 'There are a lot of people here.', 'I’d rather not say anything, if that’s okay.', 'Could they turn the lights down?', 'I practised a line. I’ve forgotten it.'],
    hit: ['Oh. Excuse me.', 'I hope that’s all right.', 'Please don’t make a fuss.', 'Was that too much?', 'Don’t clap, please.', 'Sorry, I got carried away.', 'I didn’t mean to be so loud.'],
    hurt: ['Oh dear.', 'I’d like to go and stand over there.', 'Everyone saw that, didn’t they.', 'It’s fine. Don’t look.', 'That was rather loud.', 'I’m blushing. That’s blood? Oh.', 'Could we do that more quietly?'],
    bell: ['They’re all staring.', 'I’ll just sit here.', 'Is the camera on me?', 'I like the quiet part.', 'You go first, next time.', 'Please don’t do an interview.']
  },
  philosophical: {
    intro: ['Who are we, before the bell?', 'A fight is a question. Let’s hear your answer.', 'No man steps into the same ring twice.', 'Winning is a point of view.', 'We’re both only passing through.', 'The bell rings for everyone.'],
    hit: ['And so it is.', 'You were there, and then the glove was there.', 'Every action has its answer.', 'Pain is only news.', 'What is a chin, really?', 'The universe leans a little to the left.', 'You learn by falling.'],
    hurt: ['Ah. A lesson.', 'Then this, too, is part of it.', 'I asked, and I was told.', 'The body complains. The mind takes notes.', 'Interesting. Very interesting.', 'I am not my nose.', 'Was that you, or fate?'],
    bell: ['One minute is a long time, if you look closely.', 'A stool. The simplest of thrones.', 'Water has no opinion.', 'Is the round over, or are we?', 'Rest is also fighting.', 'To know the cards is to stop seeing the fight.']
  },
  businesslike: {
    intro: ['Let’s keep this efficient.', 'I’d like to be home by ten.', 'My people spoke to your people.', 'Nothing here that isn’t in the contract.', 'I have another meeting after this.', 'You’re today’s first item.'],
    hit: ['Delivered.', 'On schedule.', 'That concludes point one.', 'A solid return.', 'Invoice to follow.', 'As agreed.', 'Moving on.'],
    hurt: ['That wasn’t in the forecast.', 'We’ll review that.', 'A small setback.', 'I’ll need that in writing.', 'Costs are rising.', 'Not ideal.', 'We’ll adjust the plan.'],
    bell: ['Quick summary: I’m ahead of target.', 'Any questions? No? Good.', 'Let’s circle back in a minute.', 'Two adjustments, then we close.', 'My accountant is in row three.', 'This could have been an email.']
  },
  forgetful: {
    intro: ['Have we met?', 'I had a plan. It was on a piece of paper.', 'Which one is my corner?', 'You’re not the fellow from last time, are you?', 'I know I forgot something. Oh, my mouthpiece.', 'What’s your name again? No, don’t tell me.'],
    hit: ['What was that? That was good!', 'I’d do it again if I remembered how.', 'Was that my left or my right?', 'Ooh. Write that down for me.', 'I came in here to do something. That was it!', 'There! I knew it would come back to me.', 'That’s the one my trainer mentioned!'],
    hurt: ['Where was I?', 'What day is it? No, really.', 'I forgot to duck.', 'That rings a bell.', 'Someone told me about that punch.', 'I had my hands up. Didn’t I?', 'Remind me not to do that.'],
    bell: ['Which round is it?', 'Did I win yet?', 'I left the oven on.', 'Is this my water or yours?', 'What did he say? He just said it.', 'Wait, there’s more of this?']
  },
  vain: {
    intro: ['Not the face. I have a shoot on Friday.', 'Do these trunks make me look fast?', 'Get my good side. They’re both good.', 'I had my hair done for this.', 'You’ll look better standing next to me.', 'Is there a mirror in this hall?'],
    hit: ['I looked great doing that.', 'Freeze! Picture!', 'Style and power. It’s not fair, is it?', 'Did the hair move? No? Perfect.', 'Even my shadow was impressed.', 'That’s going on the poster.', 'You’re lucky to be hit by something this pretty.'],
    hurt: ['Watch the eyebrows!', 'Not the nose! Anything but the nose!', 'Do you know what this face costs?', 'Is it swelling? Be honest.', 'You’ve ruined the picture!', 'My cheekbones!', 'That will need make-up.'],
    bell: ['Towel. Gently. Dab, don’t rub.', 'How do I look?', 'Fix the hair first, then the cut.', 'Turn that camera a little to the left.', 'I even sweat well.', 'Tell the front row I’m fine.']
  },
  hungry: {
    intro: ['I skipped lunch for you.', 'Three weeks of lettuce. I’m in a mood.', 'You smell like chips. That’s cruel.', 'After this: dumplings.', 'I made the weight. Never again.', 'The sooner this ends, the sooner I eat.'],
    hit: ['Dinner is served.', 'One step closer to pizza.', 'Chew on that!', 'Tenderised.', 'That one was for the lettuce.', 'Mmm. Delicious.', 'Would you like that well done?'],
    hurt: ['I tasted my breakfast.', 'That went down the wrong way.', 'Oof. Right on an empty stomach.', 'That was a full plate.', 'I bit my tongue. It’s the most I’ve eaten today.', 'Easy on the ribs. Now I want ribs.', 'I’m seeing pancakes.'],
    bell: ['Is anyone going to finish that orange?', 'Water. Only water. Always water.', 'I can smell the sausage stand.', 'What’s the kitchen like at your hotel?', 'Halfway to dessert.', 'My stomach’s louder than the crowd.']
  },
  stubborn: {
    intro: ['I’m not moving. You move.', 'They told me to pull out. So I didn’t.', 'I said I’d be here, and I’m here.', 'Nobody changes my mind. Try the other side of my head.', 'I’ve been told I can’t win. We’ll see.', 'I don’t step back. I don’t know how.'],
    hit: ['Told you.', 'And I’ll do it again the same way.', 'My trainer said not to throw that. Ha.', 'See? I was right.', 'I’m going to keep doing that.', 'Nobody believed me.', 'Like I said.'],
    hurt: ['No.', 'Doesn’t count.', 'I’m still here, aren’t I?', 'You’ll have to do better.', 'I refuse.', 'Not going down. Not today.', 'That didn’t happen.'],
    bell: ['I don’t need the stool.', 'Don’t tell me what to do.', 'Same again. Exactly the same.', 'My plan’s fine. The fight is wrong.', 'I’ll stand, thanks.', 'I can hear you. I’m just not listening.']
  },
  sentimental: {
    intro: ['My first coach gave me these gloves.', 'This one’s for my little sister.', 'I had my first fight in a hall like this.', 'Whatever happens, I’ll keep the ticket.', 'You remind me of an old friend.', 'I promised myself I wouldn’t cry.'],
    hit: ['I wish my dad had seen that.', 'That’s how we did it in the old gym.', 'I’ll remember this one.', 'Coach, that was yours.', 'Oh, that felt like the old days.', 'I’m sorry it had to be you.', 'Somebody save me a photo.'],
    hurt: ['It’s not the punch. It’s the memories.', 'My poor mother’s watching.', 'I thought we had something.', 'That’s the same rib as last time.', 'I’ll miss that tooth.', 'That one hurt my feelings.', 'Oh, you’d have liked my old coach. He hit like that.'],
    bell: ['Hear that? They’re singing.', 'I don’t want this night to end.', 'I’ll write to you after this.', 'Same stool as last time. I scratched my name in it.', 'Look at them all. Beautiful.', 'We’ll laugh about this when we’re old.']
  },
  suspicious: {
    intro: ['Who sent you?', 'What’s in those gloves?', 'I’ve seen that referee somewhere before.', 'You’re too calm. What do you know?', 'I brought my own water.', 'Funny how they changed the judge this morning.'],
    hit: ['Didn’t expect that, did you? Or did you?', 'That was too easy. Why was it so easy?', 'I knew you’d stand there.', 'Who told you I’d miss?', 'Now we’ll see who’s behind this.', 'I’ve got my eye on you.', 'You let me have that. Why?'],
    hurt: ['Someone told you my plan.', 'Those gloves are loaded!', 'I knew it. They’re all in on it.', 'How did you know I’d be there?', 'Check his wraps!', 'Did the lights just flicker?', 'That bell’s been wrong all night.'],
    bell: ['What are they whispering about over there?', 'Don’t drink from that bottle.', 'That judge winked. I saw it.', 'Why is he smiling?', 'That was never a whole round.', 'I’m counting the exits.']
  }
};
