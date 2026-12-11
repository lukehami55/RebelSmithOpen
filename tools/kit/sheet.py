"""Sheets for tools/kit/shoot.mjs: game before | game with ?roadkit=1 | registered aerial (camera marked).
    python tools/kit/sheet.py <shots dir>  -> <place>-<view>.jpg
    python tools/kit/sheet.py <shots dir> --look  -> <place>-<view>-look.jpg (kit | kit + roads-y3 ?roadlook | aerial)"""
import sys, json, os
from PIL import Image, ImageDraw, ImageFont
RS = __import__('os').environ.get('REBELSMITH_ROOT', __import__('os').path.abspath('..'))  # the folder that holds the worktrees
REG = {'basslake-nw': 'met25', 'nwblvd': 'met25', 'zachary': 'hen22', 'larch': 'met25'}
d = sys.argv[1]
LOOK = '--look' in sys.argv
VA, VB = ('kit', 'kit-look') if LOOK else ('before', 'kit')
LA, LB = ('game ?roadkit=1', 'roadkit=1 + roads-y3 roadlook') if LOOK else ('game today', 'game ?roadkit=1')
P = json.load(open(f'{d}/poses.json'))
H = 450
def lab(im, t):
    dr = ImageDraw.Draw(im); dr.rectangle([0, 0, 8 * len(t) + 12, 22], fill=(0, 0, 0)); dr.text((6, 5), t, fill=(255, 255, 255)); return im
for place, p in P.items():
    reg = Image.open(f"{RS}/roads-t/work/truth/reg/{p['kit']}/{REG[p['kit']]}.png").convert('RGB')
    px = reg.size[0] / p['size']
    for view, q in p['poses'].items():
        a, b = f'{d}/{place}-{view}-{VA}.png', f'{d}/{place}-{view}-{VB}.png'
        if not (os.path.exists(a) and os.path.exists(b)):
            continue
        A, B = [Image.open(f).convert('RGB') for f in (a, b)]
        A, B = [im.resize((int(im.size[0] * H / im.size[1]), H)) for im in (A, B)]
        c = q['to'] if view == 'drone' else q['from']
        half = 75 if view == 'drone' else 55
        box = [int((c[0] - half) * px), int((c[1] - half) * px), int((c[0] + half) * px), int((c[1] + half) * px)]
        C = reg.crop(box).resize((H, H))
        dr = ImageDraw.Draw(C); s = H / (2 * half * px)
        to = lambda x, z: ((x * px - box[0]) * s, (z * px - box[1]) * s)
        f, t = to(*q['from']), to(*q['to'])
        dr.line([f, t], fill=(255, 40, 40), width=3); dr.ellipse([f[0] - 6, f[1] - 6, f[0] + 6, f[1] + 6], outline=(255, 40, 40), width=3)
        out = Image.new('RGB', (A.size[0] + B.size[0] + C.size[0] + 8, H), (255, 255, 255))
        out.paste(lab(A, LA), (0, 0)); out.paste(lab(B, LB), (A.size[0] + 4, 0))
        out.paste(lab(C, f"aerial {REG[p['kit']]} (camera red)"), (A.size[0] + B.size[0] + 8, 0))
        name = f"{d}/{place}-{view}{'-look' if LOOK else ''}.jpg"
        out.save(name, quality=88)
        print(name)
