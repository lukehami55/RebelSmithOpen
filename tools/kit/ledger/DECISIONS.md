# Piece-family decisions (witness ledger, K1 round 2, 2026-12-10)

One row per piece or rule change. Scores: v3, labels v2. The lines are "lines normal". Reference m15: NW Blvd 61%, Bass Lake 67%.

| # | piece / rule | witness that decides it | kept? | NW Blvd lines | Bass Lake lines |
|---|---|---|---|---|---|
| start | k1s / k1b (slips, no rule colour) | | | 50 | 36 |
| 1 | slip roadway (`*_link` near a junction): one-way, 15 mph alignment, width = LiDAR paved minus gutters snapped to slipWidth 4.3-6.1, corner island from 3 offset lines, raised/painted by `isl`/`carr` | OSM link topology; LiDAR kerbs | kept | | 36 |
| 2 | line colour from MUTCD lane roles (colour weight 0) | rules only | kept | | |
| 3 | dash cycle per corridor (12.19, 15.24 must win by 10 %), phase per run, pooled fallback | LiDAR intensity, else photo top-hat (X7 DASHRUN) | kept | 53 (dash 14 to 28/98) | 36 |
| 4 | solid lane lines on stop/signal approaches; length from {15.24, 30.48, 45.72, 60.96} by paint coverage >= 75 % | paint coverage | kept | | |
| 5 | axis refine ignores corner/slip islands (median target must be < 8 m wide, near the kerb centre and the mapped axis) | LiDAR islands | kept | 53 | 38 |
| 6 | raised median = measured curb faces (ridge pair median over stations), only medianOffset fitted | LiDAR ridge pair | kept | **61** | 30 (exposed the lane-width bug) |
| 7 | dual left-turn lanes, l in {0,1,2} (AASHTO 9.7.3) | paint peaks | kept (rarely chosen) | 61 | 30 |
| 8 | lane widths shared per leg, not per corridor | paint peaks | kept | 61 | 38 |
| 9 | dual right-turn lanes, r in {0,1,2} | paint peaks | kept (not chosen here) | 61 | 38 |
| 10 | OSM lane prior tolerates a right bay that feeds a mapped link | OSM | kept | 61 | 43 |
| 11 | robust axis refine: IRLS (1.5 m), keep the OSM axis unless the refit has a lower weighted residual | LiDAR kerbs/islands/yellow | kept | 52 (exposed 42nd Pl yellow target) | 55 |
| 12 | yellow centre target only within 2.2 m of the kerb centre | photo yellow | kept | 60 | 58 |
| 13 | raised edge with no curb face costs 2.0 (was 0.91): a median cannot widen over a turn lane | LiDAR ridges | kept | **64** | 55 |
| 14 | median openings (post-solve): a short mid-block non-R piece between R pieces of one median becomes an opening (12-40 m) | missing ridge pair | kept | 64 | 56 |
| 15 | OSM lane prior: no penalty for a slip-fed right bay | OSM | kept | 64 | 57 |
| 16 | separator continuity: a jump whose MUTCD 3B.09 shifting taper does not fit in the two pieces is a misread piece; the shorter piece takes the longer one's separator | standards | kept (fixed an inverted section, xF < xB, on the Bass Lake NE leg; island now drawn) | 64 | 56 |
| 17 | opening as a Viterbi kind O (R<->O only) | | **rejected**: cost 0.6/edge replaced real medians (49 %); cost 1.7/edge never chosen (= #16) | 62 / 64 | 49 / 56 |

## Kill rule (lead, 2026-12-10)

- NW Blvd lines 64% against the 56% minimum (m15 61): **pass**.
- Bass Lake lines 56% against the 62% minimum (m15 67): **fail by 6 points**.
- Bass Lake visual: slip roadways at all four corners with corner islands; medians on all four legs end at the box; crosswalks across the legs: **pass**.
  - The corner islands are larger than the real ones.

## Where Bass Lake still loses lines against m15 (k2m, `basslake-nw-k2m.md`)

Line metres lost against m15, in order:

1. **L0129, NE leg right-turn storage line (52 m).**
   - What is wrong: the right bay on the inbound side of the NE leg starts at about s 144, but the real storage starts at about s 82.
   - Piece at fault: the **slip diverge**. OSM forks the link way far upstream. The physical right-turn lane is part of the carriageway until the corner island begins. Meanwhile the median opening at s 118-134 reads as a lane change.
   - The station evidence prefers n2+L+R from s 94. The path cannot carry the bay through the opening stations, which prefer a painted median.
2. **L0206, a solid line on the NE approach next to the slip merge (24 m).**
   - Piece at fault: the **junction box reservation**. The corridor lines stop at the throat. The real lines continue to the island nose and the stop bar.
3. **L0286, a minor south junction approach (12 m).**
4. **Smaller items:** dotted line extensions through the junction (MUTCD 3B.08), not drawn by any piece yet; lines near the driveways at J2 and J3.

The piece to fix next is the **slip-lane diverge point**: begin the slip roadway at the island nose, measured from the LiDAR ridge or paved gap, not at the OSM fork. Upstream of the nose, the lane belongs to the corridor as a right bay.

## Round 3 (lead, 2026-12-10): slip diverge/merge, lines to the nose, island size

| # | piece / rule | witness | verdict | NW Blvd | Bass Lake |
|---|---|---|---|---|---|
| 18 | **designed slip piece**: the from-leg's right-turn lane (through edge + w/2) leaves at the tangent point Ta, turns on a simple arc or a three-centred 2:1 compound curve (end arcs deflect 15 % or 25 % of the turn; AASHTO 9.6), and joins the to-leg's outer lane at Tb. Then an optional parallel acceleration lane (0/15.24/30.48 m) and a merge taper. Inner radius 6-30 m, island length 8-35 m (audit family 3), island offset 0.6 m | LiDAR raised island (IoU of the designed island) + LiDAR carriageway under the designed slip lane; mapped link only when the LiDAR shows no island | kept | 64 | 56 (geometry only; islands now match the aerial size) |
| 19 | slip bay prior: over the longest legal bay (taper + storage max) upstream of the slip's fork, inbound states without a right bay cost +0.4/station; the per-station evidence still decides where the bay starts | AASHTO 9.6/9.7 (a channelised right turn is fed by a bay) | kept (L0129 40 % -> 100 %) | 64 | 60 |
| 20 | island-face edge lines: a solid white line on each leg's through edge along the island, from the crosswalk (or the crossing kerb line) to the island tail (MUTCD 3B.23 / 3B.07) | standards | kept | 64 | **62** |
| 21 | dotted lane-line extensions through a junction (MUTCD 3B.08): through movement only, lane lines aligned within 0.6 m, drawn only if LiDAR paint on the path is at least 0.6 of the same lane line upstream (reference contrast at least 0.12) | LiDAR paint | kept as a piece; **off at both places**. Truth has no extensions here; ratios were 0.05-0.52. A raw-contrast gate (0.05) drew false extensions on NW Blvd | 64 | 62 |

Chosen slip designs at Bass Lake (k3d):

| slip | curve | Rin (m) | island length (m) | acceleration lane | evidence |
|---|---|---|---|---|---|
| NW Blvd -> Bass Lake N | three-centred 2:1, f 0.25 | 30 | 24.8 | none | island IoU + pavement 0.83 |
| NW Blvd -> Bass Lake S | three-centred 2:1, f 0.25 | 30 | 17.1 | none | 1.02 |
| Bass Lake -> NW Blvd SE | simple | 23 | 34.3 | none | no LiDAR island inside any candidate (tp 0); chosen by pavement under the slip lane |
| Bass Lake -> NW Blvd W | simple | 20 | 22.8 | none | 0.45 (the corner half-plane holds 1450 m² of raised surface, mostly walks) |

### Re-score (bar: Bass Lake >= 62 %, NW Blvd >= 56 %)

- Bass Lake **62 %** (loose 65), up from 56. **Pass.** m15 is 67.
- NW Blvd **64 %** (loose 74), unchanged. **Pass.** m15 is 61.
- No further tuning, per the lead's rule.

### Remaining Bass Lake gaps (`basslake-nw-k3d.md`)

- **L0206 (21 m):** the island-face line is drawn, but at u -12.15 against truth -13.0. The B lanes of that NW leg are 3.40 m; the real outer lane is wider near the merge. This is a lane-width-per-lane question, not a piece error.
- **L0286 (12 m):** minor south approach.
- **Dotted runs at s 300-342 on Bass Lake:** a lane-drop / bay-entry dotted line (MUTCD 3B.04). Not a junction extension, and no piece exists for it yet.

## Round 3, step 4: NW Blvd fixes

| # | piece / rule | witness | verdict | NW Blvd | Bass Lake |
|---|---|---|---|---|---|
| 22 | MUTCD 3B.01: an undivided two-way road with 4 or more lanes SHALL have a solid (two-direction no-passing) centre line, so a dashed peak at a C separator costs 1.5·q when the section has 4 or more lanes | LiDAR paint fill | kept. 42nd Pl west no longer puts its centre on the dashed westbound lane line | 62 | 62 |
| 23 | balanced cross-section prior: unequal through counts cost 0.8 only when the total lane counts also differ (L+T opposite 2 receiving lanes is balanced) | prior | kept. 42nd Pl west is F n2 \| B n1+L (2+2) over s 228-256. s 182-226 is F n1, which is right: the truth's dashed line starts at s 233 | 64 | 62 |
| 24 | a separator edge that moves into or out of an ending or beginning left bay's space follows the bay taper (AASHTO 9.7.3), not a through-lane shift | standards | kept. The NW Blvd median lens forms (LiDAR faces 1.6 m to 3.0 m) | 61 | 62 |
| 25 | a raised-to-painted (or painted-to-raised) separator change happens entirely in the painted piece: curb faces hold to the nose | standards | kept | 58 | 62 |
| 26 | lane-width groups also split at a change of typical section (raised median to a painted one of at least 40 m) | standards | kept. B lanes 3.75 m in the raised section, 2.95 m in the painted one; truth 3.5-3.6 and 2.8-3.4 | **67** | 62 |
| 27 | **cul-de-sac bulb piece**: one circle, outer radius 9.1-18.3 m (30-60 ft), centre on or near the axis beyond the dead end, joined by a 6 m G1 fillet; kept only if it beats the stub's pavement IoU (+0.03 with an OSM turning_circle, +0.10 without) | LiDAR carriageway | kept. Underwood Ln: R 12.7 m, IoU 0.37 (stub) -> 0.95 | 67 | 62 |

## Round 3, step 4: Zachary 2022 and Larch

| # | piece / rule | witness | verdict | Zachary | Larch |
|---|---|---|---|---|---|
| 28 | a `highway=service` way with an end within 30 m of a traffic-signal node is an intersection approach (a signalised driveway), so it joins the network | OSM signals | kept. The Zachary north leg now exists | 70 | n/a |
| 29 | a junction leg with no readable station (uncurbed drive) gets the class-default section, flagged as a fallback | standards | kept | 70 | n/a |
| 30 | **painted-crosswalk piece**: at a signalised leg with no mapped crossing, a standard-width band 0.3-6 m beyond the crossing kerb line is drawn if its LiDAR paint beats the leg's pavement 10-25 m out by at least 0.08 | LiDAR paint | kept. Zachary all 4 legs (contrast 0.11-0.28, within about 1.5 m of the aerial positions). NW Blvd's unmapped legs read 0.008 and 0.029 and stay off | xw 1/8 -> 5/8 (m15 4/8) | n/a |

| place | kit k3j | m15 |
|---|---|---|
| Zachary 2022 | lines 70 % (loose 72), dash 6 %, xw 5/8, bars 0/3, arrows 5/15, extra 169 m², viol 20.6 m² | lines 78 %, dash 22 %, xw 4/8, bars 0/3, arrows 4/15, extra 70, viol 8.1 |
| Larch 2025 | no lane lines in truth; bars 0/1, viol 0.1 m² | bars 1/1, viol 9.1 |

Open items:

- **Zachary south slips:** designed tight (Rin 13 and 10.5 m, islands 8-9 m). The real ones swing wider and carry their own crosswalks.
- **Zachary violations (20.6 m²):** mostly crosswalk bands running onto the slip throats.
- **Larch:** no piece yet for the railroad-crossing markings (MUTCD 8B.27: RXR, the stop line 15 ft from the rail). That is the missed bar.

## Round 3, step 5: game hook and pictures

| # | piece / rule | witness | verdict |
|---|---|---|---|
| 31 | game hook behind `?roadkit=1`: compact per-place records (3.3 MB for 4 places) replace ground regions and paint only inside the kit zone; the game is unchanged outside it and without the flag | captures | kept. Driver and drone sheets for Bass Lake, NW Blvd and Zachary in `work/k1/shots/` (game today \| kit \| aerial) |
| 32 | Y3 `?roadlook=islands,wear` combined with the kit (trial merge, not committed): 3 one-line conflicts, both sides kept | captures | wear composes cleanly over kit paint. `islands` has no effect inside the kit zone because the kit replaces the game's islands there. Sheets in `work/k1/shots-y3/` |

Limitation: AI traffic follows the game's lane model, not the kit's markings.

## Round 4: tiled runtime kit (`?roadkit=tiled`)

The witness for each row is a seam test (`tools/kit/tiled.mjs --split`), a load-order test, a tour sheet or a node timing. Offline scores were re-checked with k4b: Zachary 70 %, Bass Lake–NW 62 %, NW Blvd 67 %.

| # | piece / rule | witness | verdict |
|---|---|---|---|
| 33 | the unit is the game tile (256 m) with a 160 m halo, origin `tile.w - 160` (world-fixed); records cover the tile plus 24 m, in mm | seams, order test | kept. Order test: 0 of 60 tiles differ |
| 34 | runtime pieces from tags only (`NoEvidence`). The class-typical piece where tags are silent; nothing precomputed per place | tours of 9 places | kept |
| 35 | junctions only at a shared map node within 35 m. Bridges and tunnels left to the game | Phoenix and KC false junctions at bridge ends | kept |
| 36 | one-way pairing on world-grid points (16 m), unpaired remnants kept as one-way pieces, no stitch fold over 120° | seams (KC motorway paired in one window only) | kept |
| 37 | a median taken from the previous piece only when that piece is the same kind | seams (TWLTL width depended on where the corridor started) | kept |
| 38 | a corridor's junctions in station order | Camelback 2.4 m seam step | kept. Step gone |
| 39 | a piece change tapers to the junction nearest the change (not the first overlapping one) | KC Main St seam 7.2 m | kept. 1.2 m |
| 40 | roundabouts left to the game: the ring's hull, grown by the carriageway plus 3 m, is cut from kit pavement, zone and paint | Carmel sheet (crosswalks had been drawn inside the circle) | kept. The game's ring shows; thin slivers remain at the approach throats |
| 41 | islands are pavement holes that are thin (mean width under 8 m) or small (under 300 m²); a city block stays ground | tour sheets | kept |
| 42 | thin dividers (mean width under 2.4 m) are concrete, not grass | Sol audit #5 | kept |
| 43 | the game's lanes snap to the kit's lane centres (2.6 m, same direction), and turn-only lanes to the kit's bays; stop lines from the kit | Cary counters | kept. Residential 100 %, tertiary 99 %, secondary 95 % of the lanes a tile keeps |
| 44 | slip legality also needs an island of at least the minimum area. Standard slip inner radius 15 m (45 m shallow) | Zachary | kept. Violations 20.65 -> 11.6 m², SW refuge back |
| 45 | leg crosswalks end at the corner island (refuge landing), never across a slip throat | Zachary | kept |
| 46 | crosswalk and slip-crossing prefilters (bounding boxes) | records byte-identical on 4 Seattle tiles | kept. Node tile cost -10 to -25 % |
| 47 | near-tile build: pieces cut to the keep box (tile + 24 m) before the unions; junctions within 100 m, corridor bodies within 40 m of it; no blind evidence search | Seattle/Denver node A/B; geometry XOR <= 0.01 m2 | kept. 357 -> 124 ms/tile (Seattle) |
| 48 | islands are the kit's island pieces only (R medians, slip corner islands); other pavement holes keep the game's surface | Denver sheet (curbed grass blobs in the travel paths) | kept; replaces row 41 in tiled mode |
| 49 | never worse than the game: the kit replaces only its pavement and raised islands (+0.2 m); live street outside stays, joined in one curb; slivers under 1.2 m within 3 m go; live paint within 1.5 m of the kit pavement goes | Sol r4 #4, #8 (KC turf sliver, doubled line, lost parking edges) | kept |
| 50 | swept-path gate: a lane centre within 1.0 m of an island (0.3 m for a lane along a long island) trims it; the cut is plain pavement; leftovers under 2 m2 / 1.2 m wide go | Sol r4 #1 (Denver, Zachary transverse strip); Trenton Ln nose at Bass Lake Rd | kept as trim. Outright rejection was tried first: it flattened 198 m medians for one nose |
| 51 | corner islands need photo evidence (planting, or concrete 14 levels paler than the asphalt beside it); medians of mapped dual carriageways are map evidence unless the photo reads paint; no evidence -> flush with outline and hatch (yellow median, white corner) | lead r5; Zachary south median (photo-only test flattened a real kerbed median) | kept |
| 52 | island fill: light-grey street concrete; grass only on strong planting at >= 2.4 m mean width; never tan | lead (Zachary median top rendered tan) | kept |
| 53 | yellow left edge line along raised medians (MUTCD 3B.06), 0.35 m off the gutter | lead | kept |
| 54 | crosswalk bars straight in the leg frame at the crossing centre | Sol r4 #2 (Phoenix south-leg fan) | kept |
| 55 | crossing nodes reach the tiled kit; marked only by tags (crossing:markings, or crossing=marked/zebra/uncontrolled/traffic_signals) | Denver main junction lost its crosswalks | kept |
| 56 | railroad crossing: short double-yellow no-passing lead-in (3.5-30 m) on unstriped two-way approaches; RXR, stop lines, gates stay the game's | Sol r4 #6 (Larch lead-in) | kept |
| 57 | corridor orientation by a world-fixed chord heading (67.5 deg) instead of the lowest-id way | KC Main St flip (block mode); Bass Lake 2 m piece | kept. KC Cherry St corner 54 cm appears (station origin) |
| 58 | chains start at their real end when only one end is in the window | seams | rejected: Camelback 1.5 m |
| 59 | R-piece median width from samples near a real end | Zachary Ln 1.96 m | rejected: Larch median flips R/P between windows. Needs end-specific piece values |
| 60 | pieces carry start and end values (xF0/xB0, xF1/xB1), C2 ramp inside; transitions from end to next start | Zachary Ln 1.96 m seam (row 59) | kept. Zachary 74/74 under 2 cm, Larch stays 72/72 |
| 61 | dual R/P from a local 5-sample median at lattice stations; runs under 16 m merge | Zachary, Larch R/P flips | kept |
| 62 | speed class per way at each vertex (clsNear, ways within 0.5 m); junction zone and leg class from the piece 12 m out | KC Cherry St 54 cm, W 10th/12th 21 cm | kept. Both under 2 cm |
| 63 | taper length capped at 100 m (the window sees 160 m past its tile) | Carmel 14.9 cm | kept. 0.1 cm |
| 64 | map points (crossings, stops, signals) read over the whole window (vectors.js kitPoints, tile +- 204 m) | Camelback 45 cm (edge points missing) | kept. 0 cm |
| 65 | turning templates: AASHTO 2018 P (local) / SU-30 (collector and above) left turns and designed slips trim islands they sweep | lead r6 item 3 | kept. Trims median noses at openings; no island dropped at the 4 owner spots |
| 66 | untagged left bay only on a mid-block lane-count rise ending within 25 m of a through junction, no turn:lanes | lead r6 item 4 | kept. Bass Lake 16, NW Blvd 12, Zachary 1, Camelback 0 |
| 67 | yield-entry slips open and close onto their island-side edge (C2, 1:4 over the half roadway) | Bass Lake Rd east curb step-ins (3-4 m) | kept. Seams unchanged |
| 68 | game curbside legends and stall marks kept within 6 m of the kit's kerbs | lead r6 item 7 (sharrows, parking symbols) | kept |
| 69 | raised vs painted from a LiDAR kerb step (0.5 m lowest-return grid; 3 estimators) | lead r6 item 2 (Phoenix divider) | rejected (kill rule): game's points too sparse, island ~1 m off kerb; Zachary/Bass Lake raised medians -0.09..+0.15 m overlap Phoenix. work/k1/kerb/ |
| 70 | a median holding or beside a mapped track (10 m within 3 m), or with a level crossing within 60 m, is a flush track or painted separator | lead r7 item 2 (Phoenix Central light rail) | kept. Camelback 21 islands flush, KC 5; Zachary, Bass Lake, NW Blvd, Larch, Denver, Seattle 0 |
| 71 | tagged parking lanes widen the kerb's outer strip (parallel 2.4, diagonal 5.2, perpendicular 5.5 m) | lead r7 item 4 | kept. Seams unchanged |
| 72 | the game's parking-lane edge line is kept with its stall marks beside the kit's kerbs | KC (game-planned, untagged parking) | kept |
| 73 | NW Blvd 3.2 cm seam (dual midline vs leftover axis, 2.6 m apart in two windows) | lead r7 item 3 | logged, not fixed: needs network.js midline stitching reworked |

The no-fit list over 9 places has three kinds of entry:

- bridges, tunnels and roundabouts left to the game;
- 3 Seattle slips with no legal island;
- 3 `turn:lanes` counts that disagree with `lanes`.

**Kill-rule note.** Opening is noticeably slower in dense cities: +11 s settled in Seattle on this PC, and about 1.0-1.3 s per tile on a laptop. The kit stays off by default until area assembly is limited to the tile.
