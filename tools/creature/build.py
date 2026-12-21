"""Sculpt to game mesh: python build.py out_dir [texture size] [voxel] [body triangles]
Writes mesh.bin (vertices, weights, uv) and colour, normal and surface pictures for pack.mjs."""
import json
import os
import sys
import time
import bpy  # before the others: it brings its own libraries
import bmesh
import numpy as np
from numba import njit
import rig
import sdf
import sculpt
import parts
import paint
from hide import smooth

OUT = sys.argv[1]
SIZE = int(sys.argv[2]) if len(sys.argv) > 2 else 1024
VOXEL = float(sys.argv[3]) if len(sys.argv) > 3 else .18
BODY = int(sys.argv[4]) if len(sys.argv) > 4 else 90000
T0 = time.time()


def say(*a):
    print(f'{time.time() - T0:6.1f}', *a, flush=True)


# ------------------------------------------------------------------------------------------------------------ fewer faces
def decimate(v, f, count, q):
    import pymeshlab
    ms = pymeshlab.MeshSet()
    ms.add_mesh(pymeshlab.Mesh(v, f, v_scalar_array=q))
    ms.meshing_decimation_quadric_edge_collapse(targetfacenum=count, qualitythr=.45, preservenormal=True, optimalplacement=True, planarquadric=True, planarweight=.0005, qualityweight=True, preservetopology=True)
    m = ms.current_mesh()
    return m.vertex_matrix(), m.face_matrix().astype(int)


def importance(v):
    """Where the eye goes: the head, then hands and feet."""
    q = np.ones(len(v)) * .25
    h = rig.unhead(v)
    q += 3.2 * smooth(8, 11, h[:, 2]) * smooth(43, 46, h[:, 1])
    q += .5 * smooth(13.5, 15.5, np.abs(v[:, 0])) * smooth(23, 21, v[:, 1])
    q += .12 * smooth(8, 5, v[:, 1]) * (np.abs(v[:, 0]) > 4) * (v[:, 2] > -6)
    q -= .13 * smooth(-18, -40, v[:, 2])
    return q


# ----------------------------------------------------------------------------------------------------------- skin weights
def weights(H, P, N, v, f):
    """Flesh by nearness, smoothed over the mesh; a rock plate moves as one, with the bones under its middle."""
    from scipy.sparse import coo_matrix, diags
    from scipy.spatial import cKDTree
    names = [b[0] for b in rig.BONES]
    mirror = np.array([rig.INDEX[n[:-1] + 'R'] if n.endswith('L') else i for i, n in enumerate(names)])
    W = sdf.nearest_bones(sdf.ALL, P, len(names), .55, mirror)
    e = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(len(v), len(v))).tocsr()
    A.data[:] = 1
    A = diags(1 / np.maximum(1, np.asarray(A.sum(1)).ravel())) @ A
    # lips must not pull on one another, fingers and toes keep to themselves
    h = rig.unhead(P)
    tight = (smooth(11, 13, h[:, 2]) * smooth(44, 46, h[:, 1]) + (np.abs(P[:, 0]) > 14) * (P[:, 1] < 22) * (P[:, 1] > 8) + (P[:, 1] < 3.2) * (P[:, 2] > 2)).clip(0, 1)
    k = .6 * (1 - .93 * tight)[:, None]
    for _ in range(26):
        W = W * (1 - k) + (A @ W) * k
    _, X = H.big(P, N, full=True)
    own = np.nonzero((X['own'] > .3) & (tight < .5))[0]
    _, at = cKDTree(P).query(H.plates.p, k=8)
    plate = W[at].mean(1)
    stiff = (X['body'][own] * .9)[:, None]
    W[own] = W[own] * (1 - stiff) + plate[X['a'][own]] * stiff
    return W


def four(W):
    o = np.argsort(-W, 1)[:, :4]
    w = np.take_along_axis(W, o, 1)
    w[w < .02] = 0
    w /= w.sum(1)[:, None]
    q = np.round(w * 255)
    q[:, 0] += 255 - q.sum(1)
    return o.astype(np.uint8), q.astype(np.uint8)


# ---------------------------------------------------------------------------------------------------------------- charts
def label(v, f, P):
    """Which chart a face belongs to: limbs are cut into two halves, the head down its middle, the mouth apart."""
    c = P[f].mean(1)
    x, y, z = np.abs(c[:, 0]), c[:, 1], c[:, 2]
    hy, hz = rig.unhead(c)[:, 1:].T
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    fn /= np.linalg.norm(fn, axis=1)[:, None] + 1e-12
    right = (c[:, 0] < 0).astype(int)
    L = 1 + (z < -1.2 + .12 * (y - 30)).astype(int)
    d = sdf.nearest_bones(sdf.ALL, c, len(rig.BONES), .4, np.arange(len(rig.BONES)))
    top = np.array([b[0] for b in rig.BONES])[d.argmax(1)]

    def put(which, base, half):
        L[which] = base + half.astype(int)[which]

    def named(*n):
        return np.isin(top, n)

    put(named('neck1', 'neck2', 'craw'), 4, z < 5 + (y - 43.6) * 1.1)
    put(named('head', 'jaw', 'neck2') & (hz > 9.6), 10, right)
    put(named('armL', 'bicepsL') | (named('clavL') & (x > 10.1)), 20, 2 * right + (z < 2.6))
    put(named('foreL'), 24, 2 * right + ((z - 3.9) * .5 - (x - 16.1 - (32.5 - y) * .16) < 0))
    finger = np.zeros(len(f), bool)
    for n, *_ in rig.FINGERS:
        finger |= named(*(f'{n}{k}L' for k in 'abc'))
    put(finger | named('handL'), 30, 2 * right + (fn[:, 0] * np.sign(c[:, 0]) > -.05))
    put(named('thighL', 'quadL'), 40, 2 * right + (z < .2 - (y - 18) * .25))
    put(named('shinL'), 44, 2 * right + (z < 1.3 - (8 - y) * .3))
    put(named('footL', 't1L', 't2L', 't3L', 't4L'), 50, 2 * right + (fn[:, 1] < -.55))
    put(np.char.startswith(top, 'tail') & (z < -7.5), 60, right + 2 * np.digitize(z, [-18, -33]))
    gape = rig.mouth()[0][0]
    near = np.nonzero((hz > 11) & (hy > 43))[0]
    inside = np.zeros(len(f), bool)
    inside[near] = [sdf.prim(gape, x[i], y[i], z[i]) < .12 for i in near]
    L[inside] = 12 + (fn[:, 1] > 0)[inside]
    return L


def tidy(L, f, n):
    """Crumbs of one chart inside another go to their neighbours, ragged borders are combed."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    e = np.sort(np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1)
    key = e[:, 0] * n + e[:, 1]
    face = np.tile(np.arange(len(f)), 3)
    o = np.argsort(key, kind='stable')
    s = np.nonzero(key[o][1:] == key[o][:-1])[0]
    A, B = face[o][s], face[o][s + 1]
    G = coo_matrix((np.ones(2 * len(A)), (np.r_[A, B], np.r_[B, A])), shape=(len(f), len(f))).tocsr()
    for _ in range(6):
        best, vote = L.copy(), np.zeros(len(f))
        for l in np.unique(L):
            c = G @ (L == l).astype(float) + .9 * (L == l)
            hit = c > vote
            best[hit], vote[hit] = l, c[hit]
        L = best
    for _ in range(12):
        same = L[A] == L[B]
        _, comp = connected_components(coo_matrix((np.ones(same.sum()), (A[same], B[same])), shape=(len(f), len(f))), directed=False)
        size = np.bincount(comp)
        small = size[comp] < 160
        edge = ~same & (small[A] | small[B])
        if not edge.any():
            break
        for a, b in ((A, B), (B, A)):
            m = edge & small[a] & (size[comp[b]] > size[comp[a]])
            to = {}
            for q, l in zip(comp[a][m], L[b][m]):
                to.setdefault(q, []).append(l)
            for q, ls in to.items():
                L[comp == q] = np.bincount(ls).argmax()
    return L, comp


def unwrap(v, f, L):
    """Blender lays the charts flat with little stretch; returns uv per corner."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    me = bpy.data.meshes.new('m')
    me.from_pydata(v.tolist(), [], f.tolist())
    ob = bpy.data.objects.new('m', me)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    for e in bm.edges:
        fs = e.link_faces
        e.seam = len(fs) != 2 or bool(L[fs[0].index] != L[fs[1].index])
    bm.to_mesh(me)
    bm.free()
    me.uv_layers.new(name='uv')
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.unwrap(method='MINIMUM_STRETCH', fill_holes=True, iterations=300, margin=0)
    bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.empty(len(me.loops) * 2, 'f4')
    me.uv_layers[0].data.foreach_get('uv', uv)
    return uv.reshape(-1, 3, 2).astype(float)


def pack(uv, chart):
    """Charts, already in metres times their density, turned and nested; returns uv 0..1."""
    me = bpy.data.meshes.new('p')
    flat = uv.reshape(-1, 2)
    # corners of one chart that coincide are one vertex, so that an island is an island
    key = np.round(flat * 4096).astype(np.int64)
    _, first, inv = np.unique(np.c_[np.repeat(chart, 3), key], axis=0, return_index=True, return_inverse=True)
    me.from_pydata((np.c_[flat, np.zeros(len(flat))][first]).tolist(), [], inv.reshape(-1, 3).tolist())
    ob = bpy.data.objects.new('p', me)
    bpy.context.scene.collection.objects.link(ob)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    me.uv_layers.new(name='uv').data.foreach_set('uv', (flat * .001).astype('f4').ravel())
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.context.scene.tool_settings.use_uv_select_sync = True
    bpy.ops.uv.pack_islands(rotate=True, rotate_method='ANY', scale=True, merge_overlap=False, margin_method='FRACTION', margin=.0011, shape_method='CONCAVE')
    bpy.ops.object.mode_set(mode='OBJECT')
    out = np.empty(len(me.loops) * 2, 'f4')
    me.uv_layers[0].data.foreach_get('uv', out)
    return out.reshape(-1, 3, 2).astype(float)


# ---------------------------------------------------------------------------------------------------------------- baking
@njit(cache=True)
def raster(uv, size):
    """Triangle and place in it for every texel it covers."""
    tri = np.full((size, size), -1, np.int32)
    bary = np.zeros((size, size, 2), np.float32)
    for t in range(len(uv)):
        ax, ay, bx, by, cx, cy = uv[t, 0, 0] * size - .5, uv[t, 0, 1] * size - .5, uv[t, 1, 0] * size - .5, uv[t, 1, 1] * size - .5, uv[t, 2, 0] * size - .5, uv[t, 2, 1] * size - .5
        D = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(D) < 1e-9:
            continue
        for y in range(max(0, int(min(ay, by, cy)) - 1), min(size, int(max(ay, by, cy)) + 3)):
            for x in range(max(0, int(min(ax, bx, cx)) - 1), min(size, int(max(ax, bx, cx)) + 3)):
                u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / D
                v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / D
                if u >= -1e-4 and v >= -1e-4 and 1 - u - v >= -1e-4:
                    tri[y, x] = t
                    bary[y, x, 0], bary[y, x, 1] = u, v
    return tri, bary


def spread(image, held, turns):
    """Charts bleed outward so that no seam shows when the picture is shrunk."""
    im, held = image.copy(), held.copy()
    for _ in range(turns):
        tot = np.zeros(im.shape, np.float32)
        n = np.zeros(held.shape, np.float32)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            h = np.roll(held, (dy, dx), (0, 1))
            tot += np.roll(im, (dy, dx), (0, 1)) * h[..., None]
            n += h
        new = ~held & (n > 0)
        im[new] = tot[new] / n[new][:, None]
        held |= new
    return im


def occlusion(P, N, v, f, rays=40):
    """How much sky each point sees, by rays against the whole creature."""
    from trimesh import Trimesh
    from trimesh.ray.ray_pyembree import RayMeshIntersector
    R = RayMeshIntersector(Trimesh(v, f, process=False))
    rng = np.random.default_rng(1)
    out = np.empty(len(P), np.float32)
    g = np.arange(rays) + .5
    r, a = np.sqrt(g / rays), g * 2.399963
    for s in range(0, len(P), 150000):
        p, n = P[s:s + 150000], N[s:s + 150000]
        t = np.cross(n, np.where(np.abs(n[:, :1]) > .8, [[0, 1.0, 0]], [[1.0, 0, 0]]))
        t /= np.linalg.norm(t, axis=1)[:, None]
        b = np.cross(n, t)
        turn = rng.random(len(p))[:, None] * 6.283
        x, y = r * np.cos(a + turn), r * np.sin(a + turn)
        d = x[..., None] * t[:, None] + y[..., None] * b[:, None] + np.sqrt(1 - r * r)[None, :, None] * n[:, None]
        hit = R.intersects_first(np.repeat(p + n * .04, rays, 0), d.reshape(-1, 3))
        out[s:s + len(p)] = 1 - (hit.reshape(len(p), rays) >= 0).mean(1)
    return out


def soften(rgb, keep, sigma):
    """Hue changes slowly, brightness as it likes: the format gives four by four texels one hue, and its tiles would show."""
    from scipy.ndimage import gaussian_filter
    light = (rgb @ np.array([.299, .587, .114], np.float32))[..., None]
    hue = rgb - light
    soft = np.stack([gaussian_filter(hue[..., k], sigma) for k in range(3)], 2)
    return np.where(keep[..., None], rgb, light + soft)


def image(a, path):
    from PIL import Image
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(path)


def edges(P, uv):
    return P[:, 1] - P[:, 0], P[:, 2] - P[:, 0], uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]


def tangent(e1, e2, d1, d2, N):
    """three.js getTangentFrame with the pixel's axes replaced by two edges: the same frame, since it does not depend on them."""
    q0, q1 = np.cross(N, e1), np.cross(e2, N)
    T = q1 * d1[:, :1] + q0 * d2[:, :1]
    B = q1 * d1[:, 1:] + q0 * d2[:, 1:]
    turn = np.sign((np.cross(e1, e2) * N).sum(1))
    k = turn / np.sqrt(np.maximum((T * T).sum(1), (B * B).sum(1)) + 1e-30)
    return T * k[:, None], B * k[:, None]


def main():
    os.makedirs(OUT, exist_ok=True)
    H, hv, hf, _ = sculpt.build(VOXEL)
    say('sculpt', len(hf))
    v, f = decimate(hv, hf, BODY, importance(hv))
    q, n = sculpt.flesh(v, 4)
    # back on to the true surface after the thinning
    h = H.big(q, n)
    v = np.where((np.abs(h - np.linalg.norm(v - q, axis=1)) < .25)[:, None], q + n * h[:, None], v)
    say('thinned', len(v), len(f))
    W = weights(H, q, n, v, f)
    vn = parts.normals(v, f)
    L, comp = tidy(label(v, f, q), f, len(v))
    buv = unwrap(v, f, L)
    # metres: each chart to its true area
    area3 = np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1) / 2
    d1, d2 = buv[:, 1] - buv[:, 0], buv[:, 2] - buv[:, 0]
    area2 = np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]) / 2
    k = np.sqrt(np.bincount(comp, area3) / (np.bincount(comp, area2) + 1e-12))
    buv *= k[comp][:, None, None]
    say('unwrapped', comp.max() + 1, 'charts, stretch', np.percentile((area2 * k[comp] ** 2 + 1e-9) / (area3 + 1e-9), [2, 10, 50, 90, 98]).round(2), 'area', round(area3.sum()))
    e1, e2 = v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]
    X = e1 / np.linalg.norm(e1, axis=1)[:, None]
    y2 = e2 - X * (e2 * X).sum(1)[:, None]
    M = np.stack([np.stack([np.linalg.norm(e1, axis=1), (e2 * X).sum(1)], 1), np.stack([np.zeros(len(f)), np.linalg.norm(y2, axis=1) + 1e-9], 1)], 1)
    thin = np.linalg.svd(np.stack([d1, d2], 2) * k[comp][:, None, None] @ np.linalg.inv(M), compute_uv=False)[:, 1]
    say('least texels a metre, as a share', np.percentile(thin, [1, 2, 5, 10, 25]).round(2))

    P = parts.everything()
    c = q[f].mean(1)
    h = rig.unhead(c)
    dens = .9 + .9 * smooth(8.5, 10.5, h[:, 2]) * smooth(43, 45, h[:, 1]) + .5 * smooth(30, 36, c[:, 1]) * smooth(-6, 0, c[:, 2]) + .25 * ((np.abs(c[:, 0]) > 14) & (c[:, 1] < 22) & (c[:, 1] > 8))
    dens -= .2 * smooth(-12, -26, c[:, 2]) + .4 * (c[:, 1] < .5)
    dens = (np.bincount(comp, dens * area3) / np.bincount(comp, area3))[comp]
    nf = len(f)
    # every triangle's corners, body first, then each part
    C = dict(p=[v[f]], n=[vn[f]], uv=[buv], w=[W[f]], kind=[np.zeros(nf, int)], seed=[np.zeros(nf, int)], chart=[comp], dense=[dens], part=[np.full(nf, -1)], twin=[np.full(nf, -1)])
    kinds = {1: .45, 2: 1.2, 3: 1.1, 4: 1.0, 5: 2.4, 6: .9, 7: 1.3, 8: 1.6, 9: .45}
    for i, p in enumerate(P):
        pf, m = p['f'], len(p['f'])
        w = np.zeros((len(p['v']), len(rig.BONES)), np.float32)
        for b, s in p['w'].items():
            w[:, rig.INDEX[b]] = s
        w /= w.sum(1)[:, None]
        for key, a in dict(p=p['v'][pf], n=p['n'][pf], uv=p['uv'][pf], w=w[pf], kind=np.full(m, p['kind']), seed=np.full(m, p['seed']), chart=np.full(m, comp.max() + 1 + i), dense=np.full(m, kinds[p['kind']]), part=np.full(m, i), twin=np.full(m, p.get('twin', -1))).items():
            C[key].append(a)
    C = {k: np.concatenate(a) for k, a in C.items()}
    CP, CN, CUV, KIND = C['p'], C['n'], C['uv'], C['kind']
    own = C['twin'] < 0  # a mirrored part wears its twin's chart
    uv = np.zeros_like(CUV)
    uv[own] = pack((CUV * C['dense'][:, None, None])[own], C['chart'][own])
    for i, p in enumerate(P):
        if 'twin' in p:
            uv[C['part'] == i] = uv[C['part'] == p['twin']][:, ::-1]
    flat = np.where(own[:, None, None], uv, 0)
    say('packed, fill', round(float((np.abs(np.cross(flat[:, 1] - flat[:, 0], flat[:, 2] - flat[:, 0])) / 2).sum()), 3), 'triangles', len(uv))

    def texels(size):
        tri, bary = raster(flat, size)
        y, x = np.nonzero(tri >= 0)
        return tri >= 0, y, x, tri[y, x], np.c_[bary[y, x], 1 - bary[y, x].sum(1)].astype(float)

    S2 = min(SIZE, 2048)
    held, y, x, t, b = texels(S2)
    n = np.einsum('ij,ijk->ik', b, CN[t])
    solid = CP[KIND != 9].reshape(-1, 3)
    AO = np.ones((S2, S2, 1), np.float32)
    AO[y, x, 0] = occlusion(np.einsum('ij,ijk->ik', b, CP[t]), n / np.linalg.norm(n, axis=1)[:, None], solid, np.arange(len(solid)).reshape(-1, 3))
    AO = spread(AO, held, 6)
    say('occlusion')
    held, y, x, t, b = texels(SIZE)
    # colour and heat; how the surface leans, left and up; how much sky it sees and how dull it is
    colour, normal, surface = (np.zeros((SIZE, SIZE, c), np.float32) for c in (4, 2, 2))
    E, M = edges(CP, uv), edges(CP, CUV)
    for s in range(0, len(t), 1200000):
        i = slice(s, s + 1200000)
        T, bb, yy, xx = t[i], b[i], y[i], x[i]
        p, n, mu = (np.einsum('ij,ijk->ik', bb, a[T]) for a in (CP, CN, CUV))
        n /= np.linalg.norm(n, axis=1)[:, None]
        a = AO[yy * S2 // SIZE, xx * S2 // SIZE, 0]
        col, nn, rough, heat = paint.paint(H, P, p, n, mu, *tangent(*(m[T] for m in M), n), KIND[T], C['seed'][T], C['part'][T], a, max(.02, 30 / SIZE))
        k = np.linalg.solve(np.stack([*tangent(*(m[T] for m in E), n), n], 2), nn[:, :, None])[:, :, 0]
        k[:, 2] = np.maximum(k[:, 2], .12)
        k /= np.linalg.norm(k, axis=1)[:, None]
        colour[yy, xx] = np.c_[col, heat]
        normal[yy, xx] = k[:, :2] * .5 + .5
        surface[yy, xx] = np.c_[a, rough]
        say('baked', min(len(t), s + 1200000), 'of', len(t))
    turns = max(4, SIZE // 256)
    colour, normal, surface = (spread(a, held, turns) for a in (colour, normal, surface))
    eye = np.zeros((SIZE, SIZE), bool)
    eye[y, x] = KIND[t] == 5
    colour[..., :3] = soften(colour[..., :3], eye, SIZE / 1200)
    normal[normal.sum(2) == 0] = .5
    # two pictures of one value each, side by side in grey and alpha: the format keeps those apart, and would mix red with green
    image(colour, OUT + '/colour.png')
    image(normal[..., [0, 0, 0, 1]], OUT + '/normal.png')
    image((surface if SIZE <= 1024 else surface.reshape(SIZE // 2, 2, SIZE // 2, 2, 2).mean((1, 3)))[..., [0, 0, 0, 1]], OUT + '/surface.png')
    # corners that agree become one vertex again
    J, WW = four(C['w'].reshape(-1, C['w'].shape[2]))
    key = np.c_[np.round(CP.reshape(-1, 3) * 512), np.round(CN.reshape(-1, 3) * 60), np.round(uv.reshape(-1, 2) * 16384), KIND.repeat(3)].astype(np.int64)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    order = np.argsort(first)
    rank = np.empty(len(order), int)
    rank[order] = np.arange(len(order))
    F = rank[inv.ravel()].reshape(-1, 3)
    first = first[order]
    F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    with open(OUT + '/mesh.bin', 'wb') as o:
        for a in (CP.reshape(-1, 3)[first].astype('f4'), CN.reshape(-1, 3)[first].astype('f4'), uv.reshape(-1, 2)[first].astype('f4'), F.astype('u4'), J[first], WW[first], KIND.repeat(3)[first].astype('u1')):
            o.write(np.ascontiguousarray(a).tobytes())
    bones = [dict(name=n, parent=p, at=[round(float(x), 4) for x in a]) for n, p, a in rig.BONES]
    # metres of the creature across the whole picture, where its density is one
    metres = float(np.sqrt((area3.sum()) / (np.abs(np.cross(uv[:nf, 1] - uv[:nf, 0], uv[:nf, 2] - uv[:nf, 0])).sum() / 2)))
    json.dump(dict(vertices=len(first), triangles=len(F), size=SIZE, metres=metres, bones=bones), open(OUT + '/mesh.json', 'w'))
    say('done', len(first), 'vertices', len(F), 'triangles')


main()
