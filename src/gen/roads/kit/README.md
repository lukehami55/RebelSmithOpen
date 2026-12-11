# Road kit (K1): roads from standard pieces

This kit builds roads from parametric pieces taken from US standards. Evidence only scores the choices; geometry is
never traced. See `rebelsmith/ROAD-KIT.md` for the owner's direction. Parking lots belong to K2.

Status on 2026-12-10 (round 4: tiled runtime kit, off by default; see below). Round 3: **both bars met.** Bass Lake 62 % (bar 62) and NW Blvd 67 % (bar 56, m15 61). Round 3
added the slip diverge/merge piece, lane lines to the island nose, standard-sized corner islands, a cul-de-sac bulb, a
painted-crosswalk piece and the game hook (`?roadkit=1`). The round-1 kill-rule analysis is kept below for history.

## Modules

| file | role |
|---|---|
| `standards.js` | **Catalogue of parameters.** Each entry is `p(min, max, step, default, source)`. Sources are MUTCD 2009 sections, AASHTO Green Book 7th, PROWAG, MnDOT Standard Plates and Road Design Manual, Caltrans HDM, FHWA roundabout guide, ITE and SHSM. The file also holds a class table (speed, lanes, lane width, median, return radius) and the taper laws: bay 8:1 to 15:1, merge L = WS²/60 or WS, shift L/2, approach taper. |
| `align.js` | Alignment built from tangents, arcs and clothoids, with curvature piecewise linear (G2). The fit runs a DP on curvature, inserts spirals within their legal bounds, does a weighted Kabsch pre-alignment, then Levenberg–Marquardt with the ends pinned. |
| `network.js` | Builds corridors from OSM. One-way pairs become dual corridors on their midline, and corridors are stitched end to end. Also finds junctions and their control type. |
| `evidence.js`, `tracks.js` | **Evidence that only scores.** Sources: LiDAR carriageway and islands (roads-l), LiDAR intensity top-hat, curb-step ridges, registered NAIP, and Y1 probabilities. `tracks.js` links paint peaks along a corridor and re-measures fill, period and colour along each track. |
| `solve.js` | Station observations, the per-station cost of every section state, and a Viterbi over states. A state is the separator kind (N/C/T/P/R) with lane count (1-3) and left/right turn-lane counts (0-2, duals only beside 2+ through lanes) for each direction. A raised median takes its curb faces from the LiDAR ridge pair; only the lane-edge offset is fitted. The alignment refine uses IRLS and keeps the OSM axis unless the refit fits the kerb/island/yellow targets better. |
| `section.js` | **Transition grammar.** Strip widths are constant inside a piece. Between pieces, each side changes under ONE C2 smootherstep over the longest standard taper any strip needs. Bay tapers lie upstream of their storage. Composition is additive, so overlapping tapers stay continuous. A change that would reach into a junction happens inside the junction box. |
| `refine.js` | Coordinate descent on the cost of the exact rendered section. It adjusts separator edges, outer widths, edge lines, transition stations, median offset, and lane widths (shared per leg between junctions), all on the standard grid and within legal ranges. Measured median faces are held within 0.3 m. A taper-overlap penalty applies, and approach noses are placed from LiDAR ridges. Grammar repairs: **separator continuity** (a jump whose MUTCD 3B.09 shifting taper cannot fit is a misread piece, and takes the longer neighbour's separator) and **median openings** (AASHTO 9.10, 12-40 m: the island is omitted over the stretch with no curb faces). |
| `plan.js` | Assembly: alignment fit, alignment refine, stations, costs, Viterbi, pieces, refit, then refine. The prior uses the class of the way at each station, OSM lane tags, HPMS THROUGH_LANES, a soft dual-carriageway preference, and a rule that bays end only at junctions. |
| `slip.js` | **Channelised right turns.** A `*_link` whose ends are within 25 m of two corridors of one junction becomes a one-way slip roadway: a 15 mph alignment, width from LiDAR snapped to slipWidth 4.3-6.1, a corner island from three offset lines rounded with islandNoseR, raised or painted by evidence, and crosswalks carried across it. |
| `junction.js`, `area.js`, `render.js` | Junction pieces: legs sorted by angle, one fillet kerb return per corner (AASHTO 9.5 radius), and a core polygon that owns the pavement inside the throats. Area assembly produces pavement, gutter, curb, islands and paint. Crosswalks sit at mapped crossing ways (MUTCD 3B.18 continental). Stop lines (3B.16) and lane-use arrows (3B.20) are placed by paint evidence within the legal ranges. Line colour follows MUTCD lane roles (no colour score). Dash cycle is per corridor (12.19 m; 15.24 m must win by 10 %), with phase fitted per run (X7 DASHRUN) and a pooled fallback. Lane lines run solid on stop/signal approaches for the length that paint coverage supports. Codes match the scorer's `tris.bin`. |

## Tools (`tools/kit/`)

| command | what it does |
|---|---|
| `python ev_export.py <place>` | Writes rasters and `osm.json` to `work/k1/<place>/ev/`. |
| `node build.mjs <place> <tag>` | Writes `work/k1/<place>/<tag>/{kit.bin, zone.bin, plan.json, plan.txt}`. |
| `python compose.py <place> <tag> --score --trip` | Composes with the base build, then runs scorer v3 and the roads-l triptych. |
| `python cmp.py <place> <candA> <candB> <out> x0 z0 x1 z1 --truth` | Aerial \| A \| B at 0.15 m, with the v2 truth overlaid. |
| `python lineblame.py <tag> <candA> [<candB>]` | Per truth line and per approach: line metres covered (instrumented copy of scorer v3; the scorer file is untouched). |
| `python xsec.py <place> <cand>... --at x z tx tz` | Truth line offsets vs candidate surfaces along one cross-section. |
| `python ledger.py <place> <tag> <ref_cand>` | Witness ledger: chosen pieces, junction pieces, grammar decisions, outcome per approach (`ledger/`). |
| `node export-game.mjs` | Writes compact game records `public/assets/roadkit/<place>.json` + `manifest.json` (window frame, mm-int regions, paint triangles split to <= 2 m; 3.3 MB for 4 places). |
| `node shoot.mjs [--places a,b] [--look <roadlook>] [--out dir] [--dist dir]` | Builds the game, then takes matched driver and drone captures: before, `?roadkit=1`, and optionally `?roadkit=1&roadlook=...`. |
| `python sheet.py <shots> [--look]` | Sheets: game today \| kit \| registered aerial with the camera marked (`--look`: kit \| kit + roadlook \| aerial). |
| `t_st2.mjs`, `t_lines.mjs`, `t_dbg.mjs` + `dbgplot.py` | Debugging: per-station state costs, line runs, and evidence/boundary overlays. |

## Score cards (scorer v3, labels v2, normal tier)

| place | build | lines | dash | xw | bars | arrows | extras m² | viol m² |
|---|---|---|---|---|---|---|---|---|
| NW Blvd | deployed | 20% | | | | | | |
| NW Blvd | X7 m15 | 61% | 29% | 2/2 | 3/6 | 2/4 | 60 | 1.5 |
| NW Blvd | **K1 k1s** | **50%** (loose 58) | 2% | 2/2 | 2/6 | 1/4 | 138 | 0.1 |
| Bass Lake–NW | deployed | 31% | | | | | | |
| Bass Lake–NW | X7 m15 | 67% | 15% | | | | 116 | 2.1 |
| Bass Lake–NW | **K1 k1a** | **15%** (loose 20) | 10% | 1/4 | 0/0 | 1/15 | 332 | 13.0 |
| NW Blvd | **K1 k2m** (round 2) | **64%** (loose 74) | 9% (25/98, 16 gaps filled) | 2/2 | 2/6 | 3/4 | 165 | 5.7 |
| Bass Lake–NW | **K1 k2m** (round 2) | **56%** (loose 57) | 6% (31/224) | 3/4 | 0/0 | 3/15 | 240 | 6.3 |
| NW Blvd | **K1 k3j** (round 3) | **67%** (loose 70) | 17% | | | | 95 | 0.3 |
| Bass Lake–NW | **K1 k3k** (round 3) | **62%** (loose 65) | 9% (35/224) | | | | 283 | 7.0 |
| Zachary 2022 | **K1 k3j** (round 3) | **70%** (loose 72) | 6% | 5/8 | 0/3 | 5/15 | 169 | 20.6 |
| Zachary 2022 | X7 m15 | 78% | 22% | 4/8 | 0/3 | 4/15 | 70 | 8.1 |
| Larch 2025 | **K1 k3j** (round 3) | (no lines in truth) | | | 0/1 | | | 0.1 |
| Larch 2025 | X7 m15 | | | | 1/1 | | | 9.1 |

Round 2 and 3 step-by-step history and the per-family kill-rule verdict: `tools/kit/ledger/DECISIONS.md`.

Pictures are in `work/k1/report/` (not committed):
- full triptychs (aerial | deployed | kit);
- crops of aerial | m15 | kit with the truth overlaid.

## Why the kill rule fired

1. **Missing junction constructors (Bass Lake).** The only junction piece is the single-carriageway fillet corner. Bass
   Lake needs three more:
   - divided legs: two kerb lines and a median nose per leg;
   - a skewed crossing;
   - four channelised right-turn slip lanes, each with a triangular corner island and refuge (AASHTO 9.6).

   With those missing, the corner fillets fail, so there is no junction core: the NW Blvd median runs through the
   intersection. The `secondary_link` ways are also solved as ordinary two-way roads. This is missing catalogue
   coverage, not tuning.
2. **Fragile evidence for choosing pieces, even on simple corridors.**
   - Yellow is barely detectable in the imagery: a real centre line scored yel ≈ 0.07.
   - Solid vs broken calls from a short window are noisy. Line tracks helped but didn't fix it.
   - The kerb finder needed a patch to bridge narrow medians.
   - Wrong DP calls remain on NW Blvd:
     - 42nd Pl west is read as 1+1 with a painted median; it is 2+2 with a centre line.
     - The south-leg raised island is too wide.
   - Dash phase matches only 14 of 98 truth dashes (m15 matches 36).
3. **Truth quirks.** 4 of the 6 NW Blvd truth stop bars lie on outbound halves or beyond the kerb. MUTCD placement
   can't match them.

## Game hook (`?roadkit=1`)

`game-hook.js` loads `roadkit/manifest.json` and the place records in the world worker when the URL has `roadkit`. It
maps them from the window frame to world metres (`toWorld`). Inside each kit zone:

- `applyKitRegions` (called from `ground/regions.js`) replaces the game's curbed/open pavement with the kit's, removes the
  game's islands and median bodies, and adds kit islands as concrete flats;
- `applyKitPaint` (called from `ground/index.js`) drops the game's paint triangles and adds the kit's.

Outside the zones the game is unchanged. Without the flag nothing is loaded.

Captures are in `work/k1/shots/<place>-<view>.jpg` (not committed): Bass Lake, NW Blvd and Zachary, driver and drone,
each as game today | kit | aerial. Known limitation: AI traffic still follows the game's own lane model, not the kit's
markings.

**Combined with Y3's `?roadlook=islands,wear` (branch `roads-y3`, not merged).** A trial merge (`git merge --no-commit
roads-y3` in a throwaway worktree) touches 20 files (+653/-13). It has three one-line conflicts, where both branches add
a flag to the same line:

- the reset message in `world/world.js`;
- the worker options in `world/worker.js`;
- `ground/regions.js`: keep Y3's junction raised-part pass, then `applyKitRegions`.

Keeping both sides builds and runs. Y3's wear shades over the kit's paint and pavement as intended. Y3's `islands` look
has nothing to act on inside the kit zone, because the kit replaces the game's islands there. So kit islands get only
the kit's concrete material until the two island paths are unified. Sheets are in
`work/k1/shots-y3/basslake-{driver,drone}-look.jpg`.

## Round 4: tiled runtime kit (`?roadkit=tiled`, off by default)

The kit now runs inside the game's tile pipeline, in the world worker after `turns.take`. It uses only what the game
already streams, and nothing place-specific is precomputed.

- **Unit and window.** The unit is the game tile (256 m). The window is the tile plus a 160 m halo, and the origin is
  `tile.w - 160`, so it is fixed on the Earth. Map points come from the tile's padded box (64 m), as in the game.
- **Records.** Records cover the tile plus 24 m (`EDGE`) and are quantised to the millimetre.
- **Locally decided.** Every decision depends only on what is near it: piece state from the tags under each station,
  pairing on world-grid points, junctions only at shared map nodes, and a corridor's junctions in station order.
  A change of piece tapers to the junction nearest the change.
- **Left to the game.** Bridges, tunnels and roundabouts stay the game's. A roundabout's hull, grown by its
  carriageway plus 3 m, is cut from the kit's pavement, zone and paint.
- **Traffic.** Traffic drives the kit's lanes: `kitLaneIndex` snaps the game's lanes to the kit's lane centres and
  stop lines.
- **Handoff.** The kit/live handoff uses through ports (never a cap curb across a through lane). Live rail marks are
  kept until a kit RXR piece exists.

**Seams** (`node tools/kit/tiled.mjs <place> --split [--order]`; the seam strip is ±24 m):

| place | seams under 2 cm | worst jog | cause of the worst |
|---|---|---|---|
| Phoenix Camelback | 95/104 | 0.58 m | |
| KC grid | 75/96 | 1.2 m | one-way pair stitched with a two-way way |
| Bass Lake | 88/96 | 1.37 m | really a 0.3 m nose offset, magnified where the shallow chevron hatch crosses the seam |

Rebuilding every tile in reverse order gives 0 differing tiles. Fixed this round:

- junction order taken from the window (Camelback 2.4 m step);
- taper placed at the first overlapping junction (KC Main St 7.2 m);
- tile points taken from the block instead of the tile's own padding.

**Coverage.** Tours: `node tools/kit/tour.mjs <names> --cam 70,140 --warm`, then `python tools/kit/toursheet.py`.
Sheets (game today | kit | NAIP) are in `work/k1/tour/<place>.jpg`. No-fit lists: `node tools/kit/nofit.mjs <places>`
writes `work/k1/tour/<place>-nofit.json`. Over 9 places (Phoenix, KC, Boise, Iowa, Seattle, Denver one-way pair,
Carmel roundabout, Cary, Katy frontage road), the only no-fit items are:

- bridges, tunnels and roundabouts left to the game;
- 3 Seattle slips with no legal island (drawn as plain corners);
- 3 `turn:lanes` counts that disagree with `lanes`.

**Traffic on kit lanes** (Cary, the lanes a tile keeps):

| class | lanes on kit |
|---|---|
| residential | 1916/1916 |
| tertiary | 164/166 |
| secondary | 549/580 |
| service | 0/860 (the kit has no service ways) |

**Cost on this PC.**

| place | node ms/tile | browser ms/tile, all workers |
|---|---|---|
| Iowa | 9 | 16 |
| Katy | 87 | 167 |
| Carmel | 114 | 213 |
| Cary | 132 | 240 |
| Denver | 200 | 372 |
| Boise | 281 | 387 |
| Seattle | 363 | 521 |
| KC downtown | 878 | |

About 85 % of the time is area assembly: pavement union, paint union and paint ∩ street.

Settled time (before → kit, the same warmed cache) is noisy:

| place | before | kit |
|---|---|---|
| Seattle | 48.6 s | 59.9 s |
| Denver | 51.4 s | 55.5 s |
| Carmel | 36.6 s | 40.1 s |
| Cary | 33.0 s | 35.1 s |
| Katy | 48.6 s | 38.8 s |
| Iowa | 24.8 s | 24.2 s |

Laptop estimate: 2-2.5x the PC's per-tile cost on fewer workers. That is about 1.0-1.3 s per dense-city tile and
0.3-0.6 s per suburban tile, so opening is noticeably slower in dense cities. **This is why the kit stays off by
default.**

**Offline scores** (k4b, after the round-4 plan and section changes):

| place | lines | violations |
|---|---|---|
| Zachary | 70 % | 11.6 m² (round 3: 20.65 m²) |
| Bass Lake–NW | 62 % | 6.4 m² |
| NW Blvd | 67 % | |

Zachary's slips now use the standard 15 m inner radius, with a 45 m shallow variant. Its SW refuge is back, and leg
crosswalks end at the corner islands.

## Round 5: towards on by default (`?roadkit=tiled`, still off by default)

**Opening cost.** The area is built only near the tile.
- Pavement, island and paint pieces are cut to a keep box (tile + 24 m) before the unions.
- Junctions are built only within 100 m of the box, and corridor bodies only over stations within 40 m of it.
- The halo is read only for decisions (alignment, pairing, pieces, junctions).
- Blind evidence searches are skipped when there is no evidence.

Node, per tile: Seattle 357 → 124 ms, Denver 268 → 123 ms. Geometry against the full-window build: pavement and paint
XOR ≤ 0.01 m².

Browser settled time (`node tools/kit/timing.mjs <places> --runs 3`): kit off is `?roadlook=islands,wear` and kit on
adds `?roadkit=tiled`. Each place gets one warm visit, then 3 interleaved rounds with the order alternating, on this PC.

| place | off: runs (median) | on: runs (median) | Δ median | kit ms/tile (all workers) | kit CPU per opening |
|---|---|---|---|---|---|
| Seattle | 45.6 / 55.7 / 58.1 (55.7 s) | 50.3 / 53.6 / 59.8 (53.6 s) | −3.7 % | 197 | 8.9 s over 45 tiles |
| Denver | 74.8 / 49.9 / 65.1 (65.1 s) | 57.9 / 54.9 / 53.0 (54.9 s) | −15.6 % | 174 | 7.3 s / 42 |
| Cary | 33.3 / 52.1 / 35.1 (35.1 s) | 37.4 / 40.0 / 36.6 (37.4 s) | +6.8 % | 152 | 6.1 s / 40 |
| Katy | 40.5 / 50.8 / 39.2 (40.5 s) | 42.9 / 42.3 / 42.4 (42.4 s) | +4.8 % | 111 | 4.5 s / 40 |

Run-to-run spread on one place is up to 25 s, so 3 runs cannot resolve a 5 % target. Over the four places the medians
sum to 196.3 s off and 188.4 s on. The honest reading is that the kit is within the noise; Cary and Katy suggest about
+5 %. The kit's own CPU per opening is 4.5-8.9 s spread over the workers, so its floor share is roughly 2-4 % of a
dense-city opening on this PC.

Per-tile cost is down to 111-197 ms (round 4: 167-521 ms). The rest is area assembly (unions) and plan.
Reaching a reliable ≤ 5 % needs:
- (a) ≥ 9 runs per place on an idle machine, or the Mac timing rig; and
- (b) for a laptop, deferring the kit for far tiles: the game's own surface first, the kit when the tile comes within
  ~1 km. This is a scheduler change, not done.

**Seams** (`node tools/kit/tiled.mjs <place> --split [--order]`). The metric is the covered intervals of
paint/pavement/islands on the seam line and ±2 m. Two fixes this round:
- An end's jog is capped at its own interval's length (one tile's 0.4 m mark against nothing was counted as the
  distance to the next mark).
- A ring vertex on the line counts once (half-open rule; a double count had flipped parity over 59 m).

| place | seams under 2 cm | 2-10 cm | 10-50 cm | > 50 cm | worst | reverse-order rebuild |
|---|---|---|---|---|---|---|
| Phoenix Camelback | 103/104 | 1 | 0 | 0 | 2.1 cm | 0/60 differ |
| KC grid | 93/96 | 1 | 1 | 1 | 54 cm (Cherry St corner) | 0/56 differ |
| Bass Lake | 96/96 | 0 | 0 | 0 | 1.8 cm | 0/56 differ |
| Larch (raw game inputs) | 72/72 | 0 | 0 | 0 | 0.1 cm | |
| Zachary (raw game inputs) | 70/74 | 0 | 2 | 2 | 1.96 m (see below) | |

Fixed this round:
- Corridor orientation is world-fixed: a chain's chord points along 67.5° from east, a heading no US grid uses. KC Main
  St ran opposite ways in two windows under the lowest-id rule, and Bass Lake had a 2 m piece in one tile only.
- Order-free junction clustering, stitching and remnant ids (e37bad5).

Open:
- **KC W 12th St** (−7,−15 | −6,−15): 21 cm. A one-way pair is stitched with a two-way way.
- **KC Cherry St** (54 cm): a corner return 2 m off the seam. Starting chains at their real end fixes some stations
  but breaks Camelback (1.5 m), so it is not used.
- **Zachary Ln at Bass Lake Rd** (1.96 m, seam through the junction): a dual-carriageway R piece takes its median
  width from the whole piece, so a window that cuts the piece elsewhere gets 4.6 m against 5.6 m. Taking the width
  near a real end fixes Zachary but flips a Larch median between R and P, because windows choose different ends. The
  real fix is separate width values at each piece end in `section.js` (V at s0 and at s1).
- **Map points at tile edges.** In the game's own data, a stop sign 3.4 m outside a tile can be missing from that
  tile's points (Camelback 10,−13 | 11,−13, block mode). The harness pools points; the game does not.

**Never worse than the game** (`game-hook.js applyKitRegions`). The kit replaces only what it lays:
- R = kit pavement ∪ raised islands, grown 0.2 m. The old 4 m claim rim and hole filling are gone.
- Holes in the kit's pavement that are no kit island keep the game's surface: Denver triangles, roundabout margins,
  blocks between streets. They are counted as `holes` in the ledger.
- Live street outside the kit's pavement stays, joined in one surface with one curb: parking lanes and a wider live
  curbside. Slivers under 1.2 m wide within 3 m of the kit's edge go.
- Live paint within 1.5 m of the kit's pavement goes, so the kit's edge line is never doubled.

**Swept-path gate** (`runtime.js islandGate`). A kit lane whose centre comes within 1.0 m of an island trims it. A lane
running along a long island (its own carriageway, a bay beside a nose) is allowed within 0.3 m. The cut-away part is
plain travel-way pavement (`paveAdd`). Leftovers under 2 m² or 1.2 m wide go.

**Island evidence** (hook):
- A slip's corner island stays raised only on photo evidence: planting, or concrete 14 levels paler than the asphalt
  beside it.
- A median between two mapped carriageways is map evidence (OSM draws dual carriageways where something physical
  parts them) unless the photo reads paint.
- Islands without evidence are flush pavement with an outline and diagonal hatch (MUTCD 3B.24, `hatch.js`). The hatch
  is yellow on a median and white on a corner island, with a world-fixed phase.
- Fill is light-grey street concrete (the walks' `kerb-concrete`, never tan). It is grass only where the photo reads
  planting and the island is at least 2.4 m wide.

Per-tile ledger (record `ledger`): `islands`, `trimmed`, `dropped` (gate), `holes` (game surface kept), and from the
hook `raised`, `flush`, `evidence` (no evidence → flush). Node counts on the tour dumps:

| place | islands | trimmed by gate | dropped | holes left to game |
|---|---|---|---|---|
| Zachary | 46 | 11 | 8 | 6 |
| Bass Lake | 76 | 19 | 15 | 8 |
| Phoenix Camelback | 56 | 4 | 0 | 34 |
| Denver | 14 | 0 | 1 | 20 |
| Seattle | 4 | 2 | 0 | 37 |
| KC grid | 75 | 17 | 19 | 144 |

**Markings.**
- Raised medians carry the yellow left edge line (MUTCD 3B.06), 0.35 m off the gutter line.
- Crosswalk bars are straight rectangles in the leg's frame at the crossing's centre station. On a bending
  dual-carriageway axis they used to fan out (Phoenix south leg).
- Mapped crossing nodes reach the tiled kit (`xnodes`). A node is marked only when its tags say so:
  `crossing:markings`, or `crossing` = marked, zebra, uncontrolled or traffic_signals. Denver's main junction had lost
  its crosswalks because only crossing ways were read.
- Lane-use arrows go in every bay the plan has, from `turn:lanes`. Zachary's west approach (`left|none|none`) gets its
  left arrow. Its east approach has no turn tags, so it gets no bay and no arrow.

**Railroad crossing** (MUTCD 8B.27). The kit reads `railway=level_crossing` as the crossing of a mapped ground track
with a street (`kitInputs.rail`). On a two-way street with no centre line it lays a short double yellow no-passing
lead-in on each approach, from 3.5 m to 30 m. The crossing's stop lines, RXR legend and gates stay the game's
(`paintCrossings`), drawn on the kit's surface. Larch shows the lead-in.

### Driveway apron at a curb port (contract for K2, `?lotkit=1`)

K2 owns driveways and service roads. The kit gives K2 one call, `kitCurbPort(tile, x, z, w, flare = 1.5)` in
`game-hook.js`. Call it after `applyKitRegions` in the ground stage.

- **In:** a driveway's curb crossing near (x, z), world metres; throat width `w` at the curb line; flare radius.
- **Out:** `{ok, p, t, n, reach, turn, reason}`.
  - `p` is the nearest point on the kit's pavement edge (the curb face), within 8 m.
  - `t` is the unit edge tangent.
  - `n` is the unit normal away from the street, into the lot.
  - `reach` = w/2 + flare + 1.5 m is the half-length of curb the apron uses.
  - `turn` is the heading change over p ± reach, in degrees.
- `ok` only when the curb is straight over the reach (turn < 4°). Otherwise the apron would sit on a corner return,
  a cul-de-sac bulb or a taper, and K2 moves the driveway or keeps the game's apron.
- The kit guarantees that p, t and n come from the same pavement polygons the game curbs (one curb, no second edge),
  and that its paint ends on the pavement.
- K2 draws the apron (depressed curb, flares, the concrete throat) from p along n. The kit does not cut its curb: the
  apron is laid over it, as the game's driveways are today.

## Round 6: world-fixed seams, turning templates, bays (`?roadkit=tiled`, still off by default)

**Seams** (`node tools/kit/tiled.mjs ../tour/<place>-blocks --wide`, raw game inputs, the seam strip of every pair of
neighbouring tiles):

| Place | Seams under 2 cm | Max |
|---|---|---|
| Camelback (Phoenix) | 95/95 | 0.0 cm |
| KC grid | 92/92 | 0.1 cm |
| Boise | 72/72 | 0.0 cm |
| Iowa | 134/134 | 0.0 cm |
| Seattle | 76/76 | 0.0 cm |
| Cary | 70/70 | 0.0 cm |
| Denver | 74/74 | 0.1 cm |
| Carmel | 74/74 | 0.1 cm |
| Katy | 70/70 | 0.1 cm |
| Bass Lake | 72/72 | 0.1 cm |
| NW Blvd | 71/72 | 3.2 cm |
| Zachary | 74/74 | 0.1 cm (was 1.96 m) |
| Larch | 72/72 | 0.0 cm |

With 256 m tiles cut from 512 m blocks (`--split`), KC Cherry St went from 54 cm to 0.1 cm and KC W 10th/12th St from
21 cm to under 2 cm. What made them world-fixed:

- Pieces carry their own end values (`xF0/xB0` at the start, `xF1/xB1` at the end) with a C2 ramp inside the piece;
  a transition runs from the end value of one piece to the start value of the next.
- The R/P choice of a dual carriageway is local: the median width is a 5-sample median at lattice stations, runs under
  16 m merge, and each sub-piece keeps its own values.
- Speed classes are read per way at each vertex (`clsNear`), not per corridor.
- Tapers are at most 100 m (the window sees 160 m past its tile).
- Map points (crossings, stops, signals) are read over the whole window (`kitPoints`, tile +- 204 m), not only from
  the tile's own records.

The one open seam (NW Blvd, 3.2 cm) is a dual midline stitched to the remnant axis about 2.6 m apart in two windows.

**Turning templates** (`turns.js`, AASHTO 2018 design vehicles: P, and SU-30 on collectors and above). Every left
turn between two legs (no U-turns, no straight pairs) and every designed slip with an island sweeps its vehicle's
envelope: the centre of the rear axle on the inner radius, the front overhang on the outer. An island the envelope
crosses is trimmed like a lane crossing (the cut is plain pavement); the ledger counts it as `turned`. Effect at the 4
owner spots: small median noses at openings are trimmed; the Bass Lake-NW slips clear their own corner islands; no
island is dropped.

**Untagged left bays** (`plan.js untaggedBays`): only on strong map evidence. A divided approach whose lane count rises
by one mid-block (no junction within 15 m of the change), ending within 25 m of a junction whose cross road reaches
both sides, with no `turn:lanes` tags, gets the added lane as a left bay. Otherwise no bay. Found: Bass Lake 16, NW
Blvd 12, Zachary 1, Camelback 0. Zachary Ln's east approach has no lane-count change in the map, so it still gets no bay.

**Slip ends.** A yield-entry slip (no acceleration lane: tags mode has no paved-surface evidence for one) used to end
square at its join point, half its roadway 3-4 m outside the leg's kerb (the Bass Lake Rd east "step-ins"). It now
opens from and closes onto its island-side edge with a C2 1:4 taper over the half roadway.

**Curbside legends.** The game's sharrows, bike and bus legends and parking stall marks (`paint.symbols`) stay within
6 m of the kit's kerbs and on the live curbside; they still go on a raised kit island or mid-road.

**Far tiles (laptop path).** No change was needed and no new swap exists. The kit builds only loaded tiles, and every
loaded tile is within the view radius (512 / 640 / 768 m by tier). Beyond that the game's far surface draws, with the
kit on or off. A tile's kit pavement is built with the tile and shown in the same frame as its surface. The motion
check (late tiles at car and drone speed, kit off vs on) is in `tools/kit/MAC-K1.md` for the timing rig.

**Raised vs painted from LiDAR: abandoned (kill rule).** A 0.5 m lowest-return grid from the tile's 3DEP points was
read against each kit island with three estimators: island vs beside median; a local step fit with slope; and a road
line fitted outside and carried inward. The points the game loads are budget-limited (Zachary Ln: returns in 3 of 8
chunks), and the kit's island sits up to ~1 m off the kerb. Phoenix's divider showed no kerb (a crown ramp), but
Zachary's and Bass Lake's known raised medians scattered from -0.09 to +0.15 m, overlapping Phoenix. No threshold
separates them. The attempt is kept in `work/k1/kerb/` (patch, probe, crops). The photo rule stays, so Phoenix
Central's pale divider is still raised.

**Timing.** `tools/kit/mactime.mjs`: 9 alternating off/on runs for Seattle, Denver, Cary, Katy and Iowa, native and
laptop mode. Steps for the rig are in `tools/kit/MAC-K1.md`.

## Round 7: rail separators, parking lanes (`?roadkit=tiled`, still off by default)

**Rail separators.** The block inputs now carry the mapped ground tracks (rail, light rail, tram). A median that
holds a track, has 10 m or more of track within 3 m of its outline, or has a level crossing within 60 m is a track or
painted separator, never raised concrete (`runtime.js islandRail`). The hook lays it flush with a yellow outline and
hatch. Phoenix Central's divider south of Camelback holds the Valley Metro light rail and is now flush, as are the
Camelback Rd medians beside it (21 islands). KC has 5 near the streetcar's level crossings. Zachary, Bass Lake,
NW Blvd, Larch, Denver and Seattle have none, so Zachary's medians stay raised.

**Parking lanes.** A tagged parking lane (`parking:lane:<side>` = parallel/diagonal/perpendicular, or
`parking:<side>` = lane/yes with `:orientation`) widens that kerb's outer strip: parallel 2.4 m, diagonal 5.2 m,
perpendicular 5.5 m. Where the game plans parking itself (KC downtown: 3 tagged ways, the rest from the game's kerb
plan, which is built after the kit), the hook keeps the game's parking-lane edge line with its stall marks within 6 m
of the kit's kerbs.

**Seams** are unchanged at all 13 places. The NW Blvd 3.2 cm seam is logged, not fixed: the dual midline and the
leftover axis are stitched 2.6 m apart in two windows, and fixing that needs the midline stitching reworked
(`network.js vertexMidline`).

## Known gaps (not built)

- **Opening cost** is within the noise of 3 runs (round 5). Proving ≤ 5 % needs the 9-run rig timing
  (`tools/kit/MAC-K1.md`).
- **Seams:** NW Blvd 3.2 cm (a dual midline stitched to the remnant axis 2.6 m apart in two windows).
- **Raised vs painted median from the photo alone.** Pale kerbed concrete reads as "white paint" in `readIsland`
  (Zachary), so a median stays raised when it is paler than the asphalt beside it. Phoenix Central's pale divider
  south of Camelback is now flush by the rail rule (round 7); other pale painted medians away from track stay
  raised. The LiDAR kerb step was tried in round 6 and abandoned (above).
- **Turn paths:** right turns at plain corners are not swept (their kerb return is the design radius itself).
- **Bay identity:** untagged bays are inferred only from a mid-block lane-count rise; Zachary's east approach has
  none in the map. The photo's arrows and bay lines are not read.
- **NW Blvd:** the 42nd cul-de-sac bulb is the game's (photo-read, kept by the never-worse rule); the kit has no
  tags-mode bulb. The north median nose setback and the 43rd crossing follow the tags (a marked crossing node is there).
- **Curbside:** untagged parking the game plans (KC) is not in the kit's section; its edge line and stall marks are
  kept on the kit's pavement (round 7).
- Constructors for roundabouts, frontage roads and alleys. Curb ramps and sidewalks from evidence.
- Driveway aprons and service roads: K2, through the port above.
