# Emberfall Vale — Parcel Courier of the Open Vale

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/lowaxwel-lab/emberfall-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/lowaxwel-lab/emberfall-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

A low-poly 3D open-world game for the make.fun "best open world game" bounty.
You are the vale's parcel courier: pick up parcels at Emberfall Depot and deliver
them to seven landmarks — Golden Windmill, Lantern Lighthouse, Highwatch Castle,
Mirror Lake Pier, Star Observatory, Sunberry Farm and Moth Harbor — on foot or
by scooter, following the ring road, minimap, compass and dotted route markers.
Faster deliveries earn bigger coin bonuses. A full day cycle turns dawn into
noon, golden hour, dusk and a starry night (lighthouse beam included).

The vale is alive: 34 villagers stroll the town sidewalks, market square, ring
road and landmarks; cars and parcel trucks loop the ring road and shuttle the
festival main street under a rainbow gateway arch, string lights and bunting,
past market stalls, a carousel, a turning ferris wheel and a fountain, while
petals drift through the air. A floating quest arrow always points to the goal. Parcel jobs alternate with
landmark **time trials**, 42 collectible **golden stars** hide along the roads
and meadows (+10 coins each), coins buy **scooter upgrades** (U, up to Lv3),
and XP raises your courier level — reach **Level 5** to become **Master
Courier**. Progress (coins, XP, stars, scooter level) saves to localStorage,
and touch devices get a virtual joystick plus ride/jump/upgrade/map buttons.

## Play
Serve `game/` with any static server (`node serve.ts`, then http://localhost:8080).
No build step, no network requests; three.js is vendored at `game/vendor/three.min.js`.

Controls: WASD/arrows move · Shift run · Space jump/brake · E ride scooter ·
U upgrade scooter · drag mouse to look (double-click for pointer lock) ·
wheel zoom · M map · T time of day · touch joystick + buttons on mobile.

## Layout
- `game/src/world.js` — island terrain, ring road + spokes, town, landmarks, nature, sky life
- `game/src/life.js` — villagers, traffic, bunting, market stalls, lamps, fountain, petals, collectible stars, confetti
- `game/src/character.js` — courier, parcel scooter, quest beacon
- `game/src/quests.js` — parcel/time-trial chain, coins, XP/levels, scooter upgrades, Master Courier ending, save data
- `game/src/hud.js` — minimap (with star dots), compass, quest card, XP bar, toasts, banner, full map
- `game/src/input.js` / `audio.js` — keyboard+mouse+touch joystick; procedural WebAudio (wind, birds, chimes)
- `game/src/main.js` — movement, camera, day cycle, star collecting, localStorage save, main loop
- `main.ts` + `vendor/makefun-game.ts` — make.fun hand-in (dossier builder)
- `screenshots/` — four real renders (`?shot=cover|drive|map|sunset` presets)
