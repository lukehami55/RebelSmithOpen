"""What streets are made of and since when, as the federal inventory says (FHWA HPMS 2024, public domain): one static file per z7 shard the
game reads by byte ranges (src/data/pave-facts.js), the container of pack.py.

python -I tools/roads/pave.py HPMS_DIR OUTDIR      HPMS_DIR/<fips>.csv.gz as tools/roads/pave_fetch.py leaves them

Bucket JSON: {r:[[system, stone, year, worn], ...], l:[[r, x, y, dx, dy, ...], ...]}
  system: functional system 1..7. stone: 1 loose, 2 asphalt, 3 concrete, 4 asphalt over a jointed concrete road, 0 unsaid.
  year: of the last building or improvement: 0 unsaid, 1 before 2008, then 2 for 2008 to 2010 and so on in threes. worn: 1 where rough or cracked.
  x,y: steps of 1e-5 degree east of the bucket's west edge and south of its north edge; a line reaches one point past the bucket's rim.
Sections that say the same and follow on from each other are one line, thinned to 8 m. The same inputs give the same bytes.
"""
import csv, gzip, json, math, os, re, struct, sys
from collections import defaultdict
from multiprocessing import Pool

Z, SZ = 12, 7
SIDE, RIM, THIN = 1 << (Z - SZ), 45.0, 8.0
STONE = {1: 1, 2: 2, 6: 2, 8: 2, 7: 4, 3: 3, 4: 3, 5: 3, 9: 3, 10: 3}
csv.field_size_limit(10**9)


def year(row):
    y = max([int(v[:4]) for v in (row['year_last_improvement'], row['year_last_construction']) if v[:4].isdigit()] or [0])
    return 0 if not 1900 < y <= 2025 else 1 if y < 2008 else 2 + (y - 2008) // 3


def worn(row):
    try:
        iri = float(row['iri'] or 0)
    except ValueError:
        iri = 0
    try:
        cracked = float(row['cracking_percent'] or 0)
    except ValueError:
        cracked = 0
    return int(iri > 170 or cracked > 20)


def thin(p):
    keep, stack = {0, len(p) - 1}, [(0, len(p) - 1)]
    k = math.cos(math.radians(p[0][1] * 1e-5)) * 1.1132
    while stack:
        a, b = stack.pop()
        ax, ay = p[a]
        dx, dy = (p[b][0] - ax) * k, (p[b][1] - ay) * 1.1113
        l, best, at = dx * dx + dy * dy, THIN, -1
        for i in range(a + 1, b):
            x, y = (p[i][0] - ax) * k, (p[i][1] - ay) * 1.1113
            t = max(0, min(1, (x * dx + y * dy) / l)) if l else 0
            d = math.hypot(x - dx * t, y - dy * t)
            if d > best:
                best, at = d, i
        if at >= 0:
            keep.add(at)
            stack += [(a, at), (at, b)]
    return [p[i] for i in sorted(keep)]


def chains(lines):
    """Lines of one kind joined end to end where exactly two of them meet."""
    ends = defaultdict(list)
    for i, p in enumerate(lines):
        ends[p[0]].append(i)
        ends[p[-1]].append(i)
    used, out = [False] * len(lines), []
    for i, p in enumerate(lines):
        if used[i]:
            continue
        used[i] = True
        p = list(p)
        for _ in (0, 1):
            while True:
                q = ends[p[-1]]
                k = [j for j in q if not used[j]]
                if len(q) != 2 or not k:
                    break
                used[k[0]] = True
                o = lines[k[0]]
                p += o[1:] if o[0] == p[-1] else o[::-1][1:]
            p.reverse()
        out.append(p)
    return out


def tile(x, y):
    n, r = 2**Z, math.radians(y * 1e-5)
    return (x * 1e-5 + 180) / 360 * n, (1 - math.asinh(math.tan(r)) / math.pi) / 2 * n


def corner(x, y):
    n = 2**Z
    return x / n * 360 - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n))))


def state(path):
    kinds = defaultdict(list)
    for row in csv.DictReader(gzip.open(path, 'rt')):
        s = row['surface_type']
        what = (int(row['f_system'] or 0), STONE.get(int(float(s)), 0) if s else 0, year(row), worn(row))
        if not (what[1] or what[2]):
            continue
        for part in re.findall(r'\(([^()]+)\)', row['line']):
            p = []
            for q in part.split(','):
                q = q.split()
                v = (round(float(q[0]) * 1e5), round(float(q[1]) * 1e5))
                if not p or p[-1] != v:
                    p.append(v)
            if len(p) > 1:
                kinds[what].append(p)
    out = defaultdict(list)
    for what, lines in sorted(kinds.items()):
        for p in chains(lines):
            p = thin(p)
            seen = defaultdict(list)
            for i in range(1, len(p)):
                a, b = tile(*p[i - 1]), tile(*p[i])
                pad = RIM / (40075016 * math.cos(math.radians(p[i][1] * 1e-5)) / 2**Z)
                for y in range(math.floor(min(a[1], b[1]) - pad), math.floor(max(a[1], b[1]) + pad) + 1):
                    for x in range(math.floor(min(a[0], b[0]) - pad), math.floor(max(a[0], b[0]) + pad) + 1):
                        seen[x, y].append(i)
            for key, at in seen.items():
                run = [p[at[0] - 1]]
                for n, i in enumerate(at):
                    if n and at[n - 1] != i - 1:
                        out[key].append((what, run))
                        run = [p[i - 1]]
                    run.append(p[i])
                out[key].append((what, run))
    return dict(out)


def main(src, dst):
    paths, shards = sorted(os.path.join(src, f) for f in os.listdir(src) if f.endswith('.csv.gz')), defaultdict(lambda: defaultdict(list))
    with Pool(4) as pool:
        for part in pool.imap(state, paths):
            for (x, y), lines in part.items():
                shards[x >> (Z - SZ), y >> (Z - SZ)][x, y] += lines
    os.makedirs(dst, exist_ok=True)
    names, total = [], 0
    for (sx, sy), buckets in sorted(shards.items()):
        index, bodies, at = [0] * (SIDE * SIDE * 2), [], 8 + SIDE * SIDE * 8
        for (x, y), lines in sorted(buckets.items(), key=lambda q: (q[0][1], q[0][0])):
            west, north = corner(x, y)
            w, n = round(west * 1e5), round(north * 1e5)
            rows = sorted({what for what, _ in lines})
            place = {what: i for i, what in enumerate(rows)}
            packed = []
            for what, p in lines:
                q, px, py = [place[what]], w, n
                for a, b in p:
                    q += [a - px, py - b]
                    px, py = a, b
                packed.append(q)
            body = gzip.compress(json.dumps({'r': rows, 'l': sorted(packed)}, separators=(',', ':')).encode(), 9, mtime=0)
            i = ((y % SIDE) * SIDE + x % SIDE) * 2
            index[i], index[i + 1] = at, len(body)
            at += len(body)
            bodies.append(body)
        with open(os.path.join(dst, f'{SZ}-{sx}-{sy}.rfx'), 'wb') as f:
            f.write(b'RFX1' + struct.pack('<I', Z | SZ << 8) + struct.pack(f'<{len(index)}I', *index) + b''.join(bodies))
        names.append(f'{sx}-{sy}')
        total += at
    with open(os.path.join(dst, 'manifest.json'), 'w') as f:
        json.dump({'zoom': Z, 'shard': SZ, 'source': 'FHWA HPMS 2024', 'shards': names}, f, separators=(',', ':'))
    print(len(names), 'shards', round(total / 1e6, 1), 'MB')


if __name__ == '__main__':
    main(*sys.argv[1:3])
