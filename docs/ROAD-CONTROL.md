# Junction control and crosswalks

How a junction gets its signal, stop signs and crosswalks (`src/gen/roads/control.js`, `signal-infer.js`, `src/gen/streetscape/crossings.js`).

## Evidence

- Points: the map's own (Overture `infrastructure`: `traffic_signals`, `stop`, `give_way`, `crossing`) and every OSM signal, signalised crossing
  (`crossing=traffic_signals`, `crossing:signals=yes`), stop, give-way and crossing node from our road-facts files (`data/road-facts.js addSurveyed`),
  read 64 m past the tile's halo so a junction at the edge is judged from all around it. Beacons, ramp meters and fire-station lights are not
  junction signals.
- A junction is a cluster: nodes joined by short links (13 m, 34 m between carriageways), walking on through nodes where only a link's own
  pieces meet (a median link mapped in two pieces). It is named by its least node key, so signal clocks agree between tiles.

## Signals

1. A mapped signal within 26 m of any node of the junction (tertiary or more): signal, unless stop signs are mapped there too: then
   it is a flashing beacon over a stop, the signs rule, and every approach no busier than a stopped one stops (beacon all-way stop).
2. Else a mapped stop or give-way sign within 22 m, or a way tagged `junction=roundabout|circular` (OSM: a roundabout's ways are one
   way round it, which the reader now applies where the map does not say so): no signal (mapped signs always win).
3. Else the volume warrant (`signal-infer.js`), on the junction's roads (arms joined by name, by carriageway, and straight on across a change of
   name) with HPMS AADT (two-way; an ordinary volume for the class where HPMS is silent):
   - **volume**: major >= 6,000 and minor >= 3,000 vehicles a day (MUTCD 4C warrant 1, read in daily terms); or
   - **crossing**: a road HPMS counts (collector or more) crossing, on both sides, a major of >= 15,000.
   Never on a motorway or a road with full control of access (a merge), never where the minor road meets one carriageway of a divided road
   only (right-in, right-out), never where nobody enters from the minor road.
4. Spacing: of two inferred signals within 45 m, only the busier stands.

A ring under 16 m across where only local streets meet is a neighbourhood traffic circle: all-way stop with stop bars, not yield.
A service way straight across a signalised junction from a street is its fourth leg: signalled and crossed where walks meet it.

Phase 0 runs along the major road, phase 1 across it. Every signalised approach gets a mast arm from the far-right corner beyond the
leg straight ahead (across the junction at a tee), a head over each lane and one on the pole; where that corner has no room, a pole
with its head on the far-left corner. A signal paints crosswalks on arms people walk along: the mapped crossings where there
are any, else arms with surveyed sidewalks, mapped walks within 22 m, or kerbed built-up streets.

### Calibration (where OSM signals are nearly complete)

Each area 6 x 6 km, the game's own pipeline (Overture segments, road facts, `buildNetwork`, clusters). Truth: an OSM signal node or signalised
crossing within 26 m of the junction. Junctions with a mapped sign and roundabouts left out (the rule never infers there).
"Counted-minor recall": of the mapped signals where the minor road is HPMS-counted (arterial x collector and up), the share inferred.

| Set | Precision | Recall (all signals) | Counted-minor recall |
|---|---|---|---|
| 16 well-mapped areas (DC, SF, Seattle, Denver, SLC, Columbus, Madison, Bellevue, Minneapolis, Boise, Tucson, Chandler, Irvine, Overland Park, Cary, Orlando) | 95.3% | 48.2% | 80.8% |
| 6 held-out areas (Austin, Portland, Cambridge, Plano, Naperville, Sugar Land) | 87.2% | 41.6% | 72.2% |
| Plymouth MN (patchy OSM signals) | 74% vs OSM (7 extra, unmapped in OSM) | 83% | 94% |

Busy x busy junctions (>= 14k x 6k, both counted) are 97-100% signal-mapped in most areas and 80% in Plymouth: that is the coverage gap the
rule fills. The recall left out is mostly downtown grids, where streets HPMS does not count carry signals at short spacing: the rule does not
guess those (half of such junctions are unsignalised elsewhere).

Reproduce: `node tools/roads/signal-fit/dataset.mjs <name> <lat> <lon> 3 3` per line of `areas.txt` (Overture tiles cached in
`work/signal-fit/cache`), then `node tools/roads/signal-fit/eval.mjs "" ` (per area) and `sweep.mjs` (threshold front).
`seams-node.mjs <lat> <lon> [n]` builds every 256 m tile around a point the way the game does and lists junction decisions that differ.

## Crosswalks

Planned crossing by crossing (`control.js planCrossings`), the same line for paint, kerb ramps, median cuts, stop bars and lanes:

- One crossing: the arms of one junction leaving it side by side (a divided road's carriageways on one side of the junction) share
  one straight line across the whole road, both carriageways and the refuge; a divided leg's inner carriageway is crossed where the
  line meets it. Both ends of a street never paint the same crossing twice.
- Where, in order of evidence: as the NAIP photograph the game reads shows the paint (`read-crossing.js findCrossing`: at 0.5 m the
  bars blur into a band across the carriageway, brighter than the asphalt and than the pavement 2.2 m one side of it; 1.2-4.5 m long;
  mast arms and stop lines are shorter), refining a mapped crossing within 6 m; else where the mapped crossing way cuts the arm (not
  its middle vertex); else the mapped crossing point; else just past the corners, clearing every corner.
- Bearing: the photograph's, among the leans the map and the junction suggest; else along the mapped crossing way; else square to the
  street, or along the cross street where one straight cross street meets it skewed by 10 degrees or more (from the angles, not road
  widths; never at a five-way junction). At most 30 degrees from square. Bars run with the traffic, lines along the crossing.
- Which arms: where the map maps crossings at a signal, those and any the photograph shows (as three or more bars across the street,
  or a long full-width band); where it maps none, every arm people walk along; a mapped crossing way is a crosswalk at any junction.
  Unmarked crossings get no paint.
- Extent: kerb to kerb, running on across a corner's flare over the street's own pavement only (not a lot or a drive), at most 4 m,
  never into another way's carriageway, never past the mapped crossing way's ends (its kerb ramps).

The stop line stands 4 ft behind the crosswalk and parallel to it (MUTCD 3B.16), else just clear of the junction (`stopLine`). Markings paint
it there and traffic lanes stop behind it (`arm.stop`).
