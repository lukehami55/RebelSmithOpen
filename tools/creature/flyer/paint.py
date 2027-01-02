"""Colour, normal, roughness and heat of every texel of the flyer. Colours are written as the eye names them (sRGB) and mixed there.
Nothing finer than a hand's breadth is painted: the grain is the shader's. Heat is a smooth field whose rim lies at one half (material.js).
On the wing's skin the last channel is no heat but how thin it is: how much daylight comes through."""
import numpy as np
import rig
import sdf
import sculpt
from cells import smooth
from hide import fields, limbs
import parts


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255


BACK = [rgb(c) for c in ('26333f', '4d6573', '93a6a9')]
HIDE = [rgb(c) for c in ('2f3d47', '647a82', 'a3b0aa')]
BELLY = [rgb(c) for c in ('7d6442', 'b99e70', 'ddcba0')]
RUST, UMBER, SOOT, BLOOM = rgb('8a4426'), rgb('4a3427'), rgb('14181c'), rgb('a9aa90')
SKIN = [rgb(c) for c in ('4a2016', '8f4526', 'c98545')]
FLESH = rgb('6e2b1e')


def mix(a, b, t):
    return a + (b - a) * np.clip(t, 0, 1)[:, None]


def ramp(c, t):
    t = np.clip(t, 0, 1)
    return np.where((t < .5)[:, None], mix(c[0], c[1], t * 2), mix(c[1], c[2], t * 2 - 1))


def weak_heat(q):
    """How near a weak place: under its shield the hide is thin and the blood glows through."""
    out = np.zeros(len(q))
    q = np.c_[np.abs(q[:, 0]), q[:, 1:]]
    for at, _, r in rig.WEAK.values():
        out = np.maximum(out, 1 - smooth(r * .45, r, np.linalg.norm(q - at, axis=1)))
    return out


def body(H, p, n, ao, e):
    q, n0 = sculpt.flesh(p, 3)
    t1 = np.cross(n0, np.where(np.abs(n0[:, :1]) > .8, [[0, 1.0, 0]], [[1.0, 0, 0]]))
    t1 /= np.linalg.norm(t1, axis=1)[:, None]
    t2 = np.cross(n0, t1)
    hs = []
    for k, o in enumerate((0, t1 * e, t2 * e)):
        r = q + o
        f = fields(r, n0)
        h, X = H.big(r, n0, f, True)
        g, Y = H.fine(r, n0, f, X)
        hs.append(h + g)
        if k == 0:
            F, XX, YY, small = f, X, Y, g
    nn = n0 - t1 * ((hs[1] - hs[0]) / e)[:, None] - t2 * ((hs[2] - hs[0]) / e)[:, None]
    nn /= np.linalg.norm(nn, axis=1)[:, None]
    shield = XX['body']
    wide, mid, fine = sdf.fbm(p, .12, 3, 201), sdf.fbm(p, .6, 4, 205), sdf.fbm(p, 2.2, 2, 209)
    Q = np.c_[np.abs(q[:, 0]), q[:, 1:]]
    o = rig.unhead(Q)
    arm, leg = limbs(Q)
    scale = H.stone[YY['scale']]
    # shields: horn, dark at the root, worn pale at the hind edge
    horn = ramp(BACK, .34 + .3 * (H.tone[XX['a']] - .5) + .3 * XX['along'] + .4 * mid + .4 * wide + .1 * YY['grown'])
    horn = mix(horn, BLOOM, smooth(.25, .02, XX['e']) * smooth(.2, .9, XX['along']) * .6)
    horn = mix(horn, RUST, smooth(.1, .45, sdf.fbm(p, .28, 3, 217)) * .35)
    # hide: slate above, sand below, and between them a rust that runs in flames up the flank
    hide = ramp(HIDE, .36 + .3 * (scale - .5) + .5 * wide + .4 * mid + .2 * fine + .3 * (YY['dome'] - .6))
    trunk = (1 - arm) * (1 - leg)
    under = np.interp(q[:, 2], [-38, -12, 0, 8, 12, 18], [29.6, 29.8, 29.3, 30.4, 31.8, 34.6])
    low = under - q[:, 1] + 1.3 * sdf.fbm(q, .35, 3, 231)
    flame = np.sin(q[:, 2] * 1.25 + 2.2 * sdf.fbm(q, .25, 2, 235)) * .5 + .5
    hide = mix(hide, RUST * (.75 + .5 * scale)[:, None], smooth(-2.4 - 1.8 * flame, .2, low) * trunk * .75)
    hide = mix(hide, ramp(BELLY, .5 + .5 * mid + .4 * (scale - .5) + .3 * wide), np.maximum(smooth(-.2, 1.5, low) * trunk, F['belly']) * .88)
    hide = mix(hide, ramp(BELLY, .3 + .5 * mid), smooth(.1, -.6, n0[:, 1]) * np.maximum(arm, leg) * .4)
    # dark bars across the back, the limbs and the tail
    bar = np.sin(np.where(leg > .5, q[:, 1] * 1.6, np.where(arm > .5, Q[:, 0] * .8, q[:, 2] * .95)) + 1.6 * sdf.fbm(p, .3, 3, 245))
    dark = smooth(.35, .85, bar) * (1 - F['head']) * (1 - smooth(-1.4, .4, low) * trunk) * .62
    hide = mix(hide, SOOT, dark)
    horn = mix(horn, SOOT, dark * .7)
    hide = mix(hide, UMBER, F['soft'] * .3)
    hide = mix(hide, BELLY[0] * .55, XX['scute'] * (1 - smooth(.0, .14, XX['rim'])) * .8)
    # the feet and the wrists are dark and dry, as an eagle's are pale
    foot = np.maximum(smooth(18.5, 16.0, q[:, 1]), arm * smooth(23.2, 25.0, Q[:, 0]) * .7)
    hide = mix(hide, ramp([rgb('241f1c'), rgb('57493a'), rgb('8f7b5c')], .4 + .6 * mid + .5 * (scale - .5)), foot * .8)
    # the face: a dark mask through the eye, a pale jaw, a beak of bare horn
    socket = np.linalg.norm((o - [1.85, 36.75, 21.4]) * [1, 1.35, .62], axis=1)
    hide = mix(hide, SOOT, F['head'] * smooth(1.25, .6, socket) * .85)
    hide = mix(hide, ramp(BELLY, .42 + .5 * mid + .3 * (scale - .5)), F['head'] * smooth(35.9, 34.9, o[:, 1] + .25 * mid) * .85)
    beak = smooth(24.2, 25.8, o[:, 2] + .5 * mid)
    hide = mix(hide, ramp([rgb('2b2826'), rgb('6d6252'), rgb('a8987a')], .42 + .5 * sdf.fbm(p * [2.2, 2.2, .5], .8, 3, 251) + .3 * wide), beak * .92)
    hide = mix(hide, SOOT, (1 - smooth(0, .16, YY['se'])) * .5 * (1 - beak))
    col = mix(hide, horn, shield)
    col = mix(col, SOOT, smooth(.22, .0, XX['e']) * XX['own'] * (1 - shield) * .6)
    # the mouth
    CUT = [np.array(r) for r in sdf.CUT]
    inside, lips, nose = np.zeros(len(q)), np.zeros(len(q)), np.zeros(len(q))
    near = np.nonzero(o[:, 2] > 17.8)[0]
    if len(near):
        d, hole = (np.array([sdf.prim(g, *Q[i]) for i in near]) for g in (CUT[0], CUT[2]))
        inside[near] = smooth(.1, .0, d)
        lips[near] = smooth(.4, .08, d)
        nose[near] = smooth(.3, .04, hole)
    col = mix(col, SOOT, np.maximum(lips * .75, nose * .9))
    gum = mix(mix(np.tile(rgb('6a2a24'), (len(q), 1)), rgb('260f0e'), smooth(23.5, 19, o[:, 2])), rgb('a5503f'), smooth(0, .5, mid + .2))
    col = mix(col, gum, inside)
    # heat only where it can be hurt: thin hide over blood, netted with veins
    core = weak_heat(q)
    net = np.abs(sdf.fbm(p + sdf.fbm(p, .9, 2, 249)[:, None] * .6, .75, 3, 251))
    heat = smooth(0, .6, core) * (np.clip(1.02 - net / .26, 0, 1) * .75 + .3 * core) * (1 - shield * .6)
    col = mix(col, FLESH, core * .8)
    heat = np.maximum(heat, inside * smooth(20.6, 18.6, o[:, 2]) * .6)
    cavity = np.clip(.8 + small * 2.2, .45, 1.25)
    col = col * (cavity * (.68 + .32 * ao))[:, None] * 1.2
    rough = (1 - shield) * (.78 - .22 * YY['dome'] * (.7 + .6 * scale) + .2 * wide) + shield * (.62 - .2 * XX['keel'] + .2 * mid)
    rough = np.clip(rough + .08 * fine - .12 * beak * F['head'], .36, 1)
    wet = np.maximum.reduce([inside, lips * .7, nose, F['head'] * smooth(1.0, .6, socket) * .8])
    rough = rough + (.13 + .12 * smooth(-.1, .4, mid) - rough) * wet
    return col, nn, rough, heat


def veins(q, seed):
    """The skin of the wing: 0..1 how near a vein; how near a rib of its own."""
    lines = []
    A, B, C = (np.array(f[1]) for f in rig.FINGERS)
    x = np.c_[np.abs(q[:, 0]), q[:, 2]]
    warp = np.stack([sdf.fbm(q, .35, 3, 401), sdf.fbm(q, .35, 3, 402)], 1) * 1.3
    x = x + warp
    if seed in (502, 503):
        P, R = (C, B) if seed == 502 else (B, A)
        w = rig.WRIST[[0, 2]]
        for k, s in enumerate((.25, .5, .75)):
            for j, m in ((2, .97), (1, .6)):
                lines.append((w if j == 2 else None, P[3][[0, 2]] * (1 - s) + R[3][[0, 2]] * s, .16 if k == 1 else .11))
    else:
        el, wr = rig.ELBOW[[0, 2]], rig.WRIST[[0, 2]]
        for a, b, r in ((el, (16.5, -12.0), .2), (el, (11.0, -11.0), .16), (wr, (20.0, -12.5), .18), ((9.0, 1.2), (6.5, -10.0), .14), ((19.5, 2.6), (18.6, -9.0), .12)):
            lines.append((np.asarray(a, float), np.asarray(b, float), r))
    best = np.zeros(len(q))
    for a, b, r in lines:
        if a is None:
            continue
        d = b - a
        t = np.clip(((x - a) @ d) / (d @ d), 0, 1)
        l = np.linalg.norm(x - a - t[:, None] * d, axis=1)
        r = r * (1.1 - .75 * t)
        best = np.maximum(best, smooth(r * 1.9, r * .6, l))
    net = np.abs(sdf.fbm(q + sdf.fbm(q, .6, 2, 411)[:, None] * .5, .55, 2, 413))
    small = np.abs(sdf.fbm(q, 1.5, 2, 417))
    return np.maximum.reduce([best, smooth(.05, .0, net) * .6, smooth(.05, .0, small) * .28])


def edge_of(q, seed):
    """Metres to the free edge of the wing, about."""
    x, z = np.abs(q[:, 0]), q[:, 2]
    if seed == 501:
        u = np.clip((x - 2) / 20, 0, 1)
        return z - (-12.6 - 10.7 * u + 3.4 * np.sin(np.pi * u) ** .9)
    if seed in (502, 503):
        P, R = [np.array(f[1])[3] for f in (rig.FINGERS[2:0:-1] if seed == 502 else rig.FINGERS[1::-1])]
        w = rig.WRIST
        a, b = P[[0, 2]] - w[[0, 2]], R[[0, 2]] - w[[0, 2]]
        k = np.linalg.solve(np.array([a, b]).T, (np.c_[x, z] - w[[0, 2]]).T).T
        s = np.maximum(k.sum(1), 1e-3)
        u = np.clip(k[:, 1] / s, 0, 1)
        return (1 - .2 * 4 * u * (1 - u) - s) * np.linalg.norm((a + b) / 2)
    return np.full(len(q), 9.0)


def part(P, p, n, uv, tu, tv, kind, seed, pid, ao, e):
    col, nn, rough, heat = np.zeros((len(p), 3)), n.copy(), np.full(len(p), .8), np.zeros(len(p))
    rnd = np.modf(np.sin(seed * 12.9898) * 43758.5453)[0] ** 2
    tall = np.array([q.get('tall', q['uv'][:, 1].max()) for q in P])[pid]
    for k in np.unique(kind):
        for sd in (np.unique(seed[kind == k]) if k == 10 else [None]):
            m = (kind == k) if sd is None else (kind == k) & (seed == sd)
            q, u, N = p[m], uv[m], n[m]
            off = (seed[m] * 7.31)[:, None]

            def height(q, u):
                s = q + off
                if k in (2, 3):
                    t = u[:, 1]
                    ring = sdf.fbm(np.c_[t * 1.6 + off[:, 0], sdf.fbm(s, .6, 2, 321) * .8, t * 0], 1, 3, 323) * smooth(1.0, .25, t / tall[m])
                    return .07 * ring + .03 * sdf.fbm(np.c_[u[:, 0] * 4.2 + off[:, 0], t * .4, t * 0], 1, 2, 325)
                if k in (7, 9):
                    r = np.hypot(u[:, 0], u[:, 1])
                    return .03 * np.sin(r * 9 + 2 * sdf.fbm(s, .9, 2, 303)) + .1 * sdf.fbm(s, 1.1, 3, 301)
                if k == 4:
                    return .01 * sdf.fbm(np.c_[u[:, 0] * 16 + off[:, 0], u[:, 1], u[:, 1] * 0], 1, 2, 333)
                if k == 6:
                    return .04 * sdf.fbm(s, 5, 2, 337) - .05 * np.exp(-(q[:, 0] / .1) ** 2)
                if k == 8:
                    return .04 * np.abs(np.sin(u[:, 1] * 26 + 2 * sdf.fbm(s, 2, 2, 339))) + .02 * sdf.fbm(s, 5, 3, 340)
                if k == 10:
                    big = veins(q, sd) if sd < 505 else smooth(.05, .0, np.abs(sdf.fbm(q, 1.1, 2, 413))) * .5
                    pull = sdf.fbm(q * ([1, 1, .35] if sd < 504 else [.4, 1, 1]), 1.5, 3, 421, True)  # drawn into fine folds the way it is stretched
                    return .16 * big + .1 * pull + .03 * sdf.fbm(q, 3.2, 2, 423)
                return np.zeros(len(q))

            h0 = height(q, u)
            if k != 5:
                a = height(q + tu[m] * e, u + [e, 0]) - h0
                b = height(q + tv[m] * e, u + [0, e]) - h0
                g = N - tu[m] * (a / e)[:, None] - tv[m] * (b / e)[:, None]
                nn[m] = g / np.linalg.norm(g, axis=1)[:, None]
            s = q + off
            mid, fine, wide = sdf.fbm(s, .7, 3, 341), sdf.fbm(s, 2.1, 2, 345), sdf.fbm(q, .14, 2, 349)
            shade = np.clip(1 + h0 * 1.6, .45, 1.3) * (.7 + .3 * ao[m]) * 1.15
            if k in (2, 3):
                t = u[:, 1] / tall[m]
                if k == 2:
                    c = ramp([rgb('241f1c'), rgb('6b5b47'), rgb('b39c74')], .2 + .8 * smooth(.05, .7, t) + .5 * mid + .2 * fine)
                    c = mix(c, SOOT, smooth(.7, 1, t) * .8 + smooth(.14, .0, t) * .4)
                else:
                    c = ramp([rgb('0f1012'), rgb('26272a'), rgb('5b5850')], .3 + .3 * t + .6 * mid + .2 * fine)
                r = .34 + .2 * mid + .1 * fine + .2 * smooth(.3, 0, t)
            elif k in (7, 9):
                c = ramp(BACK, .4 + .3 * (rnd[m] - .5) + .6 * mid + .3 * wide + .15 * fine)
                c = mix(c, BLOOM, smooth(.1, .45, sdf.fbm(s, .8, 3, 357)) * .3)
                c = mix(c, RUST, smooth(.05, .42, sdf.fbm(s, .5, 3, 353)) * .4)
                r = .6 + .2 * mid + .08 * fine
            elif k == 4:
                t = smooth(.25, .9, u[:, 1] / tall[m])
                c = ramp([rgb('5d452c'), rgb('b39a6c'), rgb('e2d6b4')], t * .95 + .35 * mid + .1)
                r = .2 + .1 * fine
            elif k == 5:
                o = np.hypot(u[:, 0], u[:, 1]) / parts.EYE
                a = np.arctan2(u[:, 1], u[:, 0])
                fibre = sdf.fbm(np.c_[np.cos(a) * 9, np.sin(a) * 9, o * 2.5], 1, 3, 369)
                c = ramp([rgb('6a2a06'), rgb('dd8a12'), rgb('ffe07a')], .85 - .55 * o + .7 * fibre)  # an eagle's: yellow, a round pupil
                c = mix(c, rgb('120a06'), smooth(.74, .9, o))
                c = mix(c, rgb('2a2524') * (1 + .4 * fibre)[:, None], smooth(.9, 1.0, o))
                hole = np.hypot(u[:, 0], u[:, 1] * .8) / (.3 * parts.EYE)
                c = mix(c, rgb('030303'), smooth(1.12, .92, hole))
                r = np.full(len(q), .04)
                heat[m] = (1 - smooth(.7, .86, o)) * smooth(.92, 1.15, hole) * .4
                shade = .5 + .5 * ao[m]
            elif k == 8:
                c = mix(ramp(HIDE, .2 + .5 * mid + .3 * fine), SOOT, smooth(.55, .7, u[:, 1]) * .8)
                r = .6 - .3 * smooth(.6, .72, u[:, 1])
            elif k == 10:
                v = veins(q, sd) if sd < 505 else smooth(.05, .0, np.abs(sdf.fbm(q, 1.1, 2, 413))) * .4
                x = np.abs(q[:, 0])
                c = ramp(SKIN, .46 + .55 * mid + .5 * wide + .2 * fine)
                thin = np.full(len(q), .72) + .35 * wide + .25 * mid
                if sd <= 503:
                    ed = edge_of(q, sd)
                    # soot along the free edge and toward the arm; pale windows between the bars
                    rim = smooth(3.6, .4, ed + 1.1 * mid)
                    if sd == 501:
                        root = smooth(4.5, 1.0, z_to_arm(x, q[:, 2]))
                    else:
                        root = smooth(6.5, 2.5, np.hypot(x - rig.WRIST[0], q[:, 2] - rig.WRIST[2]))
                    bars = smooth(.45, .9, np.sin(ed * .95 + 2.0 * sdf.fbm(q, .22, 3, 431))) * smooth(1.5, 5, ed) * .55
                    d = np.maximum.reduce([rim * .85, root * .8, bars])
                elif sd == 504:
                    d = np.full(len(q), .55)
                elif sd == 505:
                    d = smooth(.2, .8, np.sin(q[:, 2] * 1.4 + mid)) * .75
                else:
                    y = rig.unhead(q)
                    far = np.hypot(y[:, 1] - 37.7, y[:, 2] - 18.4)
                    d = np.maximum(smooth(.3, .8, np.sin(far * 2.0 + mid * 1.5)) * .7, smooth(1.6, .6, far) * .6)
                    c = mix(c, rgb('d2571c'), np.full(len(q), .55))
                c = mix(c, SOOT * 1.35, d)
                c = mix(c, rgb('3a120d'), v * .7)
                thin = np.clip(thin * (1 - .8 * d) * (1 - .75 * v), 0, 1)
                heat[m] = thin
                r = .52 + .2 * mid + .1 * fine
                shade = 1.05 + .3 * (h0 - .1)
            else:
                c = ramp([rgb('3c1517'), rgb('7a322c'), rgb('a55c4c')], .45 + .6 * mid + .3 * fine)
                r = np.full(len(q), .14) + .08 * fine
            col[m] = c * np.asarray(shade)[:, None]
            rough[m] = r
    return col, nn, rough, heat


def z_to_arm(x, z):
    """Metres behind the arm's bones."""
    return np.interp(x, [2, 5.2, 14.6, 24.6], [3.0, 4.6, -1.0, 7.0]) - z


def paint(H, P, p, n, uv, tu, tv, kind, seed, pid, ao, e):
    col, nn, rough, heat = np.zeros((len(p), 3)), n.copy(), np.zeros(len(p)), np.zeros(len(p))
    m = kind == 0
    if m.any():
        col[m], nn[m], rough[m], heat[m] = body(H, p[m], n[m], ao[m], e)
    m = ~m
    if m.any():
        col[m], nn[m], rough[m], heat[m] = part(P, p[m], n[m], uv[m], tu[m], tv[m], kind[m], seed[m], pid[m], ao[m], e)
    return np.clip(col, 0, 1), nn, np.clip(rough, .04, 1), np.clip(heat, 0, 1)
