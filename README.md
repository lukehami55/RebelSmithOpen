# RebelSmith OpenWorld

Type any address in the 48 contiguous United States and drive, walk or fly there. The place is built in your browser while you
wait, from national survey data. Nothing is prepared per location.

**[Play it](https://lukehami55.github.io/RebelSmithOpen/)** (Chrome or Edge, WebGL 2)

## Driving and weather

Start in third person. Press **V** or click the right stick to cycle through chase, hood and cockpit views.
The view stays selected when you leave the car and climb back in. Hold **Q** or **Z** for a left or right
shoulder check in hood or cockpit view. In drone mode the same view button toggles a clean capture.

Hold **C** to crouch on foot, dive while swimming or descend in drone mode. Use **Space** to jump, surface or rise.

Settings includes **Driving gloves**. The pause menu has the **Weather** beside the hour and the season: Clear, Partly
cloudy, Overcast, Fog, Precipitation and Storm. Until you pick one a place has a sky of its own. What comes down follows
from how warm the day is there: rain, sleet or snow, a thunderstorm or a snowstorm. Pavement takes time to dry after the
rain stops, and snow to melt.

## Kids Mode

Turn on **Kids Mode** before launching Free roam or under **Pause → Settings**. Turning it on during
play starts a fresh drive nearby, clearing any damage. The browser remembers
the setting. Turn it off in the same menu to restore regular play.

Drive, walk, swim, board empty vehicles or fly the drone. People step aside, and collisions leave vehicles
and scenery intact. Weapons, drone strikes and Zombies are unavailable. Simulator games are unchanged.

## Build kits

Expand a group to see what the kits build and what changes the result.

<details>
<summary>Buildings and yards</summary>

- **[Buildings](src/gen/buildings):** Walls, roofs, doors, windows, porches and garages. Footprint, use and height guide the layout. [LiDAR](src/data/lidar) can refine roof planes and measure tree canopies. [Landmarks](src/gen/landmarks) include water towers.
- **[Yards](src/gen/yards):** Fences, patios, decks, sheds and pools. House frontage, available space and imagery guide placement and pool shape.

</details>

<details>
<summary>Streets, parking and street furniture</summary>

- **[Streets and ground](src/gen/ground):** Lanes, junctions, curbs, sidewalks and paths. [Road layout](src/gen/roads) uses width, lane count and direction; [driveways](src/gen/ground/drives) fit to pavement evidence; [parking](src/gen/ground/lots) fits stall rows and markings.
- **[Street furniture](src/gen/props):** Streetlights, signs, signals, hydrants and mailboxes. Mapped features, street type and clearance govern placement. [Piece models](src/render/props.js)

</details>

<details>
<summary>Courts, sports fields and playgrounds</summary>

- **[Courts](src/gen/recreation/plan-court.js):** Sport, pad size and surface guide court layout. The kit builds lines and equipment, plus fencing or lights when specified.
- **[Playgrounds](src/gen/recreation/plan-playground.js):** Decks, slides, swing bays, climbers and benches fit inside the available space with room around the equipment.
- **[More recreation](src/gen/recreation):** Diamonds, fields, tracks, pools and park furniture. [Golf pieces](src/gen/golf) include flags, tee markers and disc golf baskets.

</details>

<details>
<summary>Water and vegetation</summary>

- **[Water](src/gen/water):** Shorelines, docks, pilings, seawalls and moored boats. Shore shape, water level and dock layout determine what fits.
- **[Vegetation](src/gen/vegetation):** Tree forms, shrubs, beds and ground cover. Region, canopy evidence and clearance affect species, height, density and placement.

</details>

## How a place is built

1. **Evidence.** For each 256 m tile the app reads Overture / OpenStreetMap vectors, USGS elevation, USGS LiDAR point
   clouds and USDA aerial imagery with infrared. Imagery is only ever read. It is never drawn.
2. **Plan.** Evidence becomes decisions: street cross-sections and lanes, junction control, lots and drives, what covers
   the open ground, building class and roof form, tree positions and heights, the pieces of a playground.
3. **Assemble.** Kits build those decisions from shared pieces: one continuous ground of streets, curbs, walks and turf;
   walls and roofs fitted to footprints; instanced windows, doors, trees, signs, cars and equipment.

Kits are frameworks with limits: they combine pieces by rules, so a place is recognisable without sculpting every pixel.
Beyond the near tiles the same evidence is rebuilt with fewer pieces out to 14 km.

The streaming system prioritizes nearby tiles and fades distant detail by distance. Late tiles can still change
visible geometry or shadows. `npm run steady` checks visual stability by reprojecting each frame onto the next.

## Simulator

`simulator.html` plays real shots from a projector-room ball tracker into the same world. Choose the target game, Disc Golf USA (`simulator.html?mode=disc-golf`), Destruction, Getaway (`simulator.html?mode=chase`), Fire Brigade (`simulator.html?mode=fire`), or Save the City (`simulator.html?mode=monster`). See [docs/SIMULATOR.md](docs/SIMULATOR.md).

## Check it

`node tools/look/verify.mjs --sites culvers,lake --out work/verify` compares generated places with USDA photos from straight above,
with openly licensed street photos from the ground, and counts rule violations (solids in lanes, seams, trees on pavement, houses
without drives) with a close view of each. See `tools/look/verify-sites.json`.

On Windows, `node tools/look/route-replay.mjs --gpu nvidia --out work/route-nvidia` measures a first visit,
a reload, and a two-minute camera loop over downtown Minneapolis. For the integrated adapter, run again with
`--gpu radeon --out work/route-radeon --nobuild` after the first run finishes. Check the renderer names in
`route.json` to confirm which adapters Chrome actually used. Both visits may use the survey cache.
The report includes the settled road radius at first control, frame times and a fixed-view resolution check.

## Run it

```sh
npm ci
npm run dev      # or: npm run build && npm run preview
npm run dev:lan  # optional, exposes the dev server on all interfaces
npm test
```

Node 22.12 or later. Dev and preview default to localhost. The build in `dist/` is a static site.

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

The rules every part follows are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Licence

Copyright (c) 2026 Luke Hamilton. All rights reserved.

RebelSmith OpenWorld is [proprietary](LICENSE). Viewing this public repository grants no licence.
Copying, modifying, distributing or selling the software requires express written permission from Luke Hamilton.

Third-party components retain their own licences. See [ATTRIBUTION.txt](public/ATTRIBUTION.txt) and
[Third-Party-Licenses.txt](public/Third-Party-Licenses.txt). The vector tile decoding and local metre
projection adapted from Jerry Xie's World Explorer remain under its [MIT licence](public/World-Explorer-LICENSE.txt).
