"""The rock kit's pictures and stones, from Poly Haven scans (CC0). One 1024 px picture per face: green how light a spot is against the
mean of the scan, with its open cracks darkened, red and blue the relief across and up (chroma is kept at half size, which relief can
bear and lightness cannot). Colour is the kit's own (src/gen/rock/kinds.js).

    python tools/rock_assets.py <folder of the 1k jpg maps: name_diff.jpg, name_nor_gl.jpg, name_arm.jpg, and the stones: name.gltf, name.bin>
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

# In the order of SCANS in src/gen/rock/kinds.js.
SCANS = {'blocky': 'marble_cliff_06', 'bedded': 'cliff_side', 'columned': 'marble_cliff_01', 'shattered': 'marble_cliff_02', 'massive': 'marble_cliff_05'}
# The kit's blocks have cracks of their own: a scan full of them keeps only some of its contrast.
SOFT = {'blocky': .6, 'bedded': .85, 'columned': .7}
source, out = Path(sys.argv[1]), Path(__file__).resolve().parents[1] / 'public/assets/rock'
out.mkdir(exist_ok=True)
for name, scan in SCANS.items():
    def read(kind):
        return np.asarray(Image.open(source / f'{scan}_{kind}.jpg').convert('RGB').resize((1024, 1024), Image.LANCZOS), 'float32') / 255
    light = (read('diff') ** 2.2) @ np.array([.3, .59, .11], 'float32')
    # Broad stains would show how often the picture repeats.
    light /= gaussian_filter(light, 150, mode='wrap') ** .75
    light *= read('arm')[:, :, 0] ** .8
    light **= SOFT.get(name, 1)
    light /= light.mean()
    normal = read('nor_gl')
    pixels = np.stack([normal[:, :, 0], np.sqrt(np.clip(light, 0, 4)) / 2, normal[:, :, 1]], 2)
    path = out / f'{name}.webp'
    Image.fromarray((pixels * 255 + .5).astype('uint8')).save(path, quality=82, method=6)
    print(path.name, path.stat().st_size)

# The stones: how far each scan reaches from its middle along the corners of a ball of 162 points, in thousandths of its size. Read by
# src/gen/rock/materials.js.
STONES = ['namaqualand_boulder_03', 'namaqualand_boulder_04', 'namaqualand_boulder_05', 'boulder_01']


def ball():
    t = (1 + 5 ** .5) / 2
    p = np.array([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]])
    faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
             [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]
    points = [q / np.linalg.norm(q) for q in p]
    for _ in range(2):
        middle, cut = {}, []

        def half(a, b):
            key = (min(a, b), max(a, b))
            if key not in middle:
                m = points[a] + points[b]
                points.append(m / np.linalg.norm(m))
                middle[key] = len(points) - 1
            return middle[key]
        for a, b, c in faces:
            d, e, f = half(a, b), half(b, c), half(c, a)
            cut += [[a, d, f], [d, b, e], [f, e, c], [d, e, f]]
        faces = cut
    return np.array(points), faces


points, faces = ball()
stones = []
for name in STONES:
    gltf = json.loads((source / f'{name}.gltf').read_text())
    blob = (source / f'{name}.bin').read_bytes()

    def read(k):
        a = gltf['accessors'][k]
        v = gltf['bufferViews'][a['bufferView']]
        kind, width = {5126: ('<f4', 3), 5125: ('<u4', 1), 5123: ('<u2', 1)}[a['componentType']]
        return np.frombuffer(blob, kind, a['count'] * width, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, width)
    part = gltf['meshes'][0]['primitives'][0]
    xyz = read(part['attributes']['POSITION']).astype('float64')
    lo, hi = xyz.min(0), xyz.max(0)
    xyz = (xyz - (lo + hi) / 2) / (hi - lo) * 2
    far = np.linalg.norm(xyz, axis=1)
    way = xyz / far[:, None]
    # The skin about each corner, with the tightest cone that holds some of it.
    reach = [float(np.percentile(far[np.argsort(-(way @ q))[:24]], 60)) for q in points]
    stones.append([round(r * 1000) for r in reach])
(out / 'stones.json').write_text(json.dumps({'points': [[round(float(v), 5) for v in q] for q in points], 'faces': faces, 'stones': stones}, separators=(',', ':')) + '\n')
