[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/zik31795-bot/ember-tide-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/zik31795-bot/ember-tide-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# Ember Tide

A fishing game about one lantern-lit pier and one day — dawn to dusk —
that has to pay for itself. Earn **$180** of fish before 19:00 and the
pier rent is covered; every coin beyond that is glory, better tackle,
and a shot at the Cinder Monarch.

Three spots fish differently: the safe **Pier Shallows**, the snaggy
**Reed Bend**, and the wild **Deep Lantern Hole**. Eight original
species keep their own hours — Sunscale Koi feed at dawn and dusk,
Glass Pike hunt the reed edges, Violet Eels and the Monarch only rise
in deep water as the light fails. Aim your cast into the ring, charge
the power meter, then read the bobber: little dips are nibbles and
lies, the real bite is a plunge with a **!**. Hooked fish fight on a
tension meter — reel in the green, and let go when the fish surges or
the line snaps. Every catch is weighed, priced and written into the
day ledger, and the coins buy a longer rod, honeyed bait and a lantern
bobber that widens the strike window. At dusk the day is settled:
catches, weight, earnings, best fish, and a grade from S to D — then
tomorrow keeps your gear and the tide comes back in.

## How to play

Open `game/index.html` in a desktop browser, or run `node serve.ts` and
visit the local address it prints. No build step, no network requests,
no assets — all art is drawn on canvas and all sound is synthesised
with WebAudio.

- **1 / 2 / 3** or click — choose Pier Shallows, Reed Bend, Deep Lantern Hole
- **Mouse / ← →** — aim the cast ring
- **Hold Space or mouse, release** — charge and cast (release in the gold)
- **Space / click** — strike when the bobber plunges with a !
- **Hold** to reel in the green, **release** when the fish runs
- **Q / W / E** or click — buy rod, bait, bobber upgrades
- **P** pause · **M** mute · **R** restart the day

The ledger panel is always on screen: clock and phase, counted
catches, earnings and coins, the catch log with each fish's weight and
price, and the tackle shop.

## Files

- `game/index.html` — the page (1280×800 canvas: pier scene + ledger panel)
- `game/src/rng.js` — seeded random helpers and colour blending
- `game/src/species.js` — the eight fish: data, preferences, and drawing
- `game/src/spots-and-shop.js` — spots, shop items, day phases, panel geometry
- `game/src/audio.js` — synthesised WebAudio sounds
- `game/src/game.js` — state, rules, input (cast, bite, reel, shop, day end)
- `game/src/render.js` — dawn-to-dusk scene and ledger panel rendering
- `game/src/shots.js` — deterministic `?shot=` scenes used for screenshots
- `screenshots/` — four real renders of the game (cover first)
- `main.ts` — copies `game/` and `screenshots/` to the output directory and
  writes `dossier.json` with the vendored kit builder
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged
- `serve.ts` — a tiny local static server for trying the game

## Bounty note

Built for the make.fun bounty **best-fishing-game-20261213-1200**
("Make the best fishing game"): an original, complete fishing game
with water, a line, a fish on the end of it, a counted catch, and a
log and shop showing what the day was worth.
