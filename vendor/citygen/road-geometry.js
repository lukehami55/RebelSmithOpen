// From hxtnv/citygen at 4a3391de7ff913b75f506447eef221a54e24ac49 (MIT). See public/Citygen-LICENSE.txt.
export function acrossRoad(p, k) {
    const c = k > 0 ? Math.min(k, p.left ?? Infinity) : Math.max(k, -(p.right ?? Infinity));
    return [
        p.x - p.dz * c,
        p.z + p.dx * c
    ];
}
const ARC_STEP = 0.5;
export function filletPolyline(points, radius) {
    const n = points.length;
    const out = [
        points[0]
    ];
    for(let i = 1; i < n - 1; i++){
        const p = points[i];
        const a = points[i - 1];
        const b = points[i + 1];
        const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]);
        const l2 = Math.hypot(b[0] - p[0], b[1] - p[1]);
        if (l1 < 1e-6 || l2 < 1e-6) continue;
        const d1 = [
            (p[0] - a[0]) / l1,
            (p[1] - a[1]) / l1
        ];
        const d2 = [
            (b[0] - p[0]) / l2,
            (b[1] - p[1]) / l2
        ];
        const cross = d1[0] * d2[1] - d1[1] * d2[0];
        const turn = Math.atan2(Math.abs(cross), d1[0] * d2[0] + d1[1] * d2[1]);
        if (turn < 1e-3 || radius <= 0) {
            out.push(p);
            continue;
        }
        const room = Math.min(i === 1 ? l1 * 0.6 : l1 / 2, i === n - 2 ? l2 * 0.6 : l2 / 2);
        const tangent = Math.min(radius * Math.tan(turn / 2), room * 0.999);
        const r = tangent / Math.tan(turn / 2);
        const side = cross > 0 ? 1 : -1;
        const nx = -d1[1] * side;
        const nz = d1[0] * side;
        const sx = p[0] - d1[0] * tangent;
        const sz = p[1] - d1[1] * tangent;
        const cx = sx + nx * r;
        const cz = sz + nz * r;
        const start = Math.atan2(sz - cz, sx - cx);
        const steps = Math.max(2, Math.ceil(r * turn / ARC_STEP));
        for(let k = 0; k <= steps; k++){
            const angle = start + side * turn * (k / steps);
            out.push([
                cx + Math.cos(angle) * r,
                cz + Math.sin(angle) * r
            ]);
        }
    }
    out.push(points[n - 1]);
    return out;
}

export function markFolds(samples) {
    const n = samples.length;
    if (n < 2) return samples;
    const radius = new Float64Array(n - 1).fill(Infinity);
    const turn = new Int8Array(n - 1);
    for(let i = 0; i + 1 < n; i++){
        const a = samples[i];
        const b = samples[i + 1];
        const length = Math.hypot(b.x - a.x, b.z - a.z);
        const cross = a.dx * b.dz - a.dz * b.dx;
        const angle = Math.abs(Math.atan2(cross, a.dx * b.dx + a.dz * b.dz));
        if (angle < 1e-5) continue;
        radius[i] = length / angle;
        turn[i] = cross > 0 ? 1 : -1;
    }
    const first = samples[0];
    const end = samples[n - 1];
    const ring = n > 3 && Math.hypot(first.x - end.x, first.z - end.z) < 1e-6;
    for(let i = 0; i < n; i++){
        let left = Infinity;
        let right = Infinity;
        const legs = [];
        for(let k = Math.max(0, i - 1); k <= Math.min(n - 2, i); k++)legs.push(k);
        if (ring && i === 0) legs.push(n - 2);
        if (ring && i === n - 1) legs.push(0);
        for (const k of legs){
            if (turn[k] === 1) left = Math.min(left, radius[k]);
            else if (turn[k] === -1) right = Math.min(right, radius[k]);
        }
        const p = samples[i];
        if (Number.isFinite(left)) p.left = left * 0.97;
        else delete p.left;
        if (Number.isFinite(right)) p.right = right * 0.97;
        else delete p.right;
    }
    return samples;
}
