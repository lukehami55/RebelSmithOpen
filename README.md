# RebelSmith OpenWorld

Type any address in the 48 contiguous United States and drive, walk or fly there. The place is built in your browser while you
wait, from national survey data. Nothing is prepared per location.

**[Play it](https://lukehami55.github.io/RebelSmithOpen/)** (Chrome or Edge, WebGL 2)

## How a place is built

1. **Evidence.** For each 256 m tile the app reads Overture / OpenStreetMap vectors, USGS elevation, USGS LiDAR point
   clouds and USDA aerial imagery with infrared. Imagery is only ever read. It is never drawn.
2. **Plan.** Evidence becomes decisions: street cross-sections and lanes, junction control, lots and drives, what covers
   the open ground, building class and roof form, tree positions and heights, the pieces of a playground.
3. **Assemble.** Kits build those decisions from shared pieces: one continuous ground of streets, curbs, walks and turf;
   walls and roofs fitted to footprints; instanced windows, doors, trees, signs, cars and equipment.

Kits are frameworks with limits: they combine pieces by rules, so a place is recognisable without sculpting every pixel.
Beyond the near tiles the same evidence is rebuilt with fewer pieces out to 14 km.

Nothing already in view changes. Tiles arrive complete beyond the visible detail range, detail cross-fades by distance
only, shadows are texel-stable, and quality is fixed at launch. `npm run steady` checks this by reprojecting each frame
onto the next.

## Simulator

`simulator.html` plays real shots from a projector-room ball tracker into the same world. See [docs/SIMULATOR.md](docs/SIMULATOR.md).

## Check it

`node tools/look/verify.mjs --sites culvers,lake --out work/verify` compares generated places with USDA photos from straight above,
with openly licensed street photos from the ground, and counts rule violations (solids in lanes, seams, trees on pavement, houses
without drives) with a close view of each. See `tools/look/verify-sites.json`.

## Run it

```sh
npm ci
npm run dev      # or: npm run build && npm run preview
npm test
```

Node 22.12 or later. The build in `dist/` is a static site.

## Layout

| Path | Job |
|---|---|
| `src/data` | fetch and decode sources |
| `src/gen` | pure generators that run in workers: ground, roads, buildings, vegetation, props, recreation, yards, horizon |
| `src/world` | tile streaming, installation, physics queries |
| `src/render` | sky, sun and shadows, materials, instancing |
| `src/sim` | simulator sports: shots, ball flight, setup |
| `src/game` | vehicle, walking, drone, traffic, people, combat, HUD, audio |
| `tools/look` | repeatable captures, play-throughs, frame cost, steadiness |

The rules every part follows are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Credits: [ATTRIBUTION](public/ATTRIBUTION.txt).
