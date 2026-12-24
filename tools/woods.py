"""What grows in the woods of the lower 48, as odds a place: src/data-sized raster public/assets/woods.json.

Reads two nationwide maps of the US Government (public domain, no account): the Forest Service's BIGMAP 2018 biomass of 328 tree
species (imagery.geoplatform.gov) and LANDFIRE 2025 vegetation height (lfps.usgs.gov). Every cell of .2 by .15 degrees gets one of some
200 communities: the share of the game's tree kinds in its woods, how tall they stand, how much of the wild land is brush and how high.
Nothing is read while playing. Run python tools/woods.py [cache folder] (numpy, pillow, pyproj); it asks the servers
one picture at a time and keeps what it has.
"""
import base64
import io
import json
from pathlib import Path
import sys
import time
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import numpy as np
from PIL import Image
from pyproj import Transformer

AGENT = {'User-Agent': 'open-map-build/1.0'}
BIGMAP = 'https://imagery.geoplatform.gov/iipp/rest/services/Vegetation/USFS_FIA_BIGMAP_AboveGroundBiomass/ImageServer/'
HEIGHT_MAP = 'https://lfps.usgs.gov/arcgis/rest/services/Landfire_LF2025/LF2025_EVH_CONUS/ImageServer/exportImage'
X0, X1, Y0, Y1 = -2360000, 2260000, 260000, 3180000
WEST, NORTH, DX, DY, WIDTH, HEIGHT = -125, 49.65, .2, .15, 295, 172
KINDS = 200

# Forest Service species code -> kind of tree in the game; else by genus. What is missing here counts for nothing.
SPECIES = {
    318: 'maple', 311: 'maple', 314: 'maple', 312: 'bigleaf', 313: 'ash',
    131: 'loblolly', 111: 'slash', 121: 'longleaf', 110: 'shortleaf', 128: 'slash', 107: 'scrubpine', 132: 'scrubpine', 126: 'scrubpine',
    123: 'scrubpine', 105: 'scrubpine', 115: 'slash', 129: 'whitepine', 125: 'redpine', 122: 'ponderosa', 116: 'ponderosa', 117: 'whitepine',
    119: 'whitepine', 108: 'lodgepole', 106: 'pinyon', 133: 'pinyon', 134: 'pinyon', 140: 'pinyon', 143: 'pinyon', 113: 'limber', 101: 'limber',
    104: 'limber', 102: 'limber', 127: 'aleppo', 109: 'scrubpine', 103: 'scrubpine', 120: 'scrubpine', 124: 'scrubpine', 112: 'ponderosa', 118: 'ponderosa',
    97: 'spruce', 95: 'spruce', 94: 'spruce', 91: 'spruce', 98: 'spruce', 93: 'engelmann', 96: 'engelmann', 12: 'balsam', 16: 'balsam', 19: 'subalpineFir', 18: 'subalpineFir',
    68: 'juniperus', 81: 'redcedar', 242: 'redcedar', 241: 'arborvitae', 43: 'arborvitae', 211: 'redwood', 212: 'redwood', 202: 'douglas', 201: 'douglas',
    221: 'baldcypress', 222: 'baldcypress', 231: 'redcedar',
    741: 'aspen', 743: 'aspen', 746: 'aspen', 361: 'coastoak', 431: 'coastoak', 631: 'coastoak', 981: 'coastoak', 801: 'coastoak', 805: 'coastoak', 839: 'coastoak',
    838: 'liveoak', 803: 'liveoak', 810: 'liveoak', 843: 'liveoak', 829: 'liveoak', 846: 'liveoak',
    833: 'redoak', 806: 'redoak', 812: 'redoak', 813: 'redoak', 809: 'redoak', 837: 'redoak', 830: 'redoak', 817: 'redoak', 827: 'redoak', 831: 'redoak', 820: 'redoak', 834: 'redoak', 828: 'redoak', 816: 'redoak',
    611: 'sweetgum', 621: 'tulip', 653: 'magnolia', 652: 'magnolia', 721: 'magnolia', 555: 'magnolia', 591: 'magnolia', 731: 'sycamore', 351: 'alder', 912: 'sabal', 341: 'ash',
    756: 'mesquite', 755: 'mesquite', 757: 'mesquite', 758: 'mesquite', 762: 'blackcherry',
}
GENERA = {'Acer': 'redmaple', 'Quercus': 'oak', 'Carya': 'hickory', 'Juglans': 'ash', 'Fraxinus': 'ash', 'Ulmus': 'elm', 'Tilia': 'linden', 'Betula': 'birch', 'Populus': 'cottonwood',
          'Fagus': 'beech', 'Nyssa': 'tupelo', 'Oxydendrum': 'tupelo', 'Sassafras': 'tupelo', 'Celtis': 'hackberry', 'Gleditsia': 'locust', 'Robinia': 'locust', 'Juniperus': 'juniperus', 'Cupressus': 'juniperus', 'Tsuga': 'hemlock',
          'Abies': 'douglas', 'Larix': 'larch', 'Pinus': 'ponderosa', 'Picea': 'spruce', 'Alnus': 'alder', 'Salix': 'cottonwood', 'Platanus': 'sycamore', 'Prunus': 'cherry', 'Ostrya': 'elm',
          'Carpinus': 'beech', 'Magnolia': 'linden', 'Aesculus': 'linden', 'Diospyros': 'tupelo', 'Morus': 'linden', 'Maclura': 'hackberry', 'Cercis': 'cherry', 'Cornus': 'tupelo', 'Umbellularia': 'coastoak',
          'Amelanchier': 'cherry', 'Prosopis': 'mesquite', 'Cercocarpus': 'mesquite', 'Olneya': 'ironwood', 'Taxus': 'hemlock', 'Chamaecyparis': 'redcedar', 'Catalpa': 'linden'}
# Biomass a hectare of closed wood of a kind, beside an ordinary eastern oak wood's: what is wanted is whose crowns one sees.
HEAVY = {'redwood': 5, 'douglas': 2.4, 'hemlock': 1.9, 'redcedar': 2.2, 'subalpineFir': 1.2, 'juniperus': .45, 'pinyon': .45, 'mesquite': .3, 'aspen': .8, 'scrubpine': .8}
# Tonnes an acre, averaged over a cell, under which nothing can be said of its woods.
BARE = .12


def fetch(url, **query):
    for k in range(4):
        try:
            return urlopen(Request(url + '?' + urlencode(query), headers=AGENT), timeout=240).read()
        except Exception as error:
            print('again', error, flush=True)
            time.sleep(15*(k+1))
    return None


def biomass(cache):
    """{code: 4 km picture}, {code: (genus, species)}"""
    listing = cache/'species.json'
    if not listing.exists():
        listing.write_bytes(fetch(BIGMAP + 'query', where='1=1', outFields='spcd,common_name,genus,species', returnGeometry='false', f='json'))
    names = {a['spcd']: (a['genus'], a['species']) for a in (f['attributes'] for f in json.loads(listing.read_bytes())['features']) if a['spcd']}
    (cache/'agb').mkdir(exist_ok=True)
    out, w, h = {}, (X1-X0)//4000, (Y1-Y0)//4000
    for code in sorted(names):
        file = cache/'agb'/f'{code}.npz'
        if not file.exists():
            data = fetch(BIGMAP + 'exportImage', bbox=f'{X0},{Y0},{X1},{Y1}', bboxSR=102039, imageSR=102039, size=f'{w},{h}', format='tiff', pixelType='F32',
                         noData=-1, interpolation='RSP_BilinearInterpolation', compression='LZ77', f='image', renderingRule='{"rasterFunction":"None"}',
                         mosaicRule=json.dumps(dict(mosaicMethod='esriMosaicNone', where=f'spcd={code}')))
            if data is None:
                print('missing', code, names[code])
                continue
            a = np.array(Image.open(io.BytesIO(data)), dtype=np.float32)
            a[~np.isfinite(a) | (a < 0) | (a > 1e4)] = 0
            np.savez_compressed(file, a=a.astype(np.float16))
            time.sleep(1.2)
        out[code] = np.load(file)['a'].astype(np.float32)
    return out, names


def heights(cache):
    """LANDFIRE's height classes, one sample every 500 m."""
    file, step = cache/'EVH.npz', 500
    if not file.exists():
        w, h, t = (X1-X0)//step, (Y1-Y0)//step, 1460
        a = np.zeros((h, w), np.int16)
        for j in range(0, h, t):
            for i in range(0, w, t):
                u, v = min(t, w-i), min(t, h-j)
                a[j:j+v, i:i+u] = np.array(Image.open(io.BytesIO(fetch(HEIGHT_MAP, bbox=f'{X0+i*step},{Y1-(j+v)*step},{X0+(i+u)*step},{Y1-j*step}', bboxSR=5070, imageSR=5070,
                    size=f'{u},{v}', format='tiff', pixelType='S16', interpolation='RSP_NearestNeighbor', compression='LZ77', f='image'))))
                time.sleep(1)
        np.savez_compressed(file, a=a)
    return np.load(file)['a']


def cells(step, shape):
    """Which cell of the raster each pixel of an Albers picture falls in, or -1."""
    to = Transformer.from_crs(5070, 4326, always_xy=True)
    h, w = shape
    x, y = np.meshgrid(X0+(np.arange(w)+.5)*step, Y1-(np.arange(h)+.5)*step)
    lon, lat = to.transform(x, y)
    i, j = np.floor((lon-WEST)/DX).astype(int), np.floor((NORTH-lat)/DY).astype(int)
    return np.where((i >= 0) & (i < WIDTH) & (j >= 0) & (j < HEIGHT), j*WIDTH+i, -1)


def gather(values, index, size):
    keep = index >= 0
    return np.bincount(index[keep], weights=values[keep].astype(np.float64), minlength=size)


def encode(grid):
    """Row-major runs: a class byte, a length byte (255: go on)."""
    out, flat = bytearray(), grid.ravel()
    runs = np.r_[0, np.flatnonzero(flat[1:] != flat[:-1])+1, flat.size]
    for at, length in zip(runs, np.diff(runs)):
        while length:
            n = min(int(length), 255)
            out.extend([int(flat[at]), n])
            length -= n
    return base64.b64encode(out).decode()


def cluster(points, weight, rounds=60):
    """k-means, begun from points far from one another."""
    random = np.random.default_rng(7)
    centres = [points[random.choice(len(points), p=weight/weight.sum())]]
    near = ((points-centres[0])**2).sum(1)
    for _ in range(KINDS-1):
        chance = near*weight
        centres.append(points[random.choice(len(points), p=chance/chance.sum())])
        near = np.minimum(near, ((points-centres[-1])**2).sum(1))
    centres = np.stack(centres)
    for _ in range(rounds):
        label = ((points**2).sum(1)[:, None]-2*points@centres.T+(centres**2).sum(1)).argmin(1)
        for k in range(KINDS):
            mine = label == k
            if mine.any():
                centres[k] = np.average(points[mine], axis=0, weights=weight[mine])
    return label, centres


def main():
    cache = Path(sys.argv[1] if len(sys.argv) > 1 else 'work/woods')
    cache.mkdir(parents=True, exist_ok=True)
    pictures, names = biomass(cache)
    size, kinds, sums = WIDTH*HEIGHT, {}, {}
    index = cells(4000, next(iter(pictures.values())).shape)
    lost = 0
    for code, a in pictures.items():
        kind = SPECIES.get(code) or GENERA.get(names[code][0])
        total = gather(a, index, size)
        if kind is None:
            lost += total.sum()
            continue
        sums[kind] = sums.get(kind, 0) + total
    sums = {k: v/HEAVY.get(k, 1) for k, v in sums.items()}
    order = sorted(sums, key=lambda k: -sums[k].sum())
    mass = np.stack([sums[k] for k in order], 1)
    print('kinds', len(order), 'left out', round(lost/(mass.sum()+lost)*100, 2), '%')
    evh = heights(cache)
    at = cells(500, evh.shape)
    count = gather(np.ones(evh.shape), at, size)
    tree, shrub = (evh > 100) & (evh < 200), (evh > 200) & (evh < 300)
    trees, shrubs = gather(tree, at, size), gather(shrub, at, size)
    wild = trees + shrubs + gather((evh > 300) & (evh < 400), at, size)
    tall = gather(np.where(tree, evh-100, 0), at, size)/np.maximum(1, trees)
    brush = gather(np.where(shrub, (evh-200)/10, 0), at, size)/np.maximum(1, shrubs)
    share = shrubs/np.maximum(1, wild)
    land = (count > 0) & (wild > count*.004) | (mass.sum(1) > 0)
    mean = mass.sum(1)/np.maximum(1, gather(np.ones(next(iter(pictures.values())).shape), index, size))
    known = mean >= BARE
    mix = np.where(known[:, None], mass/np.maximum(1e-6, mass.sum(1, keepdims=True)), 0)
    ids = np.flatnonzero(land)
    features = np.concatenate([np.sqrt(mix), np.stack([tall/28, share*.7, np.minimum(brush, 4)/5], 1)], 1)[ids]
    label, centres = cluster(features, np.minimum(1, .15+trees[ids]/300))
    grid = np.zeros(size, np.uint8)
    grid[ids] = label+1
    table = []
    for k in range(KINDS):
        mine = ids[label == k]
        m = mix[mine].sum(0)/max(1, known[mine].sum())*(known[mine].mean() > .5)
        top = [(order[i], round(float(m[i])*100)) for i in np.argsort(-m) if m[i] >= .02]
        weight = lambda a, w: float((a[mine]*w[mine]).sum()/max(1, w[mine].sum()))
        table.append([round(weight(tall, trees), 1), round(weight(share, wild), 2), round(weight(brush, shrubs), 1), dict(top)])
    payload = dict(west=WEST, north=NORTH, dx=DX, dy=DY, width=WIDTH, height=HEIGHT, stands=table, runs=encode(grid.reshape(HEIGHT, WIDTH)))
    target = Path(__file__).resolve().parents[1]/'public/assets/woods.json'
    target.write_bytes((json.dumps(payload, separators=(',', ':'))+'\n').encode())
    print(target, target.stat().st_size, 'explained', round(1-float(((np.sqrt(mix[ids])-centres[label][:, :len(order)])**2).sum()/((np.sqrt(mix[ids])-np.sqrt(mix[ids]).mean(0))**2).sum()), 3))


if __name__ == '__main__':
    main()
