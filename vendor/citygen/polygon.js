// From hxtnv/citygen at 4a3391de7ff913b75f506447eef221a54e24ac49 (MIT). See public/Citygen-LICENSE.txt.
export function signedArea(poly) {
    let a = 0;
    for(let i = 0, j = poly.length - 1; i < poly.length; j = i++)a += poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1];
    return a / 2;
}
export function insidePolygon(poly, x, z) {
    let hit = false;
    for(let i = 0, j = poly.length - 1; i < poly.length; j = i++){
        const [xi, zi] = poly[i];
        const [xj, zj] = poly[j];
        if (zi > z !== zj > z && x < (xj - xi) * (z - zi) / (zj - zi) + xi) hit = !hit;
    }
    return hit;
}
export function distanceToOutline(poly, x, z) {
    let best = Infinity;
    for(let i = 0, j = poly.length - 1; i < poly.length; j = i++){
        const [ax, az] = poly[j];
        const [bx, bz] = poly[i];
        const ex = bx - ax;
        const ez = bz - az;
        const len2 = ex * ex + ez * ez || 1;
        const t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / len2));
        best = Math.min(best, Math.hypot(x - (ax + ex * t), z - (az + ez * t)));
    }
    return best;
}
