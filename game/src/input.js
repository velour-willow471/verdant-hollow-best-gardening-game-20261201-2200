// Verdant Hollow — keyboard and mouse: which keys are held, where the
// pointer is, and what a click means. The main loop asks this module what
// the player just did; it never changes game state itself.

import { CROP_ORDER, plotRect, BED_COUNT, PLOTS_PER_BED } from './config.js';

export function newInput() {
  return {
    keys: { left: false, right: false, up: false, down: false },
    mouse: { x: 0, y: 0 },
    // One-shot actions the main loop consumes each frame.
    pressed: new Set(),
    clicked: null, // {x, y} in canvas pixels, or null
  };
}

const KEY_MAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
};

export function attachInput(input, canvas, handlers) {
  window.addEventListener('keydown', (e) => {
    const dir = KEY_MAP[e.code];
    if (dir) {
      input.keys[dir] = true;
      e.preventDefault();
    }
    if (e.code === 'Enter' || e.code === 'Space') {
      input.pressed.add(e.code);
      e.preventDefault();
    }
    if (e.code === 'KeyP') input.pressed.add('KeyP');
    if (e.code === 'KeyM') input.pressed.add('KeyM');
    if (e.code.startsWith('Digit')) {
      const n = Number(e.code.slice(5));
      if (n >= 1 && n <= CROP_ORDER.length) handlers.selectSeed(CROP_ORDER[n - 1]);
    }
  });
  window.addEventListener('keyup', (e) => {
    const dir = KEY_MAP[e.code];
    if (dir) input.keys[dir] = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    input.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * canvas.width;
    const y = ((e.clientY - r.top) / r.height) * canvas.height;
    input.clicked = { x, y };
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

// Which plot, if any, holds the canvas point (x, y).
export function plotAtPoint(x, y) {
  for (let b = 0; b < BED_COUNT; b++) {
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      const r = plotRect(b, p);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { bed: b, plot: p };
    }
  }
  return null;
}

// Which seed packet, if any, holds the canvas point (x, y). The packet
// rects are recorded by the renderer each frame.
export function packetAtPoint(state, x, y) {
  for (const id of CROP_ORDER) {
    const r = state.packetRects[id];
    if (!r) continue;
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      const nearPlus = Math.hypot(x - r.plusX, y - r.plusY) < 14;
      return { id, plus: nearPlus };
    }
  }
  return null;
}
