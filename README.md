# Gilded Reef — Salt & Cinder Duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/zefrinr/gilded-reef-card-duel-entry/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/zefrinr/gilded-reef-card-duel-entry/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Built for the [make.fun card game bounty](https://make.fun/bounty/best-card-game-20261218-0000).

A three-lane card duel on a drowned, gilded table. You face the Reef
Warden across three lanes of open water: spend tide to play creatures and
spells from your hand, then end your turn and watch your creatures strike
across the table. Unblocked creatures hit the Warden directly; blocked
ones trade blows with whatever swims opposite. Sink the Warden from 30
life to zero before the reef closes over you.

![The duel table: both hands, three lanes, life and score](screenshots/1-table.jpg)

## The four suits

- **Tide** — pierces through blockers, draws cards, drags lanes under.
- **Ember** — surges for instant damage and rains fire on every enemy.
- **Shell** — guards that soak damage, gilding that buffs your creatures.
- **Bloom** — mends life, feasts to heal and draw, freezes a lane solid.

22 original cards — Pocket Crabs, Cinder Phoenixes, a Sunken Bell, the
Elder Leviathan — each with a readable cost, suit, power and health.
Three difficulties (Calm Reef, the true Duel, Tempest), a heuristic
Warden AI that blocks, trades and hunts lethal, a running score, a reef
log of every blow, and generated WebAudio tide-pad music. All art is
procedural canvas painting; there are no image or audio files and the
game makes no network requests.

## How to play

- **Mouse:** click a card in your hand, then click a lane to play it.
  Click **End Turn** and your creatures strike.
- **Keyboard:** `1`–`7` select a card, `←`/`→` choose a lane, `Enter`
  plays, `E` ends the turn, `H` help, `M` mute, `Esc` deselects,
  `R` rematches after the duel.
- Tide refills and grows every turn (3, 4, 5 … up to 10). One creature
  per lane. Spells target a lane: bolts zap a creature (or the hero),
  ember rain burns every enemy, bloom feast heals, gilding buffs,
  undertow freezes a lane for a combat.

## Run it

Open `game/index.html` in a desktop browser, or serve it:

```sh
node serve.ts   # http://localhost:8080
```

Node 22.18+ also runs the hand-in program, which copies `game/` and
`screenshots/` to an output folder and writes the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page and canvas
- `game/src/cards.js` — the 22-card pool, four suits, deck recipe
- `game/src/engine.js` — rules, combat, spells and the Warden AI
- `game/src/art.js` — procedural card faces, creatures and backdrop
- `game/src/audio.js` — generated WebAudio music and effects
- `game/src/main.js` — title/table/win/loss screens and input
- `main.ts` — hand-in program (copies the game, builds the dossier)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — real renders of the game

MIT licensed; see `LICENSE`.
