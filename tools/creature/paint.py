"""Colour, normal, roughness and heat of every texel. Colours are written as the eye names them (sRGB) and mixed there.
Nothing finer than a hand's breadth is painted: the grain is the shader's, which has it at any distance. Heat is not a picture of a glow but
a smooth field: the rim of the molten part lies at one half, so that the shader can cut it sharp (material.js)."""
import numpy as np
import rig
import sdf
import sculpt
from hide import smooth, fields
import parts


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255


BASALT = [rgb(c) for c in ('2f3133', '575a5b', '8d8b84')]
RUST, LICHEN, MOSS, ASH = rgb('7a4a2c'), rgb('a3a887'), rgb('485327'), rgb('938a7e')
HIDE = [rgb(c) for c in ('33291f', '6f5a3e', 'a58a5f')]
OLIVE, SLATE, OCHRE, FLUSH = rgb('4b4f30'), rgb('37424a'), rgb('a8823f'), rgb('7d4131')
BELLY, THROAT, MUD, CRUST = rgb('bda67c'), rgb('83462f'), rgb('5d4a34'), rgb('b8b09c')


def mix(a, b, t):
    return a + (b - a) * np.clip(t, 0, 1)[:, None]


def ramp(c, t):
    t = np.clip(t, 0, 1)
    return np.where((t < .5)[:, None], mix(c[0], c[1], t * 2), mix(c[1], c[2], t * 2 - 1))


def weak_heat(q):
    """How near a weak place: the flesh there is molten under its plate."""
    out = np.zeros(len(q))
    for at, _, r in rig.WEAK.values():
        q = np.c_[np.abs(q[:, 0]), q[:, 1:]]
        out = np.maximum(out, 1 - smooth(r * .45, r, np.linalg.norm((q - at) * [1, .85, 1], axis=1)))
    return out


def grain(p):
    return sdf.fbm(p, 1.3, 3, 97) * .15 - np.maximum(0, sdf.fbm(p, 1.7, 2, 95) - .18) * .34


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
    # the grain of the stone, from noise in space
    G = np.stack([grain(p + d) for d in (e * np.eye(3))], 1) - grain(p)[:, None]
    G *= XX['body'][:, None] / e
    nn -= G - n * (G * n).sum(1)[:, None]
    nn /= np.linalg.norm(nn, axis=1)[:, None]
    stone = XX['body']
    wide = sdf.fbm(p, .09, 3, 201)
    mid = sdf.fbm(p, .5, 4, 205)
    fine = sdf.fbm(p, 1.9, 2, 209)
    streak = sdf.fbm(p * [1.5, .16, 1.5], 1.0, 4, 213)
    up = nn[:, 1]
    # rock
    tone = H.tone[XX['a']]
    rock = ramp(BASALT, .42 + .34 * (tone - .5) + .5 * mid + .5 * wide + .3 * fine + .25 * smooth(.1, .8, up))
    rock = mix(rock, SLATE, smooth(.0, .35, sdf.fbm(p, .07, 2, 219)) * .45)
    rock = mix(rock, RUST, smooth(.08, .45, sdf.fbm(p, .3, 4, 217) + .35 * wide) * .7)
    rock = mix(rock, ASH, (1 - smooth(.05, .5, XX['e'])) * .38 + smooth(.3, .9, up) * .25)  # worn edges, dust
    rock = mix(rock, BASALT[0] * .6, YY['crack'] * .9)
    # hide
    scale = H.stone[YY['scale']]
    hide = ramp(HIDE, .36 + .26 * (scale - .5) + .55 * wide + .45 * mid + .25 * fine + .3 * (YY['dome'] - .6))
    # no hide has one colour: olive and slate above, ochre on the flanks, a flush where the skin is thin, dark bands across limbs and tail
    above = smooth(-.1, .7, n0[:, 1] * .7 - n0[:, 2] * .5)
    hide = mix(hide, OLIVE * (.8 + .5 * scale)[:, None], smooth(-.15, .35, sdf.fbm(p, .11, 3, 237) + .25 * above) * .55)
    hide = mix(hide, SLATE * (.75 + .5 * scale)[:, None], smooth(.05, .4, sdf.fbm(p, .085, 3, 239) + .3 * above - .1) * .6)
    hide = mix(hide, OCHRE * (.7 + .5 * scale)[:, None], smooth(.05, .42, sdf.fbm(p, .14, 3, 243) - .1 * above) * .6)
    band = sdf.fbm(p, .2, 3, 245) * 1.7 + np.where(q[:, 2] < -9, q[:, 2] * .95, np.where(np.abs(q[:, 0]) > 11, q[:, 1] * .9, q[:, 1] * .55 + q[:, 2] * .4))
    hide = mix(hide, HIDE[0] * .75, smooth(.25, .8, np.sin(band)) * (1 - F['belly']) * (1 - F['head']) * (.3 + .4 * above))
    hide = mix(hide, BELLY * (.8 + .35 * scale)[:, None], F['belly'] * .72 + .16 * F['soft'])
    hide = mix(hide, FLUSH, F['soft'] * smooth(-.1, .3, sdf.fbm(p, .3, 2, 247)) * .4)
    hide = mix(hide, HIDE[0] * .6, XX['scute'] * (1 - smooth(.02, .22, XX['rim'])) * .8)
    throat = smooth(39, 43, q[:, 1]) * smooth(9, 12, q[:, 2]) * smooth(.2, -.5, n0[:, 1] - n0[:, 2] * .3)
    hide = mix(hide, THROAT, throat * .55)
    o = rig.unhead(np.c_[np.abs(q[:, 0]), q[:, 1:]])
    socket = np.linalg.norm(o - [2.62, 51.05, 15.35], axis=1)
    hide = mix(hide, rgb('2a1c16'), F['head'] * smooth(1.9, .7, socket) * .75)
    hide = mix(hide, FLUSH * .8, F['head'] * smooth(.1, .4, sdf.fbm(p, .35, 3, 253) + .2 * smooth(49.5, 47, o[:, 1])) * .45)
    hide = mix(hide, HIDE[0] * .55, (1 - smooth(0, .16, YY['se'])) * .62)  # dark between the scales
    col = mix(hide, rock, stone)
    col = mix(col, HIDE[0] * .5, smooth(.35, .0, XX['e']) * XX['own'] * (1 - stone) * .5)
    # what weather leaves
    col = col * (1 + .26 * streak * smooth(.75, .1, np.abs(up)))[:, None]
    low = smooth(13, 1, q[:, 1])
    moss = smooth(.12, .42, sdf.fbm(p, .4, 4, 221) + .3 * wide + .28 * smooth(.2, .9, up) - .1) * smooth(-.1, .5, up) * smooth(15, 30, q[:, 1]) * (1 - F['head'] * .75)
    col = mix(col, MOSS * (1 + .5 * fine)[:, None], moss * .7)
    lich = smooth(.22, .36, sdf.fbm(p, 1.15, 3, 225) + .12 * smooth(0, 1, up)) * smooth(-.35, .3, up) * (.35 + .65 * stone)
    col = mix(col, LICHEN, lich * .5)
    crust = smooth(.2, .34, sdf.fbm(p, 1.7, 2, 229) + .25 * sdf.fbm(p, .25, 2, 233)) * np.maximum(low, F['tail'] * smooth(.2, -.5, n0[:, 1])) * (q[:, 2] < 4)
    col = mix(col, CRUST, crust * .55)
    col = mix(col, MUD * (1 + .4 * mid)[:, None], smooth(6.5, .4, q[:, 1] + mid * 2.5) * .72)
    # the mouth
    gape = np.array(sdf.ALL[len(sdf.FLESH) + len(sdf.SKULL)])
    inside = np.zeros(len(q))
    lips, nose = np.zeros(len(q)), np.zeros(len(q))
    near = np.nonzero((o[:, 2] > 10.5) & (o[:, 1] > 43) & (o[:, 1] < 52.5))[0]
    if len(near):
        d, hole = (np.array([sdf.prim(g, abs(q[i, 0]), q[i, 1], q[i, 2]) for i in near]) for g in (gape, np.array(sdf.CUT[2])))
        inside[near] = smooth(.14, .0, d)
        lips[near] = smooth(.75, .1, d)
        nose[near] = smooth(.4, .05, hole)
    col = mix(col, rgb('38201a'), np.maximum(lips * .6, nose * .85))
    gum = mix(mix(np.tile(rgb('5a2a24'), (len(q), 1)), rgb('2a1311'), smooth(17, 12, o[:, 2])), rgb('9a4a3c'), smooth(0, .5, mid + .2))
    col = mix(col, gum, inside)
    # heat: in the seams between plates, where the rock lies thick, never everywhere
    patch = smooth(.0, .42, sdf.fbm(q, .13, 3, 241) + .16 * smooth(24, 44, q[:, 1]))
    seam = np.clip(.56 - XX['e'] / .5, 0, 1) * smooth(.45, .8, XX['own']) * (1 - F['head'])
    heat = np.maximum(seam * (.2 + .8 * patch), YY['crack'] * patch * .7 * (1 - F['head']))
    core = weak_heat(q)
    # under the plates it is molten: a skin of slag, torn along lines
    slag = np.abs(sdf.fbm(p + sdf.fbm(p, .7, 2, 249)[:, None] * .7, .5, 3, 251))
    heat = np.maximum(heat, smooth(0, .6, core) * (np.clip(1.02 - slag / .3, 0, 1) * .85 + .15 * core) * (1 - stone * .6))
    col = mix(col, BASALT[0] * .4, np.maximum(core * .75, smooth(.15, .7, heat) * .7))
    heat = np.maximum(heat, inside * smooth(13.6, 11.2, o[:, 2]) * .8)
    cavity = np.clip(.78 + small * 1.4, .4, 1.25)
    col = col * (cavity * (.72 + .28 * ao))[:, None] * 1.22
    # worn scales shine a little, the gaps between them not; rock is dull but where weather has polished its edges; what is wet is wet
    rough = (1 - stone) * (.84 - .34 * YY['dome'] * (.7 + .6 * scale) * (1 - .4 * low) + .25 * wide) + stone * (.93 - .3 * smooth(.1, .5, sdf.fbm(p, .35, 3, 257)) - .16 * smooth(.3, .05, XX['e']))
    rough = np.clip(rough + .08 * fine + moss * .3 + lich * .15, .42, 1)
    wet = np.maximum.reduce([inside, lips * .85, nose, F['head'] * smooth(1.25, .75, socket) * .9])
    rough = rough + (.13 + .12 * smooth(-.1, .4, mid) - rough) * wet
    return col, nn, rough, heat


def part(P, p, n, uv, tu, tv, kind, seed, pid, ao, e):
    col, nn, rough, heat = np.zeros((len(p), 3)), n.copy(), np.full(len(p), .8), np.zeros(len(p))
    rnd = np.modf(np.sin(seed * 12.9898) * 43758.5453)[0] ** 2
    tall = np.array([q.get('tall', q['uv'][:, 1].max()) for q in P])[pid]
    for k in np.unique(kind):
        m = kind == k
        q, u, N = p[m], uv[m], n[m]
        off = (seed[m] * 7.31)[:, None]

        def height(q, u):
            s = q + off
            if k in (1, 7, 9):
                h = sdf.fbm(s, .9, 3, 301) * .18 - np.maximum(0, sdf.fbm(s, 1.5, 2, 309) - .2) * .32
                h -= smooth(.84, .97, sdf.fbm(s, .6, 3, 313, True)) * .16
                if k == 1:  # split along its length, with a joint across it here and there, none running all the way round
                    h += .12 * sdf.fbm(np.c_[u[:, 0] * 1.5 + off[:, 0], u[:, 1] * .16, u[:, 1] * 0], 1, 3, 315)
                    j = u[:, 1] * .42 + rnd[m] * 3 + sdf.fbm(s, .35, 2, 317) * .5
                    h -= .13 * (1 - smooth(.0, .05, np.abs(j % 1 - .5))) * smooth(-.05, .25, sdf.fbm(s + 40, .4, 2, 319))
                return h
            if k in (2, 3):
                t = u[:, 1]
                # grown in spurts, no two alike, and worn away toward the tip; fibres run along it
                ring = sdf.fbm(np.c_[t * 1.1 + off[:, 0], sdf.fbm(s, .6, 2, 321) * .8, t * 0], 1, 3, 323) * smooth(1.0, .25, t / tall[m])
                return .11 * ring + .05 * sdf.fbm(np.c_[u[:, 0] * 3.2 + off[:, 0], t * .35, t * 0], 1, 2, 325) + sdf.fbm(s, 1.6, 2, 329) * .05
            if k == 4:
                return .012 * sdf.fbm(np.c_[u[:, 0] * 14 + off[:, 0], u[:, 1], u[:, 1] * 0], 1, 2, 333)
            if k == 6:
                return .05 * sdf.fbm(s, 4, 2, 337) - .06 * np.exp(-(q[:, 0] / .12) ** 2)
            if k == 8:
                return .05 * np.abs(np.sin(u[:, 1] * 22 + 2 * sdf.fbm(s, 2, 2, 339))) + .03 * sdf.fbm(s, 5, 3, 340)
            return np.zeros(len(q))

        h0 = height(q, u)
        if k != 5:
            a = height(q + tu[m] * e, u + [e, 0]) - h0
            b = height(q + tv[m] * e, u + [0, e]) - h0
            g = N - tu[m] * (a / e)[:, None] - tv[m] * (b / e)[:, None]
            nn[m] = g / np.linalg.norm(g, axis=1)[:, None]
        up = nn[m][:, 1]
        s = q + off
        mid, fine, wide = sdf.fbm(s, .6, 3, 341), sdf.fbm(s, 1.9, 2, 345), sdf.fbm(q, .12, 2, 349)
        if k in (1, 7, 9):
            c = ramp(BASALT, .36 + .3 * (rnd[m] - .5) + .5 * mid + .3 * fine + .3 * wide + .3 * smooth(.2, .9, up))
            c = mix(c, SLATE, smooth(.0, .35, sdf.fbm(q, .09, 2, 219)) * .25)
            c = mix(c, RUST, smooth(.05, .42, sdf.fbm(s, .35, 3, 353)) * .65)
            c = mix(c, LICHEN, smooth(.2, .34, sdf.fbm(s, 1.2, 3, 357) + .14 * up) * smooth(-.2, .4, up) * .6)
            c = mix(c, MOSS, smooth(.05, .4, sdf.fbm(s, .5, 3, 361) + .25 * up) * smooth(0, .6, up) * .55)
            r = .94 - .3 * smooth(.05, .45, sdf.fbm(s, .4, 3, 363)) + .08 * fine
            if k == 1:
                foot = smooth(.42, .12, u[:, 1] / tall[m])
                c = mix(c, BASALT[0] * .5, foot * .5)
                heat[m] = smooth(.34, .04, u[:, 1] / tall[m]) * smooth(.05, .4, sdf.fbm(q, .16, 3, 241) + .1) * .62
        elif k in (2, 3):
            t = u[:, 1] / tall[m]
            if k == 2:
                c = ramp([rgb('3a322b'), rgb('776a57'), rgb('a99a7e')], .2 + .75 * smooth(.05, .6, t) + .5 * mid + .2 * fine)
                c = mix(c, rgb('2a2420'), smooth(.72, 1, t) * .75 + smooth(.16, .0, t) * .4)
            else:
                c = ramp([rgb('1d1a18'), rgb('3a332c'), rgb('6d6252')], .25 + .4 * t + .6 * mid + .2 * fine)
            r = .38 + .22 * mid + .12 * fine + .25 * smooth(.3, 0, t)
        elif k == 4:
            t = smooth(.25, .9, u[:, 1] / tall[m])
            c = ramp([rgb('5d452c'), rgb('a98f64'), rgb('d6c8a4')], t * .95 + .35 * mid + .1)
            r = .2 + .1 * fine
        elif k == 5:
            o = np.hypot(u[:, 0], u[:, 1]) / parts.EYE
            a = np.arctan2(u[:, 1], u[:, 0])
            fibre = sdf.fbm(np.c_[np.cos(a) * 9, np.sin(a) * 9, o * 2.5], 1, 3, 369)
            c = ramp([rgb('5a1e05'), rgb('c8650f'), rgb('f3c04a')], .75 - .55 * o + .7 * fibre)
            c = mix(c, rgb('120a06'), smooth(.78, .92, o))
            c = mix(c, rgb('3d2a20') * (1 + .4 * fibre)[:, None], smooth(.9, 1.0, o))
            slit = np.hypot(u[:, 0] / .075, u[:, 1] / .44)
            c = mix(c, rgb('050303'), smooth(1.15, .9, slit))
            r = np.full(len(q), .04)
            heat[m] = (1 - smooth(.7, .88, o)) * smooth(.9, 1.2, slit) * .42
        elif k == 8:
            c = mix(ramp(HIDE, .3 + .5 * mid + .3 * fine), rgb('2a1a14'), smooth(.55, .7, u[:, 1]))
            r = .6 - .3 * smooth(.6, .72, u[:, 1])
        else:
            c = ramp([rgb('3c1a17'), rgb('6e342c'), rgb('93564a')], .45 + .6 * mid + .3 * fine + .2 * smooth(13, 17, rig.unhead(q)[:, 2]))
            r = np.full(len(q), .14) + .08 * fine
        shade = .5 + .5 * ao[m] if k == 5 else np.clip(1 + h0 * 1.6, .45, 1.3) * (.72 + .28 * ao[m]) * 1.15
        col[m] = c * shade[:, None]
        rough[m] = r
    return col, nn, rough, heat


def paint(H, P, p, n, uv, tu, tv, kind, seed, pid, ao, e):
    col, nn, rough, heat = np.zeros((len(p), 3)), n.copy(), np.zeros(len(p)), np.zeros(len(p))
    m = kind == 0
    if m.any():
        col[m], nn[m], rough[m], heat[m] = body(H, p[m], n[m], ao[m], e)
    m = ~m
    if m.any():
        col[m], nn[m], rough[m], heat[m] = part(P, p[m], n[m], uv[m], tu[m], tv[m], kind[m], seed[m], pid[m], ao[m], e)
    return np.clip(col, 0, 1), nn, np.clip(rough, .04, 1), np.clip(heat, 0, 1)
