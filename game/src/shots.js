// Verdant Hollow — the screenshot scenes behind `?shot=`. Each scene builds
// a fresh garden in a chosen season with crops at several stages of growth,
// so the screenshots are real renders of the game's own code, not staged
// pictures. The game itself never calls these except through main.js.

import { newGarden } from './garden.js';
import { newCalendar } from './seasons.js';
import { newPests, spawnBeetle } from './pests.js';
import { newGardener } from './player.js';
import { makeRng } from './random.js';

// Plant one plot directly: bed and plot are 0-based, progress 0..1.
function plant(state, bed, plot, crop, progress, moisture = 0.9) {
  const p = state.garden.plots[bed * 4 + plot];
  p.crop = crop;
  p.progress = progress;
  p.moisture = moisture;
}

function setSeason(state, season, day, raining = false) {
  state.calendar.season = season;
  state.calendar.day = day;
  state.calendar.dayClock = 14; // mid-morning light
  state.calendar.raining = raining;
  state.calendar.rainLeft = raining ? 20 : 0;
}

export const SHOT_NAMES = ['cover', 'summer', 'autumn', 'winter'];

export function applyShot(state, name) {
  const rng = makeRng(20261201);
  state.garden = newGarden();
  state.calendar = newCalendar();
  state.pests = newPests();
  state.gardener = newGardener();
  state.screen = 'playing';
  state.toast = null;
  state.toastLeft = 0;

  if (name === 'cover') {
    // Spring morning: every bed shows crops at a different stage — seed,
    // sprout, vine and one tomato nearly ready — with the watering can in
    // hand and the season calendar on screen.
    setSeason(state, 0, 2);
    plant(state, 0, 0, 'carrot', 0.12);
    plant(state, 0, 1, 'carrot', 0.45, 0.5);
    plant(state, 0, 2, 'tomato', 0.62);
    plant(state, 0, 3, 'tomato', 0.9, 0.6);
    plant(state, 1, 0, 'sunflower', 0.3);
    plant(state, 1, 1, 'sunflower', 0.7);
    plant(state, 1, 2, 'pumpkin', 0.2, 0.45);
    plant(state, 1, 3, 'moonberry', 0.55);
    plant(state, 2, 0, 'carrot', 0.8);
    plant(state, 2, 1, 'tomato', 0.35);
    state.garden.plots[2 * 4 + 2].weed = true;
    state.garden.coins = 87;
    state.garden.coinsEarned = 47;
    state.garden.harvests = 6;
    state.garden.harvest = { carrot: 3, tomato: 2, pumpkin: 0, sunflower: 1, moonberry: 0 };
    state.garden.seeds = { carrot: 3, tomato: 2, pumpkin: 1, sunflower: 2, moonberry: 1 };
    state.selectedSeed = 'tomato';
    state.gardener.x = 560;
    state.gardener.y = 250;
    state.gardener.facing = 1;
    state.gardener.watering = 0.4;
    state.hint = 'Tomatoes love summer — but spring rain helps them along.';
  } else if (name === 'summer') {
    // High summer: sunflowers in full bloom, a beetle marching in from
    // the hedge, tomatoes on the vine.
    setSeason(state, 1, 3);
    plant(state, 0, 0, 'sunflower', 1);
    plant(state, 0, 1, 'sunflower', 1, 0.6);
    plant(state, 0, 2, 'sunflower', 0.75);
    plant(state, 0, 3, 'tomato', 0.85);
    plant(state, 1, 0, 'tomato', 0.6);
    plant(state, 1, 1, 'tomato', 1, 0.5);
    plant(state, 1, 2, 'pumpkin', 0.4);
    plant(state, 1, 3, 'carrot', 0.5, 0.4);
    plant(state, 2, 0, 'carrot', 1);
    plant(state, 2, 1, 'moonberry', 0.4);
    state.garden.coins = 124;
    state.garden.coinsEarned = 118;
    state.garden.harvests = 14;
    state.garden.harvest = { carrot: 6, tomato: 4, pumpkin: 0, sunflower: 3, moonberry: 1 };
    state.garden.seeds = { carrot: 2, tomato: 3, pumpkin: 2, sunflower: 1, moonberry: 0 };
    state.selectedSeed = 'sunflower';
    state.gardener.x = 700;
    state.gardener.y = 400;
    state.gardener.facing = -1;
    spawnBeetle(state.pests, state.garden, rng);
    state.pests.beetles[0].x = 420;
    state.pests.beetles[0].y = 330;
    state.hint = 'A beetle! Click it to shoo it away from your tomatoes.';
  } else if (name === 'autumn') {
    // Festival eve: pumpkins ready, the basket full, the purse heavy.
    setSeason(state, 2, 5);
    plant(state, 0, 0, 'pumpkin', 1);
    plant(state, 0, 1, 'pumpkin', 1, 0.6);
    plant(state, 0, 2, 'pumpkin', 0.7);
    plant(state, 0, 3, 'carrot', 1);
    plant(state, 1, 0, 'carrot', 1, 0.5);
    plant(state, 1, 1, 'tomato', 0.8);
    plant(state, 1, 2, 'sunflower', 1);
    plant(state, 1, 3, 'moonberry', 0.9);
    plant(state, 2, 0, 'pumpkin', 0.45);
    plant(state, 2, 1, 'carrot', 0.3, 0.45);
    state.garden.coins = 168;
    state.garden.coinsEarned = 162;
    state.garden.harvests = 23;
    state.garden.harvest = { carrot: 9, tomato: 6, pumpkin: 4, sunflower: 3, moonberry: 1 };
    state.garden.seeds = { carrot: 1, tomato: 1, pumpkin: 2, sunflower: 0, moonberry: 1 };
    state.selectedSeed = 'pumpkin';
    state.gardener.x = 480;
    state.gardener.y = 250;
    state.gardener.facing = 1;
    state.hint = 'The Harvest Festival is tomorrow — pick everything ripe!';
  } else if (name === 'winter') {
    // Deep winter: snow on the beds, moonberries glowing, everything else
    // asleep under the snow.
    setSeason(state, 3, 2);
    plant(state, 0, 0, 'moonberry', 0.85);
    plant(state, 0, 1, 'moonberry', 1, 0.7);
    plant(state, 0, 2, 'moonberry', 0.5);
    plant(state, 0, 3, 'carrot', 0.4, 0.3);
    plant(state, 1, 0, 'tomato', 0.2, 0.3);
    plant(state, 1, 1, 'moonberry', 0.65);
    plant(state, 1, 2, 'pumpkin', 0.15, 0.25);
    plant(state, 1, 3, 'sunflower', 0.1, 0.3);
    plant(state, 2, 0, 'moonberry', 0.95);
    plant(state, 2, 1, 'moonberry', 0.35);
    state.garden.coins = 205;
    state.garden.coinsEarned = 199;
    state.garden.harvests = 31;
    state.garden.harvest = { carrot: 11, tomato: 7, pumpkin: 6, sunflower: 4, moonberry: 3 };
    state.garden.seeds = { carrot: 0, tomato: 0, pumpkin: 1, sunflower: 0, moonberry: 3 };
    state.selectedSeed = 'moonberry';
    state.gardener.x = 620;
    state.gardener.y = 400;
    state.gardener.facing = -1;
    state.gardener.watering = 0.35;
    state.hint = 'Moonberries glow through the snow — the only crop that loves winter.';
  }
  return state;
}
