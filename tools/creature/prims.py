"""What a creature's flesh is written in: capsules and eggs, each on a bone, and the mirror of its bones. Every rig.py uses these."""
import numpy as np

CAP, ELL = 0, 1
ROW = 27  # type, op, bone, k, a3, b3, ra, rb, bulge, su, sv, frame9, armour


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def frame(way, up):
    w = unit(way)
    up = np.asarray(up, float)
    if abs(np.dot(w, unit(up))) > .98:
        up = np.array([0, 0, 1.0]) if abs(w[2]) < .9 else np.array([1.0, 0, 0])
    u = unit(np.cross(up, w))
    v = np.cross(w, u)
    return np.array([u, v, w])


def primitives(index):
    """cap and ell for a skeleton. index: bone name -> number."""
    def cap(bone, a, b, ra, rb, k=1.0, su=1.0, sv=1.0, up=(0, 1, 0), bulge=0.0, op=1, armour=0.0):
        a, b = np.asarray(a, float), np.asarray(b, float)
        f = frame(b - a, up)
        return np.concatenate([[CAP, op, index[bone], k], a, b, [ra, rb, bulge, su, sv], f.ravel(), [armour]])

    def ell(bone, c, r, k=1.0, rot=(0, 0, 0), op=1, armour=0.0):
        x, y, z = np.radians(rot)
        cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
        m = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
        return np.concatenate([[ELL, op, index[bone], k], c, r, [0, 0, 0, 1, 1], m.T.ravel(), [armour]])

    return cap, ell


def both(side):
    """[(name, parent, at)] for both sides, parents first. side: the left and the middle; names of the left end in L."""
    out = []
    for n, p, a in side:
        out.append((n, p, a))
    for n, p, a in side:
        if n.endswith('L'):
            out.append((n[:-1] + 'R', p[:-1] + 'R' if p.endswith('L') else p, a * [-1, 1, 1]))
    # parents first
    done, order = set([None]), []
    while len(order) < len(out):
        for b in out:
            if b[0] not in done and b[1] in done:
                done.add(b[0])
                order.append(b)
    return order
