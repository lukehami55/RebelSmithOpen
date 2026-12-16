"""Refresh selected fields without rematching HPMS or dropping neighbours in shared shards."""
import gzip
import json
import struct
from pathlib import Path

SIDE = 32
HEADER = 8 + SIDE * SIDE * 8


def buckets(path):
    if not path.exists():
        return {}
    data = path.read_bytes()
    if data[:8] != b'RFX1\x0c\x07\0\0':
        raise ValueError(path)
    return {i: data[o:o+n] for i, (o, n) in enumerate(struct.iter_unpack('<II', data[8:HEADER])) if n}


def ways(body):
    way = 0
    for delta, tags, hpms in body['w']:
        way += delta
        yield way, (tags, hpms)


def nodes(body):
    x = y = 0
    for i in range(0, len(body['n']), 3):
        dx, dy, tags = body['n'][i:i+3]
        x += dx
        y += dy
        yield (x, y, body['o'][tags].get('highway')), tags


def update(body, additions):
    # A profile may be shared by unrelated ways, nodes or islands. Never mutate it in place.
    profiles = {tuple(sorted(t.items())): i for i, t in enumerate(body['o'])}

    def profile(old, fields):
        tags = {**(body['o'][old] if old is not None else {}), **fields}
        key = tuple(sorted(tags.items()))
        if key not in profiles:
            profiles[key] = len(body['o'])
            body['o'].append(dict(key))
        return profiles[key]

    records = dict(ways(body))
    pins = list(nodes(body))
    positions = {p: i for i, (p, _) in enumerate(pins)}
    for part in additions:
        for way, (tags, _) in ways(part):
            old, hpms = records.get(way, (None, -1))
            records[way] = profile(old, part['o'][tags]), hpms
        for pos, tags in nodes(part):
            fields = part['o'][tags]
            if pos in positions:
                i = positions[pos]
                pins[i] = pos, profile(pins[i][1], fields)
            elif pos[2] in ('turning_circle', 'turning_loop'):
                positions[pos] = len(pins)
                pins.append((pos, profile(None, fields)))
    prev = 0
    body['w'] = []
    for way, (tags, hpms) in sorted(records.items()):
        body['w'].append([way - prev, tags, hpms])
        prev = way
    px = py = 0
    body['n'] = []
    for (x, y, _), tags in sorted(pins, key=lambda p: (p[0][0], p[0][1], p[1])):
        body['n'].extend((x-px, y-py, tags))
        px, py = x, y
    return body


def encode(data):
    return json.dumps(data, separators=(',', ':'), ensure_ascii=False).encode()


def merge(base, output, *details):
    base, output = Path(base), Path(output)
    parts = sorted(map(Path, details), key=lambda p: p.name)
    if not parts or output.resolve() in [p.resolve() for p in [base, *parts]]:
        raise ValueError('Supply one or more detail packs and a separate output directory')
    manifests = [json.loads((p/'manifest.json').read_bytes()) for p in parts]
    dates = {m['osm'] for m in manifests}
    if len(dates) != 1 or any(m['hpms'] is not None for m in manifests):
        raise ValueError('Expected same-date --details-only packs')
    manifest = json.loads((base/'manifest.json').read_bytes())
    manifest['details'] = {'osm': dates.pop(), 'regions': [p.name for p in parts]}
    base_names = set(manifest['shards'])
    names = base_names.union(*(m['shards'] for m in manifests))
    manifest['shards'] = sorted(names, key=lambda s: tuple(map(int, s.split('-'))))
    output.mkdir(parents=True, exist_ok=True)
    sizes = []
    for name in manifest['shards']:
        file = '7-' + name + '.rfx'
        blobs = buckets(base/file) if name in base_names else {}
        if name in base_names and not blobs:
            raise ValueError(f'Missing or empty base shard: {base/file}')
        layers = []
        for p, m in zip(parts, manifests):
            if name in m['shards']:
                layer = buckets(p/file)
                if not layer:
                    raise ValueError(f'Missing or empty detail shard: {p/file}')
                layers.append(layer)
        for key in sorted(set().union(*layers)):
            raw = gzip.decompress(blobs[key]) if key in blobs else b''
            body = json.loads(raw) if raw else dict(o=[], h=[], w=[], n=[], i=[])
            nw, nn = len(body['w']), len(body['n'])
            update(body, (json.loads(gzip.decompress(layer[key])) for layer in layers if key in layer))
            merged = encode(body)
            manifest['ways'] += len(body['w']) - nw
            manifest['nodes'] += (len(body['n']) - nn) // 3
            manifest['bytes_raw'] += len(merged) - len(raw)
            blobs[key] = gzip.compress(merged, 9, mtime=0)
        data = bytearray(b'RFX1\x0c\x07\0\0' + bytes(HEADER-8))
        for i, blob in sorted(blobs.items()):
            struct.pack_into('<II', data, 8+i*8, len(data), len(blob))
            data.extend(blob)
        (output/file).write_bytes(data)
        sizes.append(len(data))
    manifest.update(bytes=sum(sizes), largest=max(sizes))
    (output/'manifest.json').write_bytes(encode(manifest))
    print({k: v for k, v in manifest.items() if k != 'shards'})
