# THE LAST LIGHTHOUSE

Captain Ilya Marek flies SV LAMPLIGHT, carrying the last lighthouse-lens
across the Veil to relight the dead stars before THE DARKTIDE — a fog that
swallows light — closes the route.

## How it plays

- **Piloting** — WASD thrusts the ship with drift. Fly the priced route:
  ten legs, 136 fuel against a 70 tank, so every leg is a decision.
- **Lens-focus scan** — at MIRROR, SPACE runs the scan. It finds the
  light-lane: every leg costs 5 less fuel, and the route re-prices in
  front of you.
- **Fog dive** — at MIST, R dives 1,200m into the fog for lens shard 2.
  Visibility 38%. Hull pays for it.
- **The choice** — FUEL 57: CANDLE or FLARE, not both. Or sail the
  Darktide (G): 0 fuel, LIGHT −22, HULL −11, and the fog gains a day.
- **The win path** — MIRROR scan (light-lane −5/leg) → MIST dive
  (shard 2) → TWILIGHT (shard 3) → DAWN scoop (+10 FUEL, once) →
  PRISM opens only with the whole lens.
- **The board** — PRISM ALIGNMENT: three mirror vanes at MIRROR.
  All three turned pays a new escort contract. The Darktide closes
  in 04:12. Relight due SOL 24.

## The shots

1. **Cover** — the choice, the route, the fog closing in.
2. **Lens-focus scan** — the light-lane found, the route re-priced.
3. **Fog dive** — shard 2, hiding in the fog.
4. **Arrival** — PRISM opens its light. 18 lamps relit.

## Files

- `game/index.html` — the page; `game/src/state.js` — the one save
  state played forward through all four shots; `game/src/worlds.js` —
  the nine worlds; `game/src/render.js` — all drawing;
  `game/src/main.js` — the playable loop and the `?shot=` stills.
- `screenshots/` — the four frames, 1280×720 JPEG.
- `main.ts` — the hand-in program (copies `game/` and `screenshots/`,
  writes `dossier.json`).
