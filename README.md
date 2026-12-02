[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Supa24/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Supa24/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# Shardstorm — Prism Warden Arena

An original arena arcade game for the make.fun "Make the best arcade game"
bounty. Pilot the Prism Warden in a neon arena: shatter the shard swarms,
bank their sparks, and chase combo multipliers while your hull lasts.

## Play

Open `game/index.html` in a desktop browser (any static server works;
`node serve.ts` serves it at http://localhost:8080). No build step, no network:
every file the game loads lives under `game/`.

- **WASD / arrow keys** — fly
- **Mouse** — aim; **click / hold, or Space** — fire
- **P / Esc** — pause · **M** — mute · **Enter** — start / instant restart

Sparks dropped by shattered enemies raise your COMBO multiplier (up to x8) if
you collect them quickly — greed pays, but every dive into the swarm risks
hull. Waves escalate: shardlings swarm, darts telegraph and lunge, weavers
swerve, and blooms split into shardlings when they break. Three hull hearts;
the game-over screen shows your final score and wave.

## Layout

- `game/` — the game as static files (`index.html` + ES modules under `src/`,
  one job each: config, random, input, audio, waves, sprites, particles,
  world, render, shots, main)
- `screenshots/` — real renders of the game, staged deterministically by
  `game/src/shots.js` (`?shot=title|play|wave|over&seed=N`)
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with `vendor/makefun-game.ts`
- `vendor/makefun-game.ts` — the make.fun kit's dossier library, unchanged

## Hand in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed; see LICENSE.
