// worlds.js — THE LAST LIGHTHOUSE: the nine worlds of the Veil.
// Each world is painted in three layers (surface, light/shadow, halo) so
// it reads as a place, not a disc: a layered radial-gradient surface
// with bands or texture, a lit limb and a night side with lamp lights,
// and a halo ring in the world's own colour. PRISM dominates the cover
// as a huge pale-gold ringed giant with light rays fanning from its
// disc — the refraction that is the whole point of the voyage.

export const WORLDS = [
  {
    name: 'PRISM', x: 215, y: 295, r: 148, kind: 'giant',
    note: 'PRISM — set the lens here',
    bands: ['#f7e8b0', '#e8c96a', '#d9a94f', '#f2d98c', '#c99a3f'],
    halo: 'rgba(247,232,176,0.55)', ring: '#f7e8b0',
    lights: 'prism', // refraction rays fan from the disc
  },
  {
    name: 'CANDLE', x: 550, y: 220, r: 34, kind: 'flame',
    note: 'CANDLE — the last lens-chart',
    bands: ['#f6d47c', '#e8a83c', '#c97e1e'],
    halo: 'rgba(246,212,124,0.45)', ring: null,
    lights: 'flame', // one great flame on the night side
  },
  {
    name: 'MIRROR', x: 628, y: 335, r: 40, kind: 'mirror',
    note: 'MIRROR — the lens-focus scan',
    bands: ['#cfd8e6', '#9fb2cc', '#7c93b5'],
    halo: 'rgba(207,216,230,0.45)', ring: '#e8eef7',
    lights: 'mirror', // a bright reflected glint
  },
  {
    name: 'SHIMMER', x: 840, y: 140, r: 27, kind: 'haze',
    note: 'SHIMMER — heat haze',
    bands: ['#e9c9a8', '#d9a06a', '#b57e4e'],
    halo: 'rgba(233,201,168,0.4)', ring: null,
    lights: 'haze',
  },
  {
    name: 'FLARE', x: 888, y: 305, r: 44, kind: 'flare',
    note: 'FLARE — keepers beg for escort',
    bands: ['#ffd98a', '#f2a93b', '#d97e1e'],
    halo: 'rgba(255,217,138,0.5)', ring: null,
    lights: 'flare', // solar-flare arcs off the limb
  },
  {
    name: 'MIST', x: 760, y: 250, r: 36, kind: 'mist',
    note: 'MIST — shard 2, fog dive',
    bands: ['#b9c4cc', '#8a99a8', '#6b7a88'],
    halo: 'rgba(185,196,204,0.4)', ring: null,
    lights: 'mist', // fog curls on the surface
  },
  {
    name: 'TWILIGHT', x: 1078, y: 392, r: 30, kind: 'twilight',
    note: 'TWILIGHT — shard 3 here',
    bands: ['#c9a8d9', '#8a6bb5', '#5e4485'],
    halo: 'rgba(201,168,217,0.45)', ring: null,
    lights: 'twilight', // violet dusk band
  },
  {
    name: 'DAWN', x: 740, y: 486, r: 32, kind: 'dawn',
    note: 'DAWN — the sun never sets',
    bands: ['#ffd9a8', '#f2a06a', '#d97e4e'],
    halo: 'rgba(255,217,168,0.45)', ring: null,
    lights: 'dawn',
  },
  {
    name: 'SHROUD', x: 1188, y: 298, r: 38, kind: 'lost',
    note: 'SHROUD — TAKEN BY THE DARKTIDE',
    bands: ['#5a6068', '#43484f', '#33373d'],
    halo: 'rgba(90,96,104,0.3)', ring: null,
    lights: 'lost', // no lights: the fog took its lamp
  },
];

export function worldByName(name) {
  return WORLDS.find((w) => w.name === name) || WORLDS[0];
}

// The flown route: the ship's path through the worlds, in order.
// The SHROUD leg is drawn dashed and crossed — the fog closed it.
export const ROUTE_ORDER = ['CANDLE', 'MIRROR', 'SHIMMER', 'FLARE', 'MIST', 'TWILIGHT', 'DAWN', 'PRISM'];

// Two small moons riding PRISM's ring, for scale.
export const PRISM_MOONS = [
  { a: -0.9, r: 9, label: 'WICK' },
  { a: 0.6, r: 6, label: 'TAPER' },
];
