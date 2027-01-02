"""What grows out of the flyer and moves as one piece: horns, talons, teeth, eyes, tongue, the shields over the weak places; and its skins:
the wings, the vane of the tail and the sail on its head, one sheet each, seen from both sides (kind 10).
Kinds: 2 horn, 3 claw, 4 tooth, 5 eye, 6 tongue, 7 shield, 8 lid, 9 loose piece, 10 skin."""
import numpy as np
import rig
from grow import curve, eyeball, horn, lid, loose, mirror, normals, slab, sweep, unit

EYE = .46 * rig.SKULL
HARD = [('hips', (0, 30.6, -12.0))]


def on_skull(part):
    return dict(part, v=rig.head(part['v']), uv=part['uv'] * rig.SKULL)


def horns():
    h = {'head': 1.0}
    L = [  # two long ones swept back along the neck, and shorter ones behind the jaw
        horn((1.55, 37.6, 19.0), (2.5, 38.9, 17.0), (3.4, 39.6, 14.2), (3.0, 39.2, 10.6), .72, h, 1, 18, 12),
        horn((2.2, 36.4, 18.0), (3.2, 36.6, 16.6), (4.1, 36.5, 15.0), (4.4, 36.0, 12.8), .52, h, 2, 13, 10),
        horn((2.2, 35.0, 18.4), (2.9, 34.6, 17.6), (3.4, 34.1, 16.6), (3.6, 33.5, 15.2), .36, {'jaw': 1.0}, 3, 10, 8),
        horn((1.5, 33.5, 20.4), (1.8, 33.0, 20.1), (2.0, 32.5, 19.5), (2.1, 32.1, 18.6), .24, {'jaw': 1.0}, 4, 8, 8),
    ]
    L = [on_skull(p) for p in L]
    # a low comb of spines down the neck and the tail
    comb, seed = [], 12
    from grow import flesh_height
    for z, bone in ((13.2, 'neck3'), (11.0, 'neck2'), (8.8, 'neck1'), (-13.6, 'tail0'), (-16.4, 'tail1'), (-19.4, 'tail2'), (-22.6, 'tail3'), (-25.8, 'tail4')):
        y = np.interp(z, [-26, -12, 8, 11.4, 14.6], [30.7, 30.6, 32.0, 33.1, 34.3])
        top = y + flesh_height((0, y, z), (0, 1, 0))
        t = 1.7 if z > 0 else 1.5 + .035 * (z + 13)
        comb.append(horn((0, top - .4, z + .2), (0, top + t * .5, z), (0, top + t * .95, z - t * .5), (0, top + t * 1.05, z - t * 1.3), .34, {bone: 1.0}, seed, 8, 8))
        seed += 1
    return L + [mirror(p) for p in L] + comb


def claws():
    L = []
    for i, (name, at, way, lengths, r) in enumerate(rig.THUMBS + rig.TOES):
        p, way = np.array(at, float), unit(way)
        q, foot = p + way * sum(lengths), name[1] in '1234'
        c = r * (3.9 if foot else 3.4)
        down = np.array([0, -1.0, 0]) if foot else unit(np.array([0, -.6, -.8]))
        L.append(horn(q - way * r * .5, q + way * c * .4 + down * r * .1, q + way * c * .8 - down * r * .05, q + way * c * .98 + down * c * .5, r * .72, {f'{name}yL': 1.0}, 20 + i, 12, 10, 3, .66, 1.15))
    return L + [mirror(p) for p in L]


def teeth(rng):
    out, seed = [], 40
    up = [(1.72, 35.05, 20.6), (1.4, 35.05, 22.8), (1.05, 35.0, 25.0), (.7, 34.95, 26.7)]
    low = [(1.75, 34.5, 20.6), (1.42, 34.3, 22.6), (1.08, 34.15, 24.6), (.62, 34.25, 26.6)]
    for path, way, bone, n, big in ((up, -1, 'head', 11, .78), (low, 1, 'jaw', 10, .74)):
        P = np.array(path)
        s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
        for k in range(n):
            t = (k + .5 + (rng.random() - .5) * .3) / n * s[-1]
            p = np.array([np.interp(t, s, P[:, j]) for j in range(3)])
            L = big * (.5 + 1.0 * np.exp(-((k / n - .72) / .2) ** 2)) * (.75 + .5 * rng.random())
            a = p - np.array([.06, way * .1, 0])
            side = unit([p[0], 0, .4])
            q = p + np.array([0, way * L, 0]) + side * .08 * L
            out.append(horn(a, a + [0, way * L * .4, 0] + side * .14 * L, q - [0, way * L * .4, 0] + side * .1 * L, q - [0, 0, .42 * L], .11 + .15 * L, {bone: 1.0}, seed, 7, 7, 4, .95))
            seed += 1
    out = [on_skull(p) for p in out]
    return out + [mirror(p) for p in out]


def eyes():
    return eyeball(rig.AT['eyeL'], EYE, (.86, .06, .5))


def lids():
    return lid(rig.AT['eyeL'], EYE, (.86, 0, .5))


def tongue():
    p = curve((0, 34.2, 19.8), (0, 34.6, 21.4), (0, 34.35, 23.2), (0, 34.5, 25.2), 13)
    t = np.linspace(0, 1, 13)
    q = sweep(p, .62 * (1 - t ** 4) ** .5 * (1 - .45 * t) + .02, 12, .36, (0, 1, 0))
    z = q['v'][:, 2]
    share, root = np.clip((z - 21.8) / 1.8, 0, 1), np.clip((21.2 - z) / 1.0, 0, 1)
    return on_skull(dict(**q, w={'jaw': root, 'tongue1': np.clip(1 - share - root, 0, 1), 'tongue2': share}, kind=6, seed=95))


def covers():
    chest, throat, joint, back = ({b: 1.0} for b in ('coverChestL', 'coverThroatL', 'coverJointL', 'coverBackL'))
    L = [
        slab((1.45, 25.6, 8.6), (.42, -.6, .7), (.1, .7, .7), [(1.6, 1.4), (1.7, -.7), (.5, -1.9), (-1.2, -1.5), (-1.3, .9), (0, 1.8)], .3, chest, 201, .3, -.4),
        slab((1.35, 25.0, 5.6), (.45, -.85, .2), (.1, .3, .9), [(1.4, 1.2), (1.4, -1.2), (0, -2.0), (-1.15, -1.0), (-1.1, 1.3), (.2, 1.6)], .28, chest, 202, .16, -.4),
        slab((.95, 30.6, 13.8), (.5, -.75, .4), (0, .5, .85), [(1.0, 1.1), (1.0, -.9), (.1, -1.5), (-.8, -.6), (-.75, 1.0)], .2, throat, 203, .2, -.35),
        slab((7.0, 34.2, 7.0), (.1, .35, 1), (0, 1, 0), [(1.7, .8), (1.5, -.7), (0, -1.1), (-1.6, -.5), (-1.5, .9), (0, 1.4)], .26, joint, 205, .16, -.4),
        slab((7.1, 32.6, 6.9), (.1, -.25, 1), (0, 1, 0), [(1.4, .8), (1.3, -.8), (0, -1.4), (-1.3, -.7), (-1.4, .7)], .24, joint, 206, .06, -.4),
        slab((1.45, 35.6, 2.4), (.4, 1, .1), (0, 0, 1), [(1.4, 1.4), (1.6, -.8), (.2, -1.8), (-1.25, -1.0), (-1.2, 1.2), (0, 1.9)], .3, back, 207, .3, -.4),
        slab((1.35, 35.4, -.8), (.38, 1, -.05), (0, 0, 1), [(1.3, 1.1), (1.2, -1.4), (-.2, -2.0), (-1.15, -.4), (-1.0, 1.3)], .26, back, 208, .16, -.4),
    ]
    return L + [mirror(p) for p in L]


# ------------------------------------------------------------------------------------------------------------------ skins
def on_line(P, pts):
    """Distance to a chain of points, which piece is nearest, and how far along it."""
    best, piece, at = np.full(len(P), 1e9), np.zeros(len(P), int), np.zeros(len(P))
    for k in range(len(pts) - 1):
        a, d = pts[k], pts[k + 1] - pts[k]
        t = np.clip(((P - a) @ d) / (d @ d), 0, 1)
        l = np.linalg.norm(P - a - t[:, None] * d, axis=1)
        m = l < best
        best[m], piece[m], at[m] = l[m], k, t[m]
    return best, piece, at


def held(P, bars, swell=None, most=1.0):
    """Skin weights: every bar (its points, the bones of its pieces) holds what is near it; between them the skin swells with a bone of its own."""
    W, D = {}, []
    for pts, bones in bars:
        d, k, t = on_line(P, [np.asarray(p, float) for p in pts])
        D.append(d)
        g = 1 / (d + .12) ** 2
        for i, b in enumerate(bones):  # a joint is shared for a tenth of its length on either side
            s = np.where(k == i, 1.0, 0.0)
            if i + 1 < len(bones):
                s = np.where((k == i) & (t > .88), 1 - (t - .88) / .24, s)
                s = np.where((k == i + 1) & (t < .12), .5 - t / .24, s)
            if i:
                s = np.where((k == i) & (t < .12), .5 + t / .24, s)
                s = np.where((k == i - 1) & (t > .88), (t - .88) / .24, s)
            W[b] = W.get(b, 0) + g * s
    tot = sum(W.values())
    W = {b: w / tot for b, w in W.items()}
    if swell:
        D = np.sort(np.stack(D), 0)
        near = D[0]
        m = np.clip(near / (np.percentile(near, 98) + 1e-6), 0, 1)
        m = m * m * (3 - 2 * m) * most
        W = {b: w * (1 - m) for b, w in W.items()}
        W[swell] = m
    return W


def sheet(G, w_of, seed, flat):
    """A grid of points [rows, columns, 3] to one sheet of skin. flat: the picture's place of each point, in metres."""
    r, c = G.shape[:2]
    V = G.reshape(-1, 3)
    F = []
    for i in range(r - 1):
        for k in range(c - 1):
            a, b, d, e = i * c + k, i * c + k + 1, (i + 1) * c + k, (i + 1) * c + k + 1
            for t in ([a, d, e], [a, e, b]):
                if np.linalg.norm(np.cross(V[t[1]] - V[t[0]], V[t[2]] - V[t[0]])) > 1e-5:
                    F.append(t)
    F = np.array(F)
    N = normals(V, F)
    if N[:, 1].mean() < 0:
        F = F[:, ::-1]
        N = -N
    return dict(v=V, f=F, uv=np.asarray(flat, float).reshape(-1, 2), n=N, w=w_of(V), kind=10, seed=seed)


def along(pts, t):
    pts = np.asarray(pts, float)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))])
    q = np.asarray(t) * s[-1]
    return np.stack([np.interp(q, s, pts[:, k]) for k in range(3)], -1)


FLANK = [(4.3, 32.6, 2.6), (3.7, 31.6, -2.6), (3.0, 31.0, -7.6), (2.0, 30.6, -12.6)]
BONES_OF = lambda n: [f'{n}{k}L' for k in (1, 2, 3)]


def wings():
    A, B, C = (np.array(f[1]) for f in rig.FINGERS)
    arm, fore = np.array([rig.ARM, rig.ELBOW]), np.array([rig.ELBOW, rig.WRIST])
    flank = np.array(FLANK, float)
    out = []
    # from the body to the last finger: in front the arm, behind a free edge that hangs in from hip to finger tip
    nu, nv = 25, 21
    u, v = np.linspace(0, 1, nu), np.linspace(0, 1, nv)
    front = along([flank[0], rig.ARM + [2.0, 0, -.6], rig.ELBOW, rig.WRIST], u)
    side0, side1 = along(flank, v), along(C, v)
    back = side0[-1] + (side1[-1] - side0[-1]) * u[:, None]
    back[:, 2] += 3.4 * np.sin(np.pi * u) ** .9
    G = np.empty((nv, nu, 3))
    for i, t in enumerate(v):  # a patch hung between its four edges
        lr = side0[i] + (side1[i] - side0[i]) * u[:, None]
        fb = front + (back - front) * t
        flat = (front[0] + (front[-1] - front[0]) * u[:, None]) * (1 - t) + (back[0] + (back[-1] - back[0]) * u[:, None]) * t
        G[i] = lr + fb - flat
    bars = [(flank, ['chest', 'spine', 'hips']), ([rig.ARM, rig.ELBOW, rig.WRIST], ['armL', 'foreL']), (C, BONES_OF('fc'))]
    out.append(sheet(G, lambda P: held(P, bars, 'mcL', .8), 501, G[..., [0, 2]]))
    # between the fingers: fans from the wrist, scalloped at the free edge
    for (X, x), (Y, y), swell, seed in (((C, 'fc'), (B, 'fb'), 'mbL', 502), ((B, 'fb'), (A, 'fa'), 'maL', 503)):
        nu, nv = 13, 23
        u, v = np.linspace(0, 1, nu), np.linspace(.015, 1, nv) ** .9
        p, q = along(X, v), along(Y, v)
        G = p[:, None] + (q - p)[:, None] * u[None, :, None]
        pull = .2 * 4 * u * (1 - u) * v[:, None] ** 2.2
        G += (rig.WRIST - G) * pull[..., None]
        bars2 = [(X, BONES_OF(x)), (Y, BONES_OF(y))]
        out.append(sheet(G, lambda P, b=bars2, s=swell: held(P, b, s, .8), seed, G[..., [0, 2]]))
    # before the arm: from the root of the neck to the wrist
    nu, nv = 17, 9
    u, v = np.linspace(0, 1, nu), np.linspace(0, 1, nv)
    root = np.array([2.9, 33.0, 9.0])
    lead = root + (rig.WRIST + [-.2, .1, .5] - root) * u[:, None]
    lead[:, 2] -= 1.5 * np.sin(np.pi * u)
    hold = along([flank[0] + [.4, .3, 1.8], rig.ELBOW + [0, .1, .6], rig.WRIST + [-.4, 0, .2]], u)
    G = lead[None] + (hold - lead)[None] * v[:, None, None]
    bars3 = [([(2.2, 33, 3), (2.2, 33, 10)], ['chest']), ([rig.ARM, rig.ELBOW, rig.WRIST], ['armL', 'foreL'])]
    out.append(sheet(G, lambda P: held(P, bars3, 'mpL', .5), 504, G[..., [0, 2]]))
    return out + [mirror(p) for p in out]


def vane():
    """The end of the tail: a kite of skin on five ribs, lying flat."""
    T = np.array(rig.TAIL, float)
    root, tip = T[4], T[8] + [0, -.2, -2.4]
    nu, nv = 9, 19
    G, v = np.empty((nv, nu, 3)), np.linspace(0, 1, nv)
    mid = along(np.vstack([T[4:], tip]), v)
    wide = 4.3 * np.interp(v, [0, .12, .42, .6, .8, 1], [.02, .22, 1, .86, .4, .0]) + .02
    for k, u in enumerate(np.linspace(0, 1, nu)):
        G[:, k] = mid + np.c_[wide * u, .1 * wide * u ** 2, 1.5 * wide / 4.3 * u ** 1.5 * -1]
    names = [f'tail{k}' for k in range(4, 8)]
    p = sheet(G, lambda P: held(P * [0, 1, 1], [(list(T[4:]), names)]), 505, G[..., [0, 2]])
    ribs = []
    for i, t in enumerate((.3, .45, .6, .75)):
        j = int(round(t * (nv - 1)))
        a, b = G[j, 0], G[min(nv - 1, j + 2), -1]
        w = {names[min(3, int(t * 4))]: 1.0}
        ribs.append(horn(a, a + (b - a) * .35 + [0, .15, .2], a + (b - a) * .7 + [0, .12, .15], b, .26, w, 60 + i, 9, 7, 2, .7))
    return [p, mirror(p)] + ribs + [mirror(r) for r in ribs]


SPINES = [  # the ribs of the sail on its head: angle back from upright, length
    (30, 4.4), (48, 6.6), (66, 8.0), (83, 7.6), (100, 5.6)]


def sail():
    """It lies folded back along the neck and stands up when the creature is angry (the bone 'crest')."""
    base = [np.array([0, 38.0 - .16 * k, 19.6 - .62 * k]) for k in range(len(SPINES))]
    tips = [b + np.array([0, np.cos(np.radians(a)), -np.sin(np.radians(a))]) * l for b, (a, l) in zip(base, SPINES)]
    w = {'crest': 1.0}
    out = [on_skull(horn(b - unit(t - b) * .3, b + (t - b) * .33 + [0, .12, 0], b + (t - b) * .66 + [0, .14, 0], t, .24, w, 70 + i, 10, 7, 2, .75)) for i, (b, t) in enumerate(zip(base, tips))]
    nv = 9
    v = np.linspace(0, .94, nv)
    rows = []
    for k in range(len(SPINES) - 1):
        for u in np.linspace(0, 1, 5)[:-1 if k < len(SPINES) - 2 else None]:
            a, b = base[k] + (base[k + 1] - base[k]) * u, tips[k] + (tips[k + 1] - tips[k]) * u
            rows.append(a + (b - a) * (v * (1 - .22 * 4 * u * (1 - u) * v ** 2))[:, None])
    G = np.array(rows)
    p = sheet(G, lambda P: {'crest': np.ones(len(P))}, 506, G[..., [2, 1]])
    p['v'][:, 0] += .02 * np.sin(np.arange(len(p['v'])))
    out.append(on_skull(p))
    return out


def everything(seed=5):
    rng = np.random.default_rng(seed)
    P = horns() + claws() + teeth(rng) + eyes() + [tongue()] + covers() + lids() + wings() + vane() + sail() + loose(rng)
    for p in P:  # a mirrored part needs no picture of its own
        if 'of' in p:
            p['twin'] = next(i for i, q in enumerate(P) if q is p['of'])
    return P


TINT = {2: (.13, .11, .1), 3: (.04, .04, .045), 4: (.6, .52, .38), 5: (.6, .25, .03), 6: (.35, .1, .08), 7: (.12, .13, .14), 8: (.1, .08, .07), 9: (.1, .1, .1), 10: (.3, .13, .08)}


def models(P):
    """For the clay pictures: everything but the loose pieces, by kind."""
    M = []
    for k, t in TINT.items():
        Q = [p for p in P if p['kind'] == k and k != 9]
        if Q:
            o = np.cumsum([0] + [len(p['v']) for p in Q])
            M.append(dict(v=np.vstack([p['v'] for p in Q]), f=np.vstack([p['f'] + a for p, a in zip(Q, o)]), tint=t))
    return M
