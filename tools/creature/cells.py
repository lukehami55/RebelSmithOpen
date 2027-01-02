"""Graded cells on a skin: the scales, plates and pebbles every creature here is covered with."""
import numpy as np
from numba import njit
from scipy.spatial import cKDTree


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def seg(P, a, b):
    """Distance to a segment and the place along it, on the folded side."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((P - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(P - a - t[:, None] * d, axis=1), t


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
