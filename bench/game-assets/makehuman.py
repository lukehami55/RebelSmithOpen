# Reads MakeHuman's open files: the base body, its shape targets, rig weights and fitted clothes.
import json, os
import numpy as np


def read_obj(path):
    v, vt, faces, groups, g = [], [], [], [], 'body'
    with open(path, encoding='utf8', errors='replace') as f:
        for line in f:
            p = line.split()
            if not p: continue
            if p[0] == 'v': v.append([float(a) for a in p[1:4]])
            elif p[0] == 'vt': vt.append([float(a) for a in p[1:3]])
            elif p[0] in 'go': g = p[1] if len(p) > 1 else ''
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
    return np.array(idx, int), np.array(off).reshape(-1, 3)


def read_clo(path):
    """A fitted piece: each vertex hangs on three of the body's, with an offset scaled by the body's own size there."""
    out = {'verts': [], 'delete': set(), 'scale': {}, 'obj': None, 'mat': None}
    mode = None
    with open(path, encoding='utf8', errors='replace') as f:
        for line in f:
            p = line.split()
            if not p or p[0].startswith('#'): continue
            if p[0] == 'obj_file': out['obj'] = p[1]
            elif p[0] == 'material': out['mat'] = p[1]
            elif p[0] in ('x_scale', 'y_scale', 'z_scale'): out['scale'][p[0][0]] = (int(p[1]), int(p[2]), float(p[3]))
            elif p[0] == 'verts': mode = 'verts'
            elif p[0] == 'delete_verts': mode = 'delete'
            elif mode and p[0].lstrip('-').replace('.', '').isdigit():
                if mode == 'verts':
                    n = [float(a) for a in p]
                    if len(n) == 1: out['verts'].append((int(n[0]),) * 3 + (1., 0., 0., 0., 0., 0.))
                    else:
                        n += [0.] * (9 - len(n))
                        out['verts'].append((int(n[0]), int(n[1]), int(n[2]), *n[3:9]))
                else:
                    k = 0
                    while k < len(p):
                        if k + 2 < len(p) and p[k + 1] == '-': out['delete'].update(range(int(p[k]), int(p[k + 2]) + 1)); k += 3
                        else: out['delete'].add(int(p[k])); k += 1
    return out


# The game's 23 bones, and which of MakeHuman's belong to each.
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


class MakeHuman:
    def __init__(self, data):
        self.data = data
        self.v, self.vt, self.faces, self.groups = read_obj(f'{data}/3dobjs/base.obj')
        self.skel = json.load(open(f'{data}/rigs/default.mhskel'))
        src = json.load(open(f'{data}/rigs/default_weights.mhw'))['weights']
        W = np.zeros((len(self.v), len(BONES)))
        for name, rows in src.items():
            b = INDEX[game_bone(name)]
            for i, w in rows: W[int(i), b] += w
        W[W.sum(1) < 1e-6, INDEX['hips']] = 1
        self.W = W / W.sum(1, keepdims=True)
        self.src = src
        self.cache = {}

    def target(self, name):
        if name not in self.cache: self.cache[name] = read_target(f'{self.data}/targets/{name}.target')
        return self.cache[name]

    def body(self, sex, race, age, muscle=.5, weight=.5, extra=()):
        """The base mesh in one person's shape. race: {'caucasian': share, ...}; age, muscle and weight 0..1 as on MakeHuman's own sliders
        (age .1875 a child of ten, .5 twenty-five, 1 ninety)."""
        v = self.v.copy()
        ages = {}
        if age < .1875: ages = {'baby': 1 - age / .1875, 'child': age / .1875}
        elif age < .5: k = (age - .1875) / .3125; ages = {'child': 1 - k, 'young': k}
        else: k = (age - .5) / .5; ages = {'young': 1 - k, 'old': k}
        def tri(x, names): return {names[0]: max(0, 1 - 2 * x), names[1]: 1 - abs(2 * x - 1), names[2]: max(0, 2 * x - 1)}
        M, Q = tri(muscle, ('minmuscle', 'averagemuscle', 'maxmuscle')), tri(weight, ('minweight', 'averageweight', 'maxweight'))
        def add(name, w):
            if w > 1e-4: i, o = self.target(name); v[i] += o * w
        for a, wa in ages.items():
            for r, wr in race.items(): add(f'macrodetails/{r}-{sex}-{a}', wa * wr)
            for m, wm in M.items():
                for q, wq in Q.items(): add(f'macrodetails/universal-{sex}-{a}-{m}-{q}', wa * wm * wq)
        for name, w in extra:
            for n in ([name.replace('lr-', 'l-'), name.replace('lr-', 'r-')] if '/lr-' in name else [name]): add(n, w)
        return v

    def joint(self, v, key):
        return v[self.skel['joints'][self.skel['bones'][key]['head']]].mean(0)

    def fitted(self, v, clo):
        a = np.array(clo['verts'])
        i = a[:, :3].astype(int)
        scale = [abs(v[s[0], k] - v[s[1], k]) / s[2] if (s := clo['scale'].get(axis)) else 1. for axis, k in (('x', 0), ('y', 1), ('z', 2))]
        pos = (v[i] * a[:, 3:6, None]).sum(1) + a[:, 6:9] * np.array(scale)
        w = (self.W[i] * np.maximum(a[:, 3:6, None], 0)).sum(1)
        w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
        return pos, w, i, a[:, 3:6]


def normals(P, idx, key=None):
    """Smooth normals, shared by vertices at the same place (a texture seam has no crease)."""
    fn = np.cross(P[idx[:, 1]] - P[idx[:, 0]], P[idx[:, 2]] - P[idx[:, 0]])
    N = np.zeros_like(P)
    for k in range(3): np.add.at(N, idx[:, k], fn)
    q = np.round(P * 20000).astype(np.int64)
    if key is not None: q = np.column_stack([q, key])
    _, inv = np.unique(q, axis=0, return_inverse=True)
    inv = inv.reshape(-1)
    S = np.zeros((inv.max() + 1, 3)); np.add.at(S, inv, N)
    N = S[inv]
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)


def triangles(faces):
    """Faces of (v, vt) corners as triangles over welded corners: (corner list, index)."""
    key, corners, idx = {}, [], []
    for f in faces:
        ids = []
        for c in f:
            if c not in key: key[c] = len(corners); corners.append(c)
            ids.append(key[c])
        for k in range(1, len(ids) - 1): idx.append((ids[0], ids[k], ids[k + 1]))
    return np.array(corners, int).reshape(-1, 2), np.array(idx, int).reshape(-1, 3)
