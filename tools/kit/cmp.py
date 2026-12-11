"""Side-by-side: registered aerial | candidate A | candidate B (scorer tris.bin dirs), crop in window metres, 0.15 m/px.
    python tools/kit/cmp.py <place> <candA_dir> <candB_dir> <out.png> x0 z0 x1 z1 [--truth]"""
import sys, json, numpy as np
from PIL import Image, ImageDraw
RS = __import__('os').environ.get('REBELSMITH_ROOT', __import__('os').path.abspath('..'))  # the folder that holds the worktrees
REG={'nwblvd':'met25','basslake-nw':'met25','zachary':'hen22','larch':'met25'}
TAG={'nwblvd':'nwblvd@2025','basslake-nw':'basslake-nw@2025','zachary':'zachary@2022','larch':'larch@2025'}
COL={1:(86,125,70),10:(90,90,90),11:(110,110,110),12:(110,110,110),14:(160,150,130),20:(85,85,88),21:(120,120,125),22:(170,170,170),
     30:(200,200,190),31:(120,140,90),100:(250,250,250),101:(250,190,0),102:(250,250,250),103:(250,190,0)}
a=[x for x in sys.argv[1:] if not x.startswith('--')]
place,A,B,out=a[:4];x0,z0,x1,z1=map(float,a[4:8]);S=1/0.15
W,H=int((x1-x0)*S),int((z1-z0)*S)
def render(d):
    t=np.fromfile(f'{d}/tris.bin',np.float32).reshape(-1,8)
    im=Image.new('RGB',(W,H),(40,40,40));dr=ImageDraw.Draw(im)
    order=sorted(set(t[:,6].astype(int)),key=lambda c:(c>=100,c))
    for c in order:
        for r in t[t[:,6]==c]:
            p=[((r[0]-x0)*S,(r[1]-z0)*S),((r[2]-x0)*S,(r[3]-z0)*S),((r[4]-x0)*S,(r[5]-z0)*S)]
            if max(q[0] for q in p)<0 or min(q[0] for q in p)>W or max(q[1] for q in p)<0 or min(q[1] for q in p)>H: continue
            dr.polygon(p,fill=COL.get(c,(255,0,255)))
    return im
ph=Image.open(f'{RS}/roads-t2/work/truth/reg/{place}/{REG[place]}.png').convert('RGB').crop((int(x0*S),int(z0*S),int(x0*S)+W,int(z0*S)+H))
ims=[ph,render(A),render(B)]
if '--truth' in sys.argv:
    L=json.load(open(f'{RS}/roads-t2/tools/truth/labels/v2/{TAG[place]}.json'))
    for im in ims:
        dr=ImageDraw.Draw(im)
        for o in L['objects']:
            for key in ('line',):
                if key in o: dr.line([((p[0]-x0)*S,(p[1]-z0)*S) for p in o[key]],fill=(255,0,255),width=2)
            for r in o.get('runs',[]):
                if r.get('line'): dr.line([((p[0]-x0)*S,(p[1]-z0)*S) for p in r['line']],fill=(255,0,255),width=1)
                for d in r.get('dashes',[]): dr.line([((p[0]-x0)*S,(p[1]-z0)*S) for p in d],fill=(255,0,255),width=1)
            if o['type']=='crosswalk':
                for sg in o['segments']: dr.line([((p[0]-x0)*S,(p[1]-z0)*S) for p in sg['axis']],fill=(0,255,255),width=2)
o=Image.new('RGB',(3*W+20,H),'white')
for i,im in enumerate(ims): o.paste(im,(i*(W+10),0))
o.save(out)
