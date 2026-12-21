"""The creature's surface over its flesh: rock plates, crocodile hide, folds, cracks, colour, heat.
Every feature is a height over the flesh, read by the mesher (the big ones) and by the baker (all of them)."""
import numpy as np
from numba import njit, prange
from scipy.spatial import cKDTree
import rig
import sdf

# the places that can open, and how far their plates reach
WEAK = [(np.asarray(at, float), r * .92) for at, _, r in rig.WEAK.values()]


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def seg(P, a, b):
    """Distance to a segment and the place along it, on the folded side."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((P - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(P - a - t[:, None] * d, axis=1), t


# where the rock lies: (from, to, reach, plate size at each end)
ARMOUR = [
    (rig.arm((10.4, 46.0, .4)), rig.arm((13.8, 42.0, .2)), 5.0, 2.5, 2.0),      # shoulder
    (rig.off((13.6, 40.6, -1.8)), rig.off((16.2, 33.6, -2.8)), 2.6, 1.7, 1.4),  # back of the upper arm
    (rig.off((17.4, 31.5, -.8)), rig.off((18.4, 22.6, 3.6)), 2.7, 1.5, 1.0),    # outer forearm
    (rig.off((17.8, 20.6, 4.6)), rig.off((17.9, 18.4, 5.6)), 1.7, .8, .6),      # back of the hand
    ((4.8, 41.2, 9.2), (5.0, 36.6, 10.2), 4.6, 2.5, 2.3),      # breast
    ((0, 40.6, 9.6), (0, 36.0, 10.0), 2.6, 1.8, 1.7),          # breastbone
    (rig.leg((10.2, 23.8, -2.6)), rig.leg((11.0, 17.6, .2)), 3.7, 2.1, 1.6),    # hip
    (rig.leg((8.2, 13.6, 5.9)), rig.leg((8.3, 11.8, 5.9)), 2.5, 1.5, 1.4),      # knee
    (rig.leg((8.4, 10.6, 5.0)), rig.leg((8.3, 5.2, 2.6)), 2.3, 1.3, 1.0),       # shin
    (rig.leg((8.2, 3.4, 2.6)), rig.leg((8.2, 2.9, 4.6)), 2.0, .75, .5),         # instep
]
ELBOW, WRIST, PIT = rig.off((14.2, 33.2, 1.8)), rig.off((15.7, 21.6, 5.0)), rig.arm((9.0, 38.2, 2.2))
TAIL = [np.array([0, 23.2, -4.5])] + [np.array(t, float) for t in rig.TAIL]
TAIL_R = [6.9] + rig.TAIL_R


def fields(P, N):
    """rock: 0..1 how much armour; size: of its plates; lay: the way they lap (down, out, back); hide: size of the scales; soft: folds."""
    Q = P.copy()
    Q[:, 0] = np.abs(Q[:, 0])
    n = len(P)
    rock, size = np.zeros(n), np.full(n, 1.6)
    for a, b, r, s0, s1 in ARMOUR:
        d, t = seg(Q, a, b)
        m = 1 - smooth(r * .62, r * 1.12, d)
        size = np.where(m > rock, s0 + (s1 - s0) * t, size)
        rock = np.maximum(rock, m)
    # back, from the nape to the tail's root: everything that looks up or behind
    y, z = P[:, 1], P[:, 2]
    trunk = smooth(19, 24, y) * (1 - smooth(9.5, 12.5, Q[:, 0])) * (1 - smooth(7, 10, z))
    back = trunk * smooth(.1, .45, -N[:, 2] * .9 + N[:, 1] * .55) * (1 - smooth(.55, .9, np.abs(N[:, 0])) * .75)
    size = np.where(back > rock, 1.5 + .9 * smooth(26, 42, y), size)
    rock = np.maximum(rock, back)
    # tail: the upper half, plates shrinking with it
    best, rad, way = np.full(n, 1e9), np.ones(n), np.zeros((n, 3))
    for k in range(len(TAIL) - 1):
        d, t = seg(P, TAIL[k], TAIL[k + 1])
        r = TAIL_R[k] + (TAIL_R[k + 1] - TAIL_R[k]) * t
        hit = d - r < best
        best = np.where(hit, d - r, best)
        rad = np.where(hit, r, rad)
        way[hit] = rig.unit(TAIL[k + 1] - TAIL[k])
    tail = smooth(5.5, 8.5, -z) * (1 - smooth(22, 26, y))
    legs = smooth(6.4, 8.2, Q[:, 0]) * (z > -11) * (y < 22)
    tail = tail * (1 - legs)
    up = tail * smooth(-.25, .25, N[:, 1])
    size = np.where(up > rock, np.clip(rad * .36, .34, 2.1), size)
    rock = np.maximum(rock, up)
    # the skull's own rock is finer
    hy, hz = rig.unhead(P)[:, 1:].T
    head = smooth(8.6, 11.2, hz) * smooth(43.5, 46, hy)
    crown = head * smooth(.25, .6, N[:, 1]) * smooth(49.4, 50.6, hy)
    rock = rock * (1 - head) + crown * .9
    size = np.where(head > .5, .5 + .35 * (1 - smooth(11, 18, hz)), size)
    # no rock where limbs bend
    for at, r in ((ELBOW, 2.2), (PIT, 2.2), (rig.leg((7.6, 12.6, -1.6)), 3.0), (rig.leg((5.5, 18.5, 2.5)), 2.4), (WRIST, 1.4)):
        rock *= smooth(r * .55, r, np.linalg.norm(Q - at, axis=1))
    # nor under the plates that can open
    for at, r in WEAK:
        rock *= smooth(r * .8, r * 1.15, np.linalg.norm((Q - at) * [1, .85, 1], axis=1))
    # the way things lap
    lay = np.zeros((n, 3))
    lay[:, 1] = -1
    lay[:, 2] = -.15
    lay = np.where((tail > .5)[:, None], way, lay)
    lay = np.where((head > .5)[:, None], [0, .15, -1.0], lay)
    lay -= N * (lay * N).sum(1)[:, None]
    lay /= np.linalg.norm(lay, axis=1)[:, None] + 1e-6
    # hide: large on flank and thigh, fine at joints, throat, hands, face
    belly = smooth(.15, .7, N[:, 2]) * (1 - smooth(5, 8.5, Q[:, 0])) * smooth(19, 23, y) * (1 - smooth(45, 47.5, y)) * (1 - head)
    hide = .42 + .24 * smooth(0, 1, trunk) + .1 * smooth(7, 10, Q[:, 0]) * (y < 22)
    hand = smooth(22, 20, y) * smooth(8, 10, y) * smooth(13.5, 15.5, Q[:, 0])
    hide = hide * (1 - .58 * hand) * (1 - .45 * smooth(5, 2.5, y) * (1 - tail)) * (1 - .5 * head)
    hide = np.where(tail > .5, np.clip(rad * .15, .2, .8), hide)
    soft = np.zeros(n)
    for at, r in ((ELBOW, 3.4), (PIT, 4.0), (rig.leg((7.8, 12.6, -1.6)), 3.8), (rig.leg((5.0, 20.0, 1.5)), 4.6), (WRIST, 2.2), (rig.leg((8, 4.2, 1.0)), 2.8), ((2.0, 42.8, 11.4), 5.0)):
        soft = np.maximum(soft, 1 - smooth(r * .4, r, np.linalg.norm(Q - at, axis=1)))
    hide *= 1 - .42 * soft
    return dict(rock=rock, size=size, lay=lay, hide=np.clip(hide, .16, 1.1), soft=soft, belly=belly, head=head, tail=tail, rad=rad, hand=hand)


@njit(cache=True)
def darts(P, R, order, cell):
    """Points no nearer one another than their own radius."""
    lo = np.array([P[:, 0].min(), P[:, 1].min(), P[:, 2].min()])
    dims = np.empty(3, np.int64)
    for a in range(3):
        dims[a] = int((P[:, a].max() - lo[a]) / cell) + 3
    head = np.full(dims[0] * dims[1] * dims[2], -1, np.int64)
    nxt = np.full(len(P), -1, np.int64)
    keep = []
    for i in order:
        c = ((P[i] - lo) / cell).astype(np.int64) + 1
        ok = True
        for x in range(c[0] - 1, c[0] + 2):
            for y in range(c[1] - 1, c[1] + 2):
                for z in range(c[2] - 1, c[2] + 2):
                    if x < 0 or y < 0 or z < 0 or x >= dims[0] or y >= dims[1] or z >= dims[2]:
                        continue
                    j = head[(x * dims[1] + y) * dims[2] + z]
                    while j >= 0 and ok:
                        d = (P[i, 0] - P[j, 0]) ** 2 + (P[i, 1] - P[j, 1]) ** 2 + (P[i, 2] - P[j, 2]) ** 2
                        r = .5 * (R[i] + R[j])
                        if d < r * r:
                            ok = False
                        j = nxt[j]
                if not ok:
                    break
            if not ok:
                break
        if ok:
            q = (c[0] * dims[1] + c[1]) * dims[2] + c[2]
            nxt[i] = head[q]
            head[q] = i
            keep.append(i)
    return np.array(keep)


class Cells:
    """Graded cells on the skin: each seed has its size; near(P) gives the own cell, the next one and the distance to the line between."""

    def __init__(self, P, N, R, keep, lay, rock=None, stretch=0.0):
        self.p, self.n, self.r, self.lay, self.rock = P[keep], N[keep], R[keep], lay[keep], None if rock is None else rock[keep]
        self.tree = cKDTree(self.p)
        self.stretch = stretch

    def near(self, P, k=7):
        out = None
        D, I = self.tree.query(P, k=k, workers=-1)
        d = P[:, None] - self.p[I]
        along = np.einsum('ijk,ijk->ij', d, self.lay[I])
        m = np.sqrt(np.maximum(0, D ** 2 + self.stretch * along ** 2)) / self.r[I]
        o = np.argsort(m, 1)[:, :3]
        row = np.arange(len(P))
        a, b, c = I[row, o[:, 0]], I[row, o[:, 1]], I[row, o[:, 2]]
        ma, mb, mc = m[row, o[:, 0]], m[row, o[:, 1]], m[row, o[:, 2]]
        gap = np.linalg.norm(self.p[a] - self.p[b], axis=1)
        edge = (mb - ma) / (mb + ma + 1e-6) * gap * .5 * 1.0
        edge2 = (mc - ma) / (mc + ma + 1e-6) * np.linalg.norm(self.p[a] - self.p[c], axis=1) * .5
        # corners are chipped round
        e = np.minimum(edge, edge2)
        return a, b, e, row


class Hide:
    def __init__(self, V, N, seed=7):
        """V, N: many points on the flesh, dense enough for the smallest scale."""
        rng = np.random.default_rng(seed)
        f = fields(V, N)
        order = rng.permutation(len(V))
        want = order[f['rock'][order] > .22]
        r = f['size'] * (.78 + .5 * rng.random(len(V)) ** 1.5)
        keep = darts(V, r * 1.42, want, 5.0)
        self.plates = Cells(V, N, r, keep, f['lay'], f['rock'], .55)
        r = f['hide'] * (.78 + .4 * rng.random(len(V)) + .8 * rng.random(len(V)) ** 9)
        keep = darts(V, r * .92, order, 1.4)
        self.scales = Cells(V, N, r, keep, f['lay'], None, .25)
        n = len(self.plates.p)
        self.thick = np.clip(self.plates.r * .36, .13, .95) * (.75 + .5 * rng.random(n))
        self.lift = .10 + .16 * rng.random(n)
        self.roll = (rng.random((n, 2)) - .5) * .16
        self.tone = rng.random(n)
        self.stone = rng.random(len(self.scales.p))
        print('plates', n, 'scales', len(self.scales.p))

    def big(self, P, N, f=None, full=False):
        """What the mesh itself carries: plates and deep folds, in metres above the flesh."""
        f = f or fields(P, N)
        wob = np.stack([sdf.fbm(P, .42, 3, 11 + k) for k in range(3)], 1) * .95
        a, b, e, _ = self.plates.near(P + wob * np.minimum(1, f['size'])[:, None] * .8)
        c = self.plates
        d = P - c.p[a]
        r = c.r[a]
        along = (d * c.lay[a]).sum(1) / r
        side = (d * np.cross(c.n[a], c.lay[a])).sum(1) / r
        own = smooth(.2, .62, c.rock[a])
        inside = np.linalg.norm(d, axis=1) < r * 2.4
        seam = e - (.06 + .1 * r) * (.55 + .9 * (1 - own))
        bevel = np.clip(.12 * r, .05, .22)
        body = smooth(0, 1, seam / bevel) * inside * own * smooth(.02, .22, f['rock'])  # none hangs over where no rock lies
        T = self.thick[a]
        # each plate rides over the next: its trailing edge stands high, its root is tucked under
        top = T * (.72 + self.lift[a] * 2.2 * along + self.roll[a, 0] * side * 2)
        worn = sdf.fbm(P, .55, 3, 31) * .28 * T + np.abs(sdf.fbm(P, 1.5, 2, 37)) * -.16 * T
        # strata: shallow steps along the plate
        h = np.maximum(top + worn, .05) * body
        fold = f['soft'] * sdf.fbm(P * [1, 1.9, 1], .62, 2, 51, True) * .16 * (1 - body)
        lump = sdf.fbm(P, .28, 2, 61) * .22 * (1 - .5 * f['head'])
        # broad scutes across the belly, each lapping the one below
        rise = (P[:, 1] + .02 * P[:, 0] ** 2 + sdf.fbm(P, .3, 2, 55) * .9) / 1.5
        row = np.floor(rise)
        across = P[:, 0] / 3.6 + np.modf(np.abs(np.sin(row * 12.9898)) * 437.585)[0] + sdf.fbm(P, .45, 2, 57) * .4
        s = rise - row
        rim = np.minimum(s * 1.5, (.5 - np.abs(across - np.floor(across) - .5)) * 3.6)
        scute = f['belly'] * (1 - body)
        h += scute * .34 * (1 - .8 * s) * smooth(0, .16, rim)
        if full:
            return h + fold + lump, dict(f=f, a=a, e=seam, own=own * inside, body=body, along=along, scute=scute, rim=rim)
        return h + fold + lump

    def fine(self, P, N, f, X):
        """What only the textures carry: scales, pores, cracks, grain."""
        a, b, e, _ = self.scales.near(P + sdf.fbm(P, 1.6, 2, 71)[:, None] * .12, 6)
        c = self.scales
        r = c.r[a]
        bare = 1 - X['body'] - .62 * X['scute']
        dome = smooth(0, .42, e / r) ** .7
        d = P - c.p[a]
        keel = np.maximum(0, 1 - np.abs((d * np.cross(c.n[a], c.lay[a])).sum(1)) / (r * .35)) * (self.stone[a] > .45)
        h = bare * (dome * r * .17 + keel * dome * r * .07)
        wr = sdf.fbm(P, 1.1, 3, 81, True)
        h += bare * (-.10 * r * smooth(.55, .95, wr)) * (.4 + f['soft'])
        # stone: hairline cracks (its grain is paint.py's)
        crack = smooth(.86, .97, sdf.fbm(P, .75, 3, 91, True)) * X['body']
        h -= crack * .16
        return h, dict(scale=a, se=e / r, crack=crack, wr=wr, dome=dome)
