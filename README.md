# Poke-Box-Er

A boxing career where the fights are heads-up poker. Your chips are your health.

    npm run dev       # http://localhost:3100
    npm test
    npm run balance   # how fights end, by weight and length

No dependencies; needs Node only for the server and tests. The career is saved in the browser.

- `public/js/engine/` the poker: `bout.js` holds the fight rules and their numbers, `bot.js` the opponents (from Poker Noir, tuned for two players)
- `public/js/career/` the weeks, offers, titles, and the division living its own life
- `public/js/ui/` the gym and the ring
