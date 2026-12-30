# Poke-Box-Er

A boxing career where the fights are heads-up poker, your chips being your health, or an exchange of secretly chosen punches. You pick before every fight.

    npm run dev       # http://localhost:3100
    npm test
    npm run balance   # how poker fights end, by weight and length
    npm run balance:box   # the same for boxing

No dependencies; needs Node only for the server and tests. The career is saved in the browser.

- `public/js/engine/` the poker: `bout.js` holds the fight rules and their numbers, `bot.js` the opponents (from Poker Noir, tuned for two players)
- `public/js/engine/box.js`, `boxbot.js` the boxing fight and its opponents; `public/js/data/ringcraft.js` the moves, and how each of the thirty styles boxes
- `public/js/data/ringtalk.js` everything said in a boxing fight, one line of text per line; what fits when is in `public/js/ui/boxing.js`
- `public/js/career/` the weeks, offers, titles, and the division living its own life, starting 75 to 110 years before you
- `public/js/career/legacy.js` the history books: records, yearbooks and the GOAT formula, all added up from a log of every professional bout
- `public/js/data/nations.js` names, towns and halls for 28 countries
- `public/js/career/greats.js` the fighters you have retired, kept after their careers are gone
- `public/js/transfer.js` moving a career to another device as a file or a code
- `public/js/ui/` the gym and the ring
- `public/js/data/changelog.js` the version and What's new; add an entry and set the same version in `package.json` for every release
- `public/js/prefs.js` the settings and their allowed values; themes are in `css/themes.css`, card faces and backs in `css/cards.css` and `cards/` (all from Poker Noir)
