# ASHEN SPIRE — a roguelike deckbuilder

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Oksidasi13/roguelike-deckbuilder-game-01/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Oksidasi13/roguelike-deckbuilder-game-01/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

An entry for [Make the best roguelike deckbuilder game](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600) — a $100 make.fun bounty, 50 paid places, free to enter, closing 13 Dec 2026 23:00 WIB.

Climb nine floors of ash with a deck of ember arts. Every enemy telegraphs
its next move — a sword and a number, a shield, a rising buff, a hex — so
each turn is a plan: block the big hit, race the buff, poison the knight
behind his shield. After every fight you draft one of three cards; elites
guard relics, the Ash Merchant sells power, rest sites heal or sharpen a
card forever, and strange landings offer wagers. Death ends the run
wherever it finds you. At the top waits the Cinder King.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` statically).
No build step, no network, no assets — every creature, card, and sound is
drawn or synthesized in code.

- **Click a card**, then click its target (click a raised card again to play it)
- **Keys 1–9** — raise a card · **Enter** — play it · **Esc** — lower it
- **E / Space** — end turn
- **D** — view your deck · **M** — mute
- Add `?seed=EMBER-777` to replay a run; the seed drives the map, the
  shuffles, the intents, and every draft.

## What's inside

- 21 cards across attacks, skills, and powers — multi-hits, poison,
  vulnerable/weak setups, energy engines, thorns, a phoenix rite
- 9 enemy kinds with telegraphed intents, 2 elites, and a boss whose
  crown flares harder the longer you take
- A branching nine-floor map: fights, elites, rest, merchant, events,
  treasure, and the throne
- 10 relics, 4 potions, card upgrades, card removal, gold economy
- Seeded runs, synthesized WebAudio sound, floating damage numbers

## Layout

- `game/index.html` — the page and stage
- `game/style.css` — the ash-and-ember look
- `game/src/rng.js` — seeded random streams
- `game/src/cards.js` — the card pool and drafting
- `game/src/enemies.js` — enemies, intents, relics, potions
- `game/src/map.js` — the branching climb
- `game/src/combat.js` — the turn engine and status effects
- `game/src/render.js` — DOM rendering: hand, intents, map, drafts
- `game/src/input.js` — mouse and keyboard
- `game/src/audio.js` — synthesized sound effects
- `game/src/main.js` — run flow: title, rooms, merchant, events, boss
- `main.ts` — copies `game/` + `screenshots/` out and writes the dossier
- `screenshots/` — real renders of the game (cover, map, draft, boss)

MIT licensed. Original names, art, and sounds throughout.
