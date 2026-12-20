"""Distance to the creature's flesh, fast: numba over the primitives of rig.py."""
import numpy as np
from numba import njit, prange
import rig

FLESH = rig.flesh()
SKULL = rig.skull()
CUT, JAW = rig.mouth()
ALL = np.vstack([FLESH, SKULL, CUT, JAW]).astype(np.float64)


@njit(cache=True, fastmath=True)
def prim(r, x, y, z):
    if r[0] == 0:  # capsule with two radii, a bulge and a flattened section
        ax, ay, az = r[4], r[5], r[6]
        dx, dy, dz = r[7] - ax, r[8] - ay, r[9] - az
        px, py, pz = x - ax, y - ay, z - az
        L2 = dx * dx + dy * dy + dz * dz
        t = (px * dx + py * dy + pz * dz) / L2
        t = min(1.0, max(0.0, t))
        qx, qy, qz = px - t * dx, py - t * dy, pz - t * dz
        u = (qx * r[15] + qy * r[16] + qz * r[17]) / r[13]
        v = (qx * r[18] + qy * r[19] + qz * r[20]) / r[14]
        w = qx * r[21] + qy * r[22] + qz * r[23]
        rad = r[10] + (r[11] - r[10]) * t + r[12] * 4 * t * (1 - t)
        return (np.sqrt(u * u + v * v + w * w) - rad) * min(1.0, r[13], r[14])
    px, py, pz = x - r[4], y - r[5], z - r[6]
    u = px * r[15] + py * r[16] + pz * r[17]
    v = px * r[18] + py * r[19] + pz * r[20]
    w = px * r[21] + py * r[22] + pz * r[23]
    k0 = np.sqrt((u / r[7]) ** 2 + (v / r[8]) ** 2 + (w / r[9]) ** 2)
    if k0 < 1e-6:
        return -min(r[7], r[8], r[9])
    k1 = np.sqrt((u / r[7] ** 2) ** 2 + (v / r[8] ** 2) ** 2 + (w / r[9] ** 2) ** 2)
    return k0 * (k0 - 1.0) / k1


@njit(cache=True, fastmath=True)
def join(rows, idx, n, x, y, z):
    d = 1e3
    for q in range(n):
        r = rows[idx[q]]
        e = prim(r, x, y, z)
        k = r[3]
        if r[1] > 0:
            h = max(k - abs(d - e), 0.0) / k
            d = min(d, e) - h * h * h * k / 6.0
        else:
            e = -e
            h = max(k - abs(d - e), 0.0) / k
            d = max(d, e) + h * h * h * k / 6.0
    # the soles are flat
    if y < 2.0:
        e, k = .06 - y, .5
        h = max(k - abs(d - e), 0.0) / k
        d = max(d, e) + h * h * h * k / 6.0
    return d


@njit(cache=True, parallel=True, fastmath=True)
def points(rows, P):
    out = np.empty(len(P), np.float32)
    idx = np.arange(len(rows))
    for i in prange(len(P)):
        out[i] = join(rows, idx, len(rows), abs(P[i, 0]), P[i, 1], P[i, 2])
    return out


@njit(cache=True, parallel=True, fastmath=True)
def gradients(rows, P, e):
    out = np.empty((len(P), 3), np.float32)
    idx = np.arange(len(rows))
    n = len(rows)
    for i in prange(len(P)):
        x, y, z = P[i, 0], P[i, 1], P[i, 2]
        a = join(rows, idx, n, abs(x + e), y, z) - join(rows, idx, n, abs(x - e), y, z)
        b = join(rows, idx, n, abs(x), y + e, z) - join(rows, idx, n, abs(x), y - e, z)
        c = join(rows, idx, n, abs(x), y, z + e) - join(rows, idx, n, abs(x), y, z - e)
        l = np.sqrt(a * a + b * b + c * c) + 1e-12
        out[i, 0], out[i, 1], out[i, 2] = a / l, b / l, c / l
    return out


@njit(cache=True, parallel=True, fastmath=True)
def grid(rows, X, Y, Z, B, band):
    """Distance on a rectilinear grid, blocks of B, exact only within `band` of the surface."""
    nx, ny, nz = len(X), len(Y), len(Z)
    out = np.empty((nx, ny, nz), np.float32)
    n = len(rows)
    bx, by, bz = (nx + B - 1) // B, (ny + B - 1) // B, (nz + B - 1) // B
    for i in prange(bx):
        idx = np.empty(n, np.int64)
        full = np.arange(n)
        i0, i1 = i * B, min(nx, i * B + B)
        for j in range(by):
            j0, j1 = j * B, min(ny, j * B + B)
            for k in range(bz):
                k0, k1 = k * B, min(nz, k * B + B)
                cx, cy, cz = (X[i0] + X[i1 - 1]) / 2, (Y[j0] + Y[j1 - 1]) / 2, (Z[k0] + Z[k1 - 1]) / 2
                R = np.sqrt((X[i1 - 1] - X[i0]) ** 2 + (Y[j1 - 1] - Y[j0]) ** 2 + (Z[k1 - 1] - Z[k0]) ** 2) / 2
                d = join(rows, full, n, abs(cx), cy, cz)
                if abs(d) > R * 1.6 + band:
                    out[i0:i1, j0:j1, k0:k1] = d
                    continue
                m = 0
                for q in range(n):
                    if prim(rows[q], abs(cx), cy, cz) < R * 3.2 + band * 2 + rows[q, 3]:
                        idx[m] = q
                        m += 1
                for a in range(i0, i1):
                    for b in range(j0, j1):
                        for c in range(k0, k1):
                            out[a, b, c] = join(rows, idx, m, abs(X[a]), Y[b], Z[c])
    return out


@njit(cache=True, parallel=True, fastmath=True)
def nearest_bones(rows, P, nb, sigma, mirror):
    """Share of every bone's flesh at each point: the skin weights, before smoothing. mirror[b]: the other side's bone."""
    out = np.zeros((len(P), nb), np.float32)
    for i in prange(len(P)):
        x, y, z = P[i, 0], P[i, 1], P[i, 2]
        s = x < 0
        x = abs(x)
        best = 1e9
        for q in range(len(rows)):
            if rows[q, 1] > 0:
                best = min(best, prim(rows[q], x, y, z))
        t = 0.0
        for q in range(len(rows)):
            if rows[q, 1] > 0:
                w = np.exp(-(prim(rows[q], x, y, z) - best) / sigma)
                if w > 1e-3:
                    b = int(rows[q, 2])
                    if s:
                        b = mirror[b]
                    out[i, b] = max(out[i, b], w)
        for b in range(nb):
            t += out[i, b]
        for b in range(nb):
            out[i, b] /= t
    return out


# ------------------------------------------------------------------------------------------------------------ noise
@njit(cache=True, fastmath=True)
def _h(i, j, k, s):
    n = (i * 374761393 + j * 668265263 + k * 2147483647 + s * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 16)) * 2246822519) & 0xffffffff
    return n ^ (n >> 15)


@njit(cache=True, fastmath=True)
def _g(i, j, k, s, x, y, z):
    h = _h(i, j, k, s) % 12
    if h < 4:
        return (x if h & 1 else -x) + (y if h & 2 else -y)
    if h < 8:
        return (x if h & 1 else -x) + (z if h & 2 else -z)
    return (y if h & 1 else -y) + (z if h & 2 else -z)


@njit(cache=True, fastmath=True)
def noise1(x, y, z, s):
    i, j, k = int(np.floor(x)), int(np.floor(y)), int(np.floor(z))
    x, y, z = x - i, y - j, z - k
    u, v, w = x * x * x * (x * (x * 6 - 15) + 10), y * y * y * (y * (y * 6 - 15) + 10), z * z * z * (z * (z * 6 - 15) + 10)
    r = 0.0
    for a in range(2):
        for b in range(2):
            for c in range(2):
                r += (u if a else 1 - u) * (v if b else 1 - v) * (w if c else 1 - w) * _g(i + a, j + b, k + c, s, x - a, y - b, z - c)
    return r


@njit(cache=True, parallel=True, fastmath=True)
def fbm(P, freq, octaves, seed, ridged=False, gain=.5):
    out = np.empty(len(P), np.float32)
    for i in prange(len(P)):
        f, a, t, m = freq, 1.0, 0.0, 0.0
        for o in range(octaves):
            n = noise1(P[i, 0] * f + 13.7 * o, P[i, 1] * f + 7.1 * o, P[i, 2] * f + 3.3 * o, seed + o)
            if ridged:
                n = 1 - 2 * abs(n)
            t += a * n
            m += a
            a *= gain
            f *= 2.03
        out[i] = t / m
    return out
