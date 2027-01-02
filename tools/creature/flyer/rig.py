"""The flyer's skeleton and flesh, in metres, hanging in the air with its wings spread: x to its left, y up, z forward. 90 m across, 66 m
from beak to tail. Everything here is written by hand for this game. Its wing is a bat's: arm, forearm, and three long fingers that hold
the skin; it walks on its wrists as the great pterosaurs did, and strikes with an eagle's feet.
One side is described; the other is its mirror (bone names end in L, the mirror's in R)."""
import numpy as np
from prims import CAP, both, primitives, unit

NECK_END, SKULL = np.array([0, 35.4, 17.6]), 1.24


def head(p):
    return NECK_END + (np.asarray(p, float) - [0, 36, 18]) * SKULL


def unhead(p):
    return (np.asarray(p, float) - NECK_END) / SKULL + [0, 36, 18]


ARM, ELBOW, WRIST = np.array([5.2, 33.0, 4.6]), np.array([14.6, 34.4, -1.0]), np.array([24.6, 35.0, 7.0])
# the long fingers: name, where each joint is, radius at the root and at the tip
FINGERS = [
    ('fa', [WRIST, (32.6, 35.0, 5.4), (37.6, 34.3, 2.0), (41.4, 33.2, -3.4)], .78, .16),
    ('fb', [WRIST, (30.2, 34.8, -1.6), (33.4, 34.0, -9.2), (34.4, 32.6, -16.2)], .7, .15),
    ('fc', [WRIST, (25.0, 34.4, -2.4), (24.0, 33.4, -11.2), (22.0, 32.0, -18.2)], .68, .15),
]
FINGERS = [(n, [WRIST + (np.asarray(p, float) - WRIST) * 1.22 for p in ps], a, b) for n, ps, a, b in FINGERS]  # drawn small, grown to what must carry it
THUMBS = [  # the free fingers it holds on with: root, way, lengths, radius
    ('ta', (25.5, 34.5, 8.2), (.30, -.62, .72), (2.0, 1.5), .62),
    ('tb', (24.0, 34.1, 8.1), (-.22, -.72, .66), (1.8, 1.4), .56),
]
ANKLE, SOLE = np.array([5.2, 18.4, -9.6]), np.array([5.3, 14.6, -6.9])
TOES = [  # root, way, lengths, radius
    ('t1', SOLE + [.75, 0, .4], (.42, -.16, .9), (2.5, 2.0), .72),
    ('t2', SOLE + [0, .05, .6], (.0, -.12, 1.0), (2.9, 2.2), .78),
    ('t3', SOLE + [-.75, 0, .4], (-.42, -.16, .9), (2.5, 2.0), .72),
    ('t4', SOLE + [-.1, .1, -.7], (-.06, -.22, -.97), (2.1, 1.7), .74),
]
TAIL = [(0, 30.6, -12.4), (0, 30.8, -15.6), (0, 30.9, -18.8), (0, 30.9, -22.0), (0, 30.8, -25.2), (0, 30.6, -28.4), (0, 30.3, -31.6), (0, 30.0, -34.8), (0, 29.7, -38.0)]
TAIL_R = [2.35, 1.9, 1.55, 1.28, 1.05, .86, .7, .54, .34]

JOINTS = [
    ('root', None, (0, 30.4, 0)),
    ('hips', 'root', (0, 30.6, -6.0)),
    ('spine', 'root', (0, 31.0, -1.0)),
    ('chest', 'spine', (0, 31.4, 3.6)),
    ('neck1', 'chest', (0, 32.2, 8.2)),
    ('neck2', 'neck1', (0, 33.2, 11.4)),
    ('neck3', 'neck2', (0, 34.4, 14.6)),
    ('head', 'neck3', head((0, 36, 18))),
    ('jaw', 'head', head((0, 35.0, 19.4))),
    ('tongue1', 'jaw', head((0, 34.3, 20.6))),
    ('tongue2', 'tongue1', head((0, 34.2, 22.6))),
    ('crest', 'head', head((0, 37.6, 18.4))),
    ('eyeL', 'head', head((1.8, 36.72, 21.35))),
    ('lidL', 'head', head((1.8, 36.72, 21.35))),
    ('keel', 'chest', (0, 28.4, 4.0)),
    ('craw', 'neck1', (0, 31.0, 10.4)),
    ('clavL', 'chest', (2.4, 32.6, 5.0)),
    ('armL', 'clavL', ARM),
    ('foreL', 'armL', ELBOW),
    ('handL', 'foreL', WRIST),
    ('thighL', 'hips', (3.0, 29.2, -8.2)),
    ('shinL', 'thighL', (5.0, 23.8, -4.2)),
    ('footL', 'shinL', ANKLE),
    # three bones the skin between the fingers swells with
    ('mcL', 'handL', (13.0, 32.6, -11.0)), ('mbL', 'handL', (28.4, 33.5, -11.0)), ('maL', 'handL', (36.4, 33.8, -5.2)), ('mpL', 'armL', (13.6, 34.2, 4.6)),
]
COVERS = [  # plates over the weak places, each turning about a hinge at its far edge
    ('coverChestL', 'keel', (3.4, 27.6, 6.6)), ('coverThroatL', 'neck2', (1.7, 32.4, 13.0)),
    ('coverJointL', 'armL', (6.0, 35.6, 5.0)), ('coverBackL', 'chest', (2.6, 35.0, -.4)),
]
# the places that can open: where, which way they look, how far the glow reaches. The joint of the wing stands where the giant's knee does.
WEAK = {'chest': ((0, 25.6, 7.6), (0, -.62, .78), 3.4), 'throat': ((0, 30.6, 13.4), (0, -.86, .5), 2.3), 'kneeL': ((7.0, 33.2, 6.9), (.12, .05, 1), 2.5), 'back': ((0, 35.8, 1.0), (0, 1, -.1), 3.2)}
# the sculptor's grid: from, to, how coarse, for x, y and z
LINES = ([(-47, -8, 1.25), (-8, 8, .85), (8, 47, 1.25)], [(11, 24, 1), (24, 42, .9), (42, 48, 1.2)], [(-40, -12, 1.5), (-12, 15, 1), (15, 34, .72)])


def bones():
    side = [(n, p, np.array(a, float)) for n, p, a in JOINTS]
    for name, at, _, _ in FINGERS:
        p = 'handL'
        for k in range(3):
            side.append((f'{name}{k + 1}L', p, at[k].copy()))
            p = f'{name}{k + 1}L'
    for name, at, way, lengths, _ in THUMBS + TOES:
        p, at, way = 'footL' if name[1] in '1234' else 'handL', np.array(at, float), unit(way)
        for k, l in enumerate(lengths):
            side.append((f'{name}{"xy"[k]}L', p, at.copy()))
            p = f'{name}{"xy"[k]}L'
            at = at + way * l
    for n, par, at in COVERS:
        side.append((n, par, np.array(at, float)))
    p = 'hips'
    for k, at in enumerate(TAIL[:-1]):
        side.append((f'tail{k}', p, np.array(at, float)))
        p = f'tail{k}'
    return both(side)


BONES = bones()
INDEX = {b[0]: i for i, b in enumerate(BONES)}
AT = {b[0]: b[2] for b in BONES}
cap, ell = primitives(INDEX)


def flesh():
    """Primitives in the order they are joined. x >= 0 only: the mirror is folded onto it."""
    F = []
    add = F.append
    # trunk: a deep keeled chest, hollow behind the ribs, narrow at the hips
    add(ell('chest', (0, 30.6, 3.2), (4.9, 4.7, 7.0), 2.4))
    add(ell('spine', (0, 30.7, -2.8), (3.9, 3.7, 6.2), 2.6))
    add(ell('hips', (0, 30.4, -8.4), (3.3, 3.3, 5.0), 2.4))
    add(cap('keel', (0, 27.6, 7.4), (0, 28.6, -1.4), 2.7, 1.6, 2.0, .8, 1.1))
    # flight muscle: from the keel up to the arm, and over the shoulder blade
    add(cap('keel', (1.9, 27.6, 5.0), (6.6, 32.0, 5.2), 2.5, 1.7, 1.2, bulge=.9))
    add(cap('keel', (2.4, 28.6, 1.4), (6.2, 32.4, 2.8), 2.2, 1.4, 1.1, bulge=.7))
    add(cap('chest', (2.0, 33.8, -2.2), (5.8, 34.0, 3.6), 1.7, 1.8, 1.2, bulge=.6))
    add(cap('chest', (1.5, 34.4, 6.6), (1.3, 34.0, -5.6), 1.25, 1.1, .9))
    add(cap('hips', (1.4, 33.6, -5.0), (1.0, 32.0, -12.0), 1.15, 1.0, .9))
    for k in range(5):  # ribs, just felt under the hide
        z = 1.0 - k * 1.55
        add(cap('spine', (3.7 - .16 * k, 32.6, z), (2.5 - .12 * k, 27.9 + .32 * k, z + 1.5), .5, .36, .55, bulge=.16))
    # neck: long, deep at the root, drawn into cords
    add(cap('neck1', (0, 31.6, 6.4), (0, 33.0, 11.6), 3.7, 2.5, 1.8, .92, 1.05))
    add(cap('neck2', (0, 32.9, 11.2), (0, 34.3, 14.8), 2.35, 1.95, 1.2, .92, 1.05))
    add(cap('neck3', (0, 34.2, 14.4), (0, 35.6, 18.4), 1.95, 2.15, 1.1))
    add(cap('neck2', (2.0, 33.4, 7.6), (1.35, 35.6, 16.6), 1.25, .8, .8, bulge=.3))
    add(cap('neck2', (1.7, 31.4, 8.6), (1.1, 33.7, 16.0), .95, .6, .7, bulge=.25))
    add(cap('craw', (0, 29.8, 9.6), (0, 32.9, 16.6), 1.75, 1.0, 1.0, .9, 1))
    # shoulder and arm
    add(cap('clavL', (1.8, 33.2, 5.4), (5.4, 33.2, 4.8), 2.2, 2.3, 1.4))
    add(ell('armL', (5.8, 33.1, 4.4), (2.5, 2.3, 2.6), 1.0, (0, 0, 10)))
    add(cap('armL', ARM, ELBOW, 2.0, 1.15, 1.0))
    add(cap('armL', ARM + [.8, .2, .9], ELBOW + [-1.2, -.1, 1.1], 1.2, .7, .6, bulge=.8))
    add(cap('armL', ARM + [.6, .3, -1.0], ELBOW + [-.6, .1, -.7], 1.3, .7, .7, bulge=.7))
    add(ell('foreL', ELBOW + [.1, .1, -.3], (1.25, 1.15, 1.3), .6))
    add(cap('foreL', ELBOW, WRIST, 1.15, .8, .7))
    add(cap('foreL', ELBOW + [.6, .3, 1.1], WRIST + [-2.6, .1, -1.4], .95, .5, .5, bulge=.65))
    add(cap('foreL', ELBOW + [.8, -.4, -.1], WRIST + [-2.0, -.3, -2.0], .8, .45, .5, bulge=.45))
    add(ell('handL', WRIST, (1.25, 1.1, 1.35), .7))
    add(cap('handL', WRIST + [-.4, -.1, .2], WRIST + [.3, -.4, 1.4], 1.0, .85, .5))
    for name, at, r0, r1 in FINGERS:
        s = np.concatenate([[0], np.cumsum([np.linalg.norm(b - a) for a, b in zip(at, at[1:])])])
        rad = r0 + (r1 - r0) * (s / s[-1]) ** .8
        for k in range(3):
            b = f'{name}{k + 1}L'
            add(cap(b, at[k], at[k + 1], rad[k] * .92, rad[k + 1] * .95, .4 if k == 0 else .16))
            if k:
                add(ell(b, at[k], (rad[k] * 1.42, rad[k] * 1.3, rad[k] * 1.42), .3))
    for name, at, way, lengths, r in THUMBS + TOES:
        p, way, on = np.array(at, float), unit(way), 'handL' if name[0] == 't' and name[1] in 'ab' else 'footL'
        add(cap(on, WRIST + [0, -.2, .6] if on == 'handL' else SOLE, p, r * 1.05, r * 1.1, .4))
        for k, l in enumerate(lengths):
            b, q = f'{name}{"xy"[k]}L', p + way * l
            add(cap(b, p, q, r * (.98 - .12 * k), r * (.86 - .12 * k), .22))
            add(ell(b, p + [0, .05, 0], (r * 1.14,) * 3, .22))
            if on == 'footL':  # the pads it holds with
                add(ell(b, p + way * l * .55 - [0, r * .5, 0], (r * .82, r * .62, l * .4), .25))
            p = q
    # leg: a feathered bird's thigh without the feathers, a shank that is all sinew
    hip, knee = np.array([2.6, 29.6, -8.0]), np.array([5.0, 23.8, -4.2])
    add(cap('thighL', hip, knee, 2.7, 1.45, 1.5))
    add(cap('thighL', hip + [.7, -.4, 1.6], knee + [.2, .5, .3], 1.5, .9, .8, bulge=.8))
    add(cap('thighL', hip + [.5, -.8, -1.6], knee + [.1, .4, -1.0], 1.5, .8, .8, bulge=.7))
    add(ell('shinL', knee + [0, 0, .35], (1.35, 1.35, 1.3), .5))
    add(cap('shinL', knee, ANKLE, 1.4, .72, .7))
    add(cap('shinL', knee + [.1, -.6, -.9], ANKLE + [0, 1.3, -.1], 1.15, .45, .6, bulge=.75))
    add(ell('footL', ANKLE, (.95, .95, 1.0), .4))
    add(cap('footL', ANKLE, SOLE, .78, .86, .5))
    add(cap('footL', ANKLE + [0, .1, -.5], SOLE + [0, .5, -.6], .4, .4, .35))
    # tail: a whip, a little deeper than wide
    pts, rad = [np.array([0, 30.4, -8.6])] + [np.array(t, float) for t in TAIL], [3.0] + TAIL_R
    for k in range(len(pts) - 1):
        add(cap(f'tail{max(0, k - 1)}' if k else 'hips', pts[k], pts[k + 1], rad[k], rad[k + 1], 1.2 if k < 2 else .6, .94, 1.06))
    return np.array(F)


def grown(rows):
    """The skull's primitives, set on the neck."""
    for r in rows:
        r[4:7] = head(r[4:7])
        r[7:10] = head(r[7:10]) if r[0] == CAP else r[7:10] * SKULL
        r[10:13] *= SKULL
        r[3] *= SKULL
    return rows


def skull():
    """The head, finer than the rest: a long wedge with a hooked beak, wide jaws behind, eyes under a heavy brow."""
    H = []
    add = H.append
    h = 'head'
    add(ell(h, (0, 36.5, 19.0), (2.35, 1.85, 2.5), .9))
    add(cap(h, (0, 36.4, 20.2), (0, 35.9, 25.4), 1.75, 1.02, .7, .86, 1.0))
    add(cap(h, (0, 36.0, 25.2), (0, 35.45, 27.2), 1.0, .74, .5, .74, 1.1))
    add(cap(h, (0, 35.6, 27.1), (0, 34.35, 28.15), .66, .24, .4, .72, 1.0))         # the hook of the beak
    add(cap(h, (0, 37.9, 19.2), (0, 37.0, 24.6), .7, .42, .5))                       # ridge of the nose
    add(ell(h, (0, 37.05, 25.0), (.62, .55, 1.3), .4, (12, 0, 0)))                    # a boss of horn over the nostrils
    add(cap(h, (2.15, 38.15, 18.7), (.95, 36.95, 23.7), .78, .34, .3, bulge=.2))    # brow, falling toward the nose
    add(cap(h, (2.25, 35.9, 18.4), (1.2, 35.6, 23.4), 1.0, .46, .45, bulge=.1))     # cheek
    add(ell(h, (2.1, 36.9, 18.2), (1.0, 1.15, 1.2), .5))                              # temple
    add(cap(h, (1.86, 35.15, 20.0), (.72, 35.05, 26.8), .44, .3, .28))              # upper lip
    add(cap(h, (.5, 36.55, 25.3), (.52, 36.1, 26.6), .36, .3, .22))                 # nostril's rim
    return grown(np.array(H))


def mouth():
    """What is cut from the skull, then the jaw that is added after."""
    cut, jaw = [], []
    h, j = 'head', 'jaw'
    cut.append(cap(h, (0, 34.1, 19.6), (0, 34.45, 28.2), 1.25, .66, .18, 1.25, .62, op=-1))
    cut.append(ell(h, (2.0, 36.76, 21.55), (.54, .4, .64), .16, op=-1))
    cut.append(ell(h, (.82, 36.35, 26.1), (.22, .24, .5), .1, (15, 20, 0), op=-1))
    cut.append(cap(h, (2.15, 36.35, 22.4), (1.35, 36.3, 24.6), .3, .22, .5, op=-1))      # hollow before the eye
    add = jaw.append
    add(cap(j, (2.1, 34.25, 19.0), (.98, 33.75, 25.6), .92, .5, .4, bulge=.14))
    add(cap(j, (.98, 33.75, 25.4), (0, 33.95, 27.3), .54, .44, .35))
    add(cap(j, (0, 33.75, 19.2), (0, 33.3, 26.0), 1.15, .5, .5, 1.5, .6))
    add(ell(j, (0, 33.0, 26.0), (.5, .5, .9), .35))
    add(ell(j, (2.2, 35.2, 18.8), (.75, 1.35, 1.2), .45, (-20, 0, 0)))
    return grown(np.array(cut)), grown(np.array(jaw))
