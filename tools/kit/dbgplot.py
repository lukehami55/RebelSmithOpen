"""Debug overlay: draw polylines/points (window metres) from a JSON over the registered photo or an evidence layer.
    python tools/kit/dbgplot.py <place> <in.json> <out.png> [x0 z0 x1 z1] [--layer pL]
JSON: {"lines": [{"pts": [[x,z],...], "col": [r,g,b], "w": 1}], "points": [{"p": [x,z], "col": [r,g,b], "r": 2}]}"""
import sys, json, numpy as np
from PIL import Image, ImageDraw
RS = __import__('os').environ.get('REBELSMITH_ROOT', __import__('os').path.abspath('..'))  # the folder that holds the worktrees
REG={'nwblvd':'met25','basslake-nw':'met25','zachary':'hen22','larch':'met25'}
a=[x for x in sys.argv[1:] if not x.startswith('--')]
place,inp,out=a[0],a[1],a[2]
box=[float(v) for v in a[3:7]] if len(a)>=7 else None
layer=sys.argv[sys.argv.index('--layer')+1] if '--layer' in sys.argv else None
if layer:
    ev=json.load(open(f'work/k1/{place}/ev/ev.json'));N=ev['N']
    im=Image.fromarray(np.fromfile(f'work/k1/{place}/ev/{layer}.u8',np.uint8).reshape(N,N)).convert('RGB')
else:
    im=Image.open(f'{RS}/roads-t2/work/truth/reg/{place}/{REG[place]}.png').convert('RGB')
S=1/0.15
d=ImageDraw.Draw(im)
D=json.load(open(inp))
for l in D.get('lines',[]):
    d.line([(x*S,z*S) for x,z in l['pts']],fill=tuple(l.get('col',[255,0,0])),width=l.get('w',1))
for p in D.get('points',[]):
    x,z=p['p'];r=p.get('r',2)
    d.ellipse([x*S-r,z*S-r,x*S+r,z*S+r],outline=tuple(p.get('col',[0,255,255])))
if box:
    im=im.crop(tuple(int(v*S) for v in box))
    if im.size[0]<500: im=im.resize((im.size[0]*2,im.size[1]*2),Image.NEAREST)
im.save(out)
