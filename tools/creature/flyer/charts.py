"""How the flyer is cut and laid flat, and where its triangles and texels go."""
import numpy as np
import rig
import sdf
from cells import smooth

# texels a metre of each kind of part (parts.py)
KINDS = {2: 1.2, 3: 1.2, 4: 1.1, 5: 2.8, 6: 1.0, 7: 1.5, 8: 1.8, 9: .4, 10: .62}


def importance(v):
    """Where the eye goes: the head, then the feet and the wrists."""
    q = np.ones(len(v)) * .25
    h = rig.unhead(v)
    x = np.abs(v[:, 0])
    q += 3.2 * smooth(16.8, 19, h[:, 2])
    q += .3 * smooth(18.5, 17, v[:, 1])
    q += .25 * (np.abs(x - 24.8) < 2) * (v[:, 2] > 5)
    q -= .08 * smooth(26, 34, x) + .1 * smooth(-22, -34, v[:, 2])
    return q


def tight(P):
    """Where flesh must not pull on its neighbour: lips, fingers, toes."""
    h = rig.unhead(P)
    x = np.abs(P[:, 0])
    return (smooth(18.4, 19.6, h[:, 2]) + smooth(24.4, 25.2, x) * .8 + (x > 22) * (P[:, 2] < 4) * .8 + smooth(16.6, 15.4, P[:, 1])).clip(0, 1)


def density(c):
    h = rig.unhead(c)
    x = np.abs(c[:, 0])
    dens = 1.0 + 1.1 * smooth(16.8, 18.6, h[:, 2]) + .3 * smooth(4, 10, c[:, 2]) + .15 * (c[:, 1] < 18)
    return dens - .2 * smooth(26, 32, x) - .2 * smooth(-16, -28, c[:, 2])


def side_of(c, a, b, up):
    """Which side of the plane through the line a-b a point lies on, seen along `up`."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    return (c - a) @ np.cross(np.cross(b - a, up), b - a) > 0


def label(v, f, P):
    """Which chart a face belongs to: back and belly apart, limbs in an upper and a lower half, the head down its middle, the mouth apart."""
    c = P[f].mean(1)
    right = (c[:, 0] < 0).astype(int)
    Q = c.copy()
    Q[:, 0] = np.abs(Q[:, 0])
    x, y, z = Q.T
    hz = rig.unhead(c)[:, 2]
    d = sdf.nearest_bones(sdf.ALL, c, len(rig.BONES), .3, np.arange(len(rig.BONES)))
    top = np.array([b[0] for b in rig.BONES])[d.argmax(1)]
    mid = np.interp(z, [-38, -12, -6, 3, 8, 11.4, 14.6, 18], [29.7, 30.6, 30.6, 30.8, 31.8, 32.9, 34.3, 35.4])
    L = 1 + 2 * right + (y < mid).astype(int)
    named = lambda *n: np.isin(top, n)

    def put(which, base, half):
        L[which] = base + half.astype(int)[which]

    put(named('neck1', 'neck2', 'neck3', 'craw') & (z > 7.0), 6, right)
    put(np.char.startswith(top, 'tail') & (z < -12), 60, 2 * right + (y < mid) + 4 * (z < -24))
    put(named('head', 'jaw', 'neck3') & (hz > 17.4), 10, right)
    put(named('armL') & (x > 6.6), 20, 2 * right + side_of(Q, rig.ARM, rig.ELBOW, (0, -1, 0)))
    put(named('foreL'), 24, 2 * right + side_of(Q, rig.ELBOW, rig.WRIST, (0, -1, 0)))
    put(named('handL'), 28, 2 * right + (y < 34.9))
    for i, (n, at, _, _) in enumerate(rig.FINGERS):
        for k in range(3):
            put(named(f'{n}{k + 1}L'), 70 + 4 * i, 2 * right + side_of(Q, at[k], at[k + 1], (0, -1, 0)))
    for i, (n, at, way, *_) in enumerate(rig.THUMBS + rig.TOES):
        put(named(f'{n}xL', f'{n}yL'), 90 + 4 * i, 2 * right + side_of(Q, at, np.asarray(at) + way, (0, -1, 0)))
    knee = np.array([5.0, 23.8, -4.2])
    put(named('thighL') & (y < 28.6), 40, 2 * right + side_of(Q, (2.6, 29.6, -8.0), knee, (0, 0, -1)))
    put(named('shinL'), 44, 2 * right + side_of(Q, knee, rig.ANKLE, (0, 0, -1)))
    put(named('footL'), 50, 2 * right + (z < -8.2 + (y - 16.5) * -.6))
    gape = rig.mouth()[0][0]
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    near = np.nonzero(hz > 18.2)[0]
    inside = np.zeros(len(f), bool)
    inside[near] = [sdf.prim(gape, *Q[i]) < .1 for i in near]
    L[inside] = 12 + (fn[:, 1] > 0)[inside]
    return L
