"""How the hard parts are grown, for every creature: tubes, horns, plates, eyes, lids, loose rock. parts.py says which and where."""
import numpy as np
import rig
import sdf

unit = rig.unit


def flesh_height(p, way, reach=14.0):
    """How far along `way` from p the flesh ends."""
    way = unit(way)
    t = np.linspace(0, reach, 400)
    d = sdf.points(sdf.ALL, np.asarray(p, float) + t[:, None] * way)
    out = np.nonzero(d > 0)[0]
    return t[out[0]] if len(out) else reach


def normals(v, f):
    n = np.zeros_like(v)
    c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for k in range(3):
        np.add.at(n, f[:, k], c)
    return n / (np.linalg.norm(n, axis=1)[:, None] + 1e-12)


def sweep(points, radii, sides, flat=1.0, up=(0, 0, 1), twist=0.0, tip=True):
    """A tube along points, cut open along one side for its chart; the last ring may be a point."""
    P = np.asarray(points, float)
    n = len(P)
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None]
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    V, UV = [], []
    u = unit(np.cross(up, T[0]))
    for i in range(n):
        u = unit(u - T[i] * (u @ T[i]))
        w = np.cross(T[i], u)
        for k in range(sides + 1):
            a = 2 * np.pi * k / sides + twist * i
            V.append(P[i] + (u * np.cos(a) + w * np.sin(a) * flat) * radii[i])
            UV.append([(k / sides - .5) * 2 * np.pi * max(radii[i], radii[0] * .12) * (1 + flat) / 2, s[i]])
    F = []
    for i in range(n - 1):
        for k in range(sides):
            a, b = i * (sides + 1) + k, (i + 1) * (sides + 1) + k
            F += [[a, a + 1, b + 1]]
            if not (tip and i == n - 2):
                F += [[a, b + 1, b]]
            else:
                F[-1] = [a, a + 1, b]
    V, F = np.array(V), np.array(F)
    N = normals(V, F)
    # the two lips of the cut share their normals
    for i in range(n):
        a, b = i * (sides + 1), i * (sides + 1) + sides
        m = unit(N[a] + N[b])
        N[a] = N[b] = m
    return dict(v=V, f=F, uv=np.array(UV), n=N)


def curve(a, b, c, d, n):
    t = np.linspace(0, 1, n)[:, None]
    a, b, c, d = (np.asarray(q, float) for q in (a, b, c, d))
    return (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d


def mirror(part):
    q = dict(part)
    q['v'] = part['v'] * [-1, 1, 1]
    q['n'] = part['n'] * [-1, 1, 1]
    q['f'] = part['f'][:, ::-1]
    q['uv'] = part['uv'] * [-1, 1]
    q['w'] = {(k[:-1] + 'R' if k.endswith('L') else k): v for k, v in part['w'].items()}
    q['of'] = part
    return q


def horn(a, b, c, d, r, w, seed, n=14, sides=12, kind=2, power=.8, flat=1.0):
    p = curve(a, b, c, d, n)
    t = np.linspace(0, 1, n)
    q = sweep(p, r * (1 - t) ** power * (1 + .0 * t) + (1 - t) * 0 + 1e-3, sides, flat)
    return dict(**q, w=w, kind=kind, seed=seed)


def eyeball(c, r, look, bone='eyeL'):
    """An eye and its mirror."""
    out, look = [], unit(look)
    n, sides = 11, 18
    a = np.linspace(0, np.pi, n)
    u = unit(np.cross((0, 1, 0), look))
    w = np.cross(look, u)
    V, UV = [], []
    for i in range(n):
        for k in range(sides + 1):
            g = 2 * np.pi * k / sides
            d = look * np.cos(a[i]) + (u * np.cos(g) + w * np.sin(g)) * np.sin(a[i])
            V.append(c + d * r * (1 + .05 * np.exp(-(a[i] / .5) ** 2)))
            UV.append([np.cos(g) * a[i] * r, np.sin(g) * a[i] * r])
    F = []
    for i in range(6):  # the back half is never seen
        for k in range(sides):
            p, q = i * (sides + 1) + k, (i + 1) * (sides + 1) + k
            F += [[p, q, q + 1], [p, q + 1, p + 1]]
    V = np.array(V)
    F = np.array(F)
    e = dict(v=V, f=F, uv=np.array(UV), n=(V - c) / np.linalg.norm(V - c, axis=1)[:, None], w={bone: 1.0}, kind=5, seed=90, at=c, look=look)
    out += [e, mirror(e)]
    out[1]['at'] = c * [-1, 1, 1]
    out[1]['look'] = look * [-1, 1, 1]
    return out


def lid(c, eye, look, bone='lidL'):
    """A shell that slides down over the eye about the line between its corners (motion.js turns it)."""
    look = unit(look)
    up, along = np.array([0, 1.0, 0]), np.array([look[2], 0, -look[0]])
    n, m, V, UV, F = 7, 13, [], [], []
    for i in range(n):
        for k in range(m):
            a, b = np.radians(-70 + 124 * min(i, n - 2) / (n - 2)), np.radians(-84 + 168 * k / (m - 1))
            r = eye * (1.15 if i < n - 1 else 1.0)  # the last row is the lid's edge, turned in
            V.append(c + r * ((up * np.cos(a) + look * np.sin(a)) * np.cos(b) + along * np.sin(b)))
            UV.append([b * .75, a * .75 + (.1 if i == n - 1 else 0)])
    for i in range(n - 1):
        for k in range(m - 1):
            p = i * m + k
            F += [[p, p + m, p + m + 1], [p, p + m + 1, p + 1]]
    V, F = np.array(V), np.array(F)
    if (normals(V, F)[m * 2 + m // 2] @ (V[m * 2 + m // 2] - c)) < 0:
        F = F[:, ::-1]
    out = dict(v=V, f=F, uv=np.array(UV), n=normals(V, F), w={bone: 1.0}, kind=8, seed=220)
    return [out, mirror(out)]


def slab(c, n, up, outline, thick, w, seed, lift=.25, root=-.35, sides=26):
    """A broken plate of rock laid on the flesh: outline [(u, v)...] in metres about c, u to the left of its up. Its face is cut by a few
    planes, as stone splits; `root` is how deep its edge goes below its bed, in metres."""
    rng = np.random.default_rng(seed)
    n = unit(n)
    U = unit(np.cross(up, n))
    V = np.cross(n, U)
    O = np.asarray(outline, float)
    ang = np.arctan2(O[:, 1], O[:, 0])
    o = np.argsort(ang)
    O, ang = O[o], ang[o]
    # a ring point at every corner of the outline, the rest between them: corners stay sharp
    th = np.sort(np.concatenate([ang, *[ang[k] + ((ang[(k + 1) % len(O)] - ang[k]) % (2 * np.pi)) * (np.arange(1, m + 1) / (m + 1)) for k, m in enumerate([max(1, round(sides / len(O)) - 1)] * len(O))]]))
    sides = len(th)

    def edge(a):
        best = 1e9
        d = np.array([np.cos(a), np.sin(a)])
        for k in range(len(O)):
            p, q = O[k], O[(k + 1) % len(O)]
            m = np.array([d, p - q]).T
            if abs(np.linalg.det(m)) < 1e-9:
                continue
            t, s = np.linalg.solve(m, p)
            if t > 0 and -1e-6 <= s <= 1 + 1e-6:
                best = min(best, t)
        return best

    R = np.array([edge(a) for a in th]) * (1 + (rng.random(sides) - .5) * .09)
    size = R.mean()
    cuts = [(unit(rng.normal(size=2)) * (.12 + .3 * rng.random()) / size, 1.0 + .22 * rng.random()) for _ in range(6)]

    def face(p2):
        return min(1.12, *[a + g @ p2 for g, a in cuts])

    # (share of the radius, share of the face's height, laid out how far beyond the rim)
    rings = [(.0, 1.0, 0), (.3, 1.0, 0), (.56, 1.0, 0), (.78, 1.0, 0), (.92, .97, 0), (.985, .8, .25), (1.0, .42, .65), (.985, 0, 1.1), (.9, None, 1.9)]
    flat, high, UV, idx = [], [], [], []
    for j, (g, h, extra) in enumerate(rings):
        idx.append(list(range(len(flat), len(flat) + sides)))
        for k in range(sides):
            p2 = np.array([np.cos(th[k]), np.sin(th[k])]) * R[k] * g
            flat.append(p2)
            high.append(root if h is None else h * thick * face(p2))
            UV.append(p2 / max(g, 1e-6) * (max(g, .985) if extra else g) * (1 + extra * thick / R[k]))
    flat, high = np.array(flat), np.array(high)
    start = np.asarray(c, float) + flat[:, :1] * U + flat[:, 1:] * V
    # down on to the flesh along -n
    t = np.zeros(len(start))
    way = np.linspace(np.abs(O).max() + 3, -np.abs(O).max() - 3, 500)
    for k in range(len(start)):
        hit = np.nonzero(sdf.points(sdf.ALL, start[k] + n * way[:, None]) < 0)[0]
        t[k] = way[hit[0]] if len(hit) else np.nan
    t[np.isnan(t)] = np.nanmin(t)
    # stone is stiff: it follows the flesh only broadly
    A = np.stack([np.ones(len(flat)), flat[:, 0], flat[:, 1], flat[:, 0] ** 2, flat[:, 1] ** 2, flat[:, 0] * flat[:, 1]], 1)
    s, *_ = np.linalg.lstsq(A, t, rcond=None)
    bed = A @ s
    bed += np.percentile(t - bed, 80)
    P = start + n * (bed + lift + high)[:, None]
    F = []
    for j in range(len(rings) - 1):
        for k in range(sides):
            a, b, c2, d = idx[j][k], idx[j][(k + 1) % sides], idx[j + 1][(k + 1) % sides], idx[j + 1][k]
            F += [[a, d, c2]] if j == 0 else [[a, d, c2], [a, c2, b]]
    F = np.array(F)
    N = normals(P, F)
    N[idx[0]] = unit(N[idx[0]].sum(0))
    return dict(v=P, f=F, uv=np.array(UV), n=N, w=w, kind=7, seed=seed)


def loose(rng):
    """Two lumps for what breaks off."""
    out = []
    for k in range(2):
        from skimage import measure
        g = np.linspace(-1.4, 1.4, 15)
        X, Y, Z = np.meshgrid(g, g, g, indexing='ij')
        D = np.full(X.shape, -9.0)
        for _ in range(11):
            n = unit(rng.normal(size=3) * [1, 1.5, 1])
            D = np.maximum(D, X * n[0] + Y * n[1] + Z * n[2] - (.55 + .4 * rng.random()))
        v, f, _, _ = measure.marching_cubes(D, 0)
        v = v * (g[1] - g[0]) + g[0]
        # box chart: six directions
        fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
        ax = np.abs(fn).argmax(1) * 2 + (np.take_along_axis(fn, np.abs(fn).argmax(1)[:, None], 1)[:, 0] > 0)
        V, F, UV = [], [], []
        for a in range(6):
            T = f[ax == a]
            if not len(T):
                continue
            u, inv = np.unique(T, return_inverse=True)
            o = [i for i in range(3) if i != a // 2]
            F.append(inv.reshape(-1, 3) + sum(map(len, V)))
            V.append(v[u])
            UV.append(v[u][:, o] * .5 + [a * 1.6, k * 2])
        V, F, UV = np.vstack(V), np.vstack(F), np.vstack(UV)
        out.append(dict(v=V, f=F, uv=UV, n=normals(V, F), w={'root': 1.0}, kind=9, seed=300 + k))
    return out
