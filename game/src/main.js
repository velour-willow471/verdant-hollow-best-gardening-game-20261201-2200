// Verdant Hollow — the loop: boot, screens, input wiring, the day turning.
// This is the only module that knows about the DOM and the clock; the game
// rules live in the modules it calls.

import { DAY_SECONDS, FESTIVAL_GOAL_COINS, WEED_SPAWN_SECONDS, plotRect, BED_COUNT, PLOTS_PER_BED } from './config.js';
import { newGarden, tickGarden, actOnPlot, buySeed, spawnWeed } from './garden.js';
import { newCalendar, tickCalendar, closeFestival, seasonName } from './seasons.js';
import { newPests, tickPests, shooBeetle } from './pests.js';
import { newGardener, moveGardener, tickGardener, startWatering } from './player.js';
import { makeRng } from './random.js';
import { cropHint } from './crops.js';
import { newInput, attachInput, plotAtPoint, packetAtPoint } from './input.js';
import { newAudio, ensureAudio, sfx } from './audio.js';
import { drawFrame } from './render.js';
import { applyShot, SHOT_NAMES } from './shots.js';

const SEASON_IDS = ['spring', 'summer', 'autumn', 'winter'];

export function newState() {
  return {
    garden: newGarden(),
    calendar: newCalendar(),
    pests: newPests(),
    gardener: newGardener(),
    rng: makeRng((Date.now() % 2147483647) || 7),
    selectedSeed: 'carrot',
    screen: 'title',
    hint: 'Plant a seed, water it, and watch it grow.',
    toast: null,
    toastLeft: 0,
    packetRects: {},
    festivalGoalMet: false,
    shot: null,
    audio: newAudio(),
  };
}

function say(state, message, seconds = 2.2) {
  state.toast = message;
  state.toastLeft = seconds;
}

function selectSeed(state, id) {
  state.selectedSeed = id;
  state.hint = cropHint(id, SEASON_IDS[state.calendar.season]);
}

// Report one tending action with its sound and its floating note.
function reportAction(state, event, beforeCoins) {
  if (event === 'plant') {
    sfx.plant(state.audio);
    say(state, `Planted a ${state.selectedSeed} seed.`);
  } else if (event === 'water') {
    startWatering(state.gardener);
    sfx.water(state.audio);
    say(state, 'Watered — the soil drinks it in.');
  } else if (event === 'harvest') {
    sfx.harvest(state.audio);
    say(state, `Harvested! +${state.garden.coins - beforeCoins} coins.`);
  } else if (event === 'pull-weed') {
    sfx.weed(state.audio);
    say(state, 'Pulled a weed — the bed breathes again.');
  } else if (event === 'no-seed') {
    sfx.deny(state.audio);
    say(state, `No ${state.selectedSeed} seeds left — click + to buy one.`);
  }
}

function handleClick(state, x, y) {
  // The seed pouch comes first: a packet, or its little buy button.
  const packet = packetAtPoint(state, x, y);
  if (packet) {
    if (packet.plus) {
      if (buySeed(state.garden, packet.id)) {
        sfx.coin(state.audio);
        say(state, `Bought a ${packet.id} seed.`);
      } else {
        sfx.deny(state.audio);
        say(state, 'Not enough coins for that seed yet.');
      }
    } else {
      selectSeed(state, packet.id);
      sfx.plant(state.audio);
    }
    return;
  }
  // A beetle under the pointer gets shooed before anything else.
  if (shooBeetle(state.pests, x, y)) {
    state.garden.beetlesShooed += 1;
    sfx.shoo(state.audio);
    say(state, 'Shooed the beetle away!');
    return;
  }
  // Otherwise the click tends a plot.
  const hit = plotAtPoint(x, y);
  if (!hit) return;
  const before = state.garden.coins;
  const event = actOnPlot(state.garden, hit.bed, hit.plot, state.selectedSeed);
  reportAction(state, event, before);
}

// Space tends the plot nearest the gardener, within reach.
function handleSpace(state) {
  const g = state.gardener;
  let best = null;
  let bestD = 150;
  for (let b = 0; b < BED_COUNT; b++) {
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      const r = plotRect(b, p);
      const d = Math.hypot(r.x + r.w / 2 - g.x, r.y + r.h / 2 - g.y);
      if (d < bestD) { bestD = d; best = { bed: b, plot: p }; }
    }
  }
  if (!best) return;
  const before = state.garden.coins;
  const event = actOnPlot(state.garden, best.bed, best.plot, state.selectedSeed);
  reportAction(state, event, before);
}

function tickPlaying(state, dt) {
  const wasRaining = state.calendar.raining;
  const event = tickCalendar(state.calendar, dt, state.rng);
  if (state.calendar.raining && !wasRaining) {
    sfx.rainStart(state.audio);
    say(state, 'Rain! Every bed is watered for free.');
  }
  tickGarden(state.garden, SEASON_IDS[state.calendar.season], dt, state.calendar.raining);
  const eaten = tickPests(state.pests, state.garden, dt, state.rng);
  if (eaten.length > 0) say(state, 'A beetle nibbled a crop down a stage!');
  state.pests.weedIn -= dt;
  if (state.pests.weedIn <= 0) {
    state.pests.weedIn = WEED_SPAWN_SECONDS + state.rng.next() * 10;
    if (spawnWeed(state.garden, state.rng) !== null) say(state, 'A weed sprouted in an empty bed.');
  }
  moveGardener(state.gardener, state.input.keys, dt);
  tickGardener(state.gardener, dt);
  if (state.toastLeft > 0) state.toastLeft -= dt;
  if (event === 'day') {
    sfx.dayChime(state.audio);
    say(state, `${seasonName(state.calendar)} — day ${state.calendar.day}.`);
  } else if (event === 'festival') {
    state.festivalGoalMet = state.garden.coinsEarned >= FESTIVAL_GOAL_COINS;
    state.screen = 'festival';
    sfx.festival(state.audio);
  } else if (event === 'year') {
    sfx.dayChime(state.audio);
    say(state, `Year ${state.calendar.year} begins — a fresh garden!`, 3);
  }
}

export function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const state = newState();
  state.input = newInput();
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot && SHOT_NAMES.includes(shot)) {
    state.shot = shot;
    applyShot(state, shot);
  }
  attachInput(state.input, canvas, { selectSeed: (id) => selectSeed(state, id) });

  // The play-test hook: the driver can read and poke the live state.
  window.__verdant = state;

  let last = performance.now();
  let t = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    const pressed = state.input.pressed;
    if (pressed.has('KeyM')) {
      state.audio.muted = !state.audio.muted;
      say(state, state.audio.muted ? 'Sound off.' : 'Sound on.');
    }
    if (pressed.has('KeyP') && (state.screen === 'playing' || state.screen === 'paused')) {
      state.screen = state.screen === 'playing' ? 'paused' : 'playing';
    }
    if (state.screen === 'title' && (pressed.has('Enter') || state.input.clicked)) {
      ensureAudio(state.audio);
      state.screen = 'playing';
      sfx.dayChime(state.audio);
      state.input.clicked = null;
    } else if (state.screen === 'festival' && (pressed.has('Enter') || state.input.clicked)) {
      closeFestival(state.calendar);
      state.screen = 'playing';
      state.input.clicked = null;
    } else if (state.screen === 'playing' && state.input.clicked) {
      ensureAudio(state.audio);
      handleClick(state, state.input.clicked.x, state.input.clicked.y);
      state.input.clicked = null;
    } else if (state.screen === 'playing' && pressed.has('Space')) {
      handleSpace(state);
    }
    pressed.clear();
    // A screenshot scene holds still: the clock, the crops and the pests
    // do not advance, so the shot is the scene the maker set.
    if (state.screen === 'playing' && !state.shot) tickPlaying(state, dt);
    drawFrame(ctx, state, t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return state;
}

boot();
