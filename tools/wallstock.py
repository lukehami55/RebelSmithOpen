"""What large public buildings are built of, county by county: public/assets/wallstock.json, read by src/gen/buildings/wall-stock.js.

    python tools/wallstock.py INPUTS

INPUTS holds, as published:
  DETAIL.EXE    National Register Information System, all listings to 2011 (National Park Service, public domain; nrhp.focus.nps.gov/natreg/docs,
                kept by the Internet Archive). A zip that unpacks itself: it is read here as a zip and never run. Wanted are the materials of the
                walls (MATD), the county (COUNTYD) and what the building was made for (HFUNCD, HSFUNCD).
  gaz.zip       Gazetteer of counties (Census Bureau, public domain)
  mat.csv, col.csv   buildings with building:material or building:colour (OpenStreetMap contributors, ODbL), from Overpass, split by "|":
                type, id, lat, lon, building, building:material, building:colour, ...

The register knows brick, stone and stucco or concrete and is fair to the country; map tags know how much of the brick is tan. No place is
listed: every cell is the mean of all that was counted within some 80 km. Shares of tan brick, stone and pale walls, sixteenths; the rest is red brick.
"""
import collections
import colorsys
import json
import math
import re
import struct
import sys
import zipfile
import zlib
from pathlib import Path

import numpy as np

from packed import pack

SRC = Path(sys.argv[1])
WEST, NORTH, WIDTH, HEIGHT, SCALE = -125, 49.5, 117, 51, 2
REACH, OWN = 80, 3
PRIOR = np.array([.45, .17, .2, .18]) * OWN
PUBLIC = {'university', 'college', 'dormitory', 'school', 'public', 'civic', 'government', 'library', 'courthouse', 'museum', 'hospital'}
STONE, PALE = {'40', '41', '42', '43', '44', '62'}, {'61', '65', '66'}
NAMED = dict(red='a0342a', maroon='800000', brown='8b5a3c', tan='d2b48c', beige='e8dcc0', white='f5f5f0', grey='909090', gray='909090', lightgrey='d3d3d3', lightgray='d3d3d3',
             orange='c8743c', yellow='e0c878', firebrick='b22222', burlywood='deb887', silver='c0c0c0', cream='efe6cc', darkred='8b0000', sienna='a0522d', wheat='f5deb3',
             sandybrown='f4a460', ivory='fffff0')


def table(name):
    """Rows of one dBase table inside the archive."""
    data = (SRC / 'DETAIL.EXE').read_bytes()
    at = data.rfind(b'PK\x03\x04', 0, data.find(name.encode()))
    size, _, n, extra = struct.unpack('<IIHH', data[at + 18:at + 30])
    b = zlib.decompress(data[at + 30 + n + extra:at + 30 + n + extra + size], -15)
    count, head, row = struct.unpack('<IHH', b[4:12])
    fields, o = [], 32
    while b[o] != 13:
        fields.append((b[o:o + 11].split(b'\0')[0].decode(), b[o + 16]))
        o += 32
    for k in range(count):
        r, p, d = b[head + k * row:head + (k + 1) * row], 1, {}
        if len(r) == row and r[:1] != b'*':
            for f, w in fields:
                d[f] = r[p:p + w].decode('latin1').strip()
                p += w
            yield d


def register():
    g, centre = zipfile.ZipFile(SRC / 'gaz.zip'), {}
    for line in g.read(g.namelist()[0]).decode('utf8').splitlines()[1:]:
        x = [v.strip() for v in line.split('\t')]
        centre[x[0] + '%04d' % int(x[1][2:])] = float(x[-2]), float(x[-1])
    county, use, seen = {r['REFNUM']: r['COUNTYCD'] for r in table('COUNTYD.DBF')}, collections.defaultdict(set), set()
    for t, f in ('HFUNCD.DBF', 'HFUNCCD'), ('HSFUNCD.DBF', 'HSFUNCCD'):
        for r in table(t):
            use[r['REFNUM']].add(r[f])
    for r in table('MATD.DBF'):
        ref, m = r['REFNUM'], r['MATCD']
        kind = 0 if m == '30' else 2 if m in STONE else 3 if m in PALE else None
        if kind is None or ref in seen or not r['MATYPECD'].startswith('WALL') or county.get(ref) not in centre:
            continue
        seen.add(ref)
        u = use[ref]
        # Colleges count most, then what else the public built: schools, libraries, courts, town halls, hospitals.
        w = 3 * bool(u & {'05B', '05E'}) + bool(u & {'05', '05A', '05B', '05C', '05D', '05E', '04', '04A', '04B', '04E', '04H', '04J', '06A', '12A'})
        if w:
            yield *centre[county[ref]], kind, w


def tone(c):
    c = NAMED.get(c.strip().lower(), c.strip().lower().lstrip('#'))
    if not re.fullmatch('[0-9a-f]{6}', c):
        return None
    r, g, b = (int(c[i:i + 2], 16) / 255 for i in (0, 2, 4))
    h, s, _ = colorsys.rgb_to_hsv(r, g, b)
    h, light = h * 360, .3 * r + .59 * g + .11 * b
    if s < .12:
        return 3 if light > .45 else None
    if (h < 24 or h > 340) and s > .3 and light < .62:
        return 0
    return (1 if light > .42 or h >= 30 else 0) if 15 <= h < 70 else None


def tagged():
    rows = {}
    for f in 'mat.csv', 'col.csv':
        for line in (SRC / f).read_text(encoding='utf8').splitlines():
            x = line.split('|')
            if len(x) < 9 or not x[2]:
                continue
            m, t = (x[5] or x[7] or x[8]).lower(), tone(x[6])
            kind = (1 if t in (1, 3) or 'cream' in m else 0) if re.match('"?(brick|masonry|cream)', m) else 2 if re.search('stone|granite|marble', m) else \
                3 if re.search('concrete|plaster|stucco|cement|adobe', m) else t if not m else None
            if kind is not None:
                rows[x[0] + x[1]] = float(x[2]), float(x[3]), kind, x[4] in PUBLIC
    # Where one keen mapper did a whole town, its many buildings do not outvote the country.
    crowd = collections.Counter((round(a / .02), round(b / .02)) for a, b, *_ in rows.values())
    for a, b, k, public in rows.values():
        yield a, b, k, (3.5 if public else .5) * crowd[round(a / .02), round(b / .02)] ** -.7


def field(points, lat, lon):
    a, b, k, w = points
    d = np.hypot((a - lat) * 111, (b - lon) * 111 * math.cos(math.radians(lat)))
    return np.bincount(k.astype(int), np.exp(-d / REACH) * (d < REACH * 6) * w, 4)


if __name__ == '__main__':
    reg, tag, cells = np.array(list(register())).T, np.array(list(tagged())).T, bytearray()
    print(reg.shape[1], 'listed,', tag.shape[1], 'tagged')
    for y in range(HEIGHT):
        for x in range(WIDTH):
            lat, lon = NORTH - (y + .5) / SCALE, WEST + (x + .5) / SCALE
            r, o = field(reg, lat, lon), field(tag, lat, lon)
            tan = (o[1] + 2) / (o[0] + o[1] + 8)
            v = np.array([r[0] * (1 - tan), r[0] * tan, r[2], r[3]]) + o + PRIOR
            v = np.minimum(15, np.round(v / v.sum() * 16)).astype(int)
            cells += bytes([v[1] << 4 | v[2]])
            cells += bytes([v[3]])
    planes = bytes(cells[0::2]) + bytes(cells[1::2])
    out = dict(source='National Register of Historic Places (NPS), OpenStreetMap contributors', west=WEST, north=NORTH, width=WIDTH, height=HEIGHT, scale=SCALE, runs=pack(planes))
    p = Path(__file__).parents[1] / 'public/assets/wallstock.json'
    p.write_text(json.dumps(out) + '\n', encoding='utf8', newline='\n')
    print(p.stat().st_size, 'bytes')
