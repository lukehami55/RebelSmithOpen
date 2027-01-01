# Architecture

A driving, walking and flying game in the real United States. Type an address, get dropped there. Nothing is
prepared per place: every tile is fetched and generated in the browser from national sources.

## Rules

1. **No place-specific code or data.** No site ids, no coordinates, no reviewed tables. If something looks wrong at
   one address, fix the rule that produced it. `tools/look/sites.json` holds comparison cameras only, and nothing
   in `src/` may read it.
2. **Imagery is evidence, never a surface.** No aerial photo (or crop, blur, tint or average of one) is ever drawn, near
   or far. Imagery, infrared, LiDAR and maps are read to decide *what is there*: class, outline, position, size, and a
   finish chosen from a kit's own palette. Everything visible is kit geometry with kit materials.
3. **Evidence first, then plausible defaults.** Use map, elevation, imagery and LiDAR where present. Where they are
   silent, infer something ordinary for that region (`core/region.js`) and for that kind of place.
4. **Deterministic and local.** A generator reads one `Tile` (its bounds plus a 64 m halo) and nothing else.
   Randomness comes from `core/rng.js` seeded by stable ids or positions. Adjoining tiles must agree on their shared edge.
5. **Workers generate, the main thread installs.** Generators are pure: no DOM and no `three` import. They return packets.
6. **Budget.** 1080p at 30+ fps on integrated graphics at `balanced`, 60 on a discrete card at `high`.
   About 1.5 M triangles and 500 draw calls in view. Instancing everywhere; no per-object materials.
7. **Nothing in view may visibly change.** No popping, flicker, swaps, shadow jumps or light changes inside the
   visible range. A tile is installed complete, beyond the visible limit. Detail tiers must match in silhouette,
   colour and brightness, overlap in distance, and cross-fade with stable screen-space dither driven by distance (never by
   time, frame rate or load order). No adaptive change to resolution, shadow size, density or range during play: quality is
   chosen once at launch. Shadow maps are texel-snapped with a fixed sun and redrawn every frame they are used. Anything
   that must appear nearby (traffic, people) appears out of sight.
8. **Small modules.** Aim for under 400 lines, one job each. Tests beside the pure geometry (`*.test.js`, `node --test`).

Frame: metres, +x east, +y up, +z south. Heights are NAVD88 metres. The frame is fixed on the Earth (`data/frame.js`): its origin is the
nearest corner of a 12288 m lattice in longitude and latitude, scales are those of the whole-degree band of latitude, and the chosen address is
`home` (at most 6.1 km each way from 0). Every grid laid from world 0 (tiles, photograph and elevation blocks, crop blocks, far patches) then
falls on the same ground from any start in the band. Never treat (0,0) as the address.

## Kits are puzzle pieces

A kit is a framework with limits, between two failures: one generic prop everywhere (cheap, wrong) and a bespoke mesh
per pixel (right, unaffordable). Every kit has three parts, kept in separate files:

1. **Read** `evidence -> observations`. What imagery, infrared, LiDAR and maps show inside this feature: outline, axis,
   blobs with size, colour class, elongation and height, openings, repeats. Each carries a confidence.
2. **Plan** `observations -> recipe`. A small plain-data list of pieces with slots and parameters, drawn only from the
   kit's catalogue and obeying its rules (what may join what, clearances, counts, orientation snaps). Observations choose
   the pieces and their placement; where they are weak the kit completes the recipe with an ordinary arrangement for that
   size and region. A recipe must always be buildable.
3. **Assemble** `recipe -> packets`. Shared, instanced pieces at true size. Variation comes from which pieces, how they
   join, a few bounded parameters (length, width, count, finish) and orientation. New geometry per site is limited to
   surfaces that must follow an outline (ground, roofs, walls).

Example, playground: outline and safety-surface class from imagery; bright or tall compact blobs inside it become slots;
blob size and elongation choose *deck tower + N slides*, *swing bay xN*, *monkey bars*, *spinner*, *climbing dome*; the
blob's long axis sets orientation; leftover area takes benches and a border piece. Cost: about 40 instances.

Budgets per kit instance: recipe under 1 ms to plan, under 200 instances, no new materials.

## Layout

| Directory | Job | Owner of |
|---|---|---|
| `src/data` | fetch and decode national sources | `TileSource.load(tx,tz,origin,signal) -> Tile` |
| `src/gen` | pure generators, worker side | `ground`, `roads`, `props`, `buildings`, `vegetation` |
| `src/render` | materials, sky, light, post, instancing, LOD | `createMaterials()` keyed by packet material name |
| `src/world` | streaming, tile install, physics queries | `World` |
| `src/game` | vehicle, walker, drone, traffic, people, combat, input, audio | `createGame(...)` |
| `src/ui` | menus, HUD, minimap, address search | |
| `tools/look` | matched captures and side-by-sides | |

## Tile (worker side)

`TileSource.load` (`src/data/tile-source.js`) returns

```
{key, tx, tz, bounds:[w,n,e,s], padded, origin, seed, region:{biome,arid,warm,palms,snow,lat,lon},
 vectors, dem, rawHeight(x,z), imagery:{color(x,z)->[r,g,b], ndvi(x,z), nir(x,z)} | null, imageryBlock}
```

`vectors` is documented by `src/data/vectors.js` (`roads, paths, rails, water, streams, woods, land, zones, parking,
pitches, pools, playgrounds, farmland, wetland, sand, golf, crossings, stops, signals, treeRows, buildings,
nearBuildings, landmarks, trees`). Polygons are `{outer:[[x,z]...], holes:[...], box:[w,n,e,s], kind}`.

The ground stage runs first and adds, for every later generator:

```
tile.height(x,z)     finished ground height (graded roads, pads); use this, not rawHeight
tile.surfaceAt(x,z)  'road'|'curb'|'sidewalk'|'driveway'|'parking'|'path'|'water'|'building'|'ground'
                     or, where no map outlines it but the pictures show it: 'hard' (paved), 'gravel', 'dirt'
tile.clearance(x,z)  signed distance in metres to the nearest pavement edge (positive = on open ground), capped at 12
tile.network         {edges, nodes, lanes}  drivable graph in world metres (below)
tile.lidar           null, or {canopies:[{x,z,ground,height,radius}], roofs:{[buildingId]:{eave,ridge,planes:[...]}}}
```

Kits developed before the ground stage lands can stub `height = rawHeight` and `surfaceAt = ()=>'ground'`.

One feature, one decision: `tile.evidence` (`src/world/feature-evidence.js`) reads a whole polygon or line on a lattice fixed to the
world, the same in every tile that touches it; `tile.evidence.tone(x,z)` and `groundToneOf(tile.imagery)` are smooth fields of position
that replace any statistic of a tile's own window. `decide(tile,kind,id,value)` records a choice so `tools/look/seams.mjs` can compare
tiles. A photograph block is settled once for all workers (`src/data/imagery-store.js`).

## Packets

Defined in `src/core/packets.js`: `MeshPacket`, `InstancePacket` (stride 12), `Collider`. A generator is

```
export function generateX(tile) -> {meshes:[MeshPacket], instances:[InstancePacket], colliders:[Collider], meta:{}}
```

Each kit ships `materials.js` (main thread) exporting `createXMaterials({textures,env,uniforms})` -> `{[materialName]: THREE.Material}`
and, for instanced kinds, `createXPrototypes()` -> `{[kind]: {lods:[{distance, parts:[{geometry, material, castShadow}]}]}}`.
Shader injections use `onBeforeCompile` with a stable `customProgramCacheKey`.

## Streaming

- `world/arrival.js` `etaOf(box,player)`: seconds until a piece of ground matters. Tiles, network requests, worker turns and installs are
  all ordered by it, so what is approached is what is worked on. `world/scheduler.js` (pure) decides what to make, where, and what to give up.
- Arrival (`world/entry.js`, `main.js` `enter`): play begins when the tiles stand that the first view can show or that lie within 200 m; the far
  country stands in for the rest. The order: street map (guess the start, `guessStart`), a sketch of the country within 768 m of it (heights and blocks alone,
  `sketchHorizon`), by which hills and blocks say what lies hidden (`world/sight.js`: in a city street four tiles are seen, not sixteen), those tiles, the far country of that view. The line and
  the workers do nothing else until then (`world.awaited`, `world.patching`), and shelved files share the line by urgency (`Share` in net-queue.js).
  A guess orders work and decides nothing: what is waited for follows from the lanes and the finished far country alone, not from what came first.
- A tile that stands only when it is already within the range tiles are shown at (`world.late`: all that were not made at the start, and any the work
  falls behind on) goes in behind the player, or where it is hidden or too small to show (`reveal.js` `unnoticed`); within 210 m or six seconds it goes in regardless.
- Heights come from the seamless 1 m survey, else from the published 1 m survey files (newest flight first), and only then from the mosaic
  service, which is made of the same files and takes 1 to 20 s a sheet (`data/elevation-blocks.js`). Survey points are fetched ahead by coarse heights
  (`LidarSource.ahead`); which are used is still decided by the true ones. Which files those are is read from a list of our own (`data/survey-index.js`,
  43 kB for the country; make it again with `tools/elevation/surveys.mjs` when new surveys are out), not from the service's inventory.
- A slow evening: while the player waits, photographs and mosaics are asked for twelve at a time instead of six, one that is owed for six seconds is
  asked for once more (same service, same question), and after twenty seconds only the first view's tiles within 300 m are waited for.
- `?entry=whole` waits for the whole neighbourhood, as before: for comparisons.
- `data/net.js`: workers ask for survey data with `netFetch(url,{signal,geo,rank,limit,keep})`, never `fetch`. One network worker sends in
  order of arrival, shares identical requests, limits connections per service, rests services that fail, and keeps what cannot change.
- Scouts: raw sources for the country ahead (maps, elevation sheets, photographs) are sent for about 35 s before it is reached.
- A tile worker computes one tile at a time in pieces (`world/turns.js`); `groundSteps` yields between its pieces. A more urgent tile runs first.
- At speed, a source that has not come shortly before its ground is reached is given up for the next best (`data/hurry.js`), once for all tiles.
- Where a tile is not made yet the horizon patch answers for ground (`provisional:true`) and for buildings (`provisional` prisms).
- A source that did not answer is unknown, never empty. Reads are whole or they throw; the tile waits and is tried again. After 45 s it is made of
  what is known, marked `degraded`, and made again once it is out of sight. Which source is used follows from what is published, never from
  which answered first: `node tools/look/same.mjs` loads a place several times from cold and lists every decision that differs.
- A service asked for 25 s without one answer is down (`Health` in net-queue.js): who waits for it is told at once, one request goes to see every 6 s,
  and tiles that failed, or are flown at, are made without it. Slow or fitful services are never down.
- Before a release compare the roofs and fronts of real places with the version that is out: `node tools/look/roof-check.mjs <live> <new>` ([ROOF-CHECK.md](ROOF-CHECK.md)).
- Measure with `node tools/look/route.mjs` (real sockets, an emulated line, cold caches). Numbers to keep: no route tile late at 58 m/s, half of
  the tiles standing 600 m ahead.

## Working places (kits merged in the third pass)

- Crops (`data/crop-data.js`): an extra. Labels and whole-field boundaries are settled once per block for all workers and the visit; what has not
  answered within about 3 s is unknown, and unknown fields are ground without rows. A field is one decision (`read-field.js`): its crop from the labels
  under the whole of it, its season from the mosaic over the whole of it. Near and far ground take the same finish (`groundOf`); the turn of the rows
  travels in the cover's age channel (255: farmed, crop unknown).
- Airfields: pavement is `ground/airfield.js`, paint `rural/paint-air.js`, lights, signs and aircraft `rural/`. Runways are whole lines (`data/airways.js`).
- Breakwaters, groynes and jetties are the water kit's. Boat ramps are the rural kit's, and only where mapped or named.
- Paved yards are the hard ground reader's; the industry kit stands things on them (`stand`, `equipment` in `clearance.js`) and lays only switchyard gravel and basins.
- Street bands and lanes are read along `edge.reading`, the stretch of the street every tile has the photograph of.

## Memory and frames

- A worker's caches are bounded by weight (`data/keep.js`); what the map says stays in the map tile's bytes until asked for (`data/mvt-tags.js`).
- Close detail (`packet.fade`) travels and rests folded (`core/fold.js`) and is brought out by distance (`world/near.js`): neither the page nor the
  card holds detail that cannot be seen. Arrays of the far country and its textures are let go once the card has them; a lost context reopens the place.
- The shelf of tiles lately left is bounded by weight. A tile made ahead of a flight stands at once but is drawn only from where tiles come at rest, its
  buffers sent over the frames before (`world/reveal.js`); the far country hides by `tile.shown`, not by what stands.
- Before play every program is linked AND drawn once, shadow variants too (`render/warm.js`). Nothing may make a material on first use.
- Instanced casters are sorted so that each shadow map is given only its own (`render/cascades.js`); parked cars are kept by the cell.
- Measure: `tools/look/memory.mjs` (who holds what), `frames.mjs` (what long frames are made of), `views.mjs` (draws and triangles by kind, same view, several builds).

## World (main thread)

```
world.groundAt(x,z,yHint)  -> {y, nx, ny, nz, surface} | null      triangles as rendered, so wheels touch what you see
world.colliders(x,z,r)     -> Collider[]
world.network              merged lanes of the resident tiles
world.ready(x,z)           -> boolean
world.onTile(callback)     tile installed / removed
world.remove(kind,id)      destructible removal (later)
```

## Lanes

`network.lanes`: `{id, points:[[x,y,z]...], speed (m/s), width, cls, next:[laneId], left:laneId|null, right:laneId|null,
control:'none'|'stop'|'signal', stopAt:number (metres along), signal:{node, phase}|null}`. Right-hand traffic.

## Reference game

The earlier Plymouth game (private, not in this repository) is the quality and
gameplay bar. Study what it achieves and why. Do not copy its code: it grew many layers of site-specific repairs.
`https://github.com/jeantimex/tokyo` (MIT) is the reference for light, facades and atmosphere.
