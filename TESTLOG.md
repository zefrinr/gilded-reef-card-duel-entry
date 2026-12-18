# Gilded Reef — test log

- Engine simulation (Node, importing `game/src/engine.js` directly):
  40 seeded duels, greedy player vs the Warden AI — every duel finished
  with a winner, no stalls; the Warden's first-draw skip keeps the
  first-move advantage honest.
- Browser play-test (headless Chromium, real page): booted to the title
  screen, started a duel, played creatures through the UI hooks
  (`select` + `tryPlay`), ended turns until a winner was declared —
  victory in 7 turns, score 1020, Warden life 0, mode `over`.
  No page errors and no failed requests (favicon is a `data:` URI).
- Screenshots: served `game/` over local HTTP and rendered the four
  staged states (`?shot=table|title|win|loss`) in Chromium at 1280×720;
  the files in `screenshots/` are those renders. The table shot shows
  the Warden's hand of card backs, your five-card hand with readable
  cost/suit/power/health, all three lanes occupied on both sides, both
  life totals, tide and score; title, victory and defeat shots show
  their screens over the same table.
- Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and
  `screenshots/` and writes `out/dossier.json` with no refusal.
- Offline check: the game loads only `src/main.js`, `src/cards.js`,
  `src/engine.js`, `src/art.js` and `src/audio.js` from its own folder;
  all art is procedural canvas and all sound is generated WebAudio, so
  there are no network requests and no asset files.
