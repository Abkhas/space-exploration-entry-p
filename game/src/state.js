// state.js — THE LAST LIGHTHOUSE: one reconciled state, played forward.
// Every number on every shot comes from this file, so the four frames
// cannot disagree with each other. The route is flown once, SOL 18 to 21:
//   shot 1 (cover, SOL 18)  FUEL 57 — the dilemma
//   shot 2 (MIRROR scan, SOL 19)  leg 15−5=10 → FUEL 47, lane found
//   shot 3 (MIST fog dive, SOL 20) leg 19−5=14 → FUEL 33, HULL 91→79
//   shot 4 (PRISM arrival, SOL 21) leg 26−5=21 → FUEL 12, LENS 3/3
// FUEL 57 − 10 − 14 − 21 = 12. HULL, CREW, LIGHT, LENS, SITES,
// CONTRACTS and LAMPS move only where a shot's log says they move.

export const GAME = {
  title: 'THE LAST LIGHTHOUSE',
  captain: 'Ilya Marek',
  ship: 'SV LAMPLIGHT',
  route: 'THE VEIL',
  front: 'THE DARKTIDE',
  destination: 'PRISM',
  lost: 'SHROUD',
  tank: 70,
  routeTotal: 136,
  deadline: 24, // RELIGHT DUE SOL 24
};

// Ten priced legs. Costs are the pre-lane costs; the MIRROR light-lane
// takes 5 off every leg (route total 136 → 86, still over tank 70).
export const LEGS = [
  { n: '01', name: 'CANDLE', cost: 17 },
  { n: '02', name: 'MIRROR', cost: 15 },
  { n: '03', name: 'SHIMMER', cost: 9 },
  { n: '04', name: 'FLARE', cost: 19 },
  { n: '05', name: 'MIST', cost: 13 },
  { n: '06', name: 'TWILIGHT', cost: 11 },
  { n: '07', name: 'SHROUD', cost: 8, lost: true },
  { n: '08', name: 'DAWN', cost: 6 },
  { n: '09', name: 'PRISM GATE', cost: 12 },
  { n: '10', name: 'PRISM', cost: 26 },
];

// The dilemma on the cover: CANDLE 17 + FLARE 19 + PRISM 26 = 62 > FUEL 57.
export const DILEMMA = {
  text: 'FUEL 57 — CANDLE or FLARE, NOT BOTH. FLARE\u2019s keepers beg for an escort; CANDLE holds the last lens-chart.',
  math: 'CANDLE 17 + FLARE 19 + PRISM 26 = 62 > FUEL 57',
  safe: { key: '[1]', label: 'BURN 17 FUEL', note: 'safe' },
  gamble: { key: '[2]', label: 'SAIL THE DARKTIDE', note: '0 FUEL · LIGHT −22 · HULL −11 · FOG +1 DAY' },
};

// One state per shot. `ship` names the world the ship sits at.
export const SHOTS = {
  1: {
    sol: 18, fuel: 57, hull: 91, crew: 18, light: 64, lens: 1, lensMax: 3,
    sites: 29, sitesMax: 52, contracts: 8, contractsMax: 24, lamps: 9, lampsMax: 18,
    ship: 'CANDLE', mode: 'cover',
    log: [
      'SOL 18 06:12 — SHROUD went dark at dawn. The fog took its lamp.',
      'SOL 18 06:40 — We carry the last lens. 18 crew, 9 lamps. PRISM or nothing.',
    ],
  },
  2: {
    sol: 19, fuel: 47, hull: 91, crew: 18, light: 64, lens: 1, lensMax: 3,
    sites: 30, sitesMax: 52, contracts: 8, contractsMax: 24, lamps: 9, lampsMax: 18,
    ship: 'MIRROR', mode: 'scan', lane: true, vanes: 2,
    log: [
      'SOL 19 09:05 — MIRROR scan complete: light-lane found, −5 FUEL/leg.',
      'SOL 19 09:31 — The lane bends every leg toward PRISM. FUEL 47.',
    ],
  },
  3: {
    sol: 20, fuel: 33, hull: 79, crew: 22, light: 58, lens: 2, lensMax: 3,
    sites: 32, sitesMax: 52, contracts: 8, contractsMax: 24, lamps: 12, lampsMax: 18,
    ship: 'MIST', mode: 'dive', lane: true, depth: 1200,
    diveLine: 'LEG FLARE 19−5=14 — FUEL 47 → 33',
    log: [
      'SOL 20 11:48 — DIVE 1,200M. HULL 91 → 79 (−12 fog pressure).',
      'SOL 20 12:03 — LENS SHARD 2 RECOVERED. The fog lens remembers the way.',
      'SOL 20 12:20 — Keepers found in the fog. CREW 18 → 22 · LAMPS 9 → 12.',
    ],
  },
  4: {
    sol: 21, fuel: 12, hull: 79, crew: 22, light: 58, lens: 3, lensMax: 3,
    sites: 36, sitesMax: 52, contracts: 9, contractsMax: 24, lamps: 18, lampsMax: 18,
    ship: 'PRISM', mode: 'arrival', lane: true, vanes: 3,
    log: [
      'SOL 21 07:15 — LENS SHARD 3 at TWILIGHT. The lens is whole.',
      'SOL 21 08:02 — PRISM RELIGHTS 6 LAMPS — LAMPS 12 → 18.',
      'SOL 21 08:40 — ALIGNMENT 3/3. CONTRACTS 8 → 9. THE STARS REMEMBER.',
    ],
  },
};

// The prism-alignment board: three mirror vanes at MIRROR. All three
// turned pays a new escort contract (shot 4: CONTRACTS 8 → 9).
export const ALIGNMENT = {
  title: 'PRISM ALIGNMENT — MIRROR VANES',
  vanes: ['VANE 1 TURNED', 'VANE 2 TURNED', 'VANE 3 HOLDING [E]'],
  payoff: 'ALL 3 TURNED PAYS A NEW ESCORT CONTRACT',
  clock: 'DARKTIDE CLOSES IN 04:12',
};

// Front pressure: the Darktide has taken SHROUD and threatens two worlds.
export const FRONT = {
  taken: 'SHROUD',
  threats: [
    { world: 'MIST', days: 4 },
    { world: 'FLARE', days: 6 },
  ],
};

export function shotState(n) {
  return SHOTS[n] || SHOTS[1];
}

// The top-bar resource line for a shot, in ledger order.
export function ledgerLine(s) {
  return `FUEL ${s.fuel}/${GAME.tank} · HULL ${s.hull}% · CREW ${s.crew} · LIGHT ${s.light}% · LENS ${s.lens}/${s.lensMax} · SITES ${s.sites}/${s.sitesMax} · CONTRACTS ${s.contracts}/${s.contractsMax} · LAMPS ${s.lamps}/${s.lampsMax}`;
}
