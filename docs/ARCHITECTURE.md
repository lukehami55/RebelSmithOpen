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

Frame: metres, +x east, +y up, +z south. Origin is the chosen address. Heights are NAVD88 metres.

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
tile.clearance(x,z)  signed distance in metres to the nearest pavement edge (positive = on open ground), capped at 12
tile.network         {edges, nodes, lanes}  drivable graph in world metres (below)
tile.lidar           null, or {canopies:[{x,z,ground,height,radius}], roofs:{[buildingId]:{eave,ridge,planes:[...]}}}
```

Kits developed before the ground stage lands can stub `height = rawHeight` and `surfaceAt = ()=>'ground'`.

## Packets

Defined in `src/core/packets.js`: `MeshPacket`, `InstancePacket` (stride 12), `Collider`. A generator is

```
export function generateX(tile) -> {meshes:[MeshPacket], instances:[InstancePacket], colliders:[Collider], meta:{}}
```

Each kit ships `materials.js` (main thread) exporting `createXMaterials({textures,env,uniforms})` -> `{[materialName]: THREE.Material}`
and, for instanced kinds, `createXPrototypes()` -> `{[kind]: {lods:[{distance, parts:[{geometry, material, castShadow}]}]}}`.
Shader injections use `onBeforeCompile` with a stable `customProgramCacheKey`.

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
