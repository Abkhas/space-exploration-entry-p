// main.js — THE LAST LIGHTHOUSE: playable loop + deterministic shots.
// `?shot=1..4` renders one fixed shot from state.js (the screenshots).
// Without it, the game plays live: WASD thrusts the ship with drift,
// 1-9 selects a world, ENTER flies the priced leg, SPACE scans at
// MIRROR, E aligns a vane, R dives at MIST or restarts. The live loop
// starts from the cover state (SOL 18, FUEL 57) and moves the same
// numbers the shots show: flying a leg costs its (lane-adjusted) fuel,
// scanning finds the light-lane, aligning all three vanes pays a
// contract, diving at MIST recovers lens shard 2.

import { GAME, LEGS, shotState } from './state.js';
import { worldByName, ROUTE_ORDER } from './worlds.js';
import { W, H, drawShot, drawBackground, drawWorld, drawDarktide, drawShip, drawTopBar, drawBottomBar, drawRouteTable, drawAlignment, text } from './render.js';
import { WORLDS } from './worlds.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fit() {
  canvas.width = W;
  canvas.height = H;
}

const params = new URLSearchParams(location.search);
const shotParam = Number(params.get('shot') || 0);

// ---- deterministic shot mode: one fixed frame, no input, no time ----
if (shotParam >= 1 && shotParam <= 4) {
  fit();
  drawShot(ctx, shotParam);
  statusEl.textContent = `The Last Lighthouse, shot ${shotParam} of 4.`;
} else {
  // ---- live mode ----
  const live = {
    ...structuredClone(shotState(1)),
    lane: false,
    vanes: 2,
    scanned: false,
    dived: false,
    selected: 'CANDLE',
    shipX: 0, shipY: 0, vx: 0, vy: 0,
    mode: 'map',
    message: 'Fly to a world, scan at MIRROR, align the vanes, dive at MIST.',
  };
  const start = worldByName('CANDLE');
  live.shipX = start.x + 52;
  live.shipY = start.y - 18;

  const keys = {};
  addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
    if (e.key === 'Escape') live.mode = 'map';
    if (e.key >= '1' && e.key <= '9') {
      const w = WORLDS[Number(e.key) - 1];
      if (w) live.selected = w.name;
    }
    if (e.key === 'Enter') flySelected();
    if (e.key === ' ') { e.preventDefault(); scanHere(); }
    if (e.key.toLowerCase() === 'e') alignVane();
    if (e.key.toLowerCase() === 'r') diveHere();
  });
  addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

  function legCost(name) {
    const leg = LEGS.find((l) => l.name === name);
    if (!leg) return 0;
    return live.lane ? Math.max(1, leg.cost - 5) : leg.cost;
  }

  function flySelected() {
    const w = worldByName(live.selected);
    if (w.name === 'SHROUD') { live.message = 'SHROUD is lost to the Darktide. That leg is closed.'; return; }
    const cost = legCost(w.name);
    if (live.fuel < cost) { live.message = `Not enough fuel for ${w.name} (${cost}). Scan at MIRROR for the light-lane.`; return; }
    live.fuel -= cost;
    live.sites = Math.min(live.sitesMax, live.sites + 1);
    live.shipX = w.x + 40;
    live.shipY = w.y - 14;
    live.message = `Flew to ${w.name} — ${cost} FUEL. FUEL ${live.fuel}/${GAME.tank}.`;
    if (w.name === 'PRISM' && live.lens >= 3) {
      live.mode = 'arrival';
      live.message = 'PRISM OPENS ITS LIGHT — 18 LAMPS RELIT. THE STARS REMEMBER.';
    }
  }

  function scanHere() {
    if (live.selected !== 'MIRROR' && live.shipX < 560) {
      live.message = 'Fly to MIRROR to run the lens-focus scan.';
      return;
    }
    if (!live.scanned) {
      live.scanned = true;
      live.lane = true;
      live.mode = 'scan';
      live.message = 'SCAN 100% — LIGHT-LANE FOUND. Every leg now costs 5 less fuel.';
    } else live.mode = 'scan';
  }

  function alignVane() {
    if (live.vanes < 3) {
      live.vanes += 1;
      live.message = `Vane ${live.vanes} turned. ${live.vanes}/3 vanes aligned.`;
      if (live.vanes === 3 && live.contracts < live.contractsMax) {
        live.contracts += 1;
        live.message = 'ALL 3 VANES TURNED — a new escort contract pays. CONTRACTS +1.';
      }
    } else live.message = 'All three vanes are turned. The alignment holds.';
  }

  function diveHere() {
    if (live.mode === 'dive') { live.mode = 'map'; return; }
    if (live.selected !== 'MIST') {
      live.message = 'The fog dive is at MIST. Fly there and press R.';
      return;
    }
    if (live.lens < 2) {
      live.lens = 2;
      live.hull = Math.max(0, live.hull - 12);
      live.crew += 4;
      live.lamps = Math.min(live.lampsMax, live.lamps + 3);
      live.dived = true;
      live.mode = 'dive';
      live.message = 'LENS SHARD 2 RECOVERED — THE FOG LENS. HULL −12, CREW +4, LAMPS +3.';
    } else live.mode = 'dive';
  }

  function step() {
    // Thrust with drift: the ship keeps a little of its velocity.
    const acc = 0.35;
    if (keys['w'] || keys['arrowup']) live.vy -= acc;
    if (keys['s'] || keys['arrowdown']) live.vy += acc;
    if (keys['a'] || keys['arrowleft']) live.vx -= acc;
    if (keys['d'] || keys['arrowright']) live.vx += acc;
    live.vx *= 0.96;
    live.vy *= 0.96;
    live.shipX = Math.max(30, Math.min(W - 30, live.shipX + live.vx));
    live.shipY = Math.max(60, Math.min(H - 60, live.shipY + live.vy));
    drawLive();
    requestAnimationFrame(step);
  }

  function drawLive() {
    ctx.clearRect(0, 0, W, H);
    if (live.mode === 'dive') {
      drawShot(ctx, 3);
      return;
    }
    if (live.mode === 'scan') {
      drawShot(ctx, 2);
      return;
    }
    if (live.mode === 'arrival') {
      drawShot(ctx, 4);
      return;
    }
    drawBackground(ctx);
    for (const w of WORLDS) {
      if (w.name === 'PRISM') continue;
      drawWorld(ctx, w, { dim: w.name === 'SHROUD' });
    }
    drawWorld(ctx, worldByName('PRISM'));
    drawDarktide(ctx);
    const sel = worldByName(live.selected);
    ctx.save();
    ctx.strokeStyle = 'rgba(247,232,176,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sel.x, sel.y, sel.r + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    const angle = Math.atan2(live.vy, live.vx) || -0.5;
    drawShip(ctx, live.shipX, live.shipY, angle, 1.35);
    drawTopBar(ctx, live);
    // Live side panels: route + alignment, like the scan shot.
    drawRouteTable(ctx, 918, 66, 326, live.lane);
    drawAlignment(ctx, 918, 398, 326, live.vanes);
    text(ctx, live.message, 36, 578, 12, '#c8a0a0', 'left', true);
    const liveState = { ...live, log: shotState(1).log };
    drawBottomBar(ctx, liveState);
  }

  fit();
  statusEl.textContent = 'The Last Lighthouse: carry the last lens to Prism. WASD thrust, Enter fly, Space scan, E align, R dive.';
  requestAnimationFrame(step);
}
