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
import { W, H, drawShot, drawScan, drawDive, drawArrival, drawBackground, drawWorld, drawDarktide, drawShip, drawTopBar, drawBottomBar, drawRouteTable, drawAlignment, text } from './render.js';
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
  // One live state, played forward: the win is reachable — MIRROR scan,
  // MIST dive (shard 2), TWILIGHT (shard 3), DAWN scoop (+10 FUEL once),
  // then PRISM with the whole lens. Every screen the live loop shows is
  // drawn from this state, never from the frozen shot states.
  const live = {
    ...structuredClone(shotState(1)),
    lane: false,
    vanes: 2,
    scanned: false,
    dived: false,
    scooped: false,
    current: 'CANDLE',
    lastLeg: null,
    selected: 'CANDLE',
    shipX: 0, shipY: 0, vx: 0, vy: 0,
    mode: 'map',
    message: 'Fly to a world, scan at MIRROR, align the vanes, dive at MIST.',
  };
  const start = worldByName('CANDLE');
  live.shipX = start.x + 52;
  live.shipY = start.y - 18;

  function appendLog(line) {
    live.log.push(`SOL ${live.sol} — ${line}`);
    if (live.log.length > 3) live.log = live.log.slice(-3);
  }

  // The live screens are the shot layouts drawn from the live numbers.
  function liveStateFor(shot) {
    return {
      ...shotState(shot),
      sol: live.sol, fuel: live.fuel, hull: live.hull, crew: live.crew,
      light: live.light, lens: live.lens, sites: live.sites,
      contracts: live.contracts, lamps: live.lamps,
      lane: live.lane, vanes: live.vanes, log: live.log.slice(-3),
      ship: live.current,
    };
  }

  const keys = {};
  // Number keys follow the route order (the table's order), not the
  // draw order: 1 CANDLE, 2 MIRROR, 3 SHIMMER, 4 FLARE, 5 MIST,
  // 6 TWILIGHT, 7 DAWN, 8 PRISM, 9 SHROUD (lost, but still selectable
  // so the refusal reads).
  const SELECT_ORDER = [...ROUTE_ORDER, 'SHROUD'];
  addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
    if (e.key === 'Escape') live.mode = 'map';
    if (e.key >= '1' && e.key <= '9') {
      const name = SELECT_ORDER[Number(e.key) - 1];
      if (name) live.selected = name;
    }
    if (e.key === 'Enter') flySelected();
    if (e.key === ' ') { e.preventDefault(); scanHere(); }
    if (e.key.toLowerCase() === 'e') alignVane();
    if (e.key.toLowerCase() === 'r') diveHere();
    if (e.key.toLowerCase() === 'g') sailDarktide();
  });
  addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

  function legCost(name) {
    const leg = LEGS.find((l) => l.name === name);
    if (!leg) return 0;
    return live.lane ? Math.max(1, leg.cost - 5) : leg.cost;
  }

  function arriveAt(w, paid, fullCost, before) {
    live.fuel = before - paid;
    live.sites = Math.min(live.sitesMax, live.sites + 1);
    live.current = w.name;
    live.ship = w.name;
    live.shipX = w.x + 40;
    live.shipY = w.y - 14;
    live.lastLeg = { name: w.name, cost: fullCost, paid, before, after: live.fuel };
    if (w.name === 'TWILIGHT' && live.lens < 3) {
      live.lens = 3;
      appendLog(`LENS SHARD 3 at TWILIGHT. The lens is whole.`);
    }
    if (w.name === 'DAWN' && !live.scooped) {
      live.scooped = true;
      live.fuel = Math.min(GAME.tank, live.fuel + 10);
      appendLog(`DAWN fuel scoop. FUEL +10 → ${live.fuel}.`);
    }
  }

  function flySelected() {
    const w = worldByName(live.selected);
    if (w.name === 'SHROUD') { live.message = 'SHROUD is lost to the Darktide. That leg is closed.'; return; }
    if (w.name === live.current) { live.message = `Already at ${w.name}. Pick another world (1-9), then ENTER.`; return; }
    if (w.name === 'PRISM' && live.lens < 3) {
      live.message = 'The lens is not whole — PRISM will not open. Find all 3 shards first.';
      return;
    }
    const full = LEGS.find((l) => l.name === w.name)?.cost ?? 0;
    const cost = legCost(w.name);
    if (live.fuel < cost) { live.message = `Not enough fuel for ${w.name} (${cost}). Scan at MIRROR for the light-lane, or press G to sail the Darktide.`; return; }
    const before = live.fuel;
    arriveAt(w, cost, full, before);
    appendLog(`Flew to ${w.name} — ${cost} FUEL. FUEL ${live.fuel}.`);
    live.message = `Flew to ${w.name} — ${cost} FUEL. FUEL ${live.fuel}/${GAME.tank}.`;
    if (w.name === 'TWILIGHT' && live.lens >= 3) live.message += ' LENS SHARD 3 RECOVERED — THE LENS IS WHOLE.';
    if (w.name === 'DAWN' && live.scooped) live.message += ' FUEL SCOOP +10.';
    if (w.name === 'PRISM') {
      live.mode = 'arrival';
      live.message = 'PRISM OPENS ITS LIGHT — 18 LAMPS RELIT. THE STARS REMEMBER.';
      appendLog('PRISM RELIGHTS THE LAMPS. THE STARS REMEMBER.');
    }
  }

  // The gamble: sail the Darktide to the selected world on light, not
  // fuel. It costs lamp charge and hull, and the fog gains a day — the
  // dilemma's [2] option, playable with G.
  function sailDarktide() {
    const w = worldByName(live.selected);
    if (w.name === 'SHROUD') { live.message = 'SHROUD is lost to the Darktide. That leg is closed.'; return; }
    if (w.name === live.current) { live.message = `Already at ${w.name}. Pick another world (1-9), then G.`; return; }
    if (w.name === 'PRISM' && live.lens < 3) {
      live.message = 'The lens is not whole — PRISM will not open. Find all 3 shards first.';
      return;
    }
    if (live.light < 22) { live.message = 'Not enough LIGHT to sail the Darktide (needs 22).'; return; }
    const full = LEGS.find((l) => l.name === w.name)?.cost ?? 0;
    const before = live.fuel;
    live.light = Math.max(0, live.light - 22);
    live.hull = Math.max(0, live.hull - 11);
    arriveAt(w, 0, full, before);
    appendLog(`Sailed the Darktide to ${w.name}. LIGHT −22 · HULL −11.`);
    live.message = `Sailed the Darktide to ${w.name} — 0 FUEL, LIGHT −22, HULL −11.`;
    if (w.name === 'PRISM') {
      live.mode = 'arrival';
      live.message = 'PRISM OPENS ITS LIGHT — 18 LAMPS RELIT. THE STARS REMEMBER.';
      appendLog('PRISM RELIGHTS THE LAMPS. THE STARS REMEMBER.');
    }
  }

  function scanHere() {
    if (live.current !== 'MIRROR') {
      live.message = 'Fly to MIRROR to run the lens-focus scan.';
      return;
    }
    if (!live.scanned) {
      live.scanned = true;
      live.lane = true;
      appendLog('MIRROR scan complete: light-lane found, −5 FUEL/leg.');
      live.message = 'SCAN 100% — LIGHT-LANE FOUND. Every leg now costs 5 less fuel.';
    }
    live.mode = 'scan';
  }

  function alignVane() {
    if (live.current !== 'MIRROR') {
      live.message = 'The mirror vanes are at MIRROR. Fly there and press E.';
      return;
    }
    if (live.vanes < 3) {
      live.vanes += 1;
      appendLog(`Vane ${live.vanes} turned. ${live.vanes}/3 vanes aligned.`);
      live.message = `Vane ${live.vanes} turned. ${live.vanes}/3 vanes aligned.`;
      if (live.vanes === 3 && live.contracts < live.contractsMax) {
        live.contracts += 1;
        appendLog('ALL 3 VANES TURNED — a new escort contract pays.');
        live.message = 'ALL 3 VANES TURNED — a new escort contract pays. CONTRACTS +1.';
      }
    } else live.message = 'All three vanes are turned. The alignment holds.';
  }

  function diveHere() {
    if (live.mode === 'dive') { live.mode = 'map'; return; }
    if (live.current !== 'MIST') {
      live.message = 'The fog dive is at MIST. Fly there and press R.';
      return;
    }
    if (live.lens < 2) {
      live.lens = 2;
      live.hull = Math.max(0, live.hull - 12);
      live.crew += 4;
      live.lamps = Math.min(live.lampsMax, live.lamps + 3);
      live.dived = true;
      appendLog(`DIVE 1,200M. HULL −12 fog pressure. LENS SHARD 2 RECOVERED.`);
      live.message = 'LENS SHARD 2 RECOVERED — THE FOG LENS. HULL −12, CREW +4, LAMPS +3.';
    }
    live.mode = 'dive';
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
      const s = liveStateFor(3);
      s.diveLine = live.lastLeg
        ? `LEG ${live.lastLeg.name} ${live.lastLeg.cost}${live.lane ? '−5' : ''}=${live.lastLeg.paid} — FUEL ${live.lastLeg.before} → ${live.lastLeg.after}`
        : '';
      drawDive(ctx, s);
      return;
    }
    if (live.mode === 'scan') {
      const s = liveStateFor(2);
      s.scoopLine = live.scooped ? 'FUEL SCOOP SPENT — DAWN GAVE +10 FUEL' : undefined;
      drawScan(ctx, s);
      return;
    }
    if (live.mode === 'arrival') {
      drawArrival(ctx, liveStateFor(4));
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
    drawBottomBar(ctx, { ...live, log: live.log.slice(-3) });
  }

  fit();
  statusEl.textContent = 'The Last Lighthouse: carry the last lens to Prism. WASD thrust, Enter fly, Space scan, E align, R dive, G sail the Darktide.';
  requestAnimationFrame(step);
}
