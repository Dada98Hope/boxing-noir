# Boxing Noir

A boxing career from sixteen-year-old amateur to undisputed champion. In the ring you and your opponent pick a move in secret and both land at once, so it comes down to reading him.

    npm run dev       # http://localhost:3100
    npm test
    npm run balance   # how fights end, by weight and length
    npm run balance:cards   # the same for fights with cards
    npm run balance:live    # live fights, with a made-up player (add ko or ways)

No dependencies; needs Node only for the server and tests. The career is saved in the browser.

- `public/js/engine/bout.js` rounds, scorecards, the corner and the real-life knockout rates; `box.js` the exchanges; `boxbot.js` the opponents
- `public/js/data/ringcraft.js` the moves, and how each of the sixty styles boxes; `styles.js` the heads on their shoulders
- `public/js/data/ringtalk.js` everything said in a fight, one line of text per line; what fits when is in `public/js/ui/boxing.js`
- `public/js/data/fightcards.js` the 210 cards of the other way to fight; `engine/cardfight.js` its rules, `cardbot.js` the opponents, `deck.js` who carries what, `career/camp.js` learning cards and scouting his, `ui/cards.js` all you see of them
- `public/js/engine/live.js` the live fight, in small steps of time; `livebook.js` each man's signs and combinations, `data/signs.js` the punches and what dodges them, `ui/stage.js` the drawing, `ui/live.js` the controls
- `public/js/career/` the weeks, offers, titles, and the division living its own life, starting 75 to 110 years before you
- `public/js/career/legacy.js` the history books: records, yearbooks and the GOAT formula, all added up from a log of every professional bout
- `public/js/data/nations.js` names, towns and halls for 28 countries
- `public/js/career/greats.js` the fighters you have retired, kept after their careers are gone
- `public/js/transfer.js` moving a career to another device as a file or a code
- `public/js/ui/` the gym and the ring
- `public/js/data/changelog.js` the version and What's new; add an entry and set the same version in `package.json` for every release
- `public/js/prefs.js` the settings and their allowed values; themes are in `css/themes.css` (from Poker Noir)

The game was called Poke-Box-Er until 2.0.0; the names saves are stored under still say so. Until 1.13.0 you could also fight by playing heads-up poker. That is why some ids of styles are poker words: careers are saved with them, so they stay.
