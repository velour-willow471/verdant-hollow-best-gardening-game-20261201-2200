// Verdant Hollow — the garden's pests: beetles that crawl in from the
// hedge and nibble crops down a stage, and the weeds the garden module
// plants. Pure state and movement; drawing lives in render.js.

import { BEETLE_MAX, BEETLE_SPEED, BEETLE_NIBBLE_SECONDS, PLOTS_PER_BED, CROPS } from './config.js';
import { plotRect } from './config.js';

export function newPests() {
  return { beetles: [], spawnIn: 14, weedIn: 12 };
}

// A beetle: a position, the plot it is marching to, and how long it has
// been chewing there.
export function spawnBeetle(pests, garden, rng) {
  if (pests.beetles.length >= BEETLE_MAX) return null;
  const growing = [];
  garden.plots.forEach((p, i) => { if (p.crop && p.progress < 1) growing.push(i); });
  if (growing.length === 0) return null;
  const target = growing[Math.floor(rng.next() * growing.length)];
  const r = plotRect(Math.floor(target / PLOTS_PER_BED), target % PLOTS_PER_BED);
  const edge = rng.pick(['left', 'right', 'top']);
  const start = edge === 'left'
    ? { x: -20, y: r.y + r.h / 2 }
    : edge === 'right'
      ? { x: 1300, y: r.y + r.h / 2 }
      : { x: r.x + r.w / 2, y: -20 };
  const beetle = {
    x: start.x, y: start.y,
    target,
    tx: r.x + r.w / 2, ty: r.y + r.h / 2,
    nibble: 0, fleeing: false,
  };
  pests.beetles.push(beetle);
  return beetle;
}

// Move beetles, let them eat, and roll the next spawn. Returns the plot
// indexes a beetle just ate a stage from (for feedback).
export function tickPests(pests, garden, dt, rng) {
  const eaten = [];
  pests.spawnIn -= dt;
  if (pests.spawnIn <= 0) {
    pests.spawnIn = 18 + rng.next() * 16;
    spawnBeetle(pests, garden, rng);
  }
  for (const b of pests.beetles) {
    const dx = b.tx - b.x;
    const dy = b.ty - b.y;
    const dist = Math.hypot(dx, dy);
    const step = BEETLE_SPEED * dt * (b.fleeing ? 2.2 : 1);
    if (dist > 4) {
      b.x += (dx / dist) * Math.min(step, dist);
      b.y += (dy / dist) * Math.min(step, dist);
    } else if (!b.fleeing) {
      b.nibble += dt;
      if (b.nibble >= BEETLE_NIBBLE_SECONDS) {
        b.nibble = 0;
        const plot = garden.plots[b.target];
        if (plot.crop && plot.progress > 0) {
          const stages = CROPS[plot.crop].stages.length;
          plot.progress = Math.max(0, plot.progress - 1 / (stages - 1));
          eaten.push(b.target);
        }
      }
    }
  }
  // Beetles that fled off the canvas are gone; so are beetles whose crop
  // was harvested out from under them.
  pests.beetles = pests.beetles.filter((b) => {
    if (b.fleeing && (b.x < -30 || b.x > 1310 || b.y < -30 || b.y > 750)) return false;
    if (!b.fleeing && (!garden.plots[b.target].crop || garden.plots[b.target].progress >= 1)) {
      // Nothing left to eat here: wander off to another crop.
      const growing = [];
      garden.plots.forEach((p, i) => { if (p.crop && p.progress < 1) growing.push(i); });
      if (growing.length === 0) return false;
      b.target = growing[Math.floor(rng.next() * growing.length)];
      const r = plotRect(Math.floor(b.target / PLOTS_PER_BED), b.target % PLOTS_PER_BED);
      b.tx = r.x + r.w / 2;
      b.ty = r.y + r.h / 2;
      b.nibble = 0;
    }
    return true;
  });
  return eaten;
}

// A click at (x, y) shooes the nearest beetle within reach. Returns true
// when one was shooed.
export function shooBeetle(pests, x, y) {
  let best = null;
  let bestDist = 34;
  for (const b of pests.beetles) {
    if (b.fleeing) continue;
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < bestDist) { best = b; bestDist = d; }
  }
  if (!best) return false;
  best.fleeing = true;
  // Run for the nearest edge of the garden.
  const left = best.x < 640;
  best.tx = left ? -40 : 1320;
  best.ty = best.y;
  best.nibble = 0;
  return true;
}
