"""How the giant is cut and laid flat, and where its triangles and texels go."""
import numpy as np
import rig
import sdf
from cells import smooth

# texels a metre of each kind of part (parts.py)
KINDS = {1: .45, 2: 1.2, 3: 1.1, 4: 1.0, 5: 2.4, 6: .9, 7: 1.3, 8: 1.6, 9: .45}


def importance(v):
    """Where the eye goes: the head, then hands and feet."""
    q = np.ones(len(v)) * .25
    h = rig.unhead(v)
    q += 3.2 * smooth(8, 11, h[:, 2]) * smooth(43, 46, h[:, 1])
    q += .5 * smooth(13.5, 15.5, np.abs(v[:, 0])) * smooth(23, 21, v[:, 1])
    q += .12 * smooth(8, 5, v[:, 1]) * (np.abs(v[:, 0]) > 4) * (v[:, 2] > -6)
    q -= .13 * smooth(-18, -40, v[:, 2])
    return q


def tight(P):
    """Where flesh must not pull on its neighbour: lips, fingers, toes."""
    h = rig.unhead(P)
    return (smooth(11, 13, h[:, 2]) * smooth(44, 46, h[:, 1]) + (np.abs(P[:, 0]) > 14) * (P[:, 1] < 22) * (P[:, 1] > 8) + (P[:, 1] < 3.2) * (P[:, 2] > 2)).clip(0, 1)


def density(c):
    h = rig.unhead(c)
    dens = .9 + .9 * smooth(8.5, 10.5, h[:, 2]) * smooth(43, 45, h[:, 1]) + .5 * smooth(30, 36, c[:, 1]) * smooth(-6, 0, c[:, 2]) + .25 * ((np.abs(c[:, 0]) > 14) & (c[:, 1] < 22) & (c[:, 1] > 8))
    dens -= .2 * smooth(-12, -26, c[:, 2]) + .4 * (c[:, 1] < .5)
    return dens


def label(v, f, P):
    """Which chart a face belongs to: limbs are cut into two halves, the head down its middle, the mouth apart."""
    c = P[f].mean(1)
    x, y, z = np.abs(c[:, 0]), c[:, 1], c[:, 2]
    hy, hz = rig.unhead(c)[:, 1:].T
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    fn /= np.linalg.norm(fn, axis=1)[:, None] + 1e-12
    right = (c[:, 0] < 0).astype(int)
    L = 1 + (z < -1.2 + .12 * (y - 30)).astype(int)
    d = sdf.nearest_bones(sdf.ALL, c, len(rig.BONES), .4, np.arange(len(rig.BONES)))
    top = np.array([b[0] for b in rig.BONES])[d.argmax(1)]

    def put(which, base, half):
        L[which] = base + half.astype(int)[which]

    def named(*n):
        return np.isin(top, n)

    put(named('neck1', 'neck2', 'craw'), 4, z < 5 + (y - 43.6) * 1.1)
    put(named('head', 'jaw', 'neck2') & (hz > 9.6), 10, right)
    put(named('armL', 'bicepsL') | (named('clavL') & (x > 10.1)), 20, 2 * right + (z < 2.6))
    put(named('foreL'), 24, 2 * right + ((z - 3.9) * .5 - (x - 16.1 - (32.5 - y) * .16) < 0))
    finger = np.zeros(len(f), bool)
    for n, *_ in rig.FINGERS:
        finger |= named(*(f'{n}{k}L' for k in 'abc'))
    put(finger | named('handL'), 30, 2 * right + (fn[:, 0] * np.sign(c[:, 0]) > -.05))
    put(named('thighL', 'quadL'), 40, 2 * right + (z < .2 - (y - 18) * .25))
    put(named('shinL'), 44, 2 * right + (z < 1.3 - (8 - y) * .3))
    put(named('footL', 't1L', 't2L', 't3L', 't4L'), 50, 2 * right + (fn[:, 1] < -.55))
    put(np.char.startswith(top, 'tail') & (z < -7.5), 60, right + 2 * np.digitize(z, [-18, -33]))
    gape = rig.mouth()[0][0]
    near = np.nonzero((hz > 11) & (hy > 43))[0]
    inside = np.zeros(len(f), bool)
    inside[near] = [sdf.prim(gape, x[i], y[i], z[i]) < .12 for i in near]
    L[inside] = 12 + (fn[:, 1] > 0)[inside]
    return L
