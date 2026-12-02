// Verdant Hollow — everything the eye sees: the garden, the gardener with
// her watering can, the crops at every stage, and the HUD with the season
// calendar, the seed pouch and the harvest basket. Canvas 2D, no assets.

import {
  CANVAS_W, CANVAS_H, HUD_TOP_H, HUD_BOTTOM_H, GARDEN_TOP, GARDEN_BOTTOM,
  BED_COUNT, PLOTS_PER_BED, BED_X, BED_W, CROPS, CROP_ORDER, SEASONS,
  DAYS_PER_SEASON, DAY_SECONDS, plotRect, bedRect,
} from './config.js';
import { stageOf, isReady } from './crops.js';

// --- small drawing helpers -------------------------------------------------

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = '700') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// --- the garden floor ------------------------------------------------------

function drawGround(ctx, state, t) {
  const season = SEASONS[state.calendar.season];
  // Sky-tinted grass.
  const g = ctx.createLinearGradient(0, GARDEN_TOP, 0, GARDEN_BOTTOM);
  g.addColorStop(0, season.id === 'winter' ? '#cfe0d8' : '#8fc96a');
  g.addColorStop(1, season.id === 'winter' ? '#b9cfc4' : '#6db35a');
  ctx.fillStyle = g;
  ctx.fillRect(0, GARDEN_TOP, CANVAS_W, GARDEN_BOTTOM - GARDEN_TOP);
  // Mown stripes.
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) ctx.fillRect(i * 160, GARDEN_TOP, 80, GARDEN_BOTTOM - GARDEN_TOP);
  }
  // The fence around the garden.
  ctx.strokeStyle = '#8a6b46';
  ctx.lineWidth = 5;
  ctx.strokeRect(28, GARDEN_TOP + 6, CANVAS_W - 56, GARDEN_BOTTOM - GARDEN_TOP - 12);
  ctx.fillStyle = '#a8845c';
  for (let x = 28; x <= CANVAS_W - 28; x += 64) {
    ctx.fillRect(x - 3, GARDEN_TOP + 2, 6, 14);
    ctx.fillRect(x - 3, GARDEN_BOTTOM - 16, 6, 14);
  }
  // The pond, bottom right, where the can is refilled.
  ctx.fillStyle = '#5fa8d3';
  ctx.beginPath();
  ctx.ellipse(1170, 578, 62, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3f7ea6';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.ellipse(1152, 572, 22, 6, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // The scarecrow, standing guard by the first bed.
  drawScarecrow(ctx, 62, 300, t);
  // A few border flowers for colour.
  const flowers = ['#f2a0c0', '#f2d05c', '#c09bf2', '#f28c8c'];
  for (let i = 0; i < 10; i++) {
    const fx = 44 + i * 132;
    const fy = GARDEN_BOTTOM - 26;
    ctx.fillStyle = flowers[i % flowers.length];
    ctx.beginPath();
    ctx.arc(fx, fy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f7a34';
    ctx.fillRect(fx - 1, fy + 4, 2, 8);
  }
}

function drawScarecrow(ctx, x, y, t) {
  const sway = Math.sin(t * 1.2) * 0.06;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.strokeStyle = '#7a5a34';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(0, 34);
  ctx.moveTo(-22, -14);
  ctx.lineTo(22, -14);
  ctx.stroke();
  // Straw hat.
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.arc(0, -38, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-18, -46, 36, 5);
  // Patchwork shirt.
  ctx.fillStyle = '#7a9cc6';
  ctx.fillRect(-20, -16, 40, 26);
  ctx.fillStyle = '#c65b4e';
  ctx.fillRect(-20, -16, 14, 12);
  ctx.fillStyle = '#e8c96a';
  ctx.fillRect(6, 2, 14, 8);
  ctx.restore();
}

// --- beds, plots and crops ---------------------------------------------------

function drawPlot(ctx, state, bed, plot, t) {
  const p = state.garden.plots[bed * PLOTS_PER_BED + plot];
  const r = plotRect(bed, plot);
  const wet = p.moisture;
  // Soil: darker and richer the wetter it is.
  const base = Math.round(96 + wet * 30);
  ctx.fillStyle = `rgb(${base + 22}, ${Math.round(base * 0.72)}, ${Math.round(base * 0.45)})`;
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(60,35,15,0.35)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const fy = r.y + (r.h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(r.x + 8, fy);
    ctx.lineTo(r.x + r.w - 8, fy);
    ctx.stroke();
  }
  // Moisture sheen.
  if (wet > 0.75) {
    ctx.fillStyle = 'rgba(90,140,200,0.18)';
    rr(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 8);
    ctx.fill();
  }
  if (p.weed) drawWeed(ctx, r.x + r.w - 34, r.y + 22, t);
  if (p.crop) drawCrop(ctx, p, r, t);
  // A ready crop sparkles so it cannot be missed.
  if (p.crop && isReady(p.crop, p.progress)) {
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2 - 6;
    const tw = 0.5 + 0.5 * Math.sin(t * 5);
    ctx.fillStyle = `rgba(255,240,150,${0.5 + 0.5 * tw})`;
    for (const [sx, sy] of [[-46, -18], [46, -18], [0, -30]]) {
      ctx.beginPath();
      ctx.arc(cx + sx, cy + sy, 3 + tw * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWeed(ctx, x, y, t) {
  const sway = Math.sin(t * 2 + x) * 0.08;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.strokeStyle = '#2f6b2f';
  ctx.lineWidth = 3;
  for (const a of [-0.5, 0, 0.5]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(Math.sin(a) * 8, -12, Math.sin(a) * 14, -24);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCrop(ctx, p, r, t) {
  const def = CROPS[p.crop];
  const stage = stageOf(p.crop, p.progress);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2 + 8;
  const sway = Math.sin(t * 1.6 + r.x * 0.05) * 0.05;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(sway);
  if (stage === 0) {
    // A seed: two tiny leaves breaking the soil.
    ctx.fillStyle = def.leaf;
    ctx.beginPath();
    ctx.ellipse(-5, -4, 6, 3, -0.5, 0, Math.PI * 2);
    ctx.ellipse(5, -4, 6, 3, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 1) {
    // Sprout: a small green shoot.
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(2, -12, 0, -20);
    ctx.stroke();
    ctx.fillStyle = def.leaf;
    for (const a of [-0.7, 0.7]) {
      ctx.beginPath();
      ctx.ellipse(Math.sin(a) * 10, -14, 8, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p.crop === 'carrot' && stage === 2) {
    drawLeafyTop(ctx, def, 3);
    // Carrot shoulders peeking out of the soil.
    ctx.fillStyle = def.colour;
    ctx.beginPath();
    ctx.ellipse(-8, 2, 7, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(9, 3, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.crop === 'sunflower' && stage >= 2) {
    ctx.strokeStyle = '#4d8f2f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -34);
    ctx.stroke();
    drawLeafyTop(ctx, def, 2);
    // The flower head.
    ctx.fillStyle = '#f2c230';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 15, -40 + Math.sin(a) * 15, 7, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4a1f';
    ctx.beginPath();
    ctx.arc(0, -40, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.crop === 'moonberry' && stage >= 2) {
    drawLeafyTop(ctx, def, 3);
    if (stage >= 3) {
      // Glowing berries.
      const glow = 0.6 + 0.4 * Math.sin(t * 3);
      ctx.fillStyle = `rgba(178,146,255,${glow})`;
      for (const [bx, by] of [[-12, -16], [10, -20], [2, -10]]) {
        ctx.beginPath();
        ctx.arc(bx, by, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // Tomato / pumpkin vines and fruit, and the ready stage of everything.
    drawLeafyTop(ctx, def, stage >= 3 ? 4 : 3);
    if (stage >= 3) {
      const fruitR = p.crop === 'pumpkin' ? 13 : 7;
      ctx.fillStyle = def.colour;
      const spots = p.crop === 'pumpkin' ? [[0, -8]] : [[-12, -12], [10, -16], [2, -6]];
      for (const [fx, fy] of spots) {
        ctx.beginPath();
        ctx.arc(fx, fy, fruitR, 0, Math.PI * 2);
        ctx.fill();
      }
      if (p.crop === 'pumpkin') {
        ctx.strokeStyle = 'rgba(120,60,10,0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(0, 4);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawLeafyTop(ctx, def, leaves) {
  ctx.fillStyle = def.leaf;
  for (let i = 0; i < leaves; i++) {
    const a = -Math.PI / 2 + (i - (leaves - 1) / 2) * 0.7;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * 12, Math.sin(a) * 12 - 6, 10, 5, a, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBeds(ctx, state, t) {
  for (let b = 0; b < BED_COUNT; b++) {
    const r = bedRect(b);
    ctx.fillStyle = '#7a5a34';
    rr(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 14);
    ctx.fill();
    ctx.fillStyle = '#8a6b46';
    rr(ctx, r.x - 6, r.y - 6, r.w + 12, 12, 7);
    ctx.fill();
    for (let p = 0; p < PLOTS_PER_BED; p++) drawPlot(ctx, state, b, p, t);
  }
}

// --- beetles ------------------------------------------------------------------

function drawBeetles(ctx, state, t) {
  for (const b of state.pests.beetles) {
    const wob = Math.sin(t * 8 + b.x * 0.1) * 2;
    ctx.save();
    ctx.translate(b.x, b.y + wob * 0.3);
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b4a8f';
    ctx.beginPath();
    ctx.ellipse(-3, -2, 6, 4, -0.4, 0, Math.PI * 2);
    ctx.ellipse(4, -2, 6, 4, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 8, -4);
      ctx.lineTo(s * 14, -9);
      ctx.moveTo(s * 8, 2);
      ctx.lineTo(s * 14, 6);
      ctx.stroke();
    }
    ctx.restore();
    if (!b.fleeing) {
      text(ctx, '!', b.x, b.y - 20, 16, '#e04040', 'center', '900');
    }
  }
}

// --- the gardener --------------------------------------------------------------

function drawGardener(ctx, g, t) {
  const bob = g.moving ? Math.sin(g.bob) * 2 : Math.sin(t * 2) * 1;
  ctx.save();
  ctx.translate(g.x, g.y + bob * 0.4);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.fillStyle = '#5a4632';
  const step = g.moving ? Math.sin(g.bob) * 5 : 0;
  ctx.fillRect(-8 + step, 4, 6, 12);
  ctx.fillRect(2 - step, 4, 6, 12);
  // Apron body.
  ctx.fillStyle = '#4f7a3f';
  rr(ctx, -13, -12, 26, 18, 8);
  ctx.fill();
  ctx.fillStyle = '#e8dcc0';
  rr(ctx, -9, -10, 18, 12, 5);
  ctx.fill();
  // Head and straw hat.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(0, -20, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.arc(0, -24, 10, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-17, -26, 34, 4);
  // The watering can, always in hand, tilted while watering.
  const canX = g.facing * 16;
  const tilt = g.watering > 0 ? -0.7 : -0.25;
  ctx.save();
  ctx.translate(canX, -2);
  ctx.rotate(tilt * g.facing);
  ctx.fillStyle = '#7a9cc6';
  rr(ctx, -9, -7, 18, 13, 4);
  ctx.fill();
  ctx.strokeStyle = '#5a7aa6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(g.facing * 9, -4);
  ctx.lineTo(g.facing * 20, -10);
  ctx.stroke();
  ctx.fillStyle = '#5a7aa6';
  ctx.beginPath();
  ctx.arc(g.facing * 21, -11, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Water drops while watering.
  if (g.watering > 0) {
    ctx.fillStyle = 'rgba(120,180,230,0.9)';
    for (let i = 0; i < 5; i++) {
      const dx = g.facing * (24 + i * 5);
      const dy = -8 + ((t * 90 + i * 13) % 26);
      ctx.beginPath();
      ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// --- weather -------------------------------------------------------------------

function drawWeather(ctx, state, t) {
  const cal = state.calendar;
  if (cal.raining) {
    ctx.strokeStyle = 'rgba(160,200,240,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const x = ((i * 173 + t * 320) % 1400) - 60;
      const y = ((i * 97 + t * 520) % 760) - 20;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 16);
      ctx.stroke();
    }
  }
  if (SEASONS[cal.season].id === 'winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 36; i++) {
      const x = (i * 211 + t * 24) % 1300 - 10;
      const y = (i * 149 + t * 46) % 740 - 10;
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// --- the HUD --------------------------------------------------------------------

function drawTopBar(ctx, state) {
  const cal = state.calendar;
  const season = SEASONS[cal.season];
  ctx.fillStyle = '#3d2f22';
  ctx.fillRect(0, 0, CANVAS_W, HUD_TOP_H);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(0, HUD_TOP_H - 4, CANVAS_W, 4);

  // The season calendar: one row, four seasons, six day-dots each.
  text(ctx, 'Verdant Hollow', 20, 20, 22, '#f2e6c8');
  text(ctx, `Year ${cal.year} · ${season.name} · Day ${cal.day} of ${DAYS_PER_SEASON}`, 20, 46, 14, '#cbb98f');
  const calY = 70;
  let cx = 20;
  for (let s = 0; s < 4; s++) {
    const sd = SEASONS[s];
    const active = s === cal.season;
    ctx.fillStyle = active ? sd.color : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(cx + 8, calY, active ? 9 : 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, sd.icon, cx + 8, calY, 11, '#3d2f22', 'center');
    text(ctx, sd.name, cx + 22, calY, 11, active ? '#ffffff' : 'rgba(255,255,255,0.55)', 'left');
    for (let d = 1; d <= DAYS_PER_SEASON; d++) {
      const dx = cx + 74 + (d - 1) * 12;
      const done = s < cal.season || (s === cal.season && d < cal.day);
      const today = s === cal.season && d === cal.day;
      ctx.fillStyle = today ? '#ffffff' : done ? sd.color : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(dx, calY, today ? 5 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (s === 2) text(ctx, '🎃 Festival', 640, 74, 10, '#f2b234', 'center');
    cx += 152;
  }

  // The day's sun arc: how far through the day we are.
  const dp = cal.dayClock / DAY_SECONDS;
  const sx = 640;
  const sy = 58;
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sx, sy, 22, Math.PI, 0);
  ctx.stroke();
  const ang = Math.PI - dp * Math.PI;
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(sx + Math.cos(ang) * 22, sy - Math.sin(ang) * 22, 7, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, cal.raining ? '🌧 Rain — the beds drink free!' : '☀️ A fine day in the hollow', sx, 26, 13, '#f2e6c8', 'center');

  // The coin purse and the harvest tally.
  text(ctx, `🪙 ${state.garden.coins} coins`, 1260, 26, 20, '#ffd94d', 'right');
  text(ctx, `🧺 ${state.garden.harvests} harvested · ${state.garden.coinsEarned} earned`, 1260, 52, 13, '#f2e6c8', 'right');
  text(ctx, state.hint, 1260, 74, 12, '#9fd08a', 'right');
}

function drawBottomBar(ctx, state) {
  const y0 = CANVAS_H - HUD_BOTTOM_H;
  ctx.fillStyle = '#3d2f22';
  ctx.fillRect(0, y0, CANVAS_W, HUD_BOTTOM_H);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(0, y0, CANVAS_W, 4);
  text(ctx, 'SEED POUCH — click a packet to plant it · click + to buy one', 20, y0 + 16, 12, '#cbb98f');
  // Seed packets.
  let x = 20;
  for (const id of CROP_ORDER) {
    const def = CROPS[id];
    const owned = state.garden.seeds[id];
    const selected = state.selectedSeed === id;
    const w = 124;
    const h = 56;
    const y = y0 + 26;
    ctx.fillStyle = selected ? '#5a7a3f' : '#574431';
    rr(ctx, x, y, w, h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3;
      rr(ctx, x, y, w, h, 8);
      ctx.stroke();
    }
    // Packet art: a little sprout in the crop's colour.
    ctx.fillStyle = def.colour;
    ctx.beginPath();
    ctx.arc(x + 20, y + 28, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.leaf;
    ctx.beginPath();
    ctx.ellipse(x + 20, y + 14, 6, 3, -0.6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, def.name, x + 36, y + 18, 12, '#f2e6c8');
    text(ctx, owned > 0 ? `×${owned} seeds` : `sold out · ${def.seedPrice} coins`, x + 36, y + 38, 10, owned > 0 ? '#9fd08a' : '#e0a050');
    // The buy button.
    ctx.fillStyle = owned > 0 && state.garden.coins >= def.seedPrice ? '#6b8f4f' : '#4a3a28';
    ctx.beginPath();
    ctx.arc(x + w - 13, y + 14, 10, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '+', x + w - 13, y + 15, 14, '#ffffff', 'center');
    state.packetRects[id] = { x, y, w, h, plusX: x + w - 13, plusY: y + 14 };
    x += w + 10;
  }
  // The harvest basket, right side.
  const bx = 700;
  text(ctx, 'HARVEST BASKET', bx, y0 + 16, 12, '#cbb98f');
  let hx = bx;
  for (const id of CROP_ORDER) {
    const def = CROPS[id];
    const n = state.garden.harvest[id];
    ctx.fillStyle = '#574431';
    rr(ctx, hx, y0 + 26, 100, 56, 8);
    ctx.fill();
    ctx.fillStyle = def.colour;
    ctx.beginPath();
    ctx.arc(hx + 16, y0 + 54, 9, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, def.name, hx + 30, y0 + 44, 11, '#f2e6c8');
    text(ctx, `×${n} · ${def.sellPrice} coins`, hx + 30, y0 + 64, 10, n > 0 ? '#9fd08a' : '#8a7a62');
    hx += 108;
  }
  // Controls reminder.
  text(ctx, 'WASD move · Click a plot to plant / water / harvest / pull weeds · Click a beetle to shoo it · P pause', 20, y0 + 89, 10, '#8a7a62');
}

// --- overlays -------------------------------------------------------------------

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(30,22,12,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  text(ctx, '🌻 Verdant Hollow 🌻', 640, 150, 52, '#f2e6c8', 'center');
  text(ctx, 'A garden game of four seasons', 640, 200, 20, '#cbb98f', 'center');
  const lines = [
    'Plant seeds in the beds, water them, and watch them grow —',
    'carrots love spring, tomatoes and sunflowers love summer,',
    'pumpkins love autumn, and moonberries glow through winter.',
    '',
    'Rain waters everything for free. Weeds choke empty plots.',
    'Beetles nibble your crops — click them to shoo them away.',
    'Harvest at the golden sparkle and sell for coins to buy more seeds.',
    'The Harvest Festival comes at the end of Autumn. Earn 150 coins by then!',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 250 + i * 26, 16, '#f2e6c8', 'center', '400'));
  text(ctx, 'Click or press Enter to start digging', 640, 520, 20, '#ffd94d', 'center');
  text(ctx, 'WASD / arrows to walk · mouse to tend the garden · 1–5 pick a seed · P pauses', 640, 556, 14, '#cbb98f', 'center');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(30,22,12,0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  text(ctx, 'Paused — the garden waits', 640, 340, 34, '#f2e6c8', 'center');
  text(ctx, 'Press P to keep digging', 640, 390, 16, '#cbb98f', 'center');
}

function drawFestival(ctx, state) {
  ctx.fillStyle = 'rgba(30,22,12,0.78)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  text(ctx, '🎃 The Harvest Festival 🎃', 640, 170, 44, '#ffd94d', 'center');
  const g = state.garden;
  const goal = state.festivalGoalMet ? 'You earned the Golden Sheaf!' : 'The Golden Sheaf waits for next year.';
  text(ctx, goal, 640, 225, 20, '#f2e6c8', 'center');
  const rows = [
    `Coins earned this year: ${g.coinsEarned}`,
    `Crops harvested: ${g.harvests}`,
    `Seeds planted: ${g.planted} · Beds watered: ${g.watered}`,
    `Weeds pulled: ${g.weedsPulled} · Beetles shooed: ${g.beetlesShooed}`,
  ];
  rows.forEach((row, i) => text(ctx, row, 640, 285 + i * 30, 17, '#f2e6c8', 'center', '400'));
  text(ctx, 'Winter is coming — moonberries still grow in the snow.', 640, 450, 16, '#cbb98f', 'center');
  text(ctx, 'Click or press Enter to walk into Winter', 640, 500, 20, '#ffd94d', 'center');
}

// --- the frame -------------------------------------------------------------------

export function drawFrame(ctx, state, t) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  const season = SEASONS[state.calendar.season];
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawGround(ctx, state, t);
  drawBeds(ctx, state, t);
  drawBeetles(ctx, state, t);
  drawGardener(ctx, state.gardener, t);
  drawWeather(ctx, state, t);
  drawTopBar(ctx, state);
  drawBottomBar(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'paused') drawPaused(ctx);
  else if (state.screen === 'festival') drawFestival(ctx, state);
  // A floating note after each action, fading away.
  if (state.toast && state.toastLeft > 0) {
    ctx.globalAlpha = Math.min(1, state.toastLeft);
    text(ctx, state.toast, 640, 130, 20, '#ffffff', 'center');
    ctx.globalAlpha = 1;
  }
}
