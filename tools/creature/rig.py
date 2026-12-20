"""The creature's skeleton and flesh, in metres, standing in its bind pose: x to its left, y up, z forward.
Everything here is written by hand for this game; nothing is taken from a model, scan or film.
One side is described; the other is its mirror (bone names end in L, the mirror's in R)."""
import numpy as np

# The skull, the arm and the leg are each written down in a place of their own and set on the body here.
NECK_END, SKULL = np.array([0, 47.9, 12.5]), 1.13


def head(p):
    return NECK_END + (np.asarray(p, float) - [0, 49.4, 10.0]) * SKULL


def unhead(p):
    return (np.asarray(p, float) - NECK_END) / SKULL + [0, 49.4, 10.0]


def arm(p):
    return np.asarray(p, float) + [.5, -1.5, 2.4]


def leg(p):
    return np.asarray(p, float) + [1.3, 0, 0]


# name, parent, where the joint is
JOINTS = [
    ('root', None, (0, 0, 0)),
    ('hips', 'root', (0, 24, -3)),
    ('spine1', 'hips', (0, 28, -2.8)),
    ('spine2', 'spine1', (0, 33, -2.0)),
    ('chest', 'spine2', (0, 38, -0.8)),
    ('neck1', 'chest', (0, 44.4, 4.2)),
    ('neck2', 'neck1', (0, 46.2, 8.4)),
    ('head', 'neck2', head((0, 49.4, 10.0))),
    ('jaw', 'head', head((0, 48.6, 12.0))),
    ('tongue1', 'jaw', head((0, 47.2, 13.6))),
    ('tongue2', 'tongue1', head((0, 46.9, 16.0))),
    ('eyeL', 'head', head((2.62, 51.05, 15.35))),
    ('lidL', 'head', head((2.62, 51.05, 15.35))),
    ('gut', 'spine1', (0, 29.5, 2.0)),
    ('ribs', 'chest', (0, 39.0, 2.0)),
    ('craw', 'neck1', (0, 43.4, 8.6)),
    ('clavL', 'chest', (2.8, 42.8, 4.0)),
    ('armL', 'clavL', (10.2, 42.8, 1.2)),
    ('bicepsL', 'armL', (12.4, 37.4, .4)),
    ('foreL', 'armL', (14.8, 32.0, -1.0)),
    ('handL', 'foreL', (16.4, 21.3, 4.0)),
    ('thighL', 'hips', leg((5.4, 22.8, -2.6))),
    ('quadL', 'thighL', leg((7.0, 18.4, 0))),
    ('shinL', 'thighL', leg((8.0, 12.8, 2.4))),
    ('footL', 'shinL', leg((8.0, 3.9, -1.5))),
]
# Fingers: the palm faces the thigh, so the knuckles lie along z; the thumb stands in front and points inward.
KNUCKLES = [  # root of the first bone, its way, lengths, radius
    ('f1', (16.5, 17.9, 7.5), (0.02, -0.93, 0.36), (2.7, 2.1, 1.5), .92),
    ('f2', (16.9, 17.2, 5.6), (0.05, -0.98, 0.16), (2.9, 2.3, 1.6), .96),
    ('f3', (16.8, 17.5, 3.7), (0.04, -0.99, -0.06), (2.6, 2.0, 1.4), .88),
    ('th', (15.2, 19.9, 7.4), (-0.42, -0.62, 0.66), (2.3, 1.8, 1.2), .98),
]
TOES = [  # root, way, length, radius
    ('t1', leg((6.3, 1.45, 3.0)), (-0.34, -0.03, 0.94), 4.6, 1.22),
    ('t2', leg((7.9, 1.6, 3.7)), (0.02, -0.03, 1.0), 5.3, 1.38),
    ('t3', leg((9.6, 1.45, 3.0)), (0.38, -0.03, 0.92), 4.7, 1.22),
    ('t4', leg((10.4, 1.25, 0.4)), (0.83, -0.04, 0.55), 3.2, 1.0),
]
TAIL = [(0, 21.8, -8.0), (0, 18.6, -13.0), (0, 15.0, -17.8), (0, 11.6, -22.6), (0, 8.6, -27.6), (0, 6.2, -32.8),
        (0, 4.4, -38.2), (0, 3.2, -43.6), (0, 2.4, -48.8), (0, 1.8, -53.6)]
TAIL_R = [6.6, 5.6, 4.7, 3.9, 3.2, 2.6, 2.05, 1.55, 1.1, .7]

COVERS = [  # plates over the weak places, each turning about a hinge at its far edge
    ('coverChestL', 'ribs', (4.6, 38.8, 8.6)), ('coverThroatL', 'neck1', (2.0, 43.0, 12.4)),
    ('coverKneeL', 'shinL', leg((8.2, 15.0, 4.6))), ('coverBackL', 'chest', (3.5, 37.5, -8.4)),
]
# the places that can open: where, which way they look, how far the molten flesh reaches
WEAK = {'chest': ((0, 38.4, 10.2), (0, -.05, 1), 4.0), 'throat': ((0, 42.3, 12.9), (0, -.62, .78), 2.6), 'kneeL': (leg((8.2, 12.9, 5.8)), (0, 0, 1), 2.6), 'back': ((0, 37.0, -8.8), (0, .1, -1), 3.6)}


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


# The arm is drawn hanging and bound standing off a little, so that its rock never grows into the flank.
_c, _s = np.cos(np.radians(9)), np.sin(np.radians(9))
OUT = np.array([[_c, -_s, 0], [_s, _c, 0], [0, 0, 1]])
SHOULDER = np.array([10.2, 42.8, 1.2])


def off(p):
    return arm(OUT @ (np.asarray(p, float) - SHOULDER) + SHOULDER)


def of_arm(bone):
    return bone[:3] in ('arm', 'bic', 'for', 'han') or bone[:2] in ('f1', 'f2', 'f3') or bone[:2] == 'th' and bone[:3] != 'thi'


FINGERS = [(n, off(at), OUT @ unit(way), l, r) for n, at, way, l, r in KNUCKLES]


def bones():
    """[(name, parent, at)] for both sides, parents first."""
    side = [(n, p, off(a) if of_arm(n) else np.array(a, float)) for n, p, a in JOINTS]
    for name, at, way, lengths, _ in FINGERS:
        p, way = 'handL', unit(way)
        for k, l in enumerate(lengths):
            side.append((f'{name}{"abc"[k]}L', p, at.copy()))
            p = f'{name}{"abc"[k]}L'
            at = at + way * l
    for name, at, way, l, _ in TOES:
        side.append((f'{name}L', 'footL', np.array(at, float)))
    for n, par, at in COVERS:
        side.append((n, par, np.array(at, float)))
    p = 'hips'
    for k, at in enumerate(TAIL[:-1]):
        side.append((f'tail{k}', p, np.array(at, float)))
        p = f'tail{k}'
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


BONES = bones()
INDEX = {b[0]: i for i, b in enumerate(BONES)}
AT = {b[0]: b[2] for b in BONES}

# ---------------------------------------------------------------------------------------------------------------- flesh
CAP, ELL = 0, 1
ROW = 27  # type, op, bone, k, a3, b3, ra, rb, bulge, su, sv, frame9, armour


def frame(way, up):
    w = unit(way)
    up = np.asarray(up, float)
    if abs(np.dot(w, unit(up))) > .98:
        up = np.array([0, 0, 1.0]) if abs(w[2]) < .9 else np.array([1.0, 0, 0])
    u = unit(np.cross(up, w))
    v = np.cross(w, u)
    return np.array([u, v, w])


def cap(bone, a, b, ra, rb, k=1.0, su=1.0, sv=1.0, up=(0, 1, 0), bulge=0.0, op=1, armour=0.0):
    a, b = np.asarray(a, float), np.asarray(b, float)
    f = frame(b - a, up)
    return np.concatenate([[CAP, op, INDEX[bone], k], a, b, [ra, rb, bulge, su, sv], f.ravel(), [armour]])


def ell(bone, c, r, k=1.0, rot=(0, 0, 0), op=1, armour=0.0):
    x, y, z = np.radians(rot)
    cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    m = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return np.concatenate([[ELL, op, INDEX[bone], k], c, r, [0, 0, 0, 1, 1], m.T.ravel(), [armour]])


def flesh():
    """Primitives in the order they are joined. x >= 0 only: the mirror is folded onto it."""
    F = []
    add = F.append
    # trunk: a keeled barrel, deepest at the chest, drawn in at the waist
    add(ell('hips', (0, 23.6, -3.2), (10.2, 6.6, 7.4), 3))
    add(ell('spine1', (0, 28.2, -1.4), (10.0, 7.4, 7.5), 3.5))
    add(ell('spine2', (0, 33.4, -0.6), (10.2, 6.9, 8.0), 3.5))
    add(ell('chest', (0, 38.9, 1.0), (10.9, 7.4, 9.2), 3.5, (16, 0, 0)))
    add(ell('chest', (0, 43.6, -1.2), (9.2, 5.4, 7.6), 3, (24, 0, 0)))
    # belly, hung between the ribs and the hips; flank
    add(ell('gut', (0, 27.6, 1.9), (7.8, 6.2, 5.3), 2.4, (-20, 0, 0)))
    add(cap('spine1', (8.4, 32.6, -1.4), (9.6, 24.0, -1.0), 2.7, 2.6, 2.0))
    # breast, lats, serratus
    add(ell('ribs', (4.7, 38.6, 7.2), (5.3, 4.5, 3.5), 1.1, (20, 22, -16)))
    add(cap('chest', (9.6, 41.0, -2.2), (6.6, 29.8, -3.6), 3.5, 1.7, 1.5, 1.0, .8, bulge=1.0))
    for k in range(4):
        y = 36.0 - k * 2.1
        add(cap('spine2', (9.2 - k * .34, y + .9, 2.0 + k * .1), (6.6 - k * .3, y - .9, 6.2 - k * .45), .95, .6, .7, bulge=.4))
    # back muscle either side of the spine
    add(cap('spine2', (2.7, 44.6, -5.8), (2.6, 31.0, -7.6), 1.9, 1.7, 1.2))
    add(cap('spine1', (2.6, 31.2, -7.5), (2.4, 23.0, -9.2), 1.75, 1.9, 1.2))
    # neck: thick as the skull is wide, slung from the hump
    add(cap('neck1', (0, 43.6, 2.0), (0, 46.4, 8.4), 7.0, 5.3, 2.6, 1.12, 1.0))
    add(cap('neck2', (0, 46.2, 8.0), (0, 48.4, 13.2), 5.2, 4.2, 2.0, 1.08, 1.0))
    add(cap('neck1', (8.2, 43.9, 1.4), (3.6, 48.2, 10.4), 3.9, 2.5, 1.8, bulge=.9))
    add(cap('neck1', (4.2, 41.4, 7.4), (2.9, 45.2, 13.2), 2.0, 1.5, 1.0, bulge=.45))
    add(cap('craw', (0, 41.0, 7.6), (0, 44.8, 13.4), 3.1, 2.4, 1.4))
    # shoulder and arm: the yoke slopes from the neck, the arm hangs ahead of it
    add(cap('clavL', (3.4, 43.4, 3.0), (9.6, 41.9, 3.6), 3.9, 3.9, 2.0))
    add(ell('armL', (11.1, 42.5, 1.1), (4.0, 5.0, 4.5), 1.3, (0, 0, 22)))
    add(cap('armL', (10.6, 41.6, 1.0), (14.5, 33.0, -0.7), 3.5, 2.6, 1.6))
    add(cap('bicepsL', (10.6, 39.9, 3.0), (14.1, 33.4, 1.5), 1.7, 1.1, .7, bulge=1.2))
    add(cap('armL', (11.6, 40.6, -1.4), (15.0, 32.6, -2.6), 1.8, 1.2, .7, bulge=1.2))
    add(ell('foreL', (15.0, 31.8, -2.0), (1.9, 2.0, 1.8), .9))
    add(cap('foreL', (14.9, 31.6, -0.8), (16.3, 21.9, 3.8), 3.4, 2.2, 1.3))
    add(cap('foreL', (16.1, 32.4, 0.2), (17.0, 24.2, 3.4), 2.0, 1.1, .8, bulge=1.3))
    add(cap('foreL', (14.2, 30.8, 0.9), (15.4, 23.0, 4.6), 1.8, 1.1, .7, bulge=.95))
    add(cap('foreL', (15.0, 31.0, -2.2), (16.5, 23.0, 2.2), 1.3, .9, .7, bulge=.75))
    # hand: a slab with thick heel and knuckles
    add(cap('handL', (16.4, 21.4, 4.1), (16.6, 18.9, 5.5), 1.75, 1.7, 1.0, .82, 1.35, up=(1, 0, 0)))
    add(cap('handL', (15.9, 20.6, 6.0), (15.3, 19.7, 7.4), 1.25, 1.05, .8))
    for name, at, way, lengths, r in KNUCKLES:
        p, way = np.array(at, float), unit(way)
        add(cap('handL', np.array([16.4, 21.0, 4.8]) * .45 + p * .55, p, r * 1.0, r * 1.12, .5))
        for j, l in enumerate(lengths):
            q = p + way * l
            r0, r1 = r * (1.06 - .13 * j), r * (.95 - .14 * j)
            b = f'{name}{"abc"[j]}L'
            add(cap(b, p + way * r * .3, q - way * r * .2, r0 * .92, r1 * .92, .28))
            add(ell(b, p - way * .05, (r0 * 1.1, r0 * 1.05, r0 * 1.1), .3))
            p = q
    # leg: a pillar
    add(cap('thighL', (5.2, 22.8, -2.6), (7.9, 13.4, 2.0), 6.1, 3.7, 2.0))
    add(cap('quadL', (6.2, 22.4, 0.6), (8.0, 13.6, 3.6), 3.1, 2.0, 1.0, bulge=1.4))
    add(cap('quadL', (7.9, 22.6, -2.4), (9.6, 14.2, 1.6), 2.6, 1.8, 1.0, bulge=1.2))
    add(cap('thighL', (6.0, 21.0, -6.4), (7.9, 12.6, -0.6), 2.8, 1.6, 1.0, bulge=.9))
    add(ell('shinL', (8.1, 12.8, 3.5), (2.7, 2.6, 2.3), .9))
    add(cap('shinL', (8.0, 12.4, 1.6), (8.0, 4.6, -1.3), 3.3, 2.5, 1.4))
    add(cap('shinL', (7.2, 11.8, -0.6), (7.6, 5.4, -2.6), 1.9, 1.2, .9, bulge=1.1))
    add(cap('shinL', (9.2, 11.8, -0.2), (8.8, 5.6, -2.3), 1.7, 1.1, .9, bulge=.9))
    add(cap('shinL', (8.2, 11.4, 3.4), (8.2, 5.2, 0.8), 1.5, 1.2, .9))
    add(cap('footL', (8.0, 4.2, -1.4), (8.2, 2.0, 3.0), 2.7, 2.0, 1.2, 1.25, 1.0))
    add(ell('footL', (7.9, 1.6, -2.4), (2.5, 2.0, 2.2), 1.2))
    add(ell('footL', (8.1, 1.5, 2.0), (3.5, 1.5, 3.0), 1.0))
    for name, at, way, l, r in TOES:
        p, way = np.array(at, float), unit(way)
        m, q = p + way * l * .48, p + way * l * .86
        add(cap(f'{name}L', p - way * .9, m + [0, .16, 0], r * .98, r * .98, .55))
        add(ell(f'{name}L', m + [0, .22, 0], (r * 1.1, r * 1.0, r * 1.1), .35))
        add(cap(f'{name}L', m, q, r * .95, r * .78, .35))
    # tail: deep at the root, ridged above
    pts = [np.array([0, 23.2, -4.5])] + [np.array(t, float) for t in TAIL]
    rad = [6.9] + TAIL_R
    for k in range(len(pts) - 1):
        add(cap(f'tail{max(0, k - 1)}', pts[k], pts[k + 1], rad[k], rad[k + 1], 2.2 if k < 2 else 1.4, .96, 1.04))
    for k in range(len(pts) - 3):
        s = rad[k] / 6.9
        add(cap(f'tail{max(0, k - 1)}', pts[k] + [3.9 * s, .9 * s, 0], pts[k + 1] + [3.9 * s * .86, .8 * s, 0], 2.7 * s, 2.3 * s, 1.1 * s + .2))
    F = np.array(F)
    for r in F:
        if BONES[int(r[2])][0] in ('thighL', 'quadL', 'shinL', 'footL'):
            r[4:7] = leg(r[4:7])
            if r[0] == CAP:
                r[7:10] = leg(r[7:10])
        if of_arm(BONES[int(r[2])][0]):
            r[4:7] = off(r[4:7])
            if r[0] == CAP:
                r[7:10] = off(r[7:10])
            r[15:24] = (r[15:24].reshape(3, 3) @ OUT.T).ravel()
    return F


def grown(rows):
    """The skull's primitives, set on the neck."""
    for r in rows:
        r[4:7] = head(r[4:7])
        r[7:10] = head(r[7:10]) if r[0] == CAP else r[7:10] * SKULL
        r[10:13] *= SKULL
        r[3] *= SKULL
    return rows


def skull():
    """The head, finer than the rest: joined after the neck. Positive ops build, negative ones cut."""
    H = []
    add = H.append
    h, j = 'head', 'jaw'
    # braincase and roof: broad behind, a wedge in front
    add(ell(h, (0, 51.0, 11.8), (4.1, 2.7, 3.6), 1.4))
    add(cap(h, (0, 50.5, 12.8), (0, 49.95, 18.6), 2.7, 1.85, 1.1, 1.22, .86))
    add(ell(h, (0, 50.0, 19.1), (2.15, 1.5, 1.75), .7))
    # cheek arch, temple
    add(cap(h, (3.75, 50.0, 11.6), (2.85, 49.45, 16.4), 1.15, .62, .5))
    add(ell(h, (3.2, 51.2, 12.1), (1.5, 1.6, 1.9), .7))
    # brow: a shelf over a small deep eye
    add(cap(h, (3.75, 52.25, 12.2), (1.75, 51.75, 17.0), .95, .5, .35, bulge=.22))
    add(cap(h, (2.5, 50.2, 14.3), (2.2, 50.05, 17.2), .6, .45, .4))
    # bridge of the nose, nostril rims, upper lip
    add(cap(h, (0, 52.2, 13.5), (0, 51.35, 18.8), .95, .6, .7))
    add(cap(h, (1.0, 51.35, 18.1), (1.15, 50.6, 20.1), .55, .5, .35))
    add(cap(h, (3.05, 48.35, 13.2), (1.75, 48.8, 19.3), .72, .5, .35))
    add(cap(h, (1.8, 48.75, 19.2), (0, 48.8, 20.5), .52, .55, .35))
    return grown(np.array(H))


def mouth():
    """What is cut from the skull, then the jaw that is added after."""
    cut, jaw = [], []
    h, j = 'head', 'jaw'
    cut.append(cap(h, (0, 47.05, 12.7), (0, 47.95, 22.5), 1.7, 1.5, .25, 1.25, .62, op=-1))
    cut.append(ell(h, (2.95, 51.05, 15.65), (.7, .47, .78), .2, op=-1))
    cut.append(ell(h, (1.18, 50.75, 20.75), (.3, .42, .6), .15, (20, 25, 0), op=-1))
    add = jaw.append
    add(cap(j, (3.2, 47.0, 11.9), (1.75, 45.85, 18.6), 1.25, .78, .6, bulge=.2))
    add(cap(j, (1.8, 45.8, 18.4), (0, 45.6, 19.5), .85, .95, .5))
    add(cap(j, (0, 46.6, 12.0), (0, 45.1, 18.6), 1.6, .8, .7, 1.5, .6))
    add(ell(j, (3.55, 48.5, 12.2), (1.1, 2.2, 1.9), .7, (-20, 0, 0)))
    add(ell(j, (0, 44.9, 18.6), (1.2, .8, 1.1), .6))
    return grown(np.array(cut)), grown(np.array(jaw))
