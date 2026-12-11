# roads-y3 log: roads that look real in the game

Builder Y3, 2026-12-10. Branch `roads-y3` from origin/main f6f0804. Brief: `../STRATEGY-R2.md` (kill rule) and
`../research-ext/C/REPORT.md`.

Every change is behind `?roadlook=<keys>` (comma list, or `all`); with no flag the game is byte-for-byte the old path.
The page passes the flag to the tile workers at reset (`src/core/roadlook.js`).

Proof tool: `node tools/y3/shoot.mjs --out work/y3/shots/<tag> [--look keys]` serves this worktree with Vite, opens
the three owner places at 14:00, balanced quality, 1280×800, and shoots fixed driver and drone poses defined in the
roads-t registered-aerial window frame, so every shot can sit beside the registered 2025 aerial.

Train/test split: none of these strategies is fitted to labels. Decisions are national rules (aerial colour class,
region aridity, map tags, LiDAR height). The three owner places are the only places looked at while building; a
fourth place (Larch, Phoenix) is checked after, as the hold-out for "does the rule do harm elsewhere".

## Strategies and kill criteria (written before starting)

| # | strategy | kill criterion (decided up front) |
|---|---|---|
| S1 | Islands and medians: concrete with kerb face, not tan dirt, by national rule | Kill if, in the matched Bass Lake driver/drone shots, the islands do not read as concrete at a glance, or if the rule turns real planted islands/medians (green in the aerial) to concrete at any of the 3 places. |
| S2 | Coherent junctions: one shared geometry for pavement, kerbs, islands, paint | Kill if after ~2 h no matched shot shows a junction defect fixed that is visible without hunting (paint off pavement, bars through islands, kerb lines disagreeing). |
| S3 | Asphalt that reads as road: lane-aligned tyre tracks, world-fixed patches/seams, CC0 aggregate, gutter pans; distance fade | Kill if the driver shots are not clearly more road-like at a glance (owner test), or if added GPU time on this PC exceeds ~0.15 ms (≈0.5 ms laptop) at the driver pose. |
| S4 | Crisp paint at distance: analytic/prefiltered lines | Kill if the current paint does not visibly alias/blur at 25–150 m in the matched shots (nothing to fix), or if the fix is not visible without zooming. |


## Results (verdicts against the criteria above)

| # | verdict | evidence | time |
|---|---|---|---|
| S1 islands/medians | **KEEP: categorical step change** | Bass Lake tan "infield clay" islands and brown median beds at all three places become poured kerbed concrete, as the aerial shows. The planted (green-read) Bass Lake NW-leg median is unchanged. Hold-outs Larch and Phoenix: no change, so no harm. `work/y3/sheets/s1-all.jpg`, `final-*.jpg` | ~2 h incl. tooling |
| S3 asphalt wear | **KEEP: visible at a glance at every driver pose, under budget** | Two lane-aligned tyre tracks per lane, from the painted lane layout. World-fixed noise, darkening only (multiply blend), fading out at 150–260 m. `s3-drivers.jpg`, `s3-drones.jpg`, `final-*.jpg`. Hold-outs: light wear on the quiet Larch street, barely visible on dark Phoenix asphalt | ~2.5 h |
| S4 crisp paint | **KILLED: nothing to fix** | Paint is mesh geometry under 4× MSAA (balanced tier). Against a 3× supersampled reference of the same frames, the 25–150 m band differs by 0.9–2.1 /255 on paint pixels. Creep flicker is 1.01–1.31× the reference (`tools/y3/aa.mjs`, `aa.py`, `work/y3/sheets/s4-far-band.png`). The only excess (Bass Lake 1.31) is ground texture near the horizon, not paint | ~0.5 h |
| S2 junctions | **KEEP as a guard for S1; small on its own** | Pre-set criterion met: the Zachary south-leg channelising wedges shrink to corner islands at the crossing, with flush pavement behind, as in the aerial (`s2-za-crop.png`, `s2-test.jpg`). Measured on the 2025 aerial, a different source and year from the NAIP the rule reads (`tools/y3/islands_score.py`): labelled lane-line paint lying under raised islands fell 14.7→6.3 m at Zachary and 79.0→61.5 m at Bass Lake, while the pale (concrete) fraction under the islands held at 0.94–0.97 (no kerbed part lost). Not a notice-at-once change: worth having because S1 makes these islands raised and visible | ~1.2 h |

Abandoned sub-approaches, with reasons:
- **S3 per-vertex lane attribute plus asphalt shader** (`work/y3/attempts/wear-lanes.js`, `wear-shader.diff`): the lane grid baked into the pavement mesh did not line up with the painted lanes, and its triangles showed seams where edges meet. Replaced by a separate track layer built from the same `layoutOf` lines the paint uses.
- **Lit (Lambert) track material:** 0.47–0.98 ms on the 2-CU Radeon. Replaced by an unlit multiply-darken material at 0.13–0.28 ms.
- **S3 extras not built:**
  - CC0 ambientCG aggregate: the existing asphalt detail scan already gives grain, so no download.
  - Gutter pans: already exist as the `gutter` material.
  - World-fixed patches and seams: tried only inside the abandoned shader attempt.

## Frame cost (S3 track layer; S1/S2 add no draw layer)
Method (`tools/y3/cost.mjs`): after each real frame, the layer alone is re-drawn K=8 times into the frame's own depth buffer. That is timed against the same pass with nothing shown, using EXT_disjoint_timer_query_webgl2 (per-frame A/B was ±0.4 ms noise). About 29k–70k triangles in 22–35 meshes per view.

| view | RTX 3060 median / mean ms | 2-CU Radeon iGPU median / mean ms |
|---|---|---|
| Bass Lake driver | 0.025 / 0.057 | 0.239 / 0.242 |
| Bass Lake drone | 0.111 / 0.143 | 0.263 / 0.281 |
| NW Blvd driver | 0.015 / 0.027 | 0.146 / 0.138 |
| NW Blvd drone | 0.013 / 0.029 | 0.130 / 0.136 |
| Zachary driver | 0.013 / 0.030 | n/a |
| Zachary drone | 0.088 / 0.066 | n/a |

Laptop estimate: the 2-CU Radeon is a floor-of-the-market iGPU, so ≤0.28 ms is a pessimistic bound. A typical laptop iGPU (Iris Xe, Radeon 680M) is about 3–6× faster: roughly 0.05–0.1 ms. Within the 0.5 ms road budget. CPU: the track mesh is built in the tile workers alongside paint (6 m step, 3 vertices across).

## Bringing it into the game
1. Flip the defaults: `roadLook('islands')`, `'wear'` and `'junctions'` are the only gates (`src/core/roadlook.js`). Make them default-on (or remove the gates) once the street audit loop has passed them.
2. Before shipping S3, look at it in motion at car speed. Tracks are world-fixed, so they should not swim, but they have only been checked in stills and short creeps.
3. Re-run the truth-set scorer (roads-t) on a full build: S2 changes island outlines, which its violation counts read.
4. S1's `kerb-concrete` finish is a new palette entry: check it against the season slider (snow/autumn tints).
5. The probe's `meta.islands` now carries outlines (rounded to 0.1 m). That is a tiny meta-size cost. Drop it if unwanted; tools only.

## Work

### S2 proof test, set before coding (2026-12-10)
Defect found (drone vs registered aerial, `work/y3/sheets/s2-junctions.jpg`, `s2-za-base.jpg`): at Zachary's south leg the game
raises the whole space between each right-turn slip road and the through lanes, two ~27 m wedges. The aerial shows small (~9×7 m)
kerbed corner islands at the crosswalk, with flush asphalt behind them. The base build hid this by drawing the whole wedge flush;
S1 (`tan` reads kept and poured) exposed it.
Test (`?roadlook=junctions`): a raised channelising island is raised only where the photo shows it. Slice the island along its
long axis every metre and keep the longest run of slices that read concrete (paler than the adjacent asphalt by the
`standsOut` margin, or tan). Round the cut nose (r .6 m, AASHTO nose radius), drop pieces under 4.6 m² (AASHTO 50 ft²
minimum curbed island), and lay the rest as flush pavement, as a painted island already is.
Kill if the Zachary south-leg islands do not visibly shrink toward the aerial's corner islands, or if any Bass Lake or NW Blvd
island visibly loses a kerbed part that the aerial shows.
