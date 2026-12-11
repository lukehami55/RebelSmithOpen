# Road curve checks (node, no browser)

Saved road inputs per place, then the network rebuilt in node from them. Places go to `$ROAD_PLACES` (default `work/roads-a/places`).

- `load.mjs NAME lat,lon [r]` saves each tile's roads (Overture through plain fetch) for (2r+1)^2 tiles about a point.
- `metric.mjs --root <tree> [--places a,b] [--json out]` heading jumps at vertices and at piece joints for centrelines, pavement edges
  (offsetLine at +-half, and folds), painted lines (sections paintLines), traffic lanes and lane-to-lane joints; kinks per km
  (over 2 deg within 2 m that is over a third of the turn within 15 m either side). `--root` an extracted older tree gives the before.
- `agree.mjs --root <tree>` the largest gap between two neighbouring tiles' centrelines of the same edge.
- `jitter.mjs --root <tree> --place p` runs the real traffic on the merged lanes and measures posed cars' sideways acceleration and
  yaw-rate jumps (near cars), and far cars' pose speed against their own.
