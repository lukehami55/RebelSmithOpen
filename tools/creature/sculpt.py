"""Flesh and rock to one mesh: python sculpt.py out.npz [voxel]"""
import sys
import time
import numpy as np
from skimage import measure
import rig
import sdf
import hide


def axes(step):
    """Grid lines: fine about head, hands and feet, coarse along the tail."""
    def line(parts):
        out = [parts[0][0]]
        for a, b, s in parts:
            n = int(np.ceil((b - a) / (s * step)))
            out += list(a + (b - a) * (np.arange(n) + 1) / n)
        return np.array(out)
    return (line([(-25, -6, 1), (-6, 6, .8), (6, 25, 1)]), line([(-.6, 24, 1), (24, 44, 1.3), (44, 58, .8)]), line([(-57, -12, 1.6), (-12, 8, 1), (8, 30, .8)]))


def mesh(D, X, Y, Z):
    v, f, _, _ = measure.marching_cubes(D, 0)
    v = np.stack([np.interp(v[:, i], np.arange(len(L)), L) for i, L in enumerate((X, Y, Z))], 1)
    # one body: crumbs and hidden bubbles go
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    _, lab = connected_components(coo_matrix((np.ones(len(f)), (f[:, 0], f[:, 1])), shape=(len(v), len(v))) + coo_matrix((np.ones(len(f)), (f[:, 1], f[:, 2])), shape=(len(v), len(v))), directed=False)
    keep = lab == np.bincount(lab).argmax()
    new = np.cumsum(keep) - 1
    f = new[f[keep[f].all(1)]]
    return v[keep], f


def flesh(P, steps=3):
    """The place on the flesh under each point, and the flesh's own normal there."""
    Q = P.astype(np.float64).copy()
    for _ in range(steps):
        N = sdf.gradients(sdf.ALL, Q, .02)
        Q -= N * sdf.points(sdf.ALL, Q)[:, None] * .92
    return Q, sdf.gradients(sdf.ALL, Q, .12).astype(float)


def skin(step=.14, seed=7):
    X, Y, Z = axes(.2)
    v, f = mesh(sdf.grid(sdf.ALL, X, Y, Z, 8, .5), X, Y, Z)
    X, Y, Z = axes(min(step, .13))
    s, _ = mesh(sdf.grid(sdf.ALL, X, Y, Z, 8, .5), X, Y, Z)
    q, n = flesh(s, 1)
    return hide.Hide(q, n, seed)


def build(step=.14):
    t = time.time()
    H = skin(step)
    print('seeds', round(time.time() - t, 1))
    X, Y, Z = axes(step)
    D = sdf.grid(sdf.ALL, X, Y, Z, 8, 2.0)
    I = np.argwhere(np.abs(D - .4) < 1.5)
    P = np.stack([X[I[:, 0]], Y[I[:, 1]], Z[I[:, 2]]], 1)
    print('grid', D.shape, len(P), round(time.time() - t, 1))
    h = np.empty(len(P), np.float32)
    for a in range(0, len(P), 2000000):
        q, n = flesh(P[a:a + 2000000], 2)
        h[a:a + 2000000] = H.big(q, n)
    D[I[:, 0], I[:, 1], I[:, 2]] -= h
    print('height', round(time.time() - t, 1))
    v, f = mesh(D, X, Y, Z)
    print('mesh', len(v), len(f), round(time.time() - t, 1))
    return H, v, f, (D, X, Y, Z)


if __name__ == '__main__':
    H, v, f, _ = build(float(sys.argv[2]) if len(sys.argv) > 2 else .2)
    np.savez(sys.argv[1], v=v.astype('f4'), f=f)
