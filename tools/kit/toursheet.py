"""Tour sheets: game today | game ?roadkit=tiled | NAIP (USGS, public domain; north up, 320 m, camera looks north at
the centre).   python tools/kit/toursheet.py <name>...  -> work/k1/tour/<name>.jpg"""
import sys, os
from PIL import Image, ImageDraw
d = 'work/k1/tour'; H = 450
def lab(im, t):
    dr = ImageDraw.Draw(im); dr.rectangle([0, 0, 7 * len(t) + 12, 22], fill=(0, 0, 0)); dr.text((6, 5), t, fill=(255, 255, 255)); return im
for n in sys.argv[1:]:
    a, b, c = f'{d}/{n}-drone-before.png', f'{d}/{n}-drone-kit.png', f'{d}/{n}-naip.jpg'
    if not (os.path.exists(a) and os.path.exists(b)): continue
    A, B = [Image.open(f).convert('RGB') for f in (a, b)]
    A, B = [im.resize((int(im.size[0] * H / im.size[1]), H)) for im in (A, B)]
    C = Image.open(c).convert('RGB').resize((H, H)) if os.path.exists(c) else Image.new('RGB', (H, H), (40, 40, 40))
    out = Image.new('RGB', (A.size[0] + B.size[0] + H + 8, H), (255, 255, 255))
    out.paste(lab(A, f'{n}: game today'), (0, 0)); out.paste(lab(B, 'game ?roadkit=tiled'), (A.size[0] + 4, 0)); out.paste(lab(C, 'NAIP (USGS) 320 m, north up'), (A.size[0] + B.size[0] + 8, 0))
    out.save(f'{d}/{n}.jpg', quality=86); print(f'{d}/{n}.jpg')
