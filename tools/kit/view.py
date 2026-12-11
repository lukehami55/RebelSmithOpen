"""Top-down render of kit.bin (or a cand tris.bin) at 0.15 m, beside the registered photo.
    python tools/kit/view.py <place> <tag> <out.png> [x0 z0 x1 z1] [--cand] [--over]"""
import sys, json, numpy as np, cv2
from PIL import Image
RS = __import__('os').environ.get('REBELSMITH_ROOT', __import__('os').path.abspath('..'))  # the folder that holds the worktrees
REG={'nwblvd':'met25','basslake-nw':'met25','zachary':'hen22','larch':'met25'}
a=[x for x in sys.argv[1:] if not x.startswith('--')]
place,tag,out=a[0],a[1],a[2]
box=[float(v) for v in a[3:7]] if len(a)>=7 else None
photo=np.asarray(Image.open(f'{RS}/roads-t2/work/truth/reg/{place}/{REG[place]}.png').convert('RGB'))
N=photo.shape[0];S=1/0.15
if '--cand' in sys.argv:
    T=np.fromfile(f'work/k1/{place}/{tag}/cand/tris.bin',np.float32).reshape(-1,8);T=np.concatenate([T[:,:6],T[:,6:7]],1)
else:
    T=np.fromfile(f'work/k1/{place}/{tag}/kit.bin',np.float32).reshape(-1,7)
COL={1:(92,120,70),10:(70,70,74),11:(110,110,110),12:(110,110,110),14:(190,184,170),20:(78,78,82),21:(120,120,118),22:(215,212,200),30:(150,170,120),31:(120,140,100),100:(245,245,240),101:(240,190,40),2:(60,80,140),3:(60,80,140),15:(150,150,150)}
img=np.zeros((N,N,3),np.uint8)+np.array([40,60,40],np.uint8) if '--over' not in sys.argv else photo.copy()
order=[1,2,3,15,10,11,12,14,31,20,21,22,30,100,101,102,103]
for code in order:
    m=np.zeros((N,N),np.uint8)
    sel=T[T[:,6].astype(int)==code]
    for t in sel:
        p=(t[:6].reshape(3,2)*S-0.5).round().astype(np.int32)
        cv2.fillPoly(m,[p],1)
    if m.any():
        c=np.array(COL.get(code,(255,0,255)),np.uint8)
        if '--over' in sys.argv and code in (20,21): img[m>0]=(img[m>0]*0.4+c*0.6).astype(np.uint8)
        else: img[m>0]=c
both=np.concatenate([photo,img],1) if '--over' not in sys.argv else img
if box:
    x0,z0,x1,z1=[int(v*S) for v in box]
    if '--over' in sys.argv: both=img[z0:z1,x0:x1]
    else: both=np.concatenate([photo[z0:z1,x0:x1],img[z0:z1,x0:x1]],1)
Image.fromarray(both).save(out)
print(out,both.shape)
