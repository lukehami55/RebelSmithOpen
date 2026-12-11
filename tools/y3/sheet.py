"""Contact sheets for roads-y3: a title, then rows of labelled panels.
python tools/y3/sheet.py OUT.jpg "Title" --cols 3 "label=path" "label=path" ...
A path may be `aerial:<place>:x0,z0,x1,z1` to crop the registered 2025 aerial (roads-t) to a window-metre box."""
import sys, os
from PIL import Image, ImageDraw, ImageFont

RS = __import__('os').environ.get('REBELSMITH_ROOT', __import__('os').path.abspath('..'))  # the folder that holds the worktrees
REG = {'basslake': ('basslake-nw', 220), 'nwblvd': ('nwblvd', 220), 'zachary': ('zachary', 200), 'larch': ('larch', 200),
       'phx': ('phx-camelback', 220, 'naip')}


def font(n):
    for f in ['C:/Windows/Fonts/segoeuib.ttf', 'C:/Windows/Fonts/arialbd.ttf']:
        if os.path.exists(f):
            return ImageFont.truetype(f, n)
    return ImageFont.load_default()


def panel(spec, w, h):
    if spec.startswith('aerial:'):
        _, place, box = spec.split(':')
        name, size, *src = REG[place]
        im = Image.open(f'{RS}/roads-t/work/truth/reg/{name}/{src[0] if src else "met25"}.png').convert('RGB')
        k = im.size[0] / size
        x0, z0, x1, z1 = [float(v) for v in box.split(',')]
        im = im.crop((int(x0 * k), int(z0 * k), int(x1 * k), int(z1 * k)))
    else:
        im = Image.open(spec).convert('RGB')
    im.thumbnail((w, h), Image.LANCZOS)
    out = Image.new('RGB', (w, h), (24, 30, 38))
    out.paste(im, ((w - im.size[0]) // 2, (h - im.size[1]) // 2))
    return out


def main():
    args = sys.argv[1:]
    out, title = args[0], args[1]
    cols = 3
    if '--cols' in args:
        i = args.index('--cols'); cols = int(args[i + 1]); del args[i:i + 2]
    w = 1280
    if '--w' in args:
        i = args.index('--w'); w = int(args[i + 1]); del args[i:i + 2]
    items = [a.rsplit('=', 1) for a in args[2:]]
    h = w * 800 // 1280
    pad, cap, top = 16, 40, 64
    rows = (len(items) + cols - 1) // cols
    sheet = Image.new('RGB', (pad + cols * (w + pad), top + rows * (h + cap + pad)), (24, 30, 38))
    d = ImageDraw.Draw(sheet)
    d.text((pad, 14), title, fill=(240, 240, 240), font=font(30))
    for k, (label, spec) in enumerate(items):
        r, c = divmod(k, cols)
        x, y = pad + c * (w + pad), top + r * (h + cap + pad)
        sheet.paste(panel(spec, w, h), (x, y))
        d.text((x, y + h + 6), label, fill=(230, 230, 230), font=font(22))
    sheet.save(out, quality=90)
    print(out, sheet.size)


main()
