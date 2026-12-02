// From Tokyo src/world/rails.js at 1984760653e4800adeadcb3505b1e92347415dc3 (MIT).
const STEP=3;
export function sections(pts, ground) {
  const P = [];
  for (let i = 0; i < pts.length; i += 3) P.push([pts[i], pts[i + 1], pts[i + 2]]);
  const out = [];
  let s = 0, next = 0;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], len = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (len < 0.01) continue;
    const t = [(b[0] - a[0]) / len, 0, (b[2] - a[2]) / len];
    while (next <= s + len + 1e-6) {
      const k = (next - s) / len, p = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
      out.push({ p, t, n: [-t[2], 0, t[0]], s: next, h: p[1] - ground(p[0], p[2]) });
      next += STEP;
    }
    s += len;
  }
  // always end exactly on the last point: the next way starts there, and a dropped partial step would
  // leave a gap between the two
  const end = P.at(-1), tail = out.at(-1);
  if (tail && Math.hypot(end[0] - tail.p[0], end[2] - tail.p[2]) > 0.05)
    out.push({ p: [...end], t: tail.t, n: tail.n, s, h: end[1] - ground(end[0], end[2]) });
  // smooth the direction across OSM vertices so the track does not kink
  for (let i = 1; i < out.length - 1; i++) {
    const tx = out[i + 1].p[0] - out[i - 1].p[0], tz = out[i + 1].p[2] - out[i - 1].p[2], l = Math.hypot(tx, tz) || 1;
    out[i].t = [tx / l, 0, tz / l]; out[i].n = [-tz / l, 0, tx / l];
  }
  return out;
}
