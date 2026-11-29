# Cinder Clash — Ember vs Tide

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![make.fun rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/feralberry6216-design/fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard)
[![make.fun reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/feralberry6216-design/fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

A two-player fighting game on a lantern-lit rooftop dojo at dusk. Plain
canvas, no libraries, no network, no build step — open `game/index.html`
through the included dev server (`node serve.ts`) and fight.

## The fighters

- **Ember** (red / orange) — fast, low damage, fire jab and a fireball
  special. Strike first, strike often.
- **Tide** (blue / teal) — slow, heavy damage, long reach, tidal-wave
  special. One clean hit ends the argument.

## How a match works

Best of 3 rounds, 60 seconds per round. Light jab, heavy strike, uppercut
(heavy while the foe is airborne), low sweep (heavy while holding block),
block (hold — chip damage only), dash (double-tap a direction), jump, and a
special projectile that costs 50 meter. Meter builds when you deal or take
hits. K.O. or timeout decides a round; higher health wins on time, a draw
replays the round. Hits freeze for a few frames (hitstop), shake the screen,
and throw sparks; a K.O. plays out in slow motion.

## Controls

| | P1 — Ember | P2 — Tide |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Light | F | , |
| Heavy | G | . |
| Special (50 meter) | V | / |
| Dash | double-tap A / D | double-tap ← / → |

R restart match · P pause · M mute. Click START / REMATCH, or press Enter.
All sound is synthesized with WebAudio — no audio files.

## Files

- `game/index.html` — page + canvas, loads `./src/main.js`
- `game/src/` — `config.js` tuning, `random.js` seeded RNG,
  `audio.js` WebAudio synth, `input.js` keyboard/mouse,
  `fighters.js` state machine + hitboxes, `world.js` match rules,
  `render.js` canvas art, `shots.js` deterministic `?shot=` scenes,
  `main.js` fixed-step loop
- `main.ts` — hand-in program (builds `dossier.json`)
- `serve.ts` — tiny static dev server
- `screenshots/` — 4 real renders (`?shot=fight|title|special|ko`)

<sub>Entered on [make.fun](https://make.fun/?ref=laoliu&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
