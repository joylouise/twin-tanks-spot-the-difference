# Twin Tanks — Midnight Aquarium

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/joylouise/twin-tanks-spot-the-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/joylouise/twin-tanks-spot-the-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

A spot-the-difference game built for the make.fun bounty
[best-spot-the-difference-game-20261216-0400](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
on [make.fun](https://make.fun).

Two aquarium tanks sit side by side, almost twins. Somewhere they disagree: a creature
missing, a colour swapped, something moved, grown, re-striped — or one bubble too many.
Click either tank to ring a difference in **both** panels, watch the big counter of how
many are left, and clear all six tanks of the Midnight Aquarium.

## The six tanks

1. **Coral Reef** — 7 differences in warm shallows
2. **Kelp Forest** — 8 differences behind tall green curtains
3. **Jellyfish Gallery** — 8 differences under moonlit bells
4. **Koi Garden** — 9 differences in a still, patterned pond
5. **Penguin Cove** — 9 differences under aurora skies
6. **Deep-Sea Trench** — 10 differences in the glow-lit dark

## How to play

- **Click / tap either tank** on a difference: it rings in both panels, sparkles, and the
  remaining counter drops. The checklist at the bottom names each find.
- **Wrong click**: red X, −75 points, and your combo streak breaks.
- **Combo**: consecutive finds pay 300, 350, 400… points.
- **Hint** (button or `H`): a pulsing ring in both tanks, −150 points, 3 per tank.
- **Timer vs par**: the pressure bar fills toward par; beat par with no hints and few
  mistakes for three stars. Progress and best scores are saved in the browser.
- **Hover** for a 1.9× magnifier lens. **Keyboard**: arrows move the reticle, `Tab`
  switches tank, `Enter` marks, `P` pauses, `M` mutes.
- Sound is synthesized live with WebAudio — chimes, bubbles and a soft underwater pad.
  Every creature and backdrop is procedural Canvas 2D art; there are no image, font or
  audio files and the game makes no network requests.

## Run it

Requires Node.js 22.18 or later (only for the local server and hand-in program; the game
itself is static files).

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`.

## Hand-in program

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with the kit's vendored
`vendor/makefun-game.ts`, unchanged. Screenshots live in `screenshots/` (first by name is
the cover); `shots.json` lists the staged `?shot=` modes that produced them.

## Layout

- `game/index.html`, `game/style.css` — page shell
- `game/src/levels.js` — the six tanks and their differences
- `game/src/scenes.js` — tank backdrops and decoration
- `game/src/painters.js` — procedural creatures, plants and props
- `game/src/logic.js` — pure rules: guessing, hints, combo, stars
- `game/src/audio.js` — synthesized sound
- `game/src/main.js` — screens, HUD, input, overlays
- `game/src/rng.js` — seeded randomness so both tanks paint identically
- `main.ts`, `serve.ts`, `vendor/makefun-game.ts` — hand-in and local server

## License

MIT — see [LICENSE](LICENSE).
