// render.js — THE LAST LIGHTHOUSE: layered canvas 2D.
// Every world is painted in three layers (surface, light/shadow, halo)
// so it reads as a place, not a disc. The palette is PALE GOLD + IVORY
// LIGHT against SLATE-GREY FOG: PRISM is a huge pale-gold ringed giant
// with refraction rays, SV LAMPLIGHT carries a visible lamp beam, and
// THE DARKTIDE is a textured fog wall closing from the right edge.
// All four shots render from the same code at 1280×720.

import { GAME, LEGS, DILEMMA, ALIGNMENT, FRONT, shotState, ledgerLine } from './state.js';
import { WORLDS, worldByName, ROUTE_ORDER, PRISM_MOONS } from './worlds.js';

export const W = 1280;
export const H = 720;

const IVORY = '#e8e0c8';
const DIM = '#9a938a';
const GOLD = '#f2d98c';
const GOLD_DARK = '#d9a94f';
const PANEL = 'rgba(8,12,18,0.86)';
const PANEL_LINE = 'rgba(217,169,79,0.65)';
const FOG = '#6b7a88';

export function text(ctx, s, x, y, size = 13, color = IVORY, align = 'left', bold = false) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px monospace`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

export function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PANEL_LINE;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (title) {
    ctx.fillStyle = 'rgba(217,169,79,0.18)';
    ctx.fillRect(x, y, w, 22);
    text(ctx, title, x + 10, y + 15, 12, GOLD, 'left', true);
  }
}

function wrap(ctx, s, maxW, size = 13) {
  ctx.font = `${size}px monospace`;
  const words = s.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; }
    else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

// ---- background: slate sky, three star layers, nebula blobs, vignette ----
export function drawBackground(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0b0e14');
  g.addColorStop(0.55, '#0a0d12');
  g.addColorStop(1, '#0d0f14');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Deterministic stars: a fixed pseudo-random scatter from a seeded walk.
  let seed = 1234567;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let layer = 0; layer < 3; layer++) {
    const n = [90, 60, 35][layer];
    const a = [0.5, 0.75, 1][layer];
    const r = [0.8, 1.1, 1.6][layer];
    for (let i = 0; i < n; i++) {
      const x = rnd() * W, y = rnd() * H;
      ctx.fillStyle = `rgba(232,224,200,${a * (0.4 + rnd() * 0.6)})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Nebula blobs: faint gold and slate veils, never over the map centre.
  const blobs = [
    [1050, 90, 150, 'rgba(242,217,140,0.05)'],
    [180, 620, 170, 'rgba(107,122,136,0.07)'],
    [700, 60, 120, 'rgba(201,168,217,0.04)'],
  ];
  for (const [x, y, r, c] of blobs) {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, c);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Vignette.
  const v = ctx.createRadialGradient(640, 360, 300, 640, 360, 760);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

// ---- one world, three layers ----
export function drawWorld(ctx, w, opts = {}) {
  const { dim = false, label = true } = opts;
  const { x, y, r } = w;
  ctx.save();
  if (dim) ctx.globalAlpha = 0.45;
  // Halo.
  if (w.halo) {
    const hg = ctx.createRadialGradient(x, y, r * 0.9, x, y, r * 1.7);
    hg.addColorStop(0, w.halo);
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Surface: layered bands.
  const sg = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  w.bands.forEach((c, i) => sg.addColorStop(i / (w.bands.length - 1), c));
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // Bands: horizontal stripes clipped to the disc.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = Math.max(2, r * 0.08);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.arc(x, y + i * r * 0.42, r * 1.15, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }
  // Night side: dark limb on the lower right, with lamp lights.
  const ng = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  ng.addColorStop(0, 'rgba(0,0,0,0)');
  ng.addColorStop(0.55, 'rgba(0,0,0,0)');
  ng.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = ng;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  drawWorldLights(ctx, w);
  ctx.restore();
  // Ring for ringed worlds.
  if (w.ring) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.32);
    ctx.strokeStyle = w.ring;
    ctx.globalAlpha = dim ? 0.35 : 0.8;
    ctx.lineWidth = Math.max(2, r * 0.07);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.55, r * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // PRISM refraction: light rays fanning from the disc.
  if (w.lights === 'prism') {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = dim ? 0.3 : 0.85;
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * 0.42 + i * Math.PI * 0.14;
      const len = r * (1.9 + (i % 2) * 0.5);
      const lg = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
      lg.addColorStop(0, 'rgba(247,232,176,0.5)');
      lg.addColorStop(1, 'rgba(247,232,176,0)');
      ctx.strokeStyle = lg;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.restore();
    // PRISM's moons.
    for (const m of PRISM_MOONS) {
      const mx = x + Math.cos(m.a) * r * 1.55;
      const my = y + Math.sin(m.a) * r * 0.34 * 1.55 - 6;
      ctx.fillStyle = '#d9c98a';
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, m.label, mx, my - m.r - 4, 10, DIM, 'center');
    }
  }
  if (label) {
    // SHROUD sits inside the fog at the right edge: right-align its
    // label and note so neither runs off the frame.
    const lx = w.name === 'SHROUD' ? 1260 : x;
    const align = w.name === 'SHROUD' ? 'right' : 'center';
    text(ctx, w.name, lx, y - r - 8, 13, IVORY, align, true);
    if (w.note) text(ctx, w.note, lx, y + r + 16, 11, DIM, align);
  }
  ctx.restore();
}

// Small light marks on the night side, per world kind.
function drawWorldLights(ctx, w) {
  const { x, y, r } = w;
  const dot = (dx, dy, c = '#ffe9a8') => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x + dx * r, y + dy * r, Math.max(1.5, r * 0.045), 0, Math.PI * 2);
    ctx.fill();
  };
  if (w.lights === 'flame') {
    // One great flame licking off the night side.
    ctx.save();
    ctx.translate(x + r * 0.55, y + r * 0.45);
    const fg = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.5);
    fg.addColorStop(0, 'rgba(255,220,120,0.95)');
    fg.addColorStop(0.5, 'rgba(242,169,59,0.5)');
    fg.addColorStop(1, 'rgba(242,169,59,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.28, r * 0.5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (w.lights === 'flare') {
    // Solar-flare arcs off the limb.
    ctx.strokeStyle = 'rgba(255,217,138,0.8)';
    ctx.lineWidth = 2.5;
    for (const [a0, a1] of [[-0.4, 0.5], [0.9, 1.7], [2.2, 2.9]]) {
      ctx.beginPath();
      ctx.arc(x, y, r * 1.18, a0, a1);
      ctx.stroke();
    }
    dot(0.55, -0.5);
    dot(0.7, 0.2);
  } else if (w.lights === 'mirror') {
    // A bright reflected glint.
    const gg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x - r * 0.3, y - r * 0.35, r * 0.5);
    gg.addColorStop(0, 'rgba(255,255,255,0.9)');
    gg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (w.lights === 'twilight') {
    // A violet dusk band across the disc.
    ctx.fillStyle = 'rgba(140,100,190,0.5)';
    ctx.fillRect(x - r, y - r * 0.12, r * 2, r * 0.24);
    dot(0.4, 0.55, '#e8c8ff');
    dot(-0.5, 0.6, '#e8c8ff');
  } else if (w.lights === 'mist') {
    // Fog curls on the surface.
    ctx.strokeStyle = 'rgba(220,228,235,0.35)';
    ctx.lineWidth = 3;
    for (const oy of [-0.3, 0.05, 0.4]) {
      ctx.beginPath();
      ctx.arc(x, y + oy * r, r * 0.8, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  } else if (w.lights === 'lost') {
    // No lights at all: the fog took its lamp. A dark cross mark.
    ctx.strokeStyle = 'rgba(20,22,26,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.4, y - r * 0.4);
    ctx.lineTo(x + r * 0.4, y + r * 0.4);
    ctx.moveTo(x + r * 0.4, y - r * 0.4);
    ctx.lineTo(x - r * 0.4, y + r * 0.4);
    ctx.stroke();
  } else {
    dot(0.5, 0.5);
    dot(0.65, 0.1);
    dot(0.3, 0.65);
  }
}

// ---- THE DARKTIDE: a textured fog wall closing from the right edge ----
export function drawDarktide(ctx, x0 = 1150) {
  ctx.save();
  // Fog body: stacked translucent grey blobs.
  const blobs = [
    [1180, 120, 130], [1230, 260, 160], [1170, 420, 150], [1240, 580, 140],
    [1120, 200, 90], [1130, 500, 100], [1200, 60, 90], [1210, 680, 110],
  ];
  for (const [x, y, r] of blobs) {
    const fg = ctx.createRadialGradient(x, y, 0, x, y, r);
    fg.addColorStop(0, 'rgba(107,122,136,0.55)');
    fg.addColorStop(0.7, 'rgba(107,122,136,0.28)');
    fg.addColorStop(1, 'rgba(107,122,136,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Swirl arcs inside the fog.
  ctx.strokeStyle = 'rgba(200,210,220,0.35)';
  ctx.lineWidth = 2;
  for (const [x, y, r, a0, a1] of [
    [1190, 180, 55, 0.3, 2.4], [1210, 380, 70, 2.0, 4.2],
    [1180, 560, 60, 4.0, 5.8], [1150, 300, 45, 1.2, 3.4],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, r, a0, a1);
    ctx.stroke();
  }
  // Hard edge on the fog's near side.
  const eg = ctx.createLinearGradient(x0 - 60, 0, x0 + 40, 0);
  eg.addColorStop(0, 'rgba(107,122,136,0)');
  eg.addColorStop(1, 'rgba(107,122,136,0.5)');
  ctx.fillStyle = eg;
  ctx.fillRect(x0 - 60, 0, 180, H);
  text(ctx, 'THE DARKTIDE', 1264, 52, 13, '#c8d2dc', 'right', true);
  text(ctx, 'fog that swallows light', 1264, 70, 10, DIM, 'right');
  ctx.restore();
}

// ---- SV LAMPLIGHT: shaded hull, lit windows, lamp-beam cone, plume ----
export function drawShip(ctx, x, y, angle = -0.5, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  // Lamp beam: a gold cone ahead of the ship.
  const beam = ctx.createLinearGradient(14, 0, 150, 0);
  beam.addColorStop(0, 'rgba(247,232,176,0.55)');
  beam.addColorStop(1, 'rgba(247,232,176,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(14, -4);
  ctx.lineTo(150, -26);
  ctx.lineTo(150, 26);
  ctx.lineTo(14, 4);
  ctx.closePath();
  ctx.fill();
  // Engine plume.
  const plume = ctx.createLinearGradient(-14, 0, -52, 0);
  plume.addColorStop(0, 'rgba(255,200,90,0.9)');
  plume.addColorStop(1, 'rgba(255,200,90,0)');
  ctx.fillStyle = plume;
  ctx.beginPath();
  ctx.moveTo(-12, -5);
  ctx.lineTo(-52, 0);
  ctx.lineTo(-12, 5);
  ctx.closePath();
  ctx.fill();
  // Hull: a shaded dart.
  const hg = ctx.createLinearGradient(-14, -8, 16, 8);
  hg.addColorStop(0, '#8a93a3');
  hg.addColorStop(0.5, '#d9dee8');
  hg.addColorStop(1, '#5a6270');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -9);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,24,30,0.8)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Lit windows.
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(6, -3, 1.8, 0, Math.PI * 2);
  ctx.arc(2, 3, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Drift vector.
  ctx.strokeStyle = 'rgba(242,217,140,0.7)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(-44, 14);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

// ---- top bar: title left, SOL + deadline right ----
export function drawTopBar(ctx, s) {
  ctx.fillStyle = 'rgba(8,12,18,0.9)';
  ctx.fillRect(0, 0, W, 40);
  ctx.strokeStyle = PANEL_LINE;
  ctx.beginPath();
  ctx.moveTo(0, 40.5);
  ctx.lineTo(W, 40.5);
  ctx.stroke();
  text(ctx, 'THE LAST LIGHTHOUSE — SV LAMPLIGHT · CAPTAIN ILYA MAREK', 16, 26, 14, GOLD, 'left', true);
  text(ctx, `SOL ${s.sol} · RELIGHT DUE SOL ${GAME.deadline}`, 1264, 26, 13, IVORY, 'right', true);
}

// ---- bottom bar: ledger line + discovery log ----
export function drawBottomBar(ctx, s, y = 588) {
  ctx.fillStyle = 'rgba(8,12,18,0.9)';
  ctx.fillRect(0, y, W, H - y);
  ctx.strokeStyle = PANEL_LINE;
  ctx.beginPath();
  ctx.moveTo(0, y + 0.5);
  ctx.lineTo(W, y + 0.5);
  ctx.stroke();
  text(ctx, ledgerLine(s), 16, y + 24, 13, IVORY, 'left', true);
  text(ctx, 'DISCOVERY LOG', 16, y + 50, 11, GOLD, 'left', true);
  s.log.forEach((line, i) => text(ctx, line, 16, y + 70 + i * 19, 12, DIM));
}

// ---- route lines between worlds on the map ----
function drawRouteLines(ctx, highlight) {
  ctx.save();
  ctx.strokeStyle = 'rgba(242,217,140,0.4)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 5]);
  for (let i = 0; i < ROUTE_ORDER.length - 1; i++) {
    const a = worldByName(ROUTE_ORDER[i]);
    const b = worldByName(ROUTE_ORDER[i + 1]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  // The lost SHROUD leg: dashed grey, crossed.
  const m = worldByName('MIST');
  const sh = worldByName('SHROUD');
  ctx.strokeStyle = 'rgba(107,122,136,0.6)';
  ctx.beginPath();
  ctx.moveTo(m.x, m.y);
  ctx.lineTo(sh.x, sh.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200,80,60,0.9)';
  ctx.lineWidth = 2;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(sh.x - 10, sh.y - 10);
  ctx.lineTo(sh.x + 10, sh.y + 10);
  ctx.moveTo(sh.x + 10, sh.y - 10);
  ctx.lineTo(sh.x - 10, sh.y + 10);
  ctx.stroke();
  ctx.restore();
  if (highlight) {
    const a = worldByName(highlight);
    ctx.save();
    ctx.strokeStyle = 'rgba(247,232,176,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(a.x, a.y, a.r + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

// ---- ROUTE — TEN PRICED LEGS table ----
export function drawRouteTable(ctx, x, y, w, lane) {
  const h = 34 + LEGS.length * 20 + 30;
  panel(ctx, x, y, w, h, 'ROUTE — TEN PRICED LEGS');
  let yy = y + 42;
  for (const leg of LEGS) {
    const cost = lane ? Math.max(1, leg.cost - 5) : leg.cost;
    const label = `${leg.n}  ${leg.name}`;
    const costStr = lane ? `${cost}  (−5 LANE)` : `${cost}`;
    text(ctx, label, x + 10, yy, 12, leg.lost ? '#8a7a72' : IVORY);
    text(ctx, costStr, x + w - 10, yy, 12, leg.lost ? '#8a7a72' : GOLD, 'right');
    yy += 20;
  }
  const total = LEGS.reduce((s, l) => s + (lane ? Math.max(1, l.cost - 5) : l.cost), 0);
  ctx.strokeStyle = 'rgba(217,169,79,0.4)';
  ctx.beginPath();
  ctx.moveTo(x + 10, yy + 2);
  ctx.lineTo(x + w - 10, yy + 2);
  ctx.stroke();
  text(ctx, `ROUTE TOTAL ${total} FUEL vs TANK ${GAME.tank}`, x + 10, yy + 22, 12, GOLD, 'left', true);
}

// ---- PRISM ALIGNMENT board ----
export function drawAlignment(ctx, x, y, w, turned) {
  const h = 34 + 3 * 20 + 52;
  panel(ctx, x, y, w, h, ALIGNMENT.title);
  let yy = y + 42;
  ALIGNMENT.vanes.forEach((v, i) => {
    const done = i < turned;
    text(ctx, done ? `✓ ${v.replace(' HOLDING [E]', ' TURNED')}` : v, x + 10, yy, 12, done ? GOLD : IVORY);
    yy += 20;
  });
  text(ctx, ALIGNMENT.payoff, x + 10, yy + 6, 11, DIM);
  text(ctx, ALIGNMENT.clock, x + 10, yy + 24, 11, '#c8a0a0', 'left', true);
}

// ---- dilemma box (cover only) ----
function drawDilemma(ctx, x, y, w) {
  const lines = wrap(ctx, DILEMMA.text, w - 20, 13);
  const h = 30 + lines.length * 19 + 24 + 44;
  panel(ctx, x, y, w, h, 'ONE LAMP, ONE CHOICE');
  let yy = y + 44;
  for (const line of lines) { text(ctx, line, x + 10, yy, 13, IVORY); yy += 19; }
  text(ctx, DILEMMA.math, x + 10, yy + 6, 13, GOLD, 'left', true);
  yy += 30;
  // Two named priced options as separate boxes.
  const bw = (w - 30) / 2;
  for (const [i, opt] of [DILEMMA.safe, DILEMMA.gamble].entries()) {
    const bx = x + 10 + i * (bw + 10);
    ctx.fillStyle = i === 0 ? 'rgba(242,217,140,0.14)' : 'rgba(107,122,136,0.16)';
    ctx.fillRect(bx, yy, bw, 40);
    ctx.strokeStyle = i === 0 ? GOLD : FOG;
    ctx.strokeRect(bx + 0.5, yy + 0.5, bw - 1, 39);
    text(ctx, `${opt.key} ${opt.label}`, bx + 8, yy + 16, 12, i === 0 ? GOLD : IVORY, 'left', true);
    text(ctx, opt.note, bx + 8, yy + 33, 10, DIM);
  }
}

// ================= the four shots =================

function drawMapScreen(ctx, s, opts) {
  drawBackground(ctx);
  drawRouteLines(ctx, opts.highlight);
  for (const w of WORLDS) {
    if (w.name === 'PRISM') continue; // drawn big, after the small worlds
    const dim = w.name === 'SHROUD';
    drawWorld(ctx, w, { dim });
  }
  drawWorld(ctx, worldByName('PRISM'));
  drawDarktide(ctx);
  const shipW = worldByName(s.ship);
  const angle = Math.atan2(
    (worldByName(opts.next || 'PRISM').y - shipW.y),
    (worldByName(opts.next || 'PRISM').x - shipW.x),
  );
  drawShip(ctx, shipW.x + (opts.shipDx || 0), shipW.y + (opts.shipDy || 0), angle, 1.35);
  drawTopBar(ctx, s);
}

function drawCover(ctx) {
  const s = shotState(1);
  drawMapScreen(ctx, s, { highlight: 'CANDLE', next: 'MIRROR', shipDx: 52, shipDy: -18 });
  // PRISM's note sits above its disc; the cover dilemma lives bottom-left.
  drawDilemma(ctx, 36, 408, 600);
  // Front status strip under the map.
  text(ctx, 'THE DARKTIDE TOOK SHROUD · THREATENS MIST IN 4 DAYS · FLARE IN 6 DAYS', 36, 578, 12, '#c8a0a0', 'left', true);
  drawBottomBar(ctx, s);
}

export function drawScan(ctx, s = shotState(2)) {
  drawMapScreen(ctx, s, { highlight: 'MIRROR', next: 'FLARE', shipDx: 56, shipDy: -14 });
  // Scan rings around MIRROR + the answer banner. Four rings, wide
  // enough to read as a found current, not a halo.
  const m = worldByName('MIRROR');
  ctx.save();
  ctx.strokeStyle = 'rgba(247,232,176,0.9)';
  ctx.lineWidth = 2;
  for (const rr of [m.r + 14, m.r + 28, m.r + 44, m.r + 64]) {
    ctx.beginPath();
    ctx.arc(m.x, m.y, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  panel(ctx, 380, 52, 420, 116, 'LENS-FOCUS SCAN — MIRROR');
  text(ctx, 'SCAN 100% — LIGHT-LANE FOUND', 400, 94, 14, GOLD, 'left', true);
  text(ctx, 'Every leg now costs 5 less fuel.', 400, 116, 12, IVORY);
  text(ctx, 'The lane bends every leg toward PRISM.', 400, 136, 12, IVORY);
  text(ctx, s.scoopLine || 'FUEL SCOOP READY +10 FUEL at DAWN', 400, 156, 12, DIM);
  drawRouteTable(ctx, 918, 66, 326, s.lane ?? true);
  drawAlignment(ctx, 918, 398, 326, s.vanes ?? 2);
  drawBottomBar(ctx, s);
}

export function drawDive(ctx, s = shotState(3)) {
  // Full-bleed fog: dark slate, layered fog, the lamp beam cutting down.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0d1117');
  g.addColorStop(1, '#131a22');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Fog layers drifting across the trench.
  for (const [x, y, r, a] of [
    [200, 180, 220, 0.16], [520, 120, 260, 0.13], [900, 200, 240, 0.16],
    [320, 420, 260, 0.14], [760, 460, 280, 0.13], [1120, 380, 240, 0.15],
    [640, 620, 300, 0.12], [80, 520, 200, 0.14],
  ]) {
    const fg = ctx.createRadialGradient(x, y, 0, x, y, r);
    fg.addColorStop(0, `rgba(140,155,170,${a})`);
    fg.addColorStop(1, 'rgba(140,155,170,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fog motes: bright dust in the beam.
  let seed = 987654;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let i = 0; i < 70; i++) {
    const x = 380 + rnd() * 480, y = 120 + rnd() * 420;
    ctx.fillStyle = `rgba(247,232,176,${0.25 + rnd() * 0.55})`;
    ctx.beginPath();
    ctx.arc(x, y, 1 + rnd() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // The diving bell + lamp beam, top centre. The cable starts below
  // the top bar so it never crosses the title.
  const bx = 620, by = 150;
  const beam = ctx.createLinearGradient(bx, by, bx + 60, 560);
  beam.addColorStop(0, 'rgba(247,232,176,0.5)');
  beam.addColorStop(1, 'rgba(247,232,176,0.03)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(bx - 16, by + 10);
  ctx.lineTo(bx + 130, 560);
  ctx.lineTo(bx - 70, 560);
  ctx.lineTo(bx + 16, by + 10);
  ctx.closePath();
  ctx.fill();
  // Bell: a small brass diving bell on its cable.
  ctx.strokeStyle = 'rgba(200,210,220,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bx, 40);
  ctx.lineTo(bx, by - 14);
  ctx.stroke();
  const bg = ctx.createLinearGradient(bx - 22, by - 20, bx + 22, by + 20);
  bg.addColorStop(0, '#d9b96a');
  bg.addColorStop(1, '#8a6d2e');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(bx, by, 22, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(bx, by + 2, 7, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'SV LAMPLIGHT — DIVING BELL', bx, by - 30, 11, IVORY, 'center', true);
  // The glowing lens shard, bottom centre in the beam.
  const sx = 620, sy = 520;
  const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 90);
  sg.addColorStop(0, 'rgba(247,232,176,0.85)');
  sg.addColorStop(0.4, 'rgba(247,232,176,0.25)');
  sg.addColorStop(1, 'rgba(247,232,176,0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(sx, sy, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f7e8b0';
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(0.5);
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(20, 0);
  ctx.lineTo(0, 34);
  ctx.lineTo(-20, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  text(ctx, 'A LENS SHARD, HIDING IN THE FOG', sx, sy + 62, 12, IVORY, 'center', true);
  // Depth ruler, right side.
  panel(ctx, 1150, 120, 110, 380, 'FOG DEPTH');
  const marks = [0, 300, 600, 900, 1200];
  marks.forEach((d, i) => {
    const yy = 170 + i * 72;
    ctx.strokeStyle = 'rgba(232,224,200,0.6)';
    ctx.beginPath();
    ctx.moveTo(1160, yy);
    ctx.lineTo(1172, yy);
    ctx.stroke();
    text(ctx, `${d}M`, 1180, yy + 4, 11, IVORY);
  });
  // Depth marker at 1,200m.
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(1150, 458);
  ctx.lineTo(1162, 452);
  ctx.lineTo(1162, 464);
  ctx.closePath();
  ctx.fill();
  text(ctx, 'VISIBILITY 38%', 1205, 480, 11, GOLD, 'center', true);
  // Banner + dive log.
  panel(ctx, 36, 96, 480, 84, 'FOG DIVE — MIST');
  text(ctx, 'LENS SHARD 2 RECOVERED — THE FOG LENS', 52, 132, 14, GOLD, 'left', true);
  text(ctx, 'THE LIGHT REMEMBERS THE WAY HOME · LENS 2/3', 52, 154, 12, IVORY);
  text(ctx, s.diveLine || '', 52, 172, 12, DIM);
  drawTopBar(ctx, s);
  drawBottomBar(ctx, s);
}

export function drawArrival(ctx, s = shotState(4)) {
  drawMapScreen(ctx, s, { highlight: 'PRISM', next: 'PRISM', shipDx: 180, shipDy: 40 });
  panel(ctx, 380, 52, 420, 96, 'PRISM — ARRIVAL');
  text(ctx, 'PRISM OPENS ITS LIGHT', 400, 90, 16, GOLD, 'left', true);
  text(ctx, '18 LAMPS RELIT — THE STARS REMEMBER', 400, 114, 13, IVORY, 'left', true);
  text(ctx, 'LENS SHARD 3 at TWILIGHT · THE LENS IS WHOLE · LENS 3/3', 400, 134, 12, DIM);
  drawRouteTable(ctx, 918, 66, 326, s.lane ?? true);
  drawAlignment(ctx, 918, 398, 326, s.vanes ?? 3);
  // The lens archive, bottom-left: all three shards named with where
  // they were found — the arrival's proof that the relic is whole.
  panel(ctx, 36, 430, 400, 108, 'THE LENS — WHOLE');
  text(ctx, '✓ SHARD 1 — THE LAST LENS-CHART · CANDLE', 52, 470, 12, IVORY);
  text(ctx, '✓ SHARD 2 — THE FOG LENS · MIST, 1,200M', 52, 489, 12, IVORY);
  text(ctx, '✓ SHARD 3 — TWILIGHT', 52, 508, 12, IVORY);
  text(ctx, 'LENS 3/3 — THE LENS IS WHOLE', 52, 528, 12, GOLD, 'left', true);
  // Arrival seal: clear floor above the bottom bar, not over CANDLE.
  text(ctx, 'PRESS R TO SAIL AGAIN', 640, 578, 12, GOLD, 'center', true);
  drawBottomBar(ctx, s);
}

export function drawShot(ctx, n) {
  ctx.clearRect(0, 0, W, H);
  if (n === 1) drawCover(ctx);
  else if (n === 2) drawScan(ctx);
  else if (n === 3) drawDive(ctx);
  else drawArrival(ctx);
}
