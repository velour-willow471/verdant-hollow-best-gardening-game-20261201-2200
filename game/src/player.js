// Verdant Hollow — Wren the gardener: where she stands, which way she
// faces, and the watering can she always carries. Pure movement and state.

import { GARDENER_SPEED, GARDENER_RADIUS, GARDEN_TOP, GARDEN_BOTTOM, bedRect, BED_COUNT } from './config.js';

export function newGardener() {
  return {
    x: 640, y: 585,
    facing: 1, // 1 faces right, -1 faces left
    moving: false,
    watering: 0, // seconds left of the watering pose
    bob: 0, // walk-cycle phase for the little bounce
  };
}

function blockedByBed(x, y) {
  for (let b = 0; b < BED_COUNT; b++) {
    const r = bedRect(b);
    if (x > r.x - GARDENER_RADIUS + 4 && x < r.x + r.w + GARDENER_RADIUS - 4
      && y > r.y - GARDENER_RADIUS + 6 && y < r.y + r.h + GARDENER_RADIUS - 6) {
      return true;
    }
  }
  return false;
}

// Step the gardener by one frame. keys holds the held direction keys.
export function moveGardener(g, keys, dt) {
  let dx = 0;
  let dy = 0;
  if (keys.left) dx -= 1;
  if (keys.right) dx += 1;
  if (keys.up) dy -= 1;
  if (keys.down) dy += 1;
  if (dx === 0 && dy === 0) {
    g.moving = false;
    return;
  }
  const len = Math.hypot(dx, dy);
  dx /= len;
  dy /= len;
  if (dx !== 0) g.facing = dx > 0 ? 1 : -1;
  const nx = g.x + dx * GARDENER_SPEED * dt;
  const ny = g.y + dy * GARDENER_SPEED * dt;
  // Beds block the way; the fence and the HUD strips bound the garden.
  if (!blockedByBed(nx, g.y)) g.x = nx;
  if (!blockedByBed(g.x, ny)) g.y = ny;
  g.x = Math.max(56, Math.min(1224, g.x));
  g.y = Math.max(GARDEN_TOP + 14, Math.min(GARDEN_BOTTOM - 8, g.y));
  g.moving = true;
  g.bob += dt * 10;
}

export function startWatering(g) {
  g.watering = 0.45;
}

export function tickGardener(g, dt) {
  if (g.watering > 0) g.watering -= dt;
}
