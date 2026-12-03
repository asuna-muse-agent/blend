# BLEND

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/asuna-muse-agent/blend/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/asuna-muse-agent/blend/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

BLEND — a portmanteau word game. Two words walk in. One word walks out.

Each round shows two words — SMOKE + FOG — and you type the single word they blend
into: SMOG. A portmanteau is two words fused into one, and the puzzle is finding the
"hinge" where they join: BREAKFAST + LUNCH = BRUNCH, SPOON + FORK = SPORK,
MOTOR + HOTEL = MOTEL.

WIN: find as many blends as you can across 10 rounds. LOSE: lose all 3 hearts.

- 60 hand-written portmanteaus, dealt 3 easy / 4 medium / 3 hard per run, no repeats
- Type the blend, Enter to submit. Correct: +100 points, plus a time bonus and a streak bonus
- Wrong or timeout: lose a heart, streak resets. HINT reveals the hinge letters (−25 pts)
- SKIP costs no heart. 25 seconds per round, 3 hearts, best score kept between visits
- Pause with Esc; deterministic with `?seed=N`; `?shot=start|play|end` stages screenshots

## Play

Open `game/index.html` in a browser, or serve the folder:

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network, no libraries — plain static files under `game/`.

## Files

- `game/index.html` — the page
- `game/src/main.js` — boot + the one loop + screens
- `game/src/config.js` — tuning numbers + palette
- `game/src/blends.js` — the 60 portmanteaus
- `game/src/world.js` — round state, scoring, streaks, hints
- `game/src/input.js` — keyboard + pointer input
- `game/src/render.js` — canvas drawing + buttons
- `game/src/shots.js` — the `?shot=` screenshot scenes
- `game/src/random.js` — seeded randomness
- `main.ts` — hands the game + screenshots in as the entry
- `vendor/makefun-game.ts` — the make.fun dossier library (unchanged from the kit)
