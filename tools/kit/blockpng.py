"""Draw runtime-kit block records (tools/kit/tiled.mjs -> work/k1/blocks/<place>-records.json): pavement grey,
islands pale, white and yellow paint, block edges red.   python tools/kit/blockpng.py <place> <bx,bz> [px/m] [x0 z0 x1 z1 local]"""
import sys, json
from PIL import Image, ImageDraw
place, key = sys.argv[1], sys.argv[2]
S = float(sys.argv[3]) if len(sys.argv) > 3 else 2.0
R = {r['k']: r for r in json.load(open(f'work/k1/blocks/{place}-records.json'))}
bx, bz = map(int, key.split(','))
r = R[key]
U = r.get('core') or 512
x0, z0 = bx * U - 24, bz * U - 24
W = int((U + 48) * S)
if len(sys.argv) > 7:
    a, b, c, d = map(float, sys.argv[4:8]); x0, z0 = bx * U + a, bz * U + b; W = int((c - a) * S)
im = Image.new('RGB', (W, W), (70, 110, 60)); dr = ImageDraw.Draw(im)
P = lambda p: ((p[0] - x0) * S, (p[1] - z0) * S)
r = R[key]
for poly in r['pave']:
    dr.polygon([P(p) for p in poly['outer']], fill=(80, 80, 85))
    for h in poly['holes']: dr.polygon([P(p) for p in h], fill=(190, 185, 170))
for poly in r.get('islands', []):
    dr.polygon([P(p) for p in poly['outer']], fill=(230, 140, 40))
for T, col in ((r['white'], (250, 250, 250)), (r['yellow'], (240, 200, 40))):
    for i in range(0, len(T), 6):
        dr.polygon([P((T[i], T[i + 1])), P((T[i + 2], T[i + 3])), P((T[i + 4], T[i + 5]))], fill=col)
dr.rectangle([P((bx * U, bz * U)), P(((bx + 1) * U, (bz + 1) * U))], outline=(220, 30, 30))
out = f'work/k1/blocks/{place}-{key}.png'; im.save(out); print(out)
