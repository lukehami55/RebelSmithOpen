// From hxtnv/citygen at 4a3391de7ff913b75f506447eef221a54e24ac49 (MIT). See public/Citygen-LICENSE.txt.
import { insidePolygon, distanceToOutline } from "./polygon.js";
export const LOT_ANGLES = [
    90,
    60,
    45
];
export const LOT_CAR_BAY = [
    2.6,
    5.2
];
export const LOT_DEFAULTS = {
    bay: LOT_CAR_BAY,
    angle: 90,
    islands: true,
    lamps: true
};
export function lotAisle(settings) {
    if (settings.aisle !== undefined) return settings.aisle;
    return (settings.angle ?? 90) === 90 ? 7 : 4.5;
}
const MARGIN = 0.4;
const ISLAND = 2.2;
const ISLAND_IN = 0.3;
export const LOT_GATE = 7;
const GATE_CLEAR = 1.2;
export function layoutLot(outline, settings = {}, gates = [], sides = outline) {
    const out = {
        lines: [],
        islands: [],
        lamps: [],
        bays: []
    };
    if (outline.length < 3) return out;
    const [w, d] = settings.bay ?? LOT_DEFAULTS.bay;
    const angle = settings.angle ?? LOT_DEFAULTS.angle;
    const aisle = Math.max(3, lotAisle(settings));
    const islands = settings.islands ?? LOT_DEFAULTS.islands;
    const lamps = settings.lamps ?? LOT_DEFAULTS.lamps;
    if (w < 1 || d < 2) return out;
    const theta = angle * Math.PI / 180;
    const sin = Math.sin(theta);
    const cos = Math.abs(Math.cos(theta)) < 1e-9 ? 0 : Math.cos(theta);
    const depth = d * sin;
    const along = w / sin;
    const lean = d * cos;
    const side = longest(sides);
    const [ax, az] = side.a;
    const ux = side.dx;
    const uz = side.dz;
    const vx = -uz;
    const vz = ux;
    const toWorld = (u, v)=>[
            ax + ux * u + vx * v,
            az + uz * u + vz * v
        ];
    const local = outline.map(([x, z])=>[
            (x - ax) * ux + (z - az) * uz,
            (x - ax) * vx + (z - az) * vz
        ]);
    const vMin = Math.min(...local.map((p)=>p[1])) + MARGIN;
    const vMax = Math.max(...local.map((p)=>p[1])) - MARGIN;
    const room = vMax - vMin;
    if (room < depth + aisle) return out;
    const strips = [];
    let v = vMin;
    strips.push({
        v0: v,
        v1: v + depth,
        rows: [
            {
                v0: v,
                v1: v + depth,
                facing: 1
            }
        ]
    });
    v += depth + aisle;
    while(v + 2 * depth + aisle <= vMax + 1e-6){
        strips.push({
            v0: v,
            v1: v + 2 * depth,
            rows: [
                {
                    v0: v,
                    v1: v + depth,
                    facing: -1
                },
                {
                    v0: v + depth,
                    v1: v + 2 * depth,
                    facing: 1
                }
            ]
        });
        v += 2 * depth + aisle;
    }
    if (v + depth <= vMax + 1e-6) {
        strips.push({
            v0: v,
            v1: v + depth,
            rows: [
                {
                    v0: v,
                    v1: v + depth,
                    facing: -1
                }
            ]
        });
        v += depth;
    } else v -= aisle;
    const shift = Math.max(0, vMax - v) / 2;
    for (const s of strips){
        s.v0 += shift;
        s.v1 += shift;
        for (const r of s.rows){
            r.v0 += shift;
            r.v1 += shift;
        }
    }
    const ways = gates.map((g)=>gateFrame(outline, g));
    const inGate = (x, z, reach)=>ways.some((g)=>{
            const a = (x - g.at[0]) * g.tx + (z - g.at[1]) * g.tz;
            const n = (x - g.at[0]) * g.nx + (z - g.at[1]) * g.nz;
            return Math.abs(a) < LOT_GATE / 2 + GATE_CLEAR && n > -1 && n < reach;
        });
    const gateReach = depth + MARGIN + shift + 1.5;
    const clear = (x, z)=>insidePolygon(outline, x, z) && distanceToOutline(outline, x, z) > MARGIN - 0.15;
    const endAisle = Math.max(aisle, 6);
    const doubles = strips.filter((s)=>s.rows.length === 2);
    for (const strip of strips){
        const span = spanAt(local, strip.v0 + 0.01, strip.v1 - 0.01);
        if (!span) continue;
        const u0 = span[0] + MARGIN + endAisle;
        const u1 = span[1] - MARGIN - endAisle;
        const island = islands ? ISLAND : 0;
        const b0 = u0 + island;
        const b1 = u1 - island - lean;
        const n = Math.floor((b1 - b0) / along + 1e-6);
        if (n < 2) continue;
        const start = b0 + (b1 - b0 - n * along) / 2;
        const ends = islands ? [
            {
                u0: start - island,
                u1: start
            },
            {
                u0: start + n * along + lean,
                u1: start + n * along + lean + island
            }
        ] : [];
        const lit = lamps && (doubles.length === 0 || doubles.indexOf(strip) % 2 === 0);
        for (const e of ends){
            const ring = [
                toWorld(e.u0, strip.v0 + ISLAND_IN),
                toWorld(e.u1, strip.v0 + ISLAND_IN),
                toWorld(e.u1, strip.v1 - ISLAND_IN),
                toWorld(e.u0, strip.v1 - ISLAND_IN)
            ];
            if (ring.some(([x, z])=>!clear(x, z) || inGate(x, z, gateReach))) continue;
            out.islands.push(ring);
            if (lit) {
                const mid = toWorld((e.u0 + e.u1) / 2, (strip.v0 + strip.v1) / 2);
                const sign = e.u0 < start ? 1 : -1;
                out.lamps.push({
                    at: mid,
                    yaw: Math.atan2(ux * sign, uz * sign)
                });
            }
        }
        if (!islands && lit) for (const [u, sign] of [
            [
                start - 0.6,
                1
            ],
            [
                start + n * along + lean + 0.6,
                -1
            ]
        ]){
            const back = strip.rows.length === 2 ? strip.rows[0].v1 : strip.rows[0].facing === 1 ? strip.v0 + 0.3 : strip.v1 - 0.3;
            const at = toWorld(u, back);
            if (clear(at[0], at[1]) && !inGate(at[0], at[1], gateReach)) out.lamps.push({
                at,
                yaw: Math.atan2(ux * sign, uz * sign)
            });
        }
        const kept = strip.rows.map((row)=>{
            const vb = row.facing === 1 ? row.v0 : row.v1;
            const vf = row.facing === 1 ? row.v1 : row.v0;
            const keep = [];
            for(let k = 0; k < n; k++){
                const ub = start + k * along;
                const corners = [
                    toWorld(ub, vb),
                    toWorld(ub + along, vb),
                    toWorld(ub + along + lean, vf),
                    toWorld(ub + lean, vf)
                ];
                const ok = corners.every(([x, z])=>clear(x, z)) && !corners.some(([x, z])=>inGate(x, z, gateReach)) &&
                    (!settings.acceptBay || settings.acceptBay(corners));
                keep.push(ok);
            }
            // Fieldwork fits a run before emitting its paint. Drop stalls
            // stranded between obstructions or at clipped ends of the lot.
            if (settings.acceptBay) {
                const admitted=keep.slice();
                for (let k=0;k<n;k++) if (!admitted[k-1] && !admitted[k+1]) keep[k]=false;
            }
            for (let k=0;k<n;k++){
                if (!keep[k]) continue;
                const ub=start+k*along;
                const mid = toWorld(ub + along / 2 + lean / 2, (vb + vf) / 2);
                const fx = -(ux * lean + vx * (vf - vb));
                const fz = -(uz * lean + vz * (vf - vb));
                out.bays.push({
                    at: mid,
                    yaw: Math.atan2(fx, fz)
                });
            }
            for(let k = 0; k <= n; k++){
                if (!keep[k - 1] && !keep[k]) continue;
                const ub = start + k * along;
                out.lines.push([
                    toWorld(ub, vb),
                    toWorld(ub + lean, vf)
                ]);
            }
            return {
                keep,
                vb
            };
        });
        const vline = kept[0].vb;
        let from = -1;
        for(let k = 0; k <= n; k++){
            const on = k < n && kept.some((r)=>r.keep[k]);
            if (on && from < 0) from = k;
            if (!on && from >= 0) {
                out.lines.push([
                    toWorld(start + from * along, vline),
                    toWorld(start + k * along, vline)
                ]);
                from = -1;
            }
        }
    }
    return out;
}
function longest(outline) {
    let best = 0;
    let most = -1;
    for(let i = 0; i < outline.length; i++){
        const a = outline[i];
        const b = outline[(i + 1) % outline.length];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (len > most) {
            most = len;
            best = i;
        }
    }
    const a = outline[best];
    const b = outline[(best + 1) % outline.length];
    return {
        a,
        dx: (b[0] - a[0]) / most,
        dz: (b[1] - a[1]) / most
    };
}
function intervalAt(local, v) {
    const xs = [];
    for(let i = 0; i < local.length; i++){
        const a = local[i];
        const b = local[(i + 1) % local.length];
        if (a[1] <= v && b[1] > v || b[1] <= v && a[1] > v) xs.push(a[0] + (v - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
    }
    xs.sort((p, q)=>p - q);
    let best = null;
    for(let i = 0; i + 1 < xs.length; i += 2)if (!best || xs[i + 1] - xs[i] > best[1] - best[0]) best = [
        xs[i],
        xs[i + 1]
    ];
    return best;
}
function spanAt(local, v0, v1) {
    let lo = -Infinity;
    let hi = Infinity;
    const vs = [
        v0,
        v1,
        (v0 + v1) / 2,
        ...local.map((p)=>p[1]).filter((v)=>v > v0 && v < v1)
    ];
    for (const v of vs){
        const span = intervalAt(local, v);
        if (!span) return null;
        lo = Math.max(lo, span[0]);
        hi = Math.min(hi, span[1]);
    }
    return hi > lo ? [
        lo,
        hi
    ] : null;
}
function gateFrame(outline, at) {
    let best = 0;
    let near = Infinity;
    for(let i = 0; i < outline.length; i++){
        const a = outline[i];
        const b = outline[(i + 1) % outline.length];
        const dx = b[0] - a[0];
        const dz = b[1] - a[1];
        const l2 = dx * dx + dz * dz;
        if (l2 < 1e-9) continue;
        const t = Math.max(0, Math.min(1, ((at[0] - a[0]) * dx + (at[1] - a[1]) * dz) / l2));
        const d = Math.hypot(a[0] + dx * t - at[0], a[1] + dz * t - at[1]);
        if (d < near) {
            near = d;
            best = i;
        }
    }
    const a = outline[best];
    const b = outline[(best + 1) % outline.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const tx = (b[0] - a[0]) / l;
    const tz = (b[1] - a[1]) / l;
    return {
        at: [
            at[0],
            at[1]
        ],
        tx,
        tz,
        nx: -tz,
        nz: tx
    };
}
