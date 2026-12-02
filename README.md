# Verdant Hollow

A gardening game for make.fun's best gardening game bounty
(`best-gardening-game-20261201-2200`). Wren the gardener tends twelve beds
through four seasons: plant seeds, water them, pull weeds, shoo beetles,
and harvest at the golden sparkle — then sell the crop, buy more seeds, and
reach the Harvest Festival at the end of Autumn with 150 coins earned.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit
http://localhost:8080). No network requests, no libraries — vanilla JS and
canvas, with WebAudio-synthesised sounds.

- **WASD / arrows** — walk around the garden
- **Click a plot** — plant the selected seed, water dry soil, harvest a ripe
  crop, or pull a weed
- **Click a seed packet** — pick that seed; **click +** on a packet to buy one
- **Click a beetle** — shoo it away before it nibbles your crops down a stage
- **Space** — tend the nearest plot · **1–5** — pick a seed · **P** — pause ·
  **M** — mute

Crops love different seasons: carrots love spring and autumn, tomatoes and
sunflowers love summer, pumpkins love autumn, and moonberries glow through
winter while everything else sleeps. Rain waters every bed for free.

## Layout

- `game/index.html` — page shell
- `game/style.css` — the page shell's look
- `game/src/config.js` — tuning numbers, crops, seasons, garden layout
- `game/src/random.js` — seeded random numbers
- `game/src/crops.js` — crop stages, seasons and growth rates
- `game/src/seasons.js` — the season calendar and weather
- `game/src/garden.js` — beds, plots, seeds, coins and the harvest basket
- `game/src/pests.js` — beetles and weeds
- `game/src/player.js` — Wren: movement and the watering can
- `game/src/render.js` — everything the eye sees, including the HUD
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — sounds, all synthesised in WebAudio
- `game/src/shots.js` — the screenshot scenes behind `?shot=`
- `game/src/main.js` — the loop: boot, screens, input wiring, the day turning
- `main.ts` — the hand-in program (Node 22, standard library only)
- `vendor/makefun-game.ts` — the kit's library, unchanged
- `screenshots/` — four real renders of the game's own code
