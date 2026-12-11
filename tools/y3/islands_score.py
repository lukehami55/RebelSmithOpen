"""Scores the game's raised islands (tools/y3/probe.mjs --json) against the registered 2025 aerial and the roads-t paint labels.

Per island: area; pale fraction = share of the island whose aerial pixels are paler than the asphalt ring 1.5-5 m outside it
by more than 16 (a raised concrete island reads pale; a flush asphalt taper does not); truth paint = metres of labelled lane line
lying inside the island (real paint is never on a raised island).
The aerial (2025 leaf-off) is a different source and year from the NAIP the game reads, so this is not scoring the rule against
its own input.
  python tools/y3/islands_score.py basslake:s1,s2 zachary:s1,s2
"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RS = __import__('os').environ.get('REBELSMITH_ROOT', __import__('os').path.abspath('..'))  # the folder that holds the worktrees
REG = {'basslake': ('basslake-nw', 220), 'nwblvd': ('nwblvd', 220), 'zachary': ('zachary', 200)}


def lines(name):
    d = json.load(open(f'{RS}/roads-t/work/truth/draft/{name}@2025.json'))
    for o in d['objects']:
        if o['type'] == 'lane_line':
            for piece in o['pieces']:
                yield piece


def inside_length(piece, mask, k):
    total = 0.0
    for (x0, z0), (x1, z1) in zip(piece, piece[1:]):
        n = max(2, int(np.hypot(x1 - x0, z1 - z0) / .2))
        for t in np.linspace(0, 1, n, endpoint=False):
            x, z = x0 + (x1 - x0) * t, z0 + (z1 - z0) * t
            i, j = int(z * k), int(x * k)
            if 0 <= i < mask.shape[0] and 0 <= j < mask.shape[1] and mask[i, j]:
                total += np.hypot(x1 - x0, z1 - z0) / n
    return total


def main():
    for arg in sys.argv[1:]:
        place, tags = arg.split(':')
        name, size = REG[place]
        im = np.asarray(Image.open(f'{RS}/roads-t/work/truth/reg/{name}/met25.png').convert('RGB'), dtype=np.float32)
        k = im.shape[1] / size
        L = im @ np.array([.299, .587, .114], dtype=np.float32)
        green = (im[..., 1] > im[..., 0] + 4) & (im[..., 1] > im[..., 2] + 4)
        truth = list(lines(name))
        for tag in tags.split(','):
            d = json.load(open(f'work/y3/probe/{place}-{tag}.json'))
            rows, tot = [], [0, 0, 0]
            for isl in d['islands']:
                if isl['paint'] or len(isl['ring']) < 3:
                    continue
                m = Image.new('L', (im.shape[1], im.shape[0]))
                ImageDraw.Draw(m).polygon([(x * k, z * k) for x, z in isl['ring']], fill=255)
                near = m.filter(ImageFilter.MaxFilter(int(1.5 * k) * 2 + 1))
                far = m.filter(ImageFilter.MaxFilter(int(5 * k) * 2 + 1))
                mask = np.asarray(m) > 0
                ring = (np.asarray(far) > 0) & ~(np.asarray(near) > 0) & ~green
                if mask.sum() < 4 or ring.sum() < 20:
                    continue
                ref = np.median(L[ring])
                pale = float((L[mask] > ref + 16).mean())
                area = mask.sum() / k / k
                paint = sum(inside_length(p, mask, k) for p in truth)
                rows.append((isl['at'], area, pale, paint))
                tot[0] += area; tot[1] += pale * area; tot[2] += paint
            print(f'{place} {tag}: islands {len(rows)}  area {tot[0]:.0f} m2  pale (area-weighted) {tot[1] / max(tot[0], 1):.2f}  '
                  f'pale area {tot[1]:.0f} m2  non-pale area {tot[0] - tot[1]:.0f} m2  truth paint inside {tot[2]:.1f} m')
            for at, area, pale, paint in rows:
                print(f'    at {at}  {area:6.1f} m2  pale {pale:.2f}  paint {paint:.1f} m')


main()
