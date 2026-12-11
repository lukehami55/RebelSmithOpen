"""K1 evidence export: OSM ways + evidence rasters for one scorer place, in window metres (x east, z south, 0.15 m grid).

Evidence is only ever SAMPLED by the kit's scoring (tools/kit/build.mjs -> src/gen/roads/kit/evidence.js). Nothing
here is drawn. Sources (all read-only, all commercial-safe):
  OSM ways/nodes/crossings (ODbL)     roads-x6 work/x6/net/<region>.json via roads-x7 tools/x7/osm.py
  HPMS (FHWA, public domain)          roads-x6 work/x6/hpms/<region>.jsonl
  3DEP LiDAR rasters (public domain)  roads-l work/rl/lidar/<place>/{zmin,inten,hag,dens}.npy
  LiDAR kerb surface                  roads-l work/rl/<place>/vectors.json (carriageway + raised islands, from 3DEP steps)
  NAIP 2023 registered to the LiDAR   roads-l work/rl/naipreg/<place>-<size>/{rgb,cir}.png (public domain)
  Y1 learned paint probability        roads-y1 work/y1c/<tag>/prob-r3.npz (soft evidence only; test places only)

Output: work/k1/<place>/ev/ev.json (+ osm) and <layer>.u8 rasters (row-major, N x N, uint8).

    python tools/kit/ev_export.py <place>
"""
import sys, os, json, math
import numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi
import shapely

RS = __import__('os').environ.get('REBELSMITH_ROOT', __import__('os').path.abspath('..'))  # the folder that holds the worktrees
sys.path.insert(0, f'{RS}/roads-x7/tools/x7')
import osm as O  # noqa: E402

RES = 0.15
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
Y1TAG = {'nwblvd': 'nwblvd@2025', 'basslake-nw': 'basslake-nw@2025', 'zachary': 'zachary@2022', 'kc': 'kc@2023'}


def rast(geoms, N):
    m = np.zeros((N, N), np.uint8)
    for g in geoms:
        for p in getattr(g, 'geoms', [g]):
            if p.is_empty or p.geom_type != 'Polygon':
                continue
            ext = (np.array(p.exterior.coords) / RES - .5).round().astype(np.int32)
            cv2.fillPoly(m, [ext], 1)
            for h in p.interiors:
                cv2.fillPoly(m, [(np.array(h.coords) / RES - .5).round().astype(np.int32)], 0)
    return m


def tophat(a, k=11):
    a = ndi.gaussian_filter(a.astype(np.float32), .8)
    return a - ndi.grey_opening(a, size=(k, k))


def local_norm(v, mask, q=97, cell=16.0, reach=48.0):
    """v / (local q-th percentile of v over mask), per 16 m cell, smoothed over +-48 m (world-anchored cells)."""
    N = v.shape[0]; c = int(round(cell / RES)); n = (N + c - 1) // c
    P = np.full((n, n), np.nan, np.float32)
    for i in range(n):
        for j in range(n):
            sl = (slice(i * c, (i + 1) * c), slice(j * c, (j + 1) * c))
            vv = v[sl][mask[sl] > 0]
            if vv.size > 200:
                P[i, j] = np.percentile(vv, q)
    r = int(round(reach / cell))
    Q = np.zeros_like(P)
    for i in range(n):
        for j in range(n):
            w = P[max(0, i - r):i + r + 1, max(0, j - r):j + r + 1]
            w = w[np.isfinite(w)]
            Q[i, j] = np.median(w) if w.size else np.nan
    g = np.nanmedian(Q) if np.isfinite(Q).any() else 1.0
    Q = np.where(np.isfinite(Q), Q, g)
    Qf = cv2.resize(Q, (N, N), interpolation=cv2.INTER_LINEAR)
    return np.clip(v / np.maximum(Qf, 1e-6), 0, 2)


def main(place):
    root = O.rl_root(place)
    spot = json.load(open(f'{root}/{place}/spot.json'))
    size = spot['size']; N = int(round(size / RES))
    out = f'{ROOT}/work/k1/{place}/ev'; os.makedirs(out, exist_ok=True)
    layers = {}

    # --- OSM (ODbL) ---------------------------------------------------------------------------------------------
    F, ways, nodes, cross = O.load(place, 160)
    hp = O.hpms(place)
    osm = dict(ways=[dict(id=w['id'], t=w['t'], nodes=[str(n) for n in w['nodes']], pts=[[round(x, 3), round(z, 3)] for x, z in w['pts']]) for w in ways],
               nodes={str(k): dict(t=v['t'], p=[round(v['p'][0], 3), round(v['p'][1], 3)]) for k, v in nodes.items()},
               cross=[dict(id=c['id'], t=c['t'], pts=[[round(x, 3), round(z, 3)] for x, z in c['pts']]) for c in cross],
               hpms=[dict(a=h['a'], pts=[[round(x, 2), round(z, 2)] for x, z in h['pts']]) for h in hp])
    json.dump(osm, open(f'{out}/osm.json', 'w'))

    # --- LiDAR kerb surface (3DEP) ------------------------------------------------------------------------------
    vec = json.load(open(f'{root}/{place}/vectors.json'))
    U = shapely.from_wkb(bytes.fromhex(vec['carriageway']))
    isl = [shapely.from_wkb(bytes.fromhex(i)) for i in vec['islands']]
    layers['carr'] = rast([U], N) * 255
    layers['isl'] = rast(isl, N) * 255
    ld = f'{RS}/roads-l/work/rl/lidar/{place}'
    tier = 'none'
    if os.path.exists(f'{ld}/zmin.npy'):
        Z = np.load(f'{ld}/zmin.npy').astype(np.float32)
        I = np.load(f'{ld}/inten.npy').astype(np.float32)
        hag = np.load(f'{ld}/hag.npy').astype(np.float32)
        dens = np.load(f'{ld}/dens.npy').astype(np.float32)
        gd = float(dens.mean() / RES / RES)
        tier = 'dense' if gd >= 8 else 'sparse'
        paved = (layers['carr'] > 0)
        th = tophat(I)
        layers['pL'] = (np.clip(local_norm(th, paved), 0, 1) * 255).astype(np.uint8)
        # kerb step: height difference across 0.6 m (max - min in a 5 px window) in cm, capped at 25 cm
        st = ndi.maximum_filter(Z, 5) - ndi.minimum_filter(Z, 5)
        layers['step'] = (np.clip(st / 0.25, 0, 1) * 255).astype(np.uint8)
        vis = ~((hag > 0.25) | ndi.binary_dilation(hag > 0.25, iterations=3))
        vis &= ndi.uniform_filter((dens > 0).astype(np.float32), 9) > 0.3
        layers['vis'] = vis.astype(np.uint8) * 255
    # --- NAIP 2023 registered onto the LiDAR ----------------------------------------------------------------------
    nd = f'{RS}/roads-l/work/rl/naipreg/{place}-{size}'
    rgb = np.asarray(Image.open(f'{nd}/rgb.png').convert('RGB'), np.float32)
    cir = np.asarray(Image.open(f'{nd}/cir.png').convert('RGB'), np.float32)
    L = rgb[..., 0] * .3 + rgb[..., 1] * .59 + rgb[..., 2] * .11
    nir, red = cir[..., 0], cir[..., 1]
    ndvi = (nir - red) / (nir + red + 1.0)
    paved = layers['carr'] > 0
    layers['pP'] = (np.clip(local_norm(tophat(L), paved), 0, 1) * 255).astype(np.uint8)
    yel = (rgb[..., 0] + rgb[..., 1]) * .5 - rgb[..., 2]
    layers['yel'] = (np.clip(tophat(yel, 11) / 40.0, 0, 1) * 255).astype(np.uint8)
    layers['lum'] = np.clip(L, 0, 255).astype(np.uint8)
    layers['ndvi'] = (np.clip((ndvi + 1) / 2, 0, 1) * 255).astype(np.uint8)
    # --- Y1 learned paint probability (soft evidence) ------------------------------------------------------------
    y1 = Y1TAG.get(place)
    if y1 and os.path.exists(f'{RS}/roads-y1/work/y1c/{y1}/prob-r3.npz'):
        p = np.load(f'{RS}/roads-y1/work/y1c/{y1}/prob-r3.npz')['p']
        for k, ch in (('y1p', 0), ('y1s', 1), ('y1d', 2), ('y1x', 3), ('y1b', 4), ('y1a', 5)):
            layers[k] = p[ch]
    meta = dict(place=place, size=size, N=N, res=RES, tier=tier, layers=sorted(layers),
                sources=dict(osm='OSM (ODbL) via roads-x6 extract', lidar=ld if tier != 'none' else None,
                             kerbs='roads-l vectors.json (3DEP steps)', photo=nd, y1=y1))
    for k, a in layers.items():
        assert a.shape == (N, N), (k, a.shape)
        np.ascontiguousarray(a.astype(np.uint8)).tofile(f'{out}/{k}.u8')
    json.dump(meta, open(f'{out}/ev.json', 'w'), indent=1)
    print(place, N, tier, sorted(layers))


if __name__ == '__main__':
    for p in sys.argv[1:]:
        main(p)
