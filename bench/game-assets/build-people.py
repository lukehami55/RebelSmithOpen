# Build the dressed, rigged people from MakeHuman's CC0 assets.
#   python -I build-people.py <makehuman-repo-data> <system-assets-dir> <out-dir>
# Writes one .json + .bin (geometry) + .webp (atlas) per person; pack-people.mjs adds
# LODs and writes public/assets/game/people.glb.
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter

def uniform_filter(c, size):
    r = size // 2
    for axis in (0, 1):
        pad = np.cumsum(np.insert(np.pad(c, [(r, r) if a == axis else (0, 0) for a in (0, 1)], 'edge').astype(float), 0, 0, axis), axis)
        n = c.shape[axis]
        c = (np.take(pad, np.arange(n) + size, axis) - np.take(pad, np.arange(n), axis)) / size
    return c

REPO, PACK, OUT = sys.argv[1:4]
os.makedirs(OUT, exist_ok=True)

# ---- source readers -------------------------------------------------------
def read_obj(path):
    v, vt, faces, groups, g = [], [], [], [], 'body'
    with open(path, encoding='utf8', errors='replace') as f:
        for line in f:
            p = line.split()
            if not p: continue
            if p[0] == 'v': v.append([float(a) for a in p[1:4]])
            elif p[0] == 'vt': vt.append([float(a) for a in p[1:3]])
            elif p[0] == 'g': g = p[1] if len(p) > 1 else ''
            elif p[0] == 'f':
                faces.append([(int(a.split('/')[0]) - 1, int(a.split('/')[1]) - 1 if '/' in a and a.split('/')[1] else 0) for a in p[1:]])
                groups.append(g)
    return np.array(v), np.array(vt), faces, groups

def read_target(path):
    idx, off = [], []
    with open(path) as f:
        for line in f:
            p = line.split()
            if len(p) == 4 and p[0].isdigit():
                idx.append(int(p[0])); off.append([float(a) for a in p[1:]])
    return np.array(idx, int), np.array(off)

def read_clo(path):
    out = {'verts': [], 'delete': set(), 'scale': {}, 'obj': None}
    mode = None
    with open(path, encoding='utf8', errors='replace') as f:
        for line in f:
            p = line.split()
            if not p or p[0].startswith('#'):
                continue
            if p[0] == 'obj_file': out['obj'] = p[1]
            elif p[0] in ('x_scale', 'y_scale', 'z_scale'):
                out['scale'][p[0][0]] = (int(p[1]), int(p[2]), float(p[3]))
            elif p[0] == 'verts': mode = 'verts'
            elif p[0] == 'delete_verts': mode = 'delete'
            elif mode and (p[0].lstrip('-').replace('.', '').isdigit()):
                if mode == 'verts':
                    if len(p) == 1: out['verts'].append((int(p[0]),) * 3 + (1., 0., 0., 0., 0., 0.))
                    else:
                        n = [float(a) for a in p]
                        n += [0.] * (9 - len(n))
                        out['verts'].append((int(n[0]), int(n[1]), int(n[2]), *n[3:9]))
                else:
                    k = 0
                    while k < len(p):
                        if k + 2 < len(p) and p[k + 1] == '-':
                            out['delete'].update(range(int(p[k]), int(p[k + 2]) + 1)); k += 3
                        else:
                            out['delete'].add(int(p[k])); k += 1

    return out

base_v, base_vt, base_f, base_g = read_obj(f'{REPO}/base.obj')
skel = json.load(open(f'{REPO}/default.mhskel'))
weights_src = json.load(open(f'{REPO}/default_weights.mhw'))['weights']

# ---- game skeleton ---------------------------------------------------------
BONES = ['hips', 'spine', 'chest', 'neck', 'head']
PARENT = {'hips': None, 'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck'}
HEAD = {'hips': 'root', 'spine': 'spine04', 'chest': 'spine02', 'neck': 'neck01', 'head': 'head'}
for s in 'LR':
    for name, parent, src in [('clavicle', 'chest', 'clavicle'), ('upperarm', 'clavicle', 'upperarm01'), ('forearm', 'upperarm', 'lowerarm01'),
                              ('hand', 'forearm', 'wrist'), ('fingers', 'hand', 'finger3-1'), ('thigh', 'hips', 'upperleg01'),
                              ('shin', 'thigh', 'lowerleg01'), ('foot', 'shin', 'foot'), ('toe', 'foot', 'toe2-1')]:
        BONES.append(name + s)
        PARENT[name + s] = parent if parent in ('chest', 'hips') else parent + s
        HEAD[name + s] = f'{src}.{s}'
INDEX = {b: i for i, b in enumerate(BONES)}

def game_bone(name):
    side = name[-1] if name[-2:] in ('.L', '.R') else ''
    n = name[:-2] if side else name
    if n in ('root', 'pelvis', 'spine05'): return 'hips'
    if n in ('spine04', 'spine03'): return 'spine'
    if n in ('spine02', 'spine01', 'breast'): return 'chest'
    if n.startswith('neck'): return 'neck'
    if n in ('clavicle', 'shoulder01'): return 'clavicle' + side
    if n.startswith('upperarm'): return 'upperarm' + side
    if n.startswith('lowerarm'): return 'forearm' + side
    if n.startswith('finger') and not n.startswith('finger1'): return 'fingers' + side
    if n.startswith(('wrist', 'metacarpal', 'finger1')): return 'hand' + side
    if n.startswith('upperleg'): return 'thigh' + side
    if n.startswith('lowerleg'): return 'shin' + side
    if n == 'foot': return 'foot' + side
    if n.startswith('toe'): return 'toe' + side
    return 'head'

W = np.zeros((len(base_v), len(BONES)))
for name, rows in weights_src.items():
    b = INDEX[game_bone(name)]
    for i, w in rows: W[int(i), b] += w
missing = W.sum(1) < 1e-6
W[missing, INDEX['hips']] = 1
W /= W.sum(1, keepdims=True)

def joint(v, key):
    return v[skel['joints'][skel['bones'][key]['head']]].mean(0)

def fitted(v, clo):
    a = np.array(clo['verts'])
    i = a[:, :3].astype(int)
    scale = []
    for axis, k in (('x', 0), ('y', 1), ('z', 2)):
        s = clo['scale'].get(axis)
        scale.append(abs(v[s[0], k] - v[s[1], k]) / s[2] if s else 1.)
    pos = (v[i] * a[:, 3:6, None]).sum(1) + a[:, 6:9] * np.array(scale)
    w = (W[i] * np.maximum(a[:, 3:6, None], 0)).sum(1)
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    return pos, w, i, a[:, 3:6]

# ---- atlas ------------------------------------------------------------------
# cells: (x, y, w, h) in fractions of the atlas, y down.
CELLS = {'skin': (0, 0, .5, .5), 'suit': (.5, 0, .5, .5), 'hair': (0, .5, .5, .5), 'shoes': (.5, .5, .25, .25),
         'eyes': (.75, .5, .25, .25), 'brow': (.5, .75, .25, .125)}

def shirt_neutral(im):
    """Grey the printed shirt (its logo is a project mark) so an instance tint can dye it."""
    a = np.asarray(im.convert('RGB')).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    printed = (r > b * .95) & (a.max(-1) - a.min(-1) > 26)
    printed |= (abs(r - b) < 22) & (g > 60) & (g < 165) & (np.indices(g.shape)[0] < g.shape[0] * .42)
    m = Image.fromarray((printed * 255).astype('uint8')).filter(ImageFilter.MaxFilter(9))
    m = np.asarray(m) > 0
    lum = .3 * r + .55 * g + .15 * b
    keep = ~m
    med = np.median(lum[keep & (b > r * 1.4)]) if (keep & (b > r * 1.4)).any() else np.median(lum[keep])
    detail = np.where(keep, lum / max(med, 1), 1.)
    soft = np.asarray(Image.fromarray((np.clip(detail, 0, 2) * 127).astype('uint8')).filter(ImageFilter.GaussianBlur(2))) / 127.
    out = np.clip(np.where(keep, detail, soft) * 205, 40, 255)
    return np.repeat(out[..., None], 3, -1)

def suit_texture(spec):
    folder = f'{PACK}/clothes/{spec["suit"]}'
    im = Image.open(f'{folder}/{spec["suit"]}_diffuse.png').convert('RGBA')
    bg = Image.new('RGBA', im.size, (60, 60, 64, 255)); bg.alpha_composite(im)
    im = bg.convert('RGB')
    a = np.asarray(im).astype(float).copy()
    h, w = a.shape[:2]
    if spec.get('shirt') == 'grey':
        split = shirt_neutral(im)
        yy, xx = np.indices((h, w))
        region = (yy < h * .43) | (xx > w * .72)
        a[region] = split[region]
        for x0, y0, x1, y1 in spec.get('logo', []):  # inpaint a printed mark with nearby cloth
            box = np.s_[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)]
            mean = np.median(a[box].reshape(-1, 3), 0)
            noise = np.random.default_rng(7).normal(0, 4, a[box].shape[:2])[..., None]
            a[box] = mean + noise
    elif spec.get('shirt') == 'white':
        yy, xx = np.indices((h, w))
        region = (yy < h * .42) | (xx > w * .76)
        a[region] = 226
    ao = f'{folder}/{spec["suit"]}_ao.png'
    if os.path.exists(ao):
        m = np.asarray(Image.open(ao).convert('L').resize((w, h))).astype(float) / 255
        a *= (.35 + .65 * m)[..., None]
    nrm = f'{folder}/{spec["suit"]}_normal.png'
    if os.path.exists(nrm):  # bake a little fold shading; the atlas carries no normal map
        n = np.asarray(Image.open(nrm).convert('RGB').resize((w, h))).astype(float) / 127.5 - 1
        a *= np.clip(1 + .42 * n[..., 1] + .12 * n[..., 0], .55, 1.4)[..., None]
    a *= spec.get('suitGain', 1)
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))

def atlas(spec, size):
    img = Image.new('RGBA', (size, size), (90, 80, 72, 255))
    def put(cell, im):
        x, y, w, h = [int(round(c * size)) for c in CELLS[cell]]
        im = im.convert('RGBA').resize((w, h), Image.LANCZOS)
        img.paste(im, (x, y))
    def opaque(path):
        im = Image.open(path).convert('RGBA'); bg = Image.new('RGBA', im.size, (110, 82, 66, 255)); bg.alpha_composite(im); return bg
    def dilate(im):
        """Bleed colour under transparent texels so mips do not darken card edges."""
        im = im.convert('RGBA').resize((1024, 1024), Image.LANCZOS)
        a = np.asarray(im).astype(float); al = a[..., 3:] / 255
        num, den = a[..., :3] * al, al.copy()
        rgb = a[..., :3].copy(); filled = al[..., 0] > .05
        for r in (2, 4, 8, 16, 32, 64):
            bl = lambda c: uniform_filter(c, r * 2 + 1)
            d = bl(den[..., 0]); c = np.stack([bl(num[..., k]) for k in range(3)], -1) / np.maximum(d, 1e-4)[..., None]
            new = (~filled) & (d > .002)
            rgb[new] = c[new]; filled |= new
        return Image.fromarray(np.dstack([rgb, a[..., 3]]).clip(0, 255).astype('uint8'), 'RGBA')
    put('skin', opaque(f'{PACK}/skins/{spec["skin"]}'))
    put('suit', suit_texture(spec))
    if spec.get('hair'):
        folder = f'{PACK}/hair/{spec["hair"]}'
        im = dilate(Image.open([f'{folder}/{f}' for f in os.listdir(folder) if f.endswith('_diffuse.png')][0]))
        if spec.get('hairGain'):
            a = np.asarray(im).astype(float).copy(); a[..., :3] = np.clip(a[..., :3] * np.array(spec['hairGain']), 0, 255); im = Image.fromarray(a.astype('uint8'), 'RGBA')
        put('hair', im)
    put('shoes', opaque(f'{PACK}/clothes/{spec["shoes"]}/{spec["shoes"]}_diffuse.png'))
    put('eyes', opaque(f'{PACK}/eyes/materials/{spec.get("eyes", "brown")}_eye.png'))
    put('brow', dilate(Image.open(f'{PACK}/eyebrows/{spec.get("brow", "eyebrow001")}/{spec.get("brow", "eyebrow001")}.png')))
    return img

# ---- assembly ----------------------------------------------------------------
def build(name, spec):
    v = base_v.copy()
    for t, w in spec['targets']:
        i, o = read_target(f'{REPO}/{t}.target'); v[i] += o * w
    parts, deleted = [], set()
    suit = read_clo(f'{PACK}/clothes/{spec["suit"]}/{spec["suit"]}.mhclo'); deleted |= suit['delete']
    shoes = read_clo(f'{PACK}/clothes/{spec["shoes"]}/{spec["shoes"]}.mhclo'); deleted |= shoes['delete']
    hair = read_clo(f'{PACK}/hair/{spec["hair"]}/{spec["hair"]}.mhclo') if spec.get('hair') else None
    if hair: deleted |= hair['delete']
    def add(cell, pos, w, vt, faces, tint=0, shrink=0):
        parts.append((cell, pos, w, vt, faces, tint))
    if spec.get('body'):
        bclo = read_clo(f'{PACK}/proxymeshes/{spec["body"]}/{spec["body"]}.proxy')
        pv, pvt, pf, _ = read_obj(f'{PACK}/proxymeshes/{spec["body"]}/{spec["body"]}.obj')
        pos, w, i, coef = fitted(v, bclo)
        gone = np.array([all(int(k) in deleted for k, c in zip(a, b) if c > .02) for a, b in zip(i, coef)])
        add('skin', pos, w, pvt, [f for f in pf if not all(gone[c[0]] for c in f)])
    else:
        faces = [f for f, g in zip(base_f, base_g) if g == 'body' and not any(c[0] in deleted for c in f)]
        add('skin', v, W, base_vt, faces)
    for cell, folder, key, clo in [('suit', 'clothes', 'suit', suit), ('shoes', 'clothes', 'shoes', shoes), ('hair', 'hair', 'hair', hair),
                                   ('eyes', 'eyes', None, None), ('brow', 'eyebrows', None, None)]:
        if cell == 'eyes': n = 'low-poly'
        elif cell == 'brow': n = spec.get('brow', 'eyebrow001')
        else: n = spec.get(key)
        if not n: continue
        if clo is None: clo = read_clo(f'{PACK}/{folder}/{n}/{n}.mhclo')
        ov, ovt, of, _ = read_obj(f'{PACK}/{folder}/{n}/{clo["obj"]}')
        pos, w, _, _ = fitted(v, clo)
        add(cell, pos, w, ovt, of)
    # weld into one indexed mesh keyed by (part, v, vt)
    P, UV, JW, T, idx, key = [], [], [], [], [], {}
    for pi, (cell, pos, w, vt, faces, _) in enumerate(parts):
        cx, cy, cw, ch = CELLS[cell]
        for f in faces:
            ids = []
            for a, t in f:
                k = (pi, a, t)
                if k not in key:
                    key[k] = len(P)
                    u, vv = vt[t] if len(vt) else (0, 0)
                    uu, yy = u - np.floor(u) if not 0 <= u <= 1 else u, vv - np.floor(vv) if not 0 <= vv <= 1 else vv
                    dye = 0
                    if cell == 'suit' and spec.get('shirt'):
                        dye = 1 if (1 - yy < .43 or uu > .74) else 0
                    P.append(pos[a]); UV.append((cx + (.004 + .992 * uu) * cw, cy + (.004 + .992 * (1 - yy)) * ch))
                    JW.append(w[a]); T.append((dye, {'skin': 0, 'suit': 1, 'hair': 2, 'shoes': 3, 'eyes': 4, 'brow': 2}[cell]))
                ids.append(key[k])
            for k in range(1, len(ids) - 1): idx.append((ids[0], ids[k], ids[k + 1]))
    P = np.array(P); UV = np.array(UV); JW = np.array(JW); T = np.array(T); idx = np.array(idx)
    joints = {b: joint(v, HEAD[b]) for b in BONES}
    # metres, feet on the ground, height normalised
    scale = spec['height'] / (P[:, 1].max() - P[:, 1].min()); low = P[:, 1].min()
    shift = np.array([0, low, joints['hips'][2]])
    P = (P - shift) * scale
    joints = {b: ((j - shift) * scale) for b, j in joints.items()}
    # smooth normals shared across UV seams
    normal = np.zeros_like(P)
    fn = np.cross(P[idx[:, 1]] - P[idx[:, 0]], P[idx[:, 2]] - P[idx[:, 0]])
    for k in range(3): np.add.at(normal, idx[:, k], fn)
    part_of = T[:, 1]
    quant = {}
    for n_, (p, pt) in enumerate(zip(np.round(P * 20000).astype(int), part_of)): quant.setdefault((*p, pt), []).append(n_)
    for ids in quant.values():
        if len(ids) > 1: normal[ids] = normal[ids].sum(0)
    normal /= np.maximum(np.linalg.norm(normal, axis=1, keepdims=True), 1e-9)
    order = np.argsort(-JW, axis=1)[:, :4]
    jw = np.take_along_axis(JW, order, 1); jw /= jw.sum(1, keepdims=True)
    with open(f'{OUT}/{name}.bin', 'wb') as f:
        for a in (P.astype('<f4'), normal.astype('<f4'), UV.astype('<f4'), order.astype('<u4'), jw.astype('<f4'), T.astype('<f4'), idx.astype('<u4')): f.write(a.tobytes())
    json.dump({'name': name, 'vertices': len(P), 'triangles': len(idx), 'bones': [{'name': b, 'parent': PARENT[b], 'at': joints[b].tolist()} for b in BONES],
               'spec': {k: v for k, v in spec.items() if k != 'targets'}}, open(f'{OUT}/{name}.json', 'w'))
    atlas(spec, spec['atlas']).save(f'{OUT}/{name}.webp', quality=spec.get('quality', 84), method=6, exact=True)
    print(name, len(P), len(idx), os.path.getsize(f'{OUT}/{name}.webp'))

M = ('caucasian-male-young', 1.)
PEOPLE = {
    'player': dict(height=1.81, atlas=2048, quality=86, suit='male_casualsuit05', shoes='shoes02', hair='short02', skin='young_caucasian_male/young_lightskinned_male_diffuse.png', targets=[M], eyes='blue', brow='eyebrow002'),
    'man1': dict(height=1.78, atlas=1024, suit='male_casualsuit02', shoes='shoes05', hair='short04', body='male1591', shirt='grey', skin='young_african_male/young_darkskinned_male_diffuse.png', targets=[('african-male-young', 1.)]),
    'man2': dict(height=1.74, atlas=1024, suit='male_casualsuit06', shoes='shoes06', hair='short01', body='male1591', shirt='white', skin='young_asian_male/young_lightskinned_male_diffuse3.png', targets=[('asian-male-young', 1.)]),
    'man3': dict(height=1.83, atlas=1024, suit='male_casualsuit04', shoes='shoes01', hair='short03', body='male1591', shirt='grey', logo=[(.44, .08, .68, .31)], skin='middleage_caucasian_male/middleage_lightskinned_male_diffuse.png', targets=[M, ('universal-male-young-maxmuscle-averageweight', .35)], hairGain=[.62, .6, .62]),
    'woman1': dict(height=1.67, atlas=1024, suit='female_casualsuit01', shoes='shoes06', hair='ponytail01', body='female1605', shirt='grey', skin='young_caucasian_female/young_lightskinned_female_diffuse.png', targets=[('caucasian-female-young', 1.)], eyes='green', brow='eyebrow006'),
    'woman2': dict(height=1.69, atlas=1024, suit='female_sportsuit01', shoes='shoes05', hair='bob01', body='female1605', shirt='grey', skin='young_african_female/young_darkskinned_female_diffuse.png', targets=[('african-female-young', 1.)], brow='eyebrow006'),
}
for name, spec in PEOPLE.items(): build(name, spec)
