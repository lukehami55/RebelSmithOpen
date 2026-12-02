// Adapted from GoAnywhere Quality Kit js/roof-forms.js (MIT).
function inRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if (a.z > z !== b.z > z && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}
function ringArea(ring) {
  let s = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) s += ring[j].x * ring[i].z - ring[i].x * ring[j].z;
  return Math.abs(s / 2);
}
const angleDiff = (a, b, period) => {
  const d = ((a - b) % period + period) % period;
  return Math.min(d, period - d);
};
function wallEdges(ring) {
  const edges = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
    if (length < 1e-6) continue;
    let nx = dz / length, nz = -dx / length;
    if (inRing((a.x + b.x) / 2 + nx * 0.05, (a.z + b.z) / 2 + nz * 0.05, ring)) {
      nx = -nx;
      nz = -nz;
    }
    edges.push({ a, b, length, angle: (Math.atan2(dz, dx) % Math.PI + Math.PI) % Math.PI, nx, nz });
  }
  return edges;
}
function wallFrames(edges, { minEdge = 2.5, tolerance = 7 * Math.PI / 180 } = {}) {
  const frames = [];
  for (const e of [...edges].filter((e2) => e2.length >= minEdge).sort((p, q) => q.length - p.length)) {
    const phi = e.angle % (Math.PI / 2);
    let frame = frames.find((f) => angleDiff(f.phi, phi, Math.PI / 2) < tolerance);
    if (!frame) {
      frame = { phi, weight: 0 };
      frames.push(frame);
    }
    frame.weight += e.length;
  }
  return frames.filter((f) => f.weight >= minEdge * 2).sort((p, q) => q.weight - p.weight).slice(0, 4);
}
function roofParts(ring, { maxParts = 5, minWidth = 2.4, minArea = 7, minCoverage = 0.82, ridges = [] } = {}) {
  if (!Array.isArray(ring) || ring.length < 4) return null;
  const area = ringArea(ring);
  if (!(area > 12)) return null;
  const edges = wallEdges(ring), frames = wallFrames(edges);
  if (!frames.length) return null;
  const step = Math.max(0.6, Math.sqrt(area / 2500));
  let samples = [];
  {
    const u = { x: Math.cos(frames[0].phi), z: Math.sin(frames[0].phi) }, v = { x: -u.z, z: u.x };
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const p of ring) {
      const pu = p.x * u.x + p.z * u.z, pv = p.x * v.x + p.z * v.z;
      u0 = Math.min(u0, pu);
      u1 = Math.max(u1, pu);
      v0 = Math.min(v0, pv);
      v1 = Math.max(v1, pv);
    }
    for (let pu = u0 + step / 2; pu < u1; pu += step) for (let pv = v0 + step / 2; pv < v1; pv += step) {
      const x = pu * u.x + pv * v.x, z = pu * u.z + pv * v.z;
      if (inRing(x, z, ring)) samples.push({ x, z });
    }
  }
  if (samples.length < 8) return null;
  const candidates = [];
  for (const frame of frames) for (const phi of [frame.phi, frame.phi + Math.PI / 2]) {
    const u = { x: Math.cos(phi), z: Math.sin(phi) }, v = { x: -u.z, z: u.x }, local = (p) => ({ u: p.x * u.x + p.z * u.z, v: p.x * v.x + p.z * v.z });
    const walls = edges.filter((e) => e.length >= 1.2 && angleDiff(e.angle, phi % Math.PI, Math.PI) < 0.14).map((e) => {
      const a = local(e.a), b = local(e.b);
      return { u0: Math.min(a.u, b.u), u1: Math.max(a.u, b.u), v: (a.v + b.v) / 2, side: e.nx * v.x + e.nz * v.z < 0 ? -1 : 1 };
    });
    const ends = edges.filter((e) => e.length >= 1.2 && angleDiff(e.angle, (phi + Math.PI / 2) % Math.PI, Math.PI) < 0.14).map((e) => (local(e.a).u + local(e.b).u) / 2);
    const inside = (pu, pv) => inRing(pu * u.x + pv * v.x, pu * u.z + pv * v.z, ring);
    const fill = (r, n = 6) => {
      let hit = 0, all = 0;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        all++;
        if (inside(r.u0 + (r.u1 - r.u0) * (i + 0.5) / n, r.v0 + (r.v1 - r.v0) * (j + 0.5) / n)) hit++;
      }
      return hit / all;
    };
    const column = (pu, r) => {
      let hit = 0;
      for (let j = 0; j < 5; j++) if (inside(pu, r.v0 + (r.v1 - r.v0) * (j + 0.5) / 5)) hit++;
      return hit >= 5;
    };
    const push = (r, support = 1) => {
      if (r.u1 - r.u0 < minWidth || r.v1 - r.v0 < minWidth || (r.u1 - r.u0) * (r.v1 - r.v0) < minArea || fill(r) < 0.86) return;
      if (!candidates.some((c) => Math.abs(c.u.x * u.x + c.u.z * u.z) > 0.999 && Math.abs(c.r.u0 - r.u0) < 0.3 && Math.abs(c.r.u1 - r.u1) < 0.3 && Math.abs(c.r.v0 - r.v0) < 0.3 && Math.abs(c.r.v1 - r.v1) < 0.3)) candidates.push({ u, v, r, support });
    };
    for (const low of walls) if (low.side < 0) {
      for (const high of walls) if (high.side > 0 && high.v - low.v >= minWidth && high.v - low.v <= 34) {
        const r = { u0: Math.max(low.u0, high.u0), u1: Math.min(low.u1, high.u1), v0: low.v, v1: high.v };
        if (r.u1 - r.u0 < Math.max(1.5, 0.35 * (high.v - low.v))) continue;
        push(r);
        const grown = { ...r };
        for (let n = 0; n < 400 && column(grown.u0 - step / 2, grown); n++) grown.u0 -= step;
        for (let n = 0; n < 400 && column(grown.u1 + step / 2, grown); n++) grown.u1 += step;
        for (const key of ["u0", "u1"]) {
          let best = null;
          for (const w of ends) {
            const d = Math.abs(w - grown[key]);
            if (d <= step * 1.6 && (best === null || d < Math.abs(best - grown[key]))) best = w;
          }
          if (best !== null) grown[key] = best;
        }
        if (grown.u0 < r.u0 - 0.2 || grown.u1 > r.u1 + 0.2) push(grown, (r.u1 - r.u0) / (grown.u1 - grown.u0));
      }
    }
  }
  if (!candidates.length) return null;
  const contains = (c, p) => {
    const pu = p.x * c.u.x + p.z * c.u.z, pv = p.x * c.v.x + p.z * c.v.z;
    return pu >= c.r.u0 - 1e-6 && pu <= c.r.u1 + 1e-6 && pv >= c.r.v0 - 1e-6 && pv <= c.r.v1 + 1e-6;
  };
  for (const c of candidates) c.hits = samples.map((p) => contains(c, p));
  const follows = (t) => ridges.some((d) => Math.abs(d.x * t.x + d.z * t.z) > 0.97), aligned = (c) => follows(c.r.u1 - c.r.u0 >= c.r.v1 - c.r.v0 ? c.u : c.v);
  const covered = new Uint8Array(samples.length), chosen = [];
  while (chosen.length < maxParts) {
    let best = null, bestScore = 0;
    for (const c of candidates) {
      if (chosen.includes(c)) continue;
      let fresh = 0, overlap = 0;
      for (let i = 0; i < samples.length; i++) if (c.hits[i]) {
        if (covered[i]) overlap++;
        else fresh++;
      }
      const score = fresh * (0.5 + 0.5 * c.support) * (aligned(c) ? 1.25 : 1) - 0.6 * overlap;
      if (fresh * step * step >= minArea && score > bestScore + 1e-9) {
        best = c;
        bestScore = score;
      }
    }
    if (!best) break;
    chosen.push(best);
    for (let i = 0; i < samples.length; i++) if (best.hits[i]) covered[i] = 1;
    if (covered.reduce((s, v) => s + v, 0) >= samples.length * 0.985) break;
  }
  const coverage = covered.reduce((s, v) => s + v, 0) / samples.length;
  if (!chosen.length || coverage < minCoverage) return null;
  const parts = chosen.map(({ u, v, r }) => {
    const lu = r.u1 - r.u0, lv = r.v1 - r.v0, cu = (r.u0 + r.u1) / 2, cv = (r.v0 + r.v1) / 2, center = { x: cu * u.x + cv * v.x, z: cu * u.z + cv * v.z };
    const alongU = lu >= lv;
    return { center, t: alongU ? u : v, n: alongU ? v : { x: -u.x, z: -u.z }, halfLength: Math.max(lu, lv) / 2, halfWidth: Math.min(lu, lv) / 2, area: lu * lv, square: Math.max(lu, lv) / Math.min(lu, lv) < 1.15, frame: { u, v, r } };
  });
  const main = parts[0], turn = (part) => {
    const t = part.t;
    part.t = { x: -t.z, z: t.x };
    part.n = { x: -part.t.z, z: part.t.x };
    [part.halfLength, part.halfWidth] = [part.halfWidth, part.halfLength];
  };
  for (const part of parts) if (Math.max(part.halfLength, part.halfWidth) / Math.min(part.halfLength, part.halfWidth) < 1.6 && !follows(part.t) && follows({ x: -part.t.z, z: part.t.x })) turn(part);
  for (const part of parts.slice(1)) if (part.square && !follows(part.t) && Math.abs(part.t.x * main.t.x + part.t.z * main.t.z) > 0.7) turn(part);
  return { parts, coverage, step };
}
function partRoofGroups(parts, { cx, cz, eave, peak, minSlope = 0.2, maxSlope = 0.7, hip = () => false, pairs = [], inside, deck = false, eaveBand = 0.25 }) {
  const rel = (p) => ({ x: p.x - cx, z: p.z - cz }), dot = (p, q) => p.x * q.x + p.z * q.z;
  const slopes = parts.map((part) => {
    const pair = pairs.find((p) => Math.abs(dot(p.t, part.t)) > 0.97);
    return pair ? Math.min(0.9, Math.max(0.15, pair.slope)) : null;
  });
  const main = parts[0];
  let mainSlope = slopes[0] ?? Math.max(minSlope, Math.min(maxSlope, (peak - eave) / main.halfWidth)), mainRidge = eave + mainSlope * main.halfWidth;
  if (!deck && mainRidge > peak + 0.05 && slopes[0] === null) {
    mainSlope = Math.max(minSlope, (peak - eave) / main.halfWidth);
    mainRidge = eave + mainSlope * main.halfWidth;
  }
  const cap = deck ? Math.min(peak, mainRidge) : mainRidge;
  const specs = parts.map((part, i) => {
    let slope = i ? slopes[i] ?? mainSlope : mainSlope, ridge = eave + slope * part.halfWidth;
    if (i && ridge > cap) {
      slope = Math.max(0.12, (cap - eave) / part.halfWidth);
      ridge = eave + slope * part.halfWidth;
    }
    return { part, slope, ridge: Math.min(ridge, deck ? peak : Infinity), fullRidge: ridge, c: rel(part.center) };
  });
  const groups = [];
  for (const spec of specs) {
    const { part, slope, c } = spec, R = spec.fullRidge, group = [{ a: -slope * part.n.x, b: -slope * part.n.z, c: R + slope * dot(c, part.n) }, { a: slope * part.n.x, b: slope * part.n.z, c: R - slope * dot(c, part.n) }];
    if (deck && R > peak + 0.05) group.push({ a: 0, b: 0, c: peak });
    for (const sign of [1, -1]) {
      const e = { x: part.t.x * sign, z: part.t.z * sign }, end = part.halfLength, probe = (w) => ({ x: part.center.x + e.x * (end + 0.7) + part.n.x * w * part.halfWidth, z: part.center.z + e.z * (end + 0.7) + part.n.z * w * part.halfWidth });
      const probes = [-0.6, -0.2, 0.2, 0.6].map(probe), interior = inside && probes.some((p) => inside(p.x, p.z));
      if (interior) {
        let extend = 0, neighbourSlope = 0;
        for (const other of specs) {
          if (other === spec) continue;
          const o = other.part, d = dot(e, o.n);
          if (!probes.some((p) => {
            const q = { x: p.x - o.center.x, z: p.z - o.center.z };
            return Math.abs(dot(q, o.t)) <= o.halfLength + 0.8 && Math.abs(dot(q, o.n)) <= o.halfWidth + 0.8;
          })) continue;
          neighbourSlope = Math.max(neighbourSlope, other.slope);
          if (Math.abs(d) > 0.25) {
            const reach = dot({ x: o.center.x - part.center.x, z: o.center.z - part.center.z }, o.n) / d - end;
            extend = Math.max(extend, Math.min(Math.max(part.halfWidth * 0.5, reach), o.halfWidth * 2));
          }
        }
        const k = Math.max(slope, neighbourSlope, 0.3) * 1.15;
        group.push({ a: -k * e.x, b: -k * e.z, c: R + k * (dot(c, e) + end + extend) });
      } else if (hip(part, sign)) {
        const k = Math.min(0.7, Math.max(0.25, slope));
        group.push({ a: -k * e.x, b: -k * e.z, c: eave + k * (dot(c, e) + end) });
      }
    }
    groups.push(group);
  }
  groups.push([{ a: 0, b: 0, c: eave - eaveBand }]);
  return { groups, mainSlope, mainRidge: Math.min(mainRidge, deck ? peak : Infinity), measuredParts: slopes.filter((s) => s !== null).length };
}
function unionHeight(groups, cx, cz, p) {
  let top = -Infinity;
  for (const g of groups) {
    let low = Infinity;
    for (const q of g) {
      const y = q.a * (p.x - cx) + q.b * (p.z - cz) + q.c;
      if (y < low) low = y;
    }
    if (low > top) top = low;
  }
  return top;
}
function acceptUnionRoof(groups, ring, { cx, cz, floor, eave, peak, minWall = 2.2 }) {
  let low = Infinity, high = -Infinity, dipped = 0, perimeter = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], length = Math.hypot(b.x - a.x, b.z - a.z);
    perimeter += length;
    for (let k = 0; k <= 4; k++) {
      const p = { x: a.x + (b.x - a.x) * k / 4, z: a.z + (b.z - a.z) * k / 4 }, y = unionHeight(groups, cx, cz, p);
      low = Math.min(low, y);
      high = Math.max(high, y);
      if (k < 4 && y < eave - 0.8) dipped += length / 4;
    }
  }
  return low >= floor + minWall && dipped <= perimeter * 0.15 && high <= peak + 0.35;
}
export {
  acceptUnionRoof,
  partRoofGroups,
  roofParts,
  unionHeight
};
