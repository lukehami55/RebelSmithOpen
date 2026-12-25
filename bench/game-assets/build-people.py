# Builds the dressed, rigged people from MakeHuman's open assets.
#   python -I build-people.py <makehuman repo>/makehuman/data <system assets dir> <packs dir> <out dir> [name ...]
# Writes one .json + .bin (geometry, a run of triangles per garment) + skin .png per person, and the wardrobe's shared pictures;
# pack-people.mjs adds shade, detail levels and writes public/assets/game/people-2.glb. Sources and licences: public/assets/game/SOURCES.md.
#
# A person is a face, hands and limbs of their own plus eight to thirteen garments, each fitted to that body. The game shows the ones
# worn, so one mesh a person gives many outfits. Cloth and hair are stored grey and dyed in play.
import glob, json, os, site, sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
sys.path.append(site.getusersitepackages())
import cv2
import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
from makehuman import BONES, HEAD, INDEX, PARENT, MakeHuman, normals, read_clo, read_obj, triangles
from wardrobe import ATLAS, CLOTH, COAT, EYE, PLAIN, SKIN, TONE, TOP, W, Wardrobe, bleed, encoded, pack_cells, smooth, uv_raster

DATA, SYS, PACK, OUT = sys.argv[1:5]
ONLY = sys.argv[5:]
os.makedirs(OUT, exist_ok=True)
mh = MakeHuman(DATA)
wardrobe = Wardrobe(mh, SYS, PACK)

# sex, race, age (MakeHuman's scale: .1875 ten years, .5 twenty-five, 1 ninety), muscle, weight, height; skin pictures by share; eyes; brows; beard 0..1; hair to choose from; clothes.
WHITE = {'caucasian': 1.}
PEOPLE = {
    'man1': dict(sex='male', race={'african': .9, 'caucasian': .1}, age=.55, muscle=.62, weight=.5, height=1.80, skin={'young_african_male': 1}, tone=1.55, eyes='brown', brow='eyebrow010', beard=.55, scalp=.9, hair=[],
                 wear=['tee', 'hoodie', 'shirt', 'puffer', 'jeans', 'shorts', 'runners', 'boots', 'beanie', 'cap']),
    'man2': dict(sex='male', race={'asian': 1.}, age=.56, muscle=.42, weight=.42, height=1.72, skin={'young_asian_male': 1}, eyes='brown', brow='eyebrow001', hair=['short02'],
                 wear=['tee', 'sweater', 'shirt', 'coat', 'trousers', 'shorts', 'sneakers', 'boots', 'glasses']),
    'man3': dict(sex='male', race=WHITE, age=.68, muscle=.5, weight=.86, height=1.79, skin={'middleage_caucasian_male': 1}, eyes='blue', brow='eyebrow009', beard=.35, grey=.35, hair=['short04'],
                 wear=['tee', 'longsleeve', 'shirt', 'jacket', 'vest', 'jeans', 'shorts', 'boots', 'runners', 'cap', 'beanie'], extra=[('head/head-fat-incr', .3), ('nose/nose-scale-horiz-incr', .35)]),
    'man4': dict(sex='male', race=WHITE, age=.53, muscle=.55, weight=.48, height=1.78, skin={'young_caucasian_male': 1}, eyes='bluegreen', brow='eyebrow002', beard=.25, hair=['short02'],
                 wear=['tee', 'hoodie', 'jacket', 'suit', 'jeans', 'shorts', 'runners', 'oxfords', 'cap'], extra=[('nose/nose-hump-incr', .25), ('chin/chin-width-incr', .3)]),
    'man5': dict(sex='male', race={'caucasian': .5, 'asian': .28, 'african': .22}, age=.62, muscle=.52, weight=.68, height=1.70, skin={'young_caucasian_male': .45, 'young_asian_male': .25, 'middleage_african_male': .3}, eyes='brown', brow='eyebrow010', beard=.45, hair=['short04'],
                 wear=['longsleeve', 'polo', 'hoodie', 'vest', 'puffer', 'jeans', 'trousers', 'boots', 'sneakers', 'cap', 'beanie'], extra=[('cheek/lr-cheek-bones-incr', .3)]),
    'man6': dict(sex='male', race=WHITE, age=.9, muscle=.38, weight=.6, height=1.74, skin={'old_caucasian_male': 1}, eyes='lightblue', brow='eyebrow009', beard=.12, thin=True, grey=.95, hair=['short04'],
                 wear=['shirt', 'sweater', 'polo', 'coat', 'trousers', 'shorts', 'sneakers', 'oxfords', 'cap', 'glasses'], extra=[('nose/nose-scale-vert-incr', .3), ('ears/lr-ear-scale-incr', .35)]),
    'woman1': dict(sex='female', race=WHITE, age=.5, muscle=.48, weight=.46, height=1.66, skin={'young_caucasian_female': 1}, eyes='bluegreen', brow='eyebrow006', hair=['ponytail01', 'long01'],
                   wear=['wtee', 'hoodie', 'wsweater', 'puffer', 'sundress', 'leggings', 'slimjeans', 'wshorts', 'runners', 'wboots', 'beanie']),
    'woman2': dict(sex='female', race={'african': .92, 'caucasian': .08}, age=.57, muscle=.48, weight=.74, height=1.64, skin={'young_african_female': 1}, tone=1.35, eyes='brown', brow='eyebrow006', hair=['ponytail01', 'afro01'],
                   wear=['wtee', 'wsweater', 'dress', 'puffer', 'slimjeans', 'leggings', 'skirt', 'sneakers', 'flats', 'beanie']),
    'woman3': dict(sex='female', race={'caucasian': .5, 'asian': .3, 'african': .2}, age=.55, muscle=.45, weight=.6, height=1.59, skin={'young_caucasian_female': .45, 'young_asian_female': .2, 'middleage_african_female': .35}, eyes='brown', brow='eyebrow007', hair=['long01', 'ponytail01'],
                   wear=['wtee', 'hoodie', 'blouse', 'coat', 'sundress', 'slimjeans', 'trousers', 'runners', 'flats', 'beanie'], extra=[('mouth/mouth-lowerlip-volume-incr', .3)]),
    'woman4': dict(sex='female', race=WHITE, age=.72, muscle=.42, weight=.72, height=1.62, skin={'middleage_caucasian_female': 1}, eyes='brownlight', brow='eyebrow006', grey=.3, hair=['toigo_curled_under_bob'],
                   wear=['wtee', 'wsweater', 'blouse', 'puffer', 'slimjeans', 'trousers', 'wboots', 'sneakers', 'beanie', 'glasses'], extra=[('chin/chin-width-decr', .3)]),
    'woman5': dict(sex='female', race={'asian': 1.}, age=.54, muscle=.42, weight=.4, height=1.60, skin={'young_asian_female': 1}, eyes='brown', brow='eyebrow007', hair=['toigo_blunt_bob'],
                   wear=['wtee', 'wsweater', 'dress', 'coat', 'slimjeans', 'skirt', 'sneakers', 'wboots', 'beanie', 'glasses']),
    'woman6': dict(sex='female', race={'caucasian': .8, 'african': .2}, age=.92, muscle=.35, weight=.62, height=1.58, skin={'old_caucasian_female': 1}, eyes='grey', brow='eyebrow006', grey=1., hair=['toigo_curled_under_bob'],
                   wear=['blouse', 'wsweater', 'wtee', 'coat', 'trousers', 'slimjeans', 'sneakers', 'wboots', 'glasses']),
    'boy1': dict(sex='male', race={'caucasian': .7, 'african': .3}, age=.2, muscle=.5, weight=.5, height=1.42, skin={'young_caucasian_male': .75, 'young_african_male': .25}, eyes='brown', brow='eyebrow007', child=True, hair=['short02'],
                 wear=['tee', 'hoodie', 'puffer', 'jeans', 'shorts', 'runners', 'beanie', 'cap']),
    'girl1': dict(sex='female', race={'caucasian': .8, 'asian': .2}, age=.17, muscle=.5, weight=.48, height=1.28, skin={'young_caucasian_female': 1}, eyes='brown', brow='eyebrow007', child=True, hair=['ponytail01'],
                  wear=['wtee', 'hoodie', 'puffer', 'slimjeans', 'leggings', 'runners', 'beanie']),
}

# The player keeps one outfit and one picture: the field kit in the game is fitted to this body by the millimetre.
PLAYER = dict(sex='male', race=WHITE, age=.5, muscle=.5, weight=.5, height=1.81, skin={'young_caucasian_male': 1}, eyes='blue', brow='eyebrow002', beard=.2, hair=['short02'], wear=['male_casualsuit05', 'shoes02'])
PLAYER_AT = {'male_casualsuit05': (0, 0, 1024, 1024), 'shoes02': (0, 1024, 512, 512), 'short02': (512, 1024, 512, 512)}

# Where each part of MakeHuman's skin picture goes in ours, 1024 x 768: head (turned a quarter, so its long side lies along), limbs, hands, eyes.
SKIN_W, SKIN_H = 1024, 768
BOXES = ((.632, .168, .999, .868), (0., 0., .77, .87), (.35, .79, .775, .999))
PLACES = ((0, 0, 1024, 536), (0, 536, 250, 232), (254, 536, 480, 232))
EYE_AT = (740, 540, 224, 224)


def skin_uv(uv, chart):
    out = np.zeros_like(uv)
    for k, (box, at) in enumerate(zip(BOXES, PLACES)):
        m = chart == k; q = np.clip((uv[m] - box[:2]) / (np.array(box[2:]) - box[:2]), .002, .998)
        if k == 0: q = np.column_stack([q[:, 1], 1 - q[:, 0]])
        out[m] = (np.array(at[:2]) + q * at[2:]) / [SKIN_W, SKIN_H]
    return out


def cloud(P, idx, n, uv=None):
    """Points spread evenly over a surface, with their normals and picture places."""
    rng = np.random.default_rng(3); a, b, c = P[idx[:, 0]], P[idx[:, 1]], P[idx[:, 2]]; cr = np.cross(b - a, c - a); area = np.linalg.norm(cr, axis=1)
    t = rng.choice(len(idx), n, p=area / area.sum()); r = np.sqrt(rng.random(n)); s = rng.random(n); B = np.stack([1 - r, r * (1 - s), r * s], -1)
    return (P[idx[t]] * B[..., None]).sum(1), cr[t] / np.maximum(area[t], 1e-12)[:, None], (uv[idx[t]] * B[..., None]).sum(1) if uv is not None else None


def open_edges(P, idx):
    """Edges used by one triangle only, as vertex pairs in that triangle's order (texture seams are not edges)."""
    _, inv = np.unique(np.round(P * 3000).astype(np.int64), axis=0, return_inverse=True); t = inv.reshape(-1)[idx]; ring = ((0, 1), (1, 2), (2, 0))
    e = np.sort(np.concatenate([t[:, r] for r in ring]), axis=1); real = np.concatenate([idx[:, r] for r in ring])
    _, i, c = np.unique(e, axis=0, return_inverse=True, return_counts=True)
    return real[c[i.reshape(-1)] == 1]


def cut(x, keep):
    """Cut a garment along the line where keep(P) is 0, splitting the triangles it crosses, so the new edge is clean."""
    f = keep(x['P']); new, rows = {}, []
    def at(a, b):
        k = (a, b) if a < b else (b, a)
        if k not in new: new[k] = len(x['P']) + len(new)
        return new[k]
    for t in x['idx']:
        a = [i for i in range(3) if f[t[i]] > 0]
        if len(a) == 3: rows.append(t)
        elif len(a) == 1: i, j, k = np.roll(t, -a[0]); rows.append((i, at(i, j), at(i, k)))
        elif len(a) == 2: k, i, j = np.roll(t, -next(q for q in range(3) if q not in a)); p, q = at(i, k), at(j, k); rows += [(i, j, q), (i, q, p)]
    k = np.array(list(new)); w = (f[k[:, 0]] / (f[k[:, 0]] - f[k[:, 1]]))[:, None]
    for n in ('P', 'W', 'uv'): x[n] = np.concatenate([x[n], x[n][k[:, 0]] * (1 - w) + x[n][k[:, 1]] * w])
    x['slot'] = np.concatenate([x['slot'], x['slot'][k[:, 0]]]); x['idx'] = np.array(rows)


def relax(v):
    """MakeHuman's hands are splayed flat. Bring the fingers together and bend each joint a little, the outer ones more, as in a hand at rest."""
    v = v.copy()
    def turn(axis, a): x, y, z = axis; K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
    unit = lambda a: a / np.linalg.norm(a)
    for s in 'LR':
        J = lambda n: mh.joint(v0, f'{n}.{s}'); v0 = v.copy(); mid = unit(J('finger3-3') - J('finger3-1')); palm = unit(np.cross(J('finger2-1') - J('finger5-1'), mid)) * (1 if s == 'L' else -1)
        if palm[1] > 0: palm = -palm           # out of the palm, which faces down
        for f, near, bend in ((1, .35, (.1, .15, .1)), (2, .8, (.14, .22, .16)), (3, 1, (.2, .28, .2)), (4, .85, (.25, .33, .22)), (5, .8, (.3, .36, .24))):
            d = unit(J(f'finger{f}-3') - J(f'finger{f}-1')); ax = np.cross(d, mid); a = np.arcsin(min(1, np.linalg.norm(ax))) * near; R = turn(unit(ax), a) if a > 1e-3 else np.eye(3); o = J(f'finger{f}-1'); T = lambda q, R=R, o=o: (q - o) @ R.T + o
            for k in (1, 2, 3):
                name = f'finger{f}-{k}.{s}'; d2 = unit(R @ d); h = T(J(f'finger{f}-{k}')); B = turn(unit(np.cross(d2, palm)), bend[k - 1]); R2 = B @ R
                old = T; T = (lambda q, B=B, h=h, old=old: (old(q) - h) @ B.T + h); R = R2
                i, w = np.array([r[0] for r in mh.src[name]], int), np.array([r[1] for r in mh.src[name]]); v[i] += (T(v0[i]) - v0[i]) * w[:, None]
    return v


def shade(P, N, idx, runs):
    """How open each vertex is to the sky and street, 0..1: rays through a grid of the body's own cells (armpits, under the chin, between the legs)."""
    cell = .02; body = [r for r in runs if r['kind'] in ('skin', 'top', 'bottom', 'dress', 'hair')]; lo = P.min(0) - .1; grid = np.zeros(np.ceil((P.max(0) + .1 - lo) / cell).astype(int), bool)
    for r in body: q = cloud(P, idx[r['first']:r['first'] + r['count']], 20000)[0]; grid[tuple(((q - lo) / cell).astype(int).T)] = True
    g = np.arange(48) + .5; a = np.pi * (1 + 5 ** .5) * g; z = 1 - 2 * g / 48; D = np.column_stack([np.sqrt(1 - z * z) * np.cos(a), z, np.sqrt(1 - z * z) * np.sin(a)]); open_, total = np.zeros(len(P)), np.zeros(len(P)); top = np.array(grid.shape) - 1
    for d in D:
        c = N @ d; w = np.maximum(c, 0); blocked = np.zeros(len(P), bool)
        for t in np.arange(.05, .33, .02): blocked |= grid[tuple(np.clip((P + N * .03 + d * t - lo) / cell, 0, top).astype(int).T)]
        open_ += w * ~blocked; total += w
    return .35 + .65 * open_ / np.maximum(total, 1e-6)


def rim(x, dm):
    """Turn each open edge in toward the body: gives cloth an edge, and closes the gap seen at an armhole or neck."""
    P, idx = x['P'], x['idx']; edges = open_edges(P, idx)
    if not len(edges): return
    N = normals(P, idx); vs = np.unique(edges); new = {a: len(P) + n for n, a in enumerate(vs)}
    for k in ('W', 'uv', 'slot', 'cover'):
        if k in x: x[k] = np.concatenate([x[k], x[k][vs]])
    x['P'] = np.concatenate([P, P[vs] - N[vs] * dm(.02 if x['g'].quilt else .009)])
    x['idx'] = np.concatenate([idx, [t for a, b in edges for t in ((b, a, new[a]), (b, new[a], new[b]))]])


def puff(x, joints, dm):
    """Split each triangle in four, then swell the cloth and lengthen it over the hips."""
    P, idx = x['P'], x['idx']; key, mids = {}, []
    def mid(a, b):
        k = (a, b) if a < b else (b, a)
        if k not in key: key[k] = len(P) + len(mids); mids.append(k)
        return key[k]
    out = []
    for a, b, c in idx: ab, bc, ca = mid(a, b), mid(b, c), mid(c, a); out += [(a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca)]
    m = np.array(mids)
    for k in ('P', 'W', 'uv'): x[k] = np.concatenate([x[k], x[k][m].mean(1)])
    x['slot'] = np.concatenate([x['slot'], x['slot'][m[:, 0]]]); x['idx'] = np.array(out); P = x['P']
    ax = joints['handL'] - joints['upperarmL']; ax = ax / np.linalg.norm(ax); along = (np.column_stack([np.abs(P[:, 0]), P[:, 1:]]) - joints['upperarmL']) @ ax; body = along < dm(.05)
    hem = P[:, 1].min(); s = np.where(along > .25, along / .62, P[:, 1] / .66); u = np.abs(s - np.floor(s) - .5) * 2
    P = P + normals(P, x['idx']) * (dm(.008) * (1 - u ** 4) * np.where(body, 1, .7))[:, None]
    P[:, 1] -= dm(.035) * smooth(hem + dm(.22), hem, P[:, 1]) * body; x['P'] = P


def hang(x, joints, dm, most=.075):
    """MakeHuman's tops cling like a swimsuit. Cloth hangs: from the widest point above it falls nearly straight, all the way round."""
    P = x['P']; o = joints['chest'][2]; trunk = 1 - np.clip(x['W'][:, [INDEX[b + s] for b in ('upperarm', 'forearm', 'hand', 'fingers') for s in 'LR']].sum(1) * 2.5, 0, 1); lo, hi = P[:, 1].min(), joints['upperarmL'][1]
    na, ny = 48, 40; a = np.arctan2(P[:, 0], P[:, 2] - o); r = np.hypot(P[:, 0], P[:, 2] - o); y = (P[:, 1] - lo) / (hi - lo) * (ny - 1); on = (trunk > .9) & (y < ny - 1)
    # how far out the cloth is, by direction and height; gaps filled from the nearest point of it
    ga, gy = np.meshgrid((np.arange(na) + .5) / na * 2 * np.pi - np.pi, np.arange(ny), indexing='ij'); flat = lambda a, y: np.column_stack([np.cos(a) * 8, np.sin(a) * 8, y])
    d, i = cKDTree(flat(a[on], y[on])).query(flat(ga.ravel(), gy.ravel()), 6); w = 1 / (d + .3) ** 2; R = ((r[on][i] * w).sum(1) / w.sum(1)).reshape(na, ny)
    soft = lambda F: (np.roll(F, 1, 0) + 2 * F + np.roll(F, -1, 0)) / 4
    F = R.copy(); fall = (hi - lo) / (ny - 1) * .16
    for k in range(ny - 2, -1, -1): F[:, k] = np.maximum(F[:, k], F[:, k + 1] - fall)
    more = np.clip(F - R, 0, dm(most))
    for _ in range(4): more = soft(more); more[:, 1:-1] = (more[:, :-2] + 2 * more[:, 1:-1] + more[:, 2:]) / 4
    u = (a + np.pi) / (2 * np.pi) * na - .5; i0 = np.floor(u).astype(int); fu = u - i0; j0 = np.clip(np.floor(y).astype(int), 0, ny - 2); fy = np.clip(y - j0, 0, 1)
    at = lambda i, j: more[i % na, j]; out = (at(i0, j0) * (1 - fu) + at(i0 + 1, j0) * fu) * (1 - fy) + (at(i0, j0 + 1) * (1 - fu) + at(i0 + 1, j0 + 1) * fu) * fy; out *= trunk * smooth(ny - 1, ny - 5, y)
    P[:, 0] += np.sin(a) * out; P[:, 2] += np.cos(a) * out


def build(name, spec, at, solo=False):
    v = mh.body(spec['sex'], spec['race'], spec['age'], spec['muscle'], spec['weight'], spec.get('extra', ()) if spec.get('child') or solo else [*spec.get('extra', ()), ('eyes/lr-eye-height2-decr', .4), ('eyes/lr-eye-height1-decr', .2), ('eyes/lr-eye-height3-decr', .2)])
    v = relax(v); body = [f for f, g in zip(mh.faces, mh.groups) if g == 'body']; ids = np.unique([c[0] for f in body for c in f])
    crown, sole = v[ids, 1].max(), v[ids, 1].min(); joints = {b: mh.joint(v, HEAD[b]) for b in BONES}; worn = {}
    for n in [*spec['wear'], *spec['hair']]:
        p = wardrobe.piece(n); g = W[n]; pos, w, _, _ = mh.fitted(v, p['clo']); c = p['corners'][:, 0]; slot = np.full(len(c), g.slot)
        if n == 'jacket': slot[p['inner']] = TOP
        if n == 'suit': slot[p['inner']] = PLAIN
        worn[n] = dict(P=pos[c].copy(), W=w[c], uv=p['uv'].copy(), idx=p['idx'], slot=slot, g=g, hid=p['clo']['delete'], box=p['box'])
    scale = spec['height'] / (crown - sole + .25)          # decimetres to metres, a shoe's sole included
    if solo: every = np.concatenate([x['P'] for x in worn.values()] + [v[ids]]); scale = spec['height'] / (every[:, 1].max() - every[:, 1].min())
    dm = lambda metres: metres / scale
    kinds = lambda *k: [n for n, x in worn.items() if x['g'].kind in k]
    for n, x in worn.items():
        g = x['g']
        if g.lift: x['P'] += normals(x['P'], x['idx']) * dm(g.lift)
        if g.hang: hang(x, joints, dm)
        if g.quilt: puff(x, joints, dm)
        if g.hivis:              # no sleeves, an open neck
            cut(x, lambda P: joints['upperarmL'][0] * .9 - np.abs(P[:, 0])); cut(x, lambda P: np.maximum(np.abs(P[:, 0]) - dm(.075), joints['neck'][1] - dm(.05) - P[:, 1] - (P[:, 2] > joints['neck'][2]) * (dm(.16) - np.abs(P[:, 0]) * 2.2)))
    # Shoes stand on the ground whatever their soles are: only the part below the ankle is stretched.
    ankle = joints['footL'][1]; shoes = kinds('shoes'); ground = every[:, 1].min() if solo else np.median([worn[n]['P'][:, 1].min() for n in shoes])
    if not solo:
        for n in shoes: y = worn[n]['P'][:, 1]; lo = y.min(); y += (ground - lo) * np.clip((ankle - y) / (ankle - lo), 0, 1)
    # Layers. What lies well under another garment is marked, so the game (or this file, if it is always covered) can leave it out; what
    # comes out past a hem or collar is pushed in just enough to sit under it.
    bodyN = normals(v, np.array([(f[0][0], f[k][0], f[k + 1][0]) for f in body for k in range(1, len(f) - 1)]))
    skintree = cKDTree(v[ids]); shell = {}
    def surface(n):
        if n not in shell:
            x = worn[n]; pt, nr, _ = cloud(x['P'], x['idx'], 40000); _, i = skintree.query(pt); out = (bodyN[ids[i]] * nr).sum(1) > -.1; pt, nr = pt[out], nr[out]
            q = x['P'][open_edges(x['P'], x['idx'])]; shell[n] = cKDTree(pt), pt, nr, cKDTree(np.concatenate([q[:, 0], q[:, 1], q.mean(1)]))
        return shell[n]
    def against(P, n, reach=.05):
        """How far each point sticks out of a garment, the garment's outward normal there, whether it is over the cloth at all, and the distance to its edge."""
        tree, pt, nr, edge = surface(n); d, i = tree.query(P, 5); o = P[:, None] - pt[i]; s = (o * nr[i]).sum(-1); side = np.sqrt(np.maximum(d ** 2 - s ** 2, 0)); k = side.argmin(1); r = np.arange(len(P))
        return s[r, k], nr[i][r, k], (side[r, k] < dm(.012 if reach < .06 else .015)) & (np.abs(s[r, k]) < dm(reach)), edge.query(P)[0]
    def tuck(P, over, gap, most=.03, band=9):
        P = P.copy(); near = cKDTree(P).query(P, min(12, len(P)))
        for n in over:
            s, nr, on, e = against(P, n); push = -nr * (np.clip(s + dm(gap), 0, dm(most)) * on * smooth(dm(.002), dm(.014), e) * (e < dm(band)))[:, None]
            w = np.exp(-(near[0] / dm(.012)) ** 2); P += 1.15 * (push[near[1]] * w[..., None]).sum(1) / w.sum(1)[:, None]
        return P
    def under(P, over, deep=.03, out_by=.03):
        """Covered by every one of these garments, away from their edges."""
        out = np.full(len(P), bool(over))
        for n in over: s, _, on, e = against(P, n, max(.05, out_by)); out &= on & (e > dm(deep)) & (s < dm(out_by))
        return out
    # cover: which worn thing hides a vertex. 1 a coat, 2 a knit hat, 4 a cap.
    coats = kinds('coat'); tops = kinds('top')
    if not solo:
        for n in tops:
            x = worn[n]; x['cover'] = under(x['P'], coats) * 1; x['P'] = tuck(x['P'], kinds('vest'), .006)
            if n != 'hoodie': x['P'] = tuck(x['P'], coats, .006, band=.035)
        for n in kinds('bottom'):
            x = worn[n]; gone = under(x['P'], tops); x['idx'] = x['idx'][~gone[x['idx']].all(1)]; x['cover'] = under(x['P'], coats) * 1; x['P'] = tuck(x['P'], [*tops, *coats], .008)
        for n in kinds('hair'):      # short hair goes away whole under a hat: the cropped sides are painted on the skin
            x = worn[n]; short = n.startswith(('short', 'afro')); x['cover'] = np.full(len(x['P']), 6) if short else sum(under(x['P'], [h], .003, .09) * b for h, b in (('beanie', 2), ('cap', 4)) if h in worn) + np.zeros(len(x['P']), int)
        for n in shoes:
            if worn[n]['P'][:, 1].max() > ankle: worn[n]['P'] = tuck(worn[n]['P'], [m for m in kinds('bottom', 'suit') if 'leg' in (W[m].hides or '')], .006)
    headish = (v[:, 1] > joints['neck'][1] + dm(.05)) & (np.abs(v[:, 0]) < dm(.14)); handish = mh.W[:, [INDEX[b + s] for b in ('hand', 'fingers') for s in 'LR']].sum(1) > .4
    skinP = v.copy(); m = np.zeros(len(v), bool); m[ids] = True; m &= ~headish & ~handish
    skinP[m] = tuck(v[m], [n for n in worn if W[n].kind not in ('hair', 'hat', 'glasses')], .009); hidden = np.zeros(len(v), bool); hidden[ids] = under(skinP[ids], kinds('top', 'dress', 'suit'), .045)
    # Which skin is ever seen: always (0), with short sleeves (1), with bare legs (2). Every garment's file lists the body it hides.
    limb = np.where(mh.W[:, [INDEX[b + s] for b in ('upperarm', 'forearm') for s in 'LR']].sum(1) > .55, 1, np.where(mh.W[:, [INDEX[b + s] for b in ('thigh', 'shin', 'foot', 'toe') for s in 'LR']].sum(1) > .5, 2, 0))
    bare = lambda part, *k: [n for n in kinds(*k) if part not in (W[n].hides or '')]
    covered = lambda q, names: bool(names) and all(all(i in worn[n]['hid'] for i in q) for n in names)
    sleeves, legs, trunk = bare('arm', 'top', 'dress'), bare('leg', 'bottom', 'dress'), kinds('top', 'coat', 'suit', 'dress'); zones = [[], [], []]
    for f in body:
        q = [c[0] for c in f]; z = np.bincount(limb[q], minlength=3).argmax(); y = v[q, 1].mean(); free = headish[q].any() or handish[q].any()
        if z == 0 and not free and (y < joints['chest'][1] or covered(q, trunk) or hidden[q].all()): continue
        if z == 1 and (not sleeves or hidden[q].all()) and not free: continue
        if z == 2 and (not legs or y > joints['thighL'][1] - dm(.02) or y < ankle - dm(.01) and covered(q, [n for n in shoes if worn[n]['hid']])): continue
        zones[0 if free else z].append(f)
    corners, idx = triangles(sum(zones, [])); uv = mh.vt[corners[:, 1]].copy(); uv[:, 1] = 1 - uv[:, 1]
    chart = np.where((uv[:, 0] > .63) & (uv[:, 1] > .165) & (uv[:, 1] < .875), 0, np.where((uv[:, 1] > .785) & (uv[:, 0] > .35) & (uv[:, 0] < .78), 2, 1))
    e = np.concatenate([idx[:, :2], idx[:, 1:]]); _, comp = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(uv),) * 2), directed=False)
    for c in range(comp.max() + 1): m = comp == c; chart[m] = np.bincount(chart[m], minlength=3).argmax()
    suv = skin_uv(uv, chart); P = skinP[corners[:, 0]]; Wt = mh.W[corners[:, 0]]; zone = np.repeat([0, 1, 2], [sum(len(f) - 2 for f in z) for z in zones])
    clo = read_clo(f'{SYS}/eyes/low-poly/low-poly.mhclo'); _, ovt, of, _ = read_obj(f'{SYS}/eyes/low-poly/{clo["obj"]}'); pos, ew, _, _ = mh.fitted(v, clo); c, eidx = triangles(of)
    E = pos[c[:, 0]]; euv = ovt[c[:, 1]].copy(); euv[:, 1] = 1 - euv[:, 1]; eyes = [E[E[:, 0] > 0].mean(0), E[E[:, 0] < 0].mean(0)]
    face_picture(spec, v, P, suv, idx, worn, joints, dm, E, eidx).save(f'{OUT}/{name}.png')
    parts = [(n, P, Wt, suv, idx[zone == k], SKIN, np.full(len(P), TONE)) for k, n in enumerate(('skin', 'arm', 'leg'))]
    parts.append(('skin', E, ew[c[:, 0]], (np.array(EYE_AT[:2]) + euv * EYE_AT[2:]) / [SKIN_W, SKIN_H], eidx, EYE, np.full(len(E), PLAIN)))
    for n, x in worn.items():
        cx, cy, cw, ch = at[n]; b = x['box']; x['uv'] = (np.array([cx, cy]) + np.clip((x['uv'] - b[:2]) / (b[2:] - b[:2]), .003, .997) * [cw, ch]) / ATLAS
        if x['g'].kind in ('top', 'coat', 'dress', 'vest', 'bottom'): rim(x, dm)
        parts.append((n, x['P'], x['W'], x['uv'], x['idx'], x['g'].part or CLOTH, x['slot'], x.get('cover')))
    if solo:                   # skin beside the clothes on the one picture
        for u in (parts[0][3], parts[3][3]): u[:] = (np.array([1024, 0]) + u * [SKIN_W, SKIN_H]) / ATLAS
    # one file a person, a run of triangles a garment
    off = np.array([0, ground, joints['hips'][2]]); runs, cat, base, tris = [], [[] for _ in range(6)], 0, 0
    for n, P, w, u, idx, part, slot, *cover in parts:
        if not len(idx): continue
        use, inv = np.unique(idx, return_inverse=True); w = w[use]; top4 = np.argsort(-w, axis=1)[:, :4]; jw = np.take_along_axis(w, top4, 1); jw /= jw.sum(1, keepdims=True)
        for a, b in zip(cat, ((P[use] - off) * scale, u[use], top4, jw, np.column_stack([np.full(len(use), part), slot[use], cover[0][use] if cover and cover[0] is not None else np.zeros(len(use))]), inv.reshape(-1, 3) + base)): a.append(b)
        g = W.get(n); runs.append(dict(name=n, kind=g.kind if g else 'skin', first=tris, count=len(idx), vertex=base, vertices=len(use), part=part, tris=list(g.tris) if g and g.tris else None, hides=g.hides or '' if g else ''))
        base += len(use); tris += len(idx)
    P, u, J, w, T, idx = [np.concatenate(a) for a in cat]; N = normals(P, idx, np.repeat(np.arange(len(runs)), [r['vertices'] for r in runs]))
    T = np.column_stack([T, shade(P, N, idx, runs)]); ball = T[:, 0] == EYE; T[ball, 3] = 1 - .55 * smooth(-.001, .009, P[ball, 1] - (eyes[0][1] - ground) * scale)          # the lid's shade on the eye
    with open(f'{OUT}/{name}.bin', 'wb') as f:
        for a, t in ((P, '<f4'), (N, '<f4'), (u, '<f4'), (J, '<u4'), (w, '<f4'), (T, '<f4'), (idx, '<u4')): f.write(np.ascontiguousarray(a.astype(t)).tobytes())
    metres = lambda q: ((q - off) * scale).tolist()
    json.dump(dict(name=name, vertices=len(P), triangles=len(idx), runs=runs, solo=solo, bones=[dict(name=b, parent=PARENT[b], at=metres(joints[b])) for b in BONES], eyes=[metres(q) for q in eyes], crown=float((crown - ground) * scale),
                   **{k: spec.get(k) for k in ('sex', 'age', 'child', 'weight', 'grey', 'race', 'thin')}), open(f'{OUT}/{name}.json', 'w'))
    print(name, len(P), len(idx), ' '.join(f'{r["name"]}:{r["count"]}' for r in runs), flush=True)


def face_picture(spec, v, P, uv, idx, worn, joints, dm, E, eidx):
    """The skin picture: shares of MakeHuman's skins, with brows, lash line, stubble and the shade under the hair painted in."""
    src = sum(np.asarray(Image.open(glob.glob(f'{SYS}/skins/{k}/*_diffuse*.png')[0]).convert('RGB').resize((2048, 2048), Image.LANCZOS)).astype(np.float32) * w for k, w in spec['skin'].items())
    img = np.zeros((SKIN_H, SKIN_W, 3), np.float32)
    for k, (box, at) in enumerate(zip(BOXES, PLACES)):
        a = src[int(box[1] * 2048):int(box[3] * 2048), int(box[0] * 2048):int(box[2] * 2048)]
        img[at[1]:at[1] + at[3], at[0]:at[0] + at[2]] = cv2.resize(np.rot90(a, 1).copy() if k == 0 else a, (at[2], at[3]), interpolation=cv2.INTER_AREA)
    x, y, w, h = PLACES[1]; limb = img[y:y + h, x:x + w]; limb[:] = limb * .35 + cv2.GaussianBlur(limb, (0, 0), 24) * .65          # knees and elbows are painted far too red
    if spec.get('tone'): img = 255 * (img / 255) ** (1 / spec['tone'])          # MakeHuman's darkest skins are far darker than most Black Americans'
    T, B = uv_raster(uv, idx, SKIN_W, SKIN_H); used = T >= 0; X = (P[idx[np.maximum(T, 0)]] * B[..., None]).sum(2)
    img[~used] = np.median(img[used], 0)          # the pages' margins carry MakeHuman's name
    head = used & (np.arange(SKIN_H)[:, None] < PLACES[0][3]); Q = X[head]; a = img[head]
    grey = spec.get('grey', 0); dark = max(spec['race'].get('african', 0), spec['race'].get('asian', 0)) > .5
    hair = np.array([24, 20, 18] if dark else [58, 42, 32], np.float32) * (1 - grey) + np.array([150, 146, 140], np.float32) * grey
    # brows: MakeHuman's brow sheets give the place and arch; the hairs are painted here, because the sheets come apart in pieces close up
    d = f'{SYS}/eyebrows/{spec["brow"]}'; clo = read_clo(f'{d}/{spec["brow"]}.mhclo'); _, bvt, bf, _ = read_obj(f'{d}/{clo["obj"]}'); pos, _, _, _ = mh.fitted(v, clo); c, bi = triangles(bf)
    bt = np.asarray(Image.open(f'{d}/{spec["brow"]}.png').convert('RGBA')); wide = np.array(bt.shape[1::-1]); pt, _, bu = cloud(pos[c[:, 0]], bi, 90000, bvt[c[:, 1]]); px = np.clip((np.column_stack([bu[:, 0], 1 - bu[:, 1]]) * wide).astype(int), 0, wide - 1)
    al = bt[px[:, 1], px[:, 0], 3] / 255; m = al > .35; bx, by = np.abs(pt[m, 0]), pt[m, 1]; x0, x1 = np.percentile(bx, [1, 99]); arch = np.poly1d(np.polyfit(bx, by, 3))
    x = np.abs(Q[:, 0]); t = (x - x0) / (x1 - x0); thick = dm(.0046 if spec['sex'] == 'male' else .0032) * (1 - .62 * np.clip((t - .55) / .45, 0, 1)) * (.8 + .2 * np.clip(t / .2, 0, 1))
    hairs = cv2.GaussianBlur(np.random.default_rng(7).normal(0, 1, img.shape[:2]).astype(np.float32), (0, 0), .8)[head] * 1.6
    cover = smooth(1.25, .45, np.abs(Q[:, 1] - arch(np.clip(x, x0, x1))) / thick) * smooth(-.06, .08, t) * smooth(1.05, .92, t) * (Q[:, 2] > joints['head'][2])
    a = a + (hair * .9 - a) * np.clip(cover * (.74 + .2 * hairs), 0, .9 * (1 - .3 * grey))[:, None]
    # lash line: skin that touches the ball of the eye, darker above
    pt, _, _ = cloud(E, eidx, 12000); dd, _ = cKDTree(pt).query(Q); eye = E[:, 1].mean(); upper = smooth(-dm(.003), dm(.003), Q[:, 1] - eye)
    a = a * (1 - ((1 - smooth(dm(.0012), dm(.0042), dd)) * (.42 + .4 * upper))[:, None] * [.8, .85, .85])
    if spec.get('beard'):       # stubble or a short beard, by place on the jaw; the mouth is about 68 mm under the eyes
        noise = np.random.default_rng(11).normal(0, 1, img.shape[:2]).astype(np.float32); noise = (.5 * noise + 1.6 * cv2.GaussianBlur(noise, (0, 0), .9))[head]
        my = eye - dm(.068); x, y, z = np.abs(Q[:, 0]), Q[:, 1], Q[:, 2]; jaw = smooth(my + dm(.026), my + dm(.004), y - np.maximum(0, x - dm(.03)) * .55)
        jaw = np.maximum(jaw, smooth(dm(.034), dm(.026), x) * smooth(my + dm(.021), my + dm(.014), y)) * smooth(my - dm(.095), my - dm(.055), y) * smooth(joints['head'][2], joints['head'][2] + dm(.03), z)
        jaw *= 1 - smooth(dm(.031), dm(.024), x) * smooth(dm(.0105), dm(.007), np.abs(y - my)); a = a + (hair * 1.05 - a) * np.clip(jaw * spec['beard'] * (1 + .35 * noise), 0, .9)[:, None]
    if spec.get('scalp'):       # close-cropped: hair painted on the skull
        dome = smooth(eye + dm(.045), eye + dm(.066), Q[:, 1] + np.clip(joints['head'][2] + dm(.05) - Q[:, 2], 0, dm(.1)) * .62); a = a + (hair * .75 - a) * (dome * spec['scalp'])[:, None]
    if spec['hair']:            # where every one of this person's hairstyles covers the head, the skin takes the hair's colour, so there is no wig line
        far = np.max([cKDTree(cloud(worn[n]['P'], worn[n]['idx'], 60000)[0]).query(Q)[0] for n in spec['hair']], 0)
        a = a + (a * .5 + hair * .2 - a) * ((1 - smooth(-dm(.001), dm(.016), far)) * (.3 if spec.get('thin') else .5))[:, None]
    img[head] = a; img = bleed(img, used)
    e = np.asarray(Image.open(f'{SYS}/eyes/materials/{spec["eyes"]}_eye.png').convert('RGB').resize(EYE_AT[2:], Image.LANCZOS)).astype(np.float32)
    white = (e.max(-1) - e.min(-1) < 60)[..., None]; x, y, w, h = EYE_AT; img[y:y + h, x:x + w] = np.where(white, e * [.93, .92, .91], np.clip((e * .34 + e.mean(-1, keepdims=True) * .66) * .62 + 3, 0, 255))
    return Image.fromarray(np.clip(img, 0, 255).astype('uint8'))


if __name__ == '__main__':
    names = [n for n in W if any(n in s['wear'] + s['hair'] for s in PEOPLE.values())]; at = pack_cells(names)
    if not ONLY or 'wardrobe' in ONLY:
        img = np.zeros((ATLAS, ATLAS, 4), np.float32); img[..., 3] = 1; bump = np.zeros((ATLAS, ATLAS, 3), np.float32); bump[..., 2] = 1
        for n in names: x, y, w, h = at[n]; s = np.s_[y:y + h, x:x + w]; img[s][..., :3], img[s][..., 3], bump[s] = wardrobe.picture(n)
        img[..., :3] = encoded(img[..., :3])
        Image.fromarray(np.clip(img * 255 + .5, 0, 255).astype('uint8')).save(f'{OUT}/wardrobe.png'); Image.fromarray(np.clip(bump * 127.5 + 128, 0, 255).astype('uint8')).save(f'{OUT}/wardrobe-normal.png')
    if not ONLY or 'player' in ONLY:
        build('player', PLAYER, PLAYER_AT, True); img = np.zeros((ATLAS, ATLAS, 4), np.float32); img[..., 3] = 1
        for n, (x, y, w, h) in PLAYER_AT.items():
            W[n]['cell'] = (w, h); c, al, _ = wardrobe.picture(n); s = np.s_[y:y + h, x:x + w]; img[s][..., :3] = c * ([.16, .115, .08] if n == 'short02' else 1); img[s][..., 3] = al
        img[..., :3] = encoded(np.clip(img[..., :3], 0, 1)); img = Image.fromarray(np.clip(img * 255 + .5, 0, 255).astype('uint8')); img.paste(Image.open(f'{OUT}/player.png').convert('RGBA'), (1024, 0)); img.save(f'{OUT}/player.png')
    for name, spec in PEOPLE.items():
        if not ONLY or name in ONLY: build(name, spec, at)
    for f in glob.glob(f'{OUT}/*.png'): Image.open(f).save(f[:-4] + '.webp', quality=90 if 'normal' in f else 84, method=6, exact=True)
