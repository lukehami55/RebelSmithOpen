"""Step 2 of the road-attribute build: match the federal inventory (HPMS) to OSM ways by geometry, bucket everything on a fixed
Earth grid and write the static files the game reads (public/roads/<version>/).

python -I tools/roads/pack.py OSM.pkl HPMS_DIR OUTDIR --osm-date YYYY-MM-DD [--bbox w,s,e,n]

Grid: web-mercator z12 buckets (about 6.9 km at 45 N), packed into one file per z7 shard (32 x 32 buckets):
  'RFX1' u32(zoom 12 | shard zoom 7 << 8) then 1024 x (u32 offset, u32 length) row-major, then gzip'd JSON buckets.
A bucket holds every kept way that passes through it (or within 30 m of it), every kept node inside it, every island touching it.
Bucket JSON: {o:[tag objects], h:[HPMS rows (see HPMS_FIELDS)], w:[[way id delta, o, hpms]], n:[dx,dy,o, ...] (nodes sorted by x then y, deltas),
  i:[[o, [x,y,dx,dy,...]]] (island outlines, deltas after the first point)}
  hpms is -1 (none), an index into h, or runs [[x0,y0,x1,y1,h],...] where one way crosses several inventory sections.
  x,y: micro-degrees east of the bucket's west edge and south of its north edge.
Everything is sorted and gzip'd with mtime 0: the same inputs give the same bytes.
"""
import csv, glob, gzip, json, math, os, pickle, struct, sys, time
from collections import defaultdict

import numpy as np
import shapely
from pyproj import Transformer

Z, SZ = 12, 7
csv.field_size_limit(2**31 - 1)
SIDE = 1 << (Z - SZ)
NODE_HIGHWAY = {'crossing', 'traffic_signals', 'stop', 'give_way', 'mini_roundabout', 'turning_circle', 'turning_loop', 'traffic_calming'}
# Carried by Overture already (speed_limits, flags, level): used here to match, not shipped.
DROP = {'highway', 'maxspeed', 'bridge', 'layer', 'button_operated', 'traffic_signals:sound', 'traffic_signals:vibration'}
HPMS_FIELDS = ['f', 'ft', 'L', 'dl', 'lw', 'mt', 'mw', 'st', 'sr', 'sl', 'tl', 'tr', 'pk', 'a', 'df', 'sp', 'ac', 'bs']
CSV_FIELDS = ['f_system', 'facility_type', 'through_lanes', 'dir_through_lanes', 'lane_width', 'median_type', 'median_width', 'shoulder_type',
              'shoulder_width_r', 'shoulder_width_l', 'turn_lanes_l', 'turn_lanes_r', 'peak_parking', 'aadt', 'dir_factor', 'speed_limit',
              'access_control', 'structure_type']
FEET = {'lane_width', 'median_width', 'shoulder_width_r', 'shoulder_width_l'}
# Functional systems HPMS gives each class of mapped street, give or take one.
SYSTEM = {'motorway': (1, 2), 'trunk': (1, 3), 'primary': (2, 4), 'secondary': (3, 5), 'tertiary': (4, 6), 'unclassified': (5, 7),
          'residential': (6, 7), 'living_street': (7, 7), 'road': (3, 7), 'busway': (3, 7)}
STEP = 30.0           # metres between samples along a way
REACH, REACH_DIV = 12.0, 35.0  # a carriageway of a divided road may lie far from the inventory's single line
RUN = 500.0           # longest run of one section kept as one chord


def mercator(lon, lat, z):
    n = 2 ** z
    x = (lon + 180) / 360 * n
    r = np.radians(lat)
    y = (1 - np.log(np.tan(r) + 1 / np.cos(r)) / math.pi) / 2 * n
    return x, y


def tile_west_north(x, y, z):
    n = 2 ** z
    return x / n * 360 - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n))))


def two(f):
    # two significant digits: a count of traffic is no truer than that
    k = 10 ** max(0, int(math.log10(f)) - 1)
    return int(round(f / k) * k)


def num(v, feet=False, sig=False):
    if v in ('', None):
        return None
    f = float(v)
    if f <= 0:
        return None
    return round(f * .3048, 1) if feet else two(f) if sig else (int(f) if f == int(f) else round(f, 2))


def load_hpms(folder, bbox):
    rows, wkts, prof_of, profiles = [], [], {}, []
    for path in sorted(glob.glob(os.path.join(folder, 'hpms-*.csv.gz'))):
        with gzip.open(path, 'rt', encoding='utf-8', newline='') as f:
            for r in csv.DictReader(f):
                line = r['line']
                if not line or line == 'null':
                    continue
                if bbox:
                    c = line[line.index('(') :].lstrip('(').split(',')[0].split()
                    lon, lat = float(c[0]), float(c[1])
                    if not (bbox[0] - .1 < lon < bbox[2] + .1 and bbox[1] - .1 < lat < bbox[3] + .1):
                        continue
                p = tuple(num(r[k], k in FEET, k == 'aadt') for k in CSV_FIELDS)
                if p[2] is None and p[13] is None and p[5] is None:
                    continue
                i = prof_of.get(p)
                if i is None:
                    i = prof_of[p] = len(profiles)
                    profiles.append(p)
                rows.append(i)
                wkts.append(line)
        print('hpms', os.path.basename(path), len(rows), flush=True)
    geoms = shapely.from_wkt(np.array(wkts, dtype=object))
    parts, pidx = shapely.get_parts(geoms, return_index=True)
    coords, cidx = shapely.get_coordinates(parts, return_index=True)
    same = cidx[1:] == cidx[:-1]
    a, b = coords[:-1][same], coords[1:][same]
    sec = np.array(rows, dtype=np.int32)[pidx[cidx[:-1][same]]]
    return profiles, a, b, sec


def project(tr, lonlat):
    x, y = tr.transform(lonlat[:, 0], lonlat[:, 1])
    return np.column_stack([x, y])


def main():
    if sys.argv[1] == '--merge-details':
        import runpy
        runpy.run_path(os.path.join(os.path.dirname(__file__), 'road_details.py'))['merge'](*sys.argv[2:])
        return
    osm_path, hpms_dir, out = sys.argv[1:4]
    opt = {sys.argv[i]: sys.argv[i + 1] for i in range(4, len(sys.argv) - 1, 2)}
    bbox = [float(v) for v in opt['--bbox'].split(',')] if '--bbox' in opt else None
    t0 = time.time()
    tr = Transformer.from_crs('EPSG:4326', 'EPSG:5070', always_xy=True)
    d = pickle.load(open(osm_path, 'rb'))
    tags = [dict(p) for p in d['profiles']]
    w_id, w_prof, w_off, w_xy = (np.frombuffer(a, dtype=t) for a, t in zip(d['ways'], ('i8', 'i4', 'i8', 'i4')))
    lonlat = w_xy.reshape(-1, 2) / 1e7
    nw = len(w_id)
    print('ways', nw, 'vertices', len(lonlat), f'{time.time() - t0:.0f} s', flush=True)

    # ---- the inventory, matched by geometry -------------------------------------------------------------------------------
    details = hpms_dir == '--details-only'
    if details:
        tags = [{k: v for k, v in t.items() if k in ('surface', 'embankment', 'tunnel', 'diameter', 'tactile_paving', 'highway')} for t in tags]
    profiles, ha, hb, hsec = ([], [], [], []) if details else load_hpms(hpms_dir, bbox)
    hpms_of_way = [None] * nw
    if len(ha):
        HA, HB = project(tr, ha), project(tr, hb)
        print('hpms segments', len(HA), f'{time.time() - t0:.0f} s', flush=True)
        cls = np.array([tags[p].get('highway', '').replace('_link', '') for p in w_prof], dtype=object)
        link = np.array(['_link' in tags[p].get('highway', '') for p in w_prof])
        oneway = np.array([tags[p].get('oneway') in ('yes', '-1', '1', 'true') or tags[p].get('junction') == 'roundabout' or tags[p].get('highway') == 'motorway'
                           for p in w_prof])
        lo = np.array([SYSTEM.get(c, (0, 0))[0] for c in cls]); hi = np.array([SYSTEM.get(c, (0, 0))[1] for c in cls])
        first, last = w_off[:-1], w_off[1:]
        HF, HFT = np.array([p[0] or 9 for p in profiles]), np.array([p[1] or 0 for p in profiles])
        tree = shapely.STRtree(shapely.linestrings(np.stack([HA, HB], axis=1)))
        print('tree', f'{time.time() - t0:.0f} s', flush=True)
        inv = Transformer.from_crs('EPSG:5070', 'EPSG:4326', always_xy=True)
        WCH = 500_000
        for w0 in range(0, nw, WCH):
            w1 = min(nw, w0 + WCH)
            v0, v1 = first[w0], last[w1 - 1]
            XY = project(tr, lonlat[v0:v1])
            f0, l0 = first[w0:w1] - v0, last[w0:w1] - v0
            # samples along every way that the inventory may describe
            seg = np.hypot(*(XY[1:] - XY[:-1]).T)
            seg[l0[:-1] - 1] = 0  # no length from one way to the next
            G = np.concatenate([[0], np.cumsum(seg)])
            L = G[l0 - 1] - G[f0]
            n = np.where((lo[w0:w1] > 0) & (L > 2), np.maximum(3, np.ceil(L / STEP)), 0).astype(np.int64)
            way_of = np.repeat(np.arange(w1 - w0), n)
            k = np.arange(n.sum()) - np.repeat(np.cumsum(n) - n, n)
            t = G[f0[way_of]] + (k + .5) / n[way_of] * L[way_of]
            j = np.clip(np.searchsorted(G, t, 'right') - 1, f0[way_of], l0[way_of] - 2)
            u = ((t - G[j]) / np.maximum(seg[j], 1e-9))[:, None]
            P = XY[j] + (XY[j + 1] - XY[j]) * u
            D = (XY[j + 1] - XY[j]) / np.maximum(seg[j], 1e-9)[:, None]
            best = np.full(len(P), -1, dtype=np.int64)
            CH = 2_000_000
            for c0 in range(0, len(P), CH):
                pp = P[c0:c0 + CH]
                pi, si = tree.query(shapely.points(pp), predicate='dwithin', distance=REACH_DIV)
                a, b = HA[si], HB[si]
                ab = b - a
                ll = np.maximum(np.hypot(*ab.T), 1e-9)
                q = pp[pi]
                tt = np.clip(((q - a) * ab).sum(1) / ll ** 2, 0, 1)
                dist = np.hypot(*(a + ab * tt[:, None] - q).T)
                w = w0 + way_of[c0 + pi]
                f, ft = HF[hsec[si]], HFT[hsec[si]]
                cos = np.abs((ab / ll[:, None] * D[c0 + pi]).sum(1))
                reach = np.where(oneway[w] & (ft == 2), REACH_DIV, REACH)
                ok = (cos > .9) & (dist <= reach) & ((ft == 4) == link[w]) & (link[w] | ((f >= lo[w] - 1) & (f <= hi[w] + 1)))
                score = dist + np.where((f < lo[w]) | (f > hi[w]), 8, 0)
                pi, si, score = pi[ok], si[ok], score[ok]
                order = np.lexsort((si, score, pi))
                pi, si = pi[order], si[order]
                firsts = np.r_[True, pi[1:] != pi[:-1]]
                best[c0 + pi[firsts]] = hsec[si[firsts]]
            # per way: one section, runs of sections, or none
            bounds = np.r_[0, np.cumsum(n)]
            for li in np.nonzero(n)[0]:
                wi = w0 + li
                s = best[bounds[li]:bounds[li + 1]]
                hit = s[s >= 0]
                if len(hit) < len(s) * .5:
                    continue
                if len(np.unique(hit)) == 1:
                    hpms_of_way[wi] = int(hit[0])
                    continue
                # a lone sample unlike both neighbours is noise
                s = s.copy()
                for i in range(1, len(s) - 1):
                    if s[i] != s[i - 1] and s[i - 1] == s[i + 1]:
                        s[i] = s[i - 1]
                runs, start = [], 0
                step = L[li] / len(s)
                for i in range(1, len(s) + 1):
                    if i == len(s) or s[i] != s[start] or (i - start) * step >= RUN:
                        if s[start] >= 0:
                            runs.append((bounds[li] + start, bounds[li] + i - 1, int(s[start])))
                        start = i
                if len({r[2] for r in runs}) == 1:
                    hpms_of_way[wi] = runs[0][2]
                    continue
                ends = np.array([[P[r[0]], P[r[1]]] for r in runs]).reshape(-1, 2)
                lon, lat = inv.transform(ends[:, 0], ends[:, 1])
                hpms_of_way[wi] = [(lon[2 * i], lat[2 * i], lon[2 * i + 1], lat[2 * i + 1], r[2]) for i, r in enumerate(runs)]
            print('  matched ways to', w1, 'samples', len(P), f'{time.time() - t0:.0f} s', flush=True)
        print('matched ways', sum(h is not None for h in hpms_of_way), f'{time.time() - t0:.0f} s', flush=True)

    # ---- buckets ------------------------------------------------------------------------------------------------------------
    def keep(wi):
        tg = tags[w_prof[wi]]
        return hpms_of_way[wi] is not None or any(k not in DROP and k not in ('oneway', 'service', 'junction') for k in tg)

    kept = np.array([keep(wi) for wi in range(nw)], dtype=bool)
    pts, owner = [], []
    for wi in np.nonzero(kept)[0]:
        c = lonlat[w_off[wi]:w_off[wi + 1]]
        if len(c) > 1:  # densify long edges to 100 m
            seglen = np.hypot((c[1:, 0] - c[:-1, 0]) * 78000, (c[1:, 1] - c[:-1, 1]) * 111000)
            extra = [c[i] + (c[i + 1] - c[i]) * f for i in np.nonzero(seglen > 100)[0] for f in np.arange(1, math.ceil(seglen[i] / 100)) / math.ceil(seglen[i] / 100)]
            if extra:
                c = np.vstack([c, extra])
        pts.append(c)
        owner.append(np.full(len(c), wi))
    pts, owner = (np.vstack(pts), np.concatenate(owner)) if pts else (np.empty((0, 2)), np.empty(0, dtype=np.int64))
    keys = set()
    m = 30 / 111000
    for dx, dy in ((-m, -m), (-m, m), (m, -m), (m, m), (0, 0)):
        x, y = mercator(pts[:, 0] + dx / np.cos(np.radians(pts[:, 1])), pts[:, 1] + dy, Z)
        kk = np.unique(owner * (1 << 28) + (x.astype(np.int64) << 14) + y.astype(np.int64))
        keys.update(kk.tolist())
    buckets = defaultdict(lambda: {'w': [], 'n': [], 'i': []})
    for k in keys:
        wi, b = k >> 28, k & ((1 << 28) - 1)
        buckets[(b >> 14, b & 16383)]['w'].append(int(wi))
    n_id, n_prof, n_xy = (np.frombuffer(a, dtype=t) for a, t in zip(d['nodes'], ('i8', 'i4', 'i4')))
    nll = n_xy.reshape(-1, 2) / 1e7
    if len(nll):
        x, y = mercator(nll[:, 0], nll[:, 1], Z)
        for i in range(len(n_id)):
            if details and not ('tactile_paving' in tags[n_prof[i]] or tags[n_prof[i]].get('highway') in ('turning_circle', 'turning_loop')):
                continue
            buckets[(int(x[i]), int(y[i]))]['n'].append(i)
    i_id, i_prof, i_off, i_xy = (np.frombuffer(a, dtype=t) for a, t in zip(d['islands'], ('i8', 'i4', 'i8', 'i4')))
    ill = i_xy.reshape(-1, 2) / 1e7
    for ii in range(0 if details else len(i_id)):
        c = ill[i_off[ii]:i_off[ii + 1]]
        if len(c) == 0:
            continue
        x, y = mercator(c[:, 0], c[:, 1], Z)
        for b in set(zip(x.astype(int).tolist(), y.astype(int).tolist())):
            buckets[b]['i'].append(ii)
    if bbox:
        x0, y1 = mercator(np.array([bbox[0]]), np.array([bbox[1]]), Z)
        x1, y0 = mercator(np.array([bbox[2]]), np.array([bbox[3]]), Z)
        buckets = {b: v for b, v in buckets.items() if x0[0] - 1 <= b[0] <= x1[0] + 1 and y0[0] - 1 <= b[1] <= y1[0] + 1}
    print('buckets', len(buckets), f'{time.time() - t0:.0f} s', flush=True)

    # ---- files --------------------------------------------------------------------------------------------------------------
    os.makedirs(out, exist_ok=True)
    shards = defaultdict(dict)
    stats = {'ways': 0, 'nodes': 0, 'islands': 0, 'bytes_raw': 0}
    for (bx, by) in sorted(buckets):
        v = buckets[(bx, by)]
        west, north = tile_west_north(bx, by, Z)
        rel = lambda lon, lat: (round((lon - west) * 1e6), round((north - lat) * 1e6))
        o_list, o_of, h_list, h_of = [], {}, [], {}

        def oi(p):
            if p not in o_of:
                o_of[p] = len(o_list)
                o_list.append({k: v for k, v in tags[p].items() if k not in DROP or k == 'highway' and v in NODE_HIGHWAY})
            return o_of[p]

        def hi_(s):
            if s not in h_of:
                h_of[s] = len(h_list)
                h_list.append(list(profiles[s]))
            return h_of[s]

        W, prev = [], 0
        for wi in sorted(v['w'], key=lambda i: w_id[i]):
            h = hpms_of_way[wi]
            hv = -1 if h is None else hi_(h) if isinstance(h, int) else [[*(round(v / 10) * 10 for v in (*rel(a, b), *rel(c, e))), hi_(s)] for a, b, c, e, s in h]
            W.append([int(w_id[wi]) - prev, oi(int(w_prof[wi])), hv])
            prev = int(w_id[wi])
        N, px, py = [], 0, 0
        for x, y, o in sorted((*rel(*nll[i]), oi(int(n_prof[i]))) for i in v['n']):
            N += [x - px, y - py, o]
            px, py = x, y
        I = []
        for ii in sorted(v['i'], key=lambda i: (i_off[i + 1] - i_off[i], *rel(*ill[i_off[i]]), int(i_id[i]))):
            pts = [rel(*p) for p in ill[i_off[ii]:i_off[ii + 1]]]
            ring = [*pts[0]] + [c for a, b in zip(pts, pts[1:]) for c in (b[0] - a[0], b[1] - a[1])]
            I.append([oi(int(i_prof[ii])), ring])
        body = json.dumps({'o': o_list, 'h': h_list, 'w': W, 'n': N, 'i': I}, separators=(',', ':'), ensure_ascii=False).encode()
        stats['ways'] += len(W); stats["nodes"] += len(N) // 3; stats['islands'] += len(I); stats['bytes_raw'] += len(body)
        shards[(bx >> (Z - SZ), by >> (Z - SZ))][(bx % SIDE, by % SIDE)] = gzip.compress(body, 9, mtime=0)
    names, sizes = [], []
    for (sx, sy) in sorted(shards):
        blobs = shards[(sx, sy)]
        head = bytearray(b'RFX1' + struct.pack('<I', Z | SZ << 8) + bytes(8 * SIDE * SIDE))
        data = bytearray()
        for (x, y) in sorted(blobs, key=lambda q: (q[1], q[0])):
            struct.pack_into('<II', head, 8 + 8 * (y * SIDE + x), len(head) + len(data), len(blobs[(x, y)]))
            data += blobs[(x, y)]
        name = f'{SZ}-{sx}-{sy}.rfx'
        with open(os.path.join(out, name), 'wb') as f:
            f.write(head + data)
        names.append(f'{sx}-{sy}'); sizes.append(len(head) + len(data))
    manifest = {'format': 'RFX1', 'zoom': Z, 'shardZoom': SZ, 'osm': opt.get('--osm-date', ''), 'hpms': None if details else 2024, 'hpmsFields': HPMS_FIELDS,
                'shards': names, 'bytes': sum(sizes), 'largest': max(sizes) if sizes else 0, **stats}
    with open(os.path.join(out, 'manifest.json'), 'w') as f:
        json.dump(manifest, f, separators=(',', ':'))
    print(json.dumps({k: v for k, v in manifest.items() if k != 'shards'}), f'{time.time() - t0:.0f} s', flush=True)


if __name__ == '__main__':
    main()
