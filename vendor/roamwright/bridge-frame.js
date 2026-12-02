// From Roamwright geometry/road-bridges.js at faef855bd2c13f9c57b1598190882567ea68df84 (MIT).
/**
 * Computes a bridge frame at `road[index]`, oriented along the local road tangent and lifted above the higher bank, and
 * optionally appends a walkable deck record to `decks`.
 *
 * @param {Array<[number, number]>} road Sampled road polyline `[x, z]` in metres.
 * @param {number} index Crossing vertex index along `road`.
 * @param {number} len Bridge span length along the road in metres.
 * @param {number} halfWidth Walkable deck half-width across the road in metres.
 * @param {(x: number, z: number) => number} ground Terrain elevation sampler in metres.
 * @param {object} [options]
 * @param {number} [options.tangentSpan=10] Vertex offset each side of `index` used to measure road tangent.
 * @param {number} [options.lift=0.12] Deck clearance above the higher abutment ground height in metres.
 * @param {Array<object> | null} [options.decks=null] Optional deck list to append `{ x, z, hx, hz, c, s, y }` into.
 * @returns {{ x: number, z: number, y: number, len: number, rot: number, dx: number, dz: number, px: number, pz: number }}
 */
export function planBridgeFrame(road, index, len, halfWidth, ground, { tangentSpan = 10, lift = 0.12, decks = null } = {}) {
  const p = road[index],
    a = road[Math.max(0, index - tangentSpan)],
    b = road[Math.min(road.length - 1, index + tangentSpan)];
  let dx = b[0] - a[0],
    dz = b[1] - a[1];
  const l = Math.hypot(dx, dz);
  dx /= l;
  dz /= l;
  const y = Math.max(ground(p[0] - (dx * len) / 2, p[1] - (dz * len) / 2), ground(p[0] + (dx * len) / 2, p[1] + (dz * len) / 2)) + lift,
    rot = Math.atan2(-dz, dx);
  if (decks) decks.push({ x: p[0], z: p[1], hx: len / 2, hz: halfWidth, c: Math.cos(rot), s: Math.sin(rot), y });
  return { x: p[0], z: p[1], y, len, rot, dx, dz, px: -dz, pz: dx };
}
