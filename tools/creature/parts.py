"""What grows out of the body and moves as one piece: the ridge of basalt columns, horns, claws, teeth, eyes, tongue, the plates over the weak places.
Each part: v, f, uv (metres, its own charts), n, w (bone -> share), kind, seed. kinds: 1 column, 2 horn, 3 claw, 4 tooth, 5 eye, 6 tongue, 7 slab, 8 lid, 9 loose rock."""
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


# ------------------------------------------------------------------------------------------------------------- columns
SPINE = [  # inside the back, and which bone carries it
    ((0, 47.9, 11.4), 'neck2'), ((0, 46.0, 7.0), 'neck1'), ((0, 43.8, 2.0), 'chest'), ((0, 39.5, -1.5), 'chest'), ((0, 34.0, -2.6), 'spine2'), ((0, 28.5, -3.6), 'spine1'),
    ((0, 24.0, -5.5), 'hips')] + [(t, f'tail{min(k, 8)}') for k, t in enumerate(rig.TAIL)]


def smooth01(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


def column(base, way, length, r, rng, w, seed):
    """One six-sided prism, broken at the top; faces keep their own normals, with a narrow bevel between."""
    way = unit(way)
    u = unit(np.cross(way, [1, 0, .01]))
    s = np.cross(way, u)
    turn = rng.random() * .5
    ang = turn + np.arange(6) * np.pi / 3 + (rng.random(6) - .5) * .28
    R = r * (1 + (rng.random(6) - .5) * .22)
    tilt = (rng.random(2) - .5) * 1.1 + unit(rng.normal(size=2)) * .45
    rings = [(0, 1.06), (.45 + .2 * rng.random(), 1.0 + .04 * rng.random()), (1, .93)]
    V, F, UV, N = [], [], [], []
    per = 2 * np.pi * r

    def top(q):
        return length * 1.0 + (q @ u) * tilt[0] + (q @ s) * tilt[1]

    def corner(k, inset):
        a, b = ang[k % 6], ang[(k + 1) % 6]
        p0 = (u * np.cos(a) + s * np.sin(a)) * R[k % 6]
        p1 = (u * np.cos(b) + s * np.sin(b)) * R[(k + 1) % 6]
        return p0 + (p1 - p0) * inset, p0 + (p1 - p0) * (1 - inset)

    strips = []
    for k in range(6):
        a, b = corner(k, .07)
        c, _ = corner(k + 1, .07)
        strips += [(a, b, unit(np.cross(b - a, way)) * 1), (b, c, None)]
    for k in range(0, 12, 2):  # the bevel's normal is halfway
        n0, n1 = strips[k][2], strips[(k + 2) % 12][2]
        strips[k + 1] = (strips[k + 1][0], strips[k + 1][1], unit(n0 + n1))
    x = 0
    for a, b, n in strips:
        wide = np.linalg.norm(b - a)
        i0 = len(V)
        for h, g in rings:
            for q, uu in ((a, x), (b, x + wide)):
                hh = top(q * g) - .06 * r if h == 1 else h * length
                V.append(base + q * g + way * hh)
                UV.append([uu, hh])
                N.append(n)
        for j in range(len(rings) - 1):
            o = i0 + j * 2
            F += [[o, o + 1, o + 3], [o, o + 3, o + 2]]
        x += wide
    # the broken top: its picture lies beside the walls', level with their upper end
    i0, up_v = len(V), r + max(length - 2 * r, length * .5)
    rim = []
    for a, b, _ in strips:
        rim.append(a * .93)
    rim = np.array(rim)
    cap = [base + q * .9 + way * (top(q) + .02 * r) for q in rim]
    c = base + way * (top(np.zeros(3)) + .05 * r + rng.random() * .12 * r)
    nc = unit(way - u * tilt[0] - s * tilt[1])
    for q, p in zip(rim, cap):
        V.append(p)
        N.append(unit(nc + unit(q) * .35))
        UV.append([q @ u + r + x + .1, q @ s + up_v])
    V.append(c)
    N.append(nc)
    UV.append([r + x + .1, up_v])
    m = len(rim)
    for k in range(m):
        F.append([i0 + k, i0 + (k + 1) % m, i0 + m])
    # rim to wall
    j0 = len(V)
    for k, (a, b, n) in enumerate(strips):
        hh = top(a * .93) - .06 * r
        V.append(base + a * .93 + way * hh)
        N.append(unit(nc + unit(a) * .9))
        UV.append([a @ u * 1.12 + r + x + .1, a @ s * 1.12 + up_v])
    for k in range(m):
        a, b = j0 + k, j0 + (k + 1) % m
        F += [[a, b, i0 + (k + 1) % m], [a, i0 + (k + 1) % m, i0 + k]]
    f = np.array(F)
    v, n = np.array(V), np.array(N)
    g = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    bad = (g * n[f].mean(1)).sum(1) < 0
    f[bad] = f[bad][:, ::-1]
    return dict(v=v, f=f, uv=np.array(UV), n=n, w=w, kind=1, seed=seed, tall=length)


def columns(rng):
    P = np.array([p for p, _ in SPINE], float)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    total = s[-1]

    def at(q):
        p = np.array([np.interp(q, s, P[:, k]) for k in range(3)])
        t = np.array([np.interp(min(q + 1.5, total), s, P[:, k]) - np.interp(max(0, q - 1.5), s, P[:, k]) for k in range(3)])
        k = int(np.clip(np.searchsorted(s, q) - 1, 0, len(s) - 2))
        g = (q - s[k]) / (s[k + 1] - s[k])
        a, b = SPINE[k][1], SPINE[k + 1][1]
        return p, unit(t), ({a: 1 - g, b: g} if a != b else {a: 1.0})

    out, q, row, seed = [], 1.2, 0, 100
    while q < total - 1.5:
        p, t, w = at(q)
        big = np.interp(q, [0, 5, 10, 14, 18, 24, 30, 40, 60, total], [.5, .9, 1.32, 1.35, .95, .85, .98, .8, .42, .18])  # half width of a column
        tall = np.interp(q, [0, 4, 9, 14, 18, 23, 29, 38, 58, total], [1.2, 4.4, 9.0, 8.6, 3.4, 2.6, 6.0, 4.4, 1.9, .5])
        # ranges: peaks and saddles along the back
        tall *= .68 + .42 * np.sin(q * .95 + .6) ** 2
        out_way = unit(np.array([0, -t[2], t[1]]) if -t[2] > 0 or t[1] > 0 else [0, 1, 0])
        if out_way[1] < -.2:
            out_way = -out_way
        n = 2 if q < 24 else (2 if q < 52 else 1)
        for j in range(-n, n + 1):
            x = (j + (.5 if row % 2 else 0)) * big * 1.78
            if abs(x) > n * big * 1.8 + .1:
                continue
            if 17.5 < q < 24.5 and abs(x) < 3.4:  # the vent between the shoulders stays free
                continue
            fall = np.exp(-(x / (big * 2.4)) ** 2)
            L = tall * (.22 + .78 * fall) * (.62 + .6 * rng.random())
            side = np.array([1.0, 0, 0])
            lean = unit(out_way + np.array([0, .62, 0]) * smooth01((t[1] + .2) / -.6) + t * (.28 + .22 * rng.random()) + side * (x / (big * 3.2)) * .5 + (rng.random(3) - .5) * .16)
            start = p + side * x
            h = flesh_height(start, out_way)
            base = start + out_way * (h - .9 * big - .25)
            out.append(column(base, lean, L + .9 * big + .25, big * (.86 + .2 * rng.random()), rng, w, seed))
            seed += 1
        q += big * 1.55
        row += 1
    return out


# ---------------------------------------------------------------------------------------------------- horns, claws, teeth
def horn(a, b, c, d, r, w, seed, n=14, sides=12, kind=2, power=.8, flat=1.0):
    p = curve(a, b, c, d, n)
    t = np.linspace(0, 1, n)
    q = sweep(p, r * (1 - t) ** power * (1 + .0 * t) + (1 - t) * 0 + 1e-3, sides, flat)
    return dict(**q, w=w, kind=kind, seed=seed)


def on_skull(part):
    """Drawn about the skull's own place, then set on the neck with it."""
    return dict(part, v=rig.head(part['v']), uv=part['uv'] * rig.SKULL)


def horns():
    h = {'head': 1.0}
    L = [
        horn((2.7, 51.9, 11.8), (4.6, 53.8, 9.6), (7.4, 56.6, 7.6), (6.9, 59.4, 2.6), 1.25, h, 1, 20, 14),
        horn((3.6, 50.4, 11.6), (5.6, 50.9, 10.2), (7.2, 51.6, 8.2), (7.8, 53.2, 5.2), .82, h, 2, 14, 12),
        horn((3.7, 48.4, 12.0), (5.0, 47.9, 11.2), (6.0, 47.4, 10.0), (6.6, 47.6, 7.9), .58, h, 3, 11, 10),
        horn((1.6, 52.6, 12.2), (2.3, 54.0, 10.6), (3.2, 55.2, 9.0), (3.4, 56.0, 6.6), .6, h, 4, 12, 10),
        horn((2.9, 46.3, 14.4), (3.5, 45.6, 14.0), (3.9, 44.9, 13.2), (4.1, 44.3, 12.0), .42, {'jaw': 1.0}, 5, 8, 8),
        horn((1.7, 45.0, 17.6), (2.0, 44.4, 17.4), (2.2, 43.8, 16.9), (2.3, 43.2, 16.0), .34, {'jaw': 1.0}, 6, 8, 8),
    ]
    mid = [horn((0, 51.2, 19.4), (0, 52.0, 19.5), (0, 52.9, 19.2), (0, 53.6, 18.2), .62, h, 7, 9, 10),
           horn((0, 51.9, 17.2), (0, 52.6, 17.1), (0, 53.1, 16.7), (0, 53.5, 16.0), .44, h, 8, 8, 8)]
    L, mid = [on_skull(p) for p in L], [on_skull(p) for p in mid]
    return L + [mirror(p) for p in L] + mid


def claws():
    L = []
    for i, (name, at, way, lengths, r) in enumerate(rig.FINGERS):
        p, way = np.array(at, float), unit(way)
        q = p + way * sum(lengths)
        inward = unit(np.array([-.75, 0, -.35]) if name != 'th' else np.array([-.4, -.3, -.6]))
        c = r * 2.5
        L.append(horn(q - way * r * .7, q + way * c * .35, q + way * c * .75 + inward * c * .12, q + way * c * .98 + inward * c * .5, r * .74, {f'{name}cL': 1.0}, 20 + i, 11, 10, 3, .62, 1.18))
    for i, (name, at, way, l, r) in enumerate(rig.TOES):
        p, way = np.array(at, float), unit(way)
        q = p + way * l * .9 + [0, .12, 0]
        L.append(horn(q - way * r * .5, q + way * r * .7 + [0, .12, 0], q + way * r * 1.35 - [0, .1, 0], q + way * r * 1.9 - [0, q[1] - .25, 0], r * .82, {f'{name}L': 1.0}, 30 + i, 10, 10, 3, .55, .86))
    return L + [mirror(p) for p in L]


def teeth(rng):
    out, seed = [], 40
    up = [(2.75, 48.05, 13.4), (2.45, 48.2, 15.4), (2.05, 48.35, 17.4), (1.5, 48.35, 19.2), (.55, 48.4, 20.25)]
    low = [(2.75, 46.95, 13.4), (2.35, 46.85, 15.2), (1.95, 46.75, 16.9), (1.45, 46.35, 18.5), (.5, 46.2, 19.6)]
    for path, way, bone, n, big in ((up, -1, 'head', 12, 1.05), (low, 1, 'jaw', 11, 1.0)):
        P = np.array(path)
        s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
        for k in range(n):
            t = (k + .5 + (rng.random() - .5) * .4) / n * s[-1]
            p = np.array([np.interp(t, s, P[:, j]) for j in range(3)])
            g = k / n
            L = big * (.6 + 1.45 * np.exp(-((g - .66) / .16) ** 2) + .65 * np.exp(-((g - .25) / .12) ** 2)) * (.7 + .6 * rng.random())
            r = .17 + .17 * L
            out_side = unit([p[0], 0, (p[2] - 13) * .35])
            a = p - np.array([0, way, 0]) * .35
            q = p + np.array([0, way * L, 0]) + out_side * .1 * L
            out.append(horn(a, a + [0, way * L * .4, 0] + out_side * .12 * L, q - [0, way * L * .4, 0] + out_side * .12 * L, q - [0, 0, .22 * L], r, {bone: 1.0}, seed, 8, 8, 4, .95))
            seed += 1
    out = [on_skull(p) for p in out]
    return out + [mirror(p) for p in out]


EYE = .58 * rig.SKULL


def eyes():
    out = []
    c, r = rig.AT['eyeL'], EYE
    look = unit((.8, -.02, .62))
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
    e = dict(v=V, f=F, uv=np.array(UV), n=(V - c) / np.linalg.norm(V - c, axis=1)[:, None], w={'eyeL': 1.0}, kind=5, seed=90, at=c, look=look)
    out += [e, mirror(e)]
    out[1]['at'] = c * [-1, 1, 1]
    out[1]['look'] = look * [-1, 1, 1]
    return out


def tongue():
    p = curve((0, 46.5, 12.2), (0, 47.0, 14.2), (0, 46.8, 16.4), (0, 46.9, 18.4), 14)
    t = np.linspace(0, 1, 14)
    q = sweep(p, 1.15 * (1 - t ** 5) ** .5 * (1 - .35 * t) + .02, 14, .34, (0, 1, 0))
    z = q['v'][:, 2]
    share = np.clip((z - 14.5) / 2.6, 0, 1)
    return on_skull(dict(**q, w={'jaw': np.clip((14 - z) / 1.6, 0, 1), 'tongue1': np.clip(1 - share - np.clip((14 - z) / 1.6, 0, 1), 0, 1), 'tongue2': share}, kind=6, seed=95))


# -------------------------------------------------------------------------------------------------- plates over weak places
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


def covers():
    chest, throat, knee, back = ({b: 1.0} for b in ('coverChestL', 'coverThroatL', 'coverKneeL', 'coverBackL'))
    L = [
        slab((2.1, 39.6, 10), (.26, .12, 1), (.1, 1, 0), [(2.9, 1.2), (1.9, -1.9), (-.9, -2.1), (-1.8, -.2), (-1.5, 2.0), (1.2, 2.6)], .62, chest, 201, 0.65, -.6),
        slab((1.75, 36.4, 10), (.24, -.16, 1), (.05, 1, 0), [(2.3, 1.3), (2.0, -1.0), (.3, -2.7), (-1.35, -1.6), (-1.5, 1.2), (.4, 1.9)], .5, chest, 202, 0.40, -.6),
        slab((1.2, 42.6, 12.6), (.35, -.55, .76), (0, .85, .5), [(1.5, 1.0), (1.2, -1.3), (-.3, -1.5), (-1.05, -.3), (-.8, 1.4)], .36, throat, 203, 0.50, -.6),
        slab(rig.leg((8.15, 13.9, 5.8)), (.1, .25, 1), (0, 1, 0), [(1.5, 1.1), (1.75, -.3), (.6, -1.6), (-1.0, -1.35), (-1.7, .2), (-.8, 1.6), (.4, 1.9)], .42, knee, 205, 0.22, -.6),
        slab(rig.leg((8.3, 11.5, 5.4)), (.08, -.1, 1), (0, 1, 0), [(1.4, .9), (1.2, -1.0), (.1, -2.1), (-1.15, -.9), (-1.3, .8)], .4, knee, 206, 0.08, -.6),
        slab((2.0, 38.6, -8.6), (.28, .2, -1), (0, 1, 0), [(1.8, 1.6), (2.1, -.6), (.2, -1.8), (-1.9, -1.1), (-1.8, 1.0), (-.2, 2.0)], .6, back, 207, 0.60, -.6),
        slab((1.8, 35.7, -8.6), (.26, .0, -1), (0, 1, 0), [(1.5, 1.2), (1.2, -1.6), (-.4, -2.1), (-1.7, -.3), (-1.2, 1.5)], .5, back, 208, 0.35, -.6),
    ]
    both, arm = {'clavL': .6, 'armL': .4}, {'armL': 1.0}
    L += [  # the shoulder: shingles of rock, the upper over the lower
        slab(rig.arm((14.9, 42.2, 2.5)), (1, .12, .5), (0, 1, 0), [(1.9, 1.6), (1.7, -1.4), (.1, -2.6), (-1.8, -1.0), (-1.9, 1.4), (0, 2.2)], .7, arm, 211, .0, -.9),
        slab(rig.arm((15.0, 42.0, -1.9)), (1, .12, -.5), (0, 1, 0), [(1.8, 1.5), (1.9, -1.0), (.3, -2.7), (-1.6, -1.6), (-2.0, 1.1), (-.3, 2.3)], .75, arm, 212, .05, -.9),
        slab(rig.arm((13.6, 45.0, .5)), (.85, .75, .05), (0, 1, 0), [(2.9, 1.5), (2.4, -1.5), (.2, -2.5), (-2.5, -1.7), (-3.0, 1.0), (-.8, 2.5), (1.2, 2.4)], .95, {'clavL': .25, 'armL': .75}, 213, .4, -1.2),
        slab((10.0, 45.6, 4.6), (.42, 1, .42), (1, 0, 0), [(1.9, 1.7), (1.6, -1.5), (-.8, -2.2), (-2.0, -.2), (-1.2, 2.0)], .7, both, 214, .15, -1.0),
        slab((9.8, 45.8, .4), (.38, 1, -.3), (1, 0, 0), [(2.3, 1.5), (1.8, -1.9), (-.9, -2.1), (-2.4, -.4), (-1.5, 2.2), (.4, 2.5)], .9, both, 215, .45, -1.2),
    ]
    return L + lids() + [mirror(p) for p in L]


def lids():
    """A shell that slides down over the eye about the line between its corners (motion.js turns it)."""
    c, look = rig.AT['eyeL'], unit((.8, 0, .62))
    up, along = np.array([0, 1.0, 0]), np.array([look[2], 0, -look[0]])
    n, m, V, UV, F = 7, 13, [], [], []
    for i in range(n):
        for k in range(m):
            a, b = np.radians(-70 + 124 * min(i, n - 2) / (n - 2)), np.radians(-84 + 168 * k / (m - 1))
            r = EYE * (1.15 if i < n - 1 else 1.0)  # the last row is the lid's edge, turned in
            V.append(c + r * ((up * np.cos(a) + look * np.sin(a)) * np.cos(b) + along * np.sin(b)))
            UV.append([b * .75, a * .75 + (.1 if i == n - 1 else 0)])
    for i in range(n - 1):
        for k in range(m - 1):
            p = i * m + k
            F += [[p, p + m, p + m + 1], [p, p + m + 1, p + 1]]
    V, F = np.array(V), np.array(F)
    if (normals(V, F)[m * 2 + m // 2] @ (V[m * 2 + m // 2] - c)) < 0:
        F = F[:, ::-1]
    lid = dict(v=V, f=F, uv=np.array(UV), n=normals(V, F), w={'lidL': 1.0}, kind=8, seed=220)
    return [lid, mirror(lid)]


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


def everything(seed=5):
    rng = np.random.default_rng(seed)
    P = columns(rng) + horns() + claws() + teeth(rng) + eyes() + [tongue()] + covers() + loose(rng)
    for p in P:  # a mirrored part needs no picture of its own
        if 'of' in p:
            p['twin'] = next(i for i, q in enumerate(P) if q is p['of'])
    return P


if __name__ == '__main__':
    import sys
    import look
    d = np.load(sys.argv[1])
    P = everything()
    print(len(P), 'parts', sum(len(p['f']) for p in P), 'triangles')
    tint = {1: (.09, .085, .08), 2: (.16, .13, .1), 3: (.05, .045, .04), 4: (.6, .52, .38), 5: (.6, .25, .03), 6: (.35, .1, .08), 7: (.14, .13, .12), 8: (.1, .08, .07), 9: (.1, .1, .1)}
    M = [dict(v=d['v'], f=d['f'])]
    for k, t in tint.items():
        Q = [p for p in P if p['kind'] == k and k != 9]
        if not Q:
            continue
        o = np.cumsum([0] + [len(p['v']) for p in Q])
        M.append(dict(v=np.vstack([p['v'] for p in Q]), f=np.vstack([p['f'] + a for p, a in zip(Q, o)]), tint=t, flat=k == 1))
    look.sheet(look.scene(M, int(sys.argv[4]) if len(sys.argv) > 4 else 700, 16), (sys.argv[3] if len(sys.argv) > 3 else 'front,side,rear,quarter,head,torso').split(','), sys.argv[2])
