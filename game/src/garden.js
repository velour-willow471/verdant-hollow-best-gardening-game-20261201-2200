// Verdant Hollow — the garden itself: twelve plots in three beds, and the
// wallet, seed pouch and harvest basket that go with them.
// Pure state and rules; drawing lives in render.js.

import {
  BED_COUNT, PLOTS_PER_BED, CROPS, START_COINS, START_SEEDS,
  MOISTURE_DRY_PER_SECOND, MOISTURE_GROWTH_FLOOR, WEED_SLOW,
} from './config.js';
import { growthRate, stageSeconds, isReady } from './crops.js';

export function newPlot() {
  return { crop: null, progress: 0, moisture: 0.55, weed: false };
}

export function newGarden() {
  const plots = [];
  for (let b = 0; b < BED_COUNT; b++) {
    for (let p = 0; p < PLOTS_PER_BED; p++) plots.push(newPlot());
  }
  return {
    plots,
    coins: START_COINS,
    coinsEarned: 0,
    seeds: { ...START_SEEDS },
    harvest: { carrot: 0, tomato: 0, pumpkin: 0, sunflower: 0, moonberry: 0 },
    harvests: 0,
    planted: 0,
    watered: 0,
    weedsPulled: 0,
    beetlesShooed: 0,
  };
}

export function plotAt(garden, bed, plot) {
  return garden.plots[bed * PLOTS_PER_BED + plot];
}

// Advance every plot by dt seconds of garden time.
export function tickGarden(garden, seasonId, dt, raining) {
  for (const plot of garden.plots) {
    if (raining) plot.moisture = 1;
    else plot.moisture = Math.max(0, plot.moisture - MOISTURE_DRY_PER_SECOND * dt);
    if (!plot.crop) continue;
    if (plot.moisture < MOISTURE_GROWTH_FLOOR) continue;
    let rate = growthRate(plot.crop, seasonId);
    if (plot.weed) rate *= WEED_SLOW;
    plot.progress += (rate * dt) / (stageSeconds(plot.crop) * (CROPS[plot.crop].stages.length - 1));
    if (plot.progress > 1) plot.progress = 1;
  }
}

// What a click on a plot does right now, before it is done.
export function plotAction(garden, bed, plot, selectedSeed) {
  const p = plotAt(garden, bed, plot);
  if (p.weed) return 'pull-weed';
  if (!p.crop) return garden.seeds[selectedSeed] > 0 ? 'plant' : 'no-seed';
  if (isReady(p.crop, p.progress)) return 'harvest';
  if (p.moisture < 0.95) return 'water';
  return 'watered-already';
}

// Do the click's action. Returns a short event name for sound and feedback,
// or null when nothing happened.
export function actOnPlot(garden, bed, plot, selectedSeed) {
  const p = plotAt(garden, bed, plot);
  const action = plotAction(garden, bed, plot, selectedSeed);
  if (action === 'pull-weed') {
    p.weed = false;
    garden.weedsPulled += 1;
    return 'pull-weed';
  }
  if (action === 'plant') {
    p.crop = selectedSeed;
    p.progress = 0;
    p.moisture = Math.max(p.moisture, 0.6);
    garden.seeds[selectedSeed] -= 1;
    garden.planted += 1;
    return 'plant';
  }
  if (action === 'harvest') {
    const def = CROPS[p.crop];
    garden.coins += def.sellPrice;
    garden.coinsEarned += def.sellPrice;
    garden.harvest[p.crop] += 1;
    garden.harvests += 1;
    p.crop = null;
    p.progress = 0;
    p.moisture = 0.5;
    return 'harvest';
  }
  if (action === 'water') {
    p.moisture = 1;
    garden.watered += 1;
    return 'water';
  }
  return null;
}

// Buy one seed of a kind. Returns true when the purse covered it.
export function buySeed(garden, cropId) {
  const price = CROPS[cropId].seedPrice;
  if (garden.coins < price) return false;
  garden.coins -= price;
  garden.seeds[cropId] += 1;
  return true;
}

// A weed takes root on a random empty, weed-free plot. Returns the plot it
// took, or null when every plot is already weedy or planted.
export function spawnWeed(garden, rng) {
  const open = [];
  garden.plots.forEach((p, i) => { if (!p.crop && !p.weed) open.push(i); });
  if (open.length === 0) return null;
  const idx = open[Math.floor(rng.next() * open.length)];
  garden.plots[idx].weed = true;
  return idx;
}

// How many plots hold a crop at each stage of growth — the cover shot
// wants several stages on screen at once, and this is how tests check it.
export function stageCounts(garden) {
  const counts = {};
  for (const p of garden.plots) {
    if (!p.crop) continue;
    const stages = CROPS[p.crop].stages.length;
    const stage = p.progress >= 1 ? stages - 1 : Math.min(stages - 2, Math.floor(p.progress * (stages - 1)));
    counts[stage] = (counts[stage] ?? 0) + 1;
  }
  return counts;
}
