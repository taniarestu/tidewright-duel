# Tidewright Duel

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/taniarestu/tidewright-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/taniarestu/tidewright-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A moonlit harbour card duel against the harbourmaster. Both duelists hold
five cards and a Tide pool that grows every round. The rival's **forecast**
— one suit token per lane — is public before anyone commits, so the duel
is about reading intentions, not guessing.

- **Three dock lanes**: Harbour, Market, Lighthouse. Lane power is
  compared each round; the total margin becomes damage. First life to
  zero sinks (30 life each on Storm).
- **Four suits, two counter pairs**: Wave ⇄ Ember and Stone ⇄ Gale.
  Play into a lane whose forecast shows the opposite suit for **+2 power**.
  Each suit has its own colour and silhouette.
- **Tide Sync**: commit two cards of one suit in a round and your weakest
  lane gains +2, with a glowing link between the synced cards.
- **Specials**: Anchor locks a lane, Squall swaps your other lanes,
  Lantern Tide draws two, Reef Wall blocks 4 damage — plus burns, heals,
  surges and a 32-card catalogue of original harbour cards.
- **Three difficulties** (Calm / Storm / Tempest) change rival life and
  how greedily the AI hunts lane margins, honours its forecast and syncs.
- Original WebAudio harbour sounds (deal, counter chime, hull-thump hits,
  win sting, ambient swell), floating damage numbers, screen shake and
  lantern confetti. Fully offline: no network, no libraries, no assets.

## Play

Open `game/index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8080 --directory game
# then visit http://localhost:8080
```

Keys: `1-5` select a card, `Q` `W` `E` play it to a lane, `Enter` ends
the round, `M` mutes. Add `?seed=N` for a repeatable duel, or
`?shot=cover|title|win|loss&seed=7` for the deterministic scenes.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun library in `vendor/`.

## Layout

- `game/src/duel-engine.js` — pure rules, no DOM
- `game/src/lane-resolution.js` — round scoring and damage
- `game/src/opponent-ai.js` — forecast-honouring rival heuristic
- `game/src/card-catalog.js`, `suit-counters.js` — cards and suit pairs
- `game/src/render-table.js`, `render-cards.js` — the dock table scene
- `game/src/sound-synth.js`, `damage-numbers.js` — audio and flourishes
- `game/src/shot-states.js` — deterministic screenshot scenes

MIT licensed; see `LICENSE`.
