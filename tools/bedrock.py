"""What the country is made of, for the rock kit: the USGS State Geologic Map Compilation (Data Series 1052, public domain) as a small
raster of ten kinds. Rebuild with pyogrio and rasterio (numpy with them); no runtime dependencies.

    python tools/bedrock.py <path to USGS_StateGeologicMapCompilation_ver1.1.gdb>
"""
import base64
import json
import re
import sys
from pathlib import Path

import numpy as np
import pyogrio
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.warp import transform

# Order matters: the first pattern a name matches is its kind. Names are the unit's first rock (MAJOR1); where a unit
# names none, its generalised one.
KINDS = ['none', 'loose', 'granite', 'gneiss', 'quartzite', 'basalt', 'rhyolite', 'limestone', 'sandstone', 'shale']
RULES = [
    ('loose', r'^(sand|gravel|clay|silt|coarse-detrital|fine-detrital|unconsolidated|peat|boulders|bentonite)$'),
    ('none', r'^(ice|water|dam|unknown|)$'),
    ('quartzite', r'quartzite|marble|metasandstone|metaconglomerate|novaculite|hornfels|granofels|banded-iron'),
    ('gneiss', r'gneiss|schist|phyll|slate|amphibolite|mylonite|migmatite|meta|greenstone|argillite|serpentin|tectonite|cataclasite|melange|calc-silicate|spilite'),
    ('basalt', r'basalt|andesite|gabbro|diabase|mafic|norite|troctolite|peridotite|dunite|pyroxenite|hornblendite|basanite|komatiite|lamprophyre|kimberlite'),
    ('granite', r'grani|plutonic|intrusive|diorite|tonalite|monzo|syenit|syeno|charnockite|pegmatite|anorthosite|trondhjemite|aplite|alaskite'),
    ('rhyolite', r'rhyolite|felsic-volcanic|dacite|trachyte|latite|volcanic|phonolite|igneous|felsic-hypabyssal|hypabyssal'),
    ('sandstone', r'sandstone|arenite|arkose|conglomerate|graywacke|mixed-clastic|^clastic|sedimentary-breccia'),
    ('limestone', r'limestone|dolostone|carbonate|chert|chalk|coquina|gypsum|anhydrite|chemical'),
    ('shale', r'shale|siltstone|mudstone|claystone|marl|sedimentary|evaporite|salt'),
]
WEST, NORTH, SCALE, FINE = -125, 49.6, 40, 4  # cells per degree; FINE: samples across each cell
WIDTH, HEIGHT = int(58.4 * SCALE), int(25.2 * SCALE)


def kind_of(name):
    name = (name or '').lower()
    for kind, pattern in RULES:
        if re.search(pattern, name):
            return KINDS.index(kind)
    return 1


info = pyogrio.read_info(sys.argv[1], layer='SGMC_Geology')
meta, _, shapes, fields = pyogrio.raw.read(sys.argv[1], layer='SGMC_Geology', columns=['MAJOR1', 'MAJOR2', 'GENERALIZED_LITH'])
fields = dict(zip(meta['fields'], fields))  # they come in the layer's own order


def unit_kind(first, second, general):
    kind = kind_of(first or (general or '').lower().replace('unconsolidated, undifferentiated', 'unconsolidated'))
    # Shale with beds of something harder: it is the hard beds that stand out of a slope.
    if KINDS[kind] == 'shale' and second and KINDS[kind_of(second)] in ('sandstone', 'limestone', 'quartzite'):
        return kind_of(second)
    return kind


kinds = [unit_kind(*row) for row in zip(fields['MAJOR1'], fields['MAJOR2'], fields['GENERALIZED_LITH'])]
# Burnt in the map's own equal-area metres at 500 m, then read at the middles of the finer samples.
import shapely  # noqa: E402
geometry = shapely.from_wkb(shapes)
x0, y0, x1, y1 = info['total_bounds']
step = 500
grid = rasterize(((g, k) for g, k in zip(geometry, kinds) if g is not None), out_shape=(int((y1 - y0) / step) + 1, int((x1 - x0) / step) + 1),
                 transform=from_origin(x0, y1, step, step), fill=0, dtype='uint8')
lon = WEST + (np.arange(WIDTH * FINE) + .5) / SCALE / FINE
votes = np.zeros((HEIGHT, WIDTH, len(KINDS)), 'uint8')
for row in range(HEIGHT * FINE):
    lat = np.full(lon.size, NORTH - (row + .5) / SCALE / FINE)
    xs, ys = transform('EPSG:4326', info['crs'], lon, lat)
    i, j = ((np.array(xs) - x0) / step).astype(int), ((y1 - np.array(ys)) / step).astype(int)
    ok = (i >= 0) & (j >= 0) & (i < grid.shape[1]) & (j < grid.shape[0])
    k = np.zeros(lon.size, int)
    k[ok] = grid[j[ok], i[ok]]
    np.add.at(votes, (row // FINE, np.arange(lon.size) // FINE, k), 1)
# Where anything solid holds a third of a cell the cell is that: a map of river gravel beside a gorge must not hide the gorge.
solid = votes[:, :, 2:]
cells = np.where(solid.sum(2) >= FINE * FINE / 3, solid.argmax(2) + 2, votes[:, :, :2].argmax(2)).astype('uint8')
flat = cells.ravel()
cuts = np.flatnonzero(np.diff(flat)) + 1
starts = np.concatenate([[0], cuts])
lengths = np.diff(np.concatenate([starts, [flat.size]]))
runs = bytearray()
for s, n in zip(starts, lengths):
    # Kind in the low four bits; a run up to 15 in the high ones, else 0 there and seven bits a byte after it.
    n = int(n)
    if n < 16:
        runs.append(flat[s] | n << 4)
        continue
    runs.append(flat[s])
    while n > 127:
        runs.append(n & 127 | 128)
        n >>= 7
    runs.append(n)
out = Path(__file__).resolve().parents[1] / 'public/assets/bedrock.json'
out.write_text(json.dumps({'kinds': KINDS, 'west': WEST, 'north': NORTH, 'width': WIDTH, 'height': HEIGHT, 'scale': SCALE,
                           'runs': base64.b64encode(bytes(runs)).decode()}, separators=(',', ':')) + '\n')
print(out.name, out.stat().st_size, 'bytes', {k: int((cells == i).sum()) for i, k in enumerate(KINDS)})
