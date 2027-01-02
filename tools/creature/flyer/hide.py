"""The flyer's surface over its flesh: lapped shields along the back, fine pebbled hide elsewhere, broad scutes under the belly, folds where
it bends. Every feature is a height over the flesh, read by the mesher (the big ones) and by the baker (all of them)."""
import numpy as np
import rig
import sdf
from cells import Cells, darts, seg, smooth

WEAK = [(np.asarray(at, float), r * .92) for at, _, r in rig.WEAK.values()]
TAIL = [np.array([0, 30.4, -8.6])] + [np.array(t, float) for t in rig.TAIL]
TAIL_R = [3.0] + rig.TAIL_R
ARMPIT, GROIN = np.array([4.6, 31.4, 2.0]), np.array([3.2, 28.8, -6.0])


def limbs(Q):
    """0..1: how much a point is of the arm and its fingers; and of the leg."""
    x, y, z = Q.T
    arm = smooth(6.5, 9.0, x)
    leg = smooth(27.6, 25.6, y) * (z < -.5)
    return arm, leg


def fields(P, N):
    """rock: 0..1 how much shield; size: of the shields; lay: the way they lap; hide: size of the scales; soft: folds."""
    Q = P.copy()
    Q[:, 0] = np.abs(Q[:, 0])
    n = len(P)
    y, z = P[:, 1], P[:, 2]
    hy, hz = rig.unhead(P)[:, 1:].T
    head = smooth(17.0, 18.6, hz)
    arm, leg = limbs(Q)
    trunk = (1 - head) * (1 - arm) * (1 - leg)
    # shields: all that looks up, from the nape to the tail
    back = trunk * smooth(.25, .7, N[:, 1]) * (1 - smooth(3.0, 5.4, Q[:, 0]))
    size = np.interp(z, [-38, -24, -12, -4, 4, 10, 17], [.3, .5, .85, 1.15, 1.2, .8, .5])
    shoulder = smooth(6.5, 4.2, np.linalg.norm((Q - [7.2, 35.0, 3.4]) * [1, 1, 1], axis=1)) * smooth(.2, .6, N[:, 1])
    fore = arm * smooth(.1, .55, N[:, 1] * .8 + N[:, 2] * .6) * smooth(24, 22, Q[:, 0]) * .9
    size = np.where(np.maximum(shoulder, fore) > back, np.where(Q[:, 0] < 12, .95, .62), size)
    rock = np.maximum.reduce([back, shoulder, fore])
    shin = leg * smooth(.0, .5, N[:, 2]) * smooth(24, 22, y)
    size = np.where(shin > rock, .42, size)
    rock = np.maximum(rock, shin * .95)
    crown = head * smooth(.3, .65, N[:, 1]) * smooth(36.6, 37.2, hy)
    size = np.where(crown > rock, .42, size)
    rock = np.maximum(rock, crown * .9)
    for at, r in ((rig.ELBOW, 2.0), (rig.WRIST, 1.6), (ARMPIT, 2.2), (rig.ANKLE, 1.2)):
        rock *= smooth(r * .55, r, np.linalg.norm(Q - at, axis=1))
    for at, r in WEAK:
        rock *= smooth(r * .8, r * 1.15, np.linalg.norm(Q - at, axis=1))
    lay = np.zeros((n, 3))
    lay[:, 2] = -1
    lay[:, 1] = -.12
    out = rig.unit(rig.WRIST - rig.ARM)
    along = np.where((Q[:, 0] > 7)[:, None], np.c_[np.sign(P[:, 0]) * out[0] * .5, np.zeros(n), np.full(n, -.85)], lay)
    lay = np.where((leg > .5)[:, None], [0, -1.0, -.2], along)
    lay -= N * (lay * N).sum(1)[:, None]
    lay /= np.linalg.norm(lay, axis=1)[:, None] + 1e-6
    belly = trunk * smooth(-.15, -.6, N[:, 1]) * (1 - smooth(2.8, 4.4, Q[:, 0])) * smooth(-37, -30, z)
    hide = .36 - .1 * arm - .1 * leg - .14 * head
    hide = np.where((arm > .5) & (Q[:, 0] > 23), .2, hide)
    hide = np.where((z < -12) & (arm < .5), np.interp(z, [-38, -12], [.18, .34]), hide)
    soft = np.zeros(n)
    for at, r in ((rig.ELBOW, 2.4), (rig.WRIST, 1.9), (ARMPIT, 3.6), (GROIN, 3.2), ((4.9, 23.8, -5.4), 2.0), (rig.ANKLE, 1.5), ((0, 31.0, 11.6), 3.4), ((0, 33.4, 16.0), 2.2)):
        soft = np.maximum(soft, 1 - smooth(r * .4, r, np.linalg.norm(Q - at, axis=1)))
    hide *= 1 - .35 * soft
    return dict(rock=rock, size=size, lay=lay, hide=np.clip(hide, .14, .6), soft=soft, belly=belly, head=head, arm=arm, leg=leg)


class Hide:
    def __init__(self, V, N, seed=7):
        rng = np.random.default_rng(seed)
        f = fields(V, N)
        order = rng.permutation(len(V))
        want = order[f['rock'][order] > .22]
        r = f['size'] * (.8 + .4 * rng.random(len(V)) ** 1.5)
        self.plates = Cells(V, N, r, darts(V, r * 1.36, want, 3.0), f['lay'], f['rock'], .9)
        r = f['hide'] * (.78 + .4 * rng.random(len(V)) + .7 * rng.random(len(V)) ** 9)
        self.scales = Cells(V, N, r, darts(V, r * .92, order, 1.0), f['lay'], None, .3)
        n = len(self.plates.p)
        self.thick = np.clip(self.plates.r * .3, .07, .42) * (.8 + .4 * rng.random(n))
        self.lift = .14 + .14 * rng.random(n)
        self.tone = rng.random(n)
        self.stone = rng.random(len(self.scales.p))
        print('plates', n, 'scales', len(self.scales.p))

    def big(self, P, N, f=None, full=False):
        """What the mesh itself carries: shields, belly scutes and deep folds, in metres above the flesh."""
        f = f or fields(P, N)
        wob = np.stack([sdf.fbm(P, .7, 2, 11 + k) for k in range(3)], 1) * .35
        a, b, e, _ = self.plates.near(P + wob * np.minimum(1, f['size'])[:, None])
        c = self.plates
        d = P - c.p[a]
        r = c.r[a]
        along = (d * c.lay[a]).sum(1) / r
        side = (d * np.cross(c.n[a], c.lay[a])).sum(1) / r
        own = smooth(.2, .62, c.rock[a])
        inside = np.linalg.norm(d, axis=1) < r * 2.4
        seam = e - (.03 + .06 * r) * (.6 + .9 * (1 - own))
        body = smooth(0, 1, seam / np.clip(.14 * r, .04, .16)) * inside * own * smooth(.02, .22, f['rock'])
        T = self.thick[a]
        # each shield rides over the next, with a keel along its middle
        keel = np.maximum(0, 1 - np.abs(side) * 1.5)
        h = np.maximum(T * (.6 + self.lift[a] * 2.4 * along + .55 * keel * smooth(-.9, .6, along)), .03) * body
        fold = f['soft'] * sdf.fbm(P, .95, 2, 51, True) * .1 * (1 - body)
        lump = sdf.fbm(P, .4, 2, 61) * .1 * (1 - .6 * f['head'])
        # scutes across the belly, each lapping the one behind
        rise = (P[:, 2] + .05 * P[:, 0] ** 2 + sdf.fbm(P, .4, 2, 55) * .3) / 1.05
        s = np.ceil(rise) - rise
        rim = np.minimum(s, 1 - s)
        scute = f['belly'] * (1 - body)
        h += scute * .2 * (.25 + .75 * s) * smooth(0, .12, rim)
        if full:
            return h + fold + lump, dict(f=f, a=a, e=seam, own=own * inside, body=body, along=along, keel=keel, scute=scute, rim=rim)
        return h + fold + lump

    def fine(self, P, N, f, X):
        """What only the textures carry: scales, wrinkles, the growth lines of the shields."""
        a, b, e, _ = self.scales.near(P + sdf.fbm(P, 1.6, 2, 71)[:, None] * .1, 6)
        c = self.scales
        r = c.r[a]
        bare = 1 - X['body'] - .7 * X['scute']
        dome = smooth(0, .42, e / r) ** .7
        h = bare * dome * r * .16
        wr = sdf.fbm(P, 1.4, 3, 81, True)
        h += bare * (-.09 * r * smooth(.55, .95, wr)) * (.5 + 1.4 * f['soft'])
        grown = np.sin(X['along'] * 16 + 3 * sdf.fbm(P, 1.1, 2, 87)) * X['body']
        h += grown * .012
        return h, dict(scale=a, se=e / r, wr=wr, dome=dome, grown=grown)
