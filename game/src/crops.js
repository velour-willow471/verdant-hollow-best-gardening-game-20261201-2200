// Verdant Hollow — what a crop is: its stages, its seasons, its price.
// Pure data and helpers; nothing here touches the screen or the clock.

import { CROPS, CROP_ORDER, FAVOURITE_BOOST, OFF_SEASON_RATE, WINTER_RATE } from './config.js';

export function cropDef(id) {
  return CROPS[id] ?? null;
}

export function cropNames() {
  return CROP_ORDER.map((id) => CROPS[id].name);
}

// How fast this crop grows right now: favourite seasons sprint, winter
// sleeps for most crops, everything else ambles along.
export function growthRate(cropId, seasonId) {
  const def = CROPS[cropId];
  if (!def) return 0;
  if (seasonId === 'winter' && !def.favourites.includes('winter')) return WINTER_RATE;
  if (def.favourites.includes(seasonId)) return FAVOURITE_BOOST;
  return OFF_SEASON_RATE;
}

// Seconds for one growth stage at a rate of 1.
export function stageSeconds(cropId) {
  return CROPS[cropId].stageSeconds;
}

// Stage index from progress: progress runs 0..1 across the whole life of
// the plant; stages split it evenly. The last stage is "ready to harvest".
export function stageOf(cropId, progress) {
  const stages = CROPS[cropId].stages.length;
  if (progress >= 1) return stages - 1;
  return Math.min(stages - 2, Math.floor(progress * (stages - 1)));
}

export function isReady(cropId, progress) {
  return progress >= 1;
}

export function stageLabel(cropId, progress) {
  const def = CROPS[cropId];
  return def.stages[stageOf(cropId, progress)];
}

// A short line for the HUD when a crop is picked: what it is and how it
// likes the season.
export function cropHint(cropId, seasonId) {
  const def = CROPS[cropId];
  if (seasonId === 'winter' && !def.favourites.includes('winter')) {
    return `${def.name} sleeps through winter — plant Moonberry instead.`;
  }
  if (def.favourites.includes(seasonId)) {
    return `${def.name} loves ${seasonId} — it grows fast now.`;
  }
  return `${def.name} grows slowly in ${seasonId}.`;
}
