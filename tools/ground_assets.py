"""The ground's scans, made ready to lie beside themselves (CC0; Poly Haven and ambientCG, see public/ATTRIBUTION.txt).

  python tools/ground_assets.py SCANS OUT

SCANS holds the files as they were fetched: NAME_diff.jpg, NAME_ao.jpg, NAME_nor_gl.jpg at 1024 pixels, and leaf/ID/LeafSetID_1K-JPG_*.jpg.
What is larger in a scan than a hand or two belongs to the scan's own place and would be seen to repeat, so each is divided by its own blur:
only stones, blades and chips are left, in their true contrast and size. A lawn gets the height of its tufts, which the shader walks along.
"""
import math,sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import affine_transform,find_objects,gaussian_filter,label

N=512
LUMA=[.2126,.7152,.0722]
SCANS,OUT=Path(sys.argv[1]),Path(sys.argv[2])
linear=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
coded=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.clip(a,1e-9,None)**(1/2.4)-.055)
wrap=lambda a,s:gaussian_filter(a,(s,s,0) if a.ndim==3 else s,mode='wrap')

def read(name,mode='RGB',n=1024):
    return np.asarray(Image.open(SCANS/name).convert(mode).resize((n,n),Image.LANCZOS),float)/255
def half(a):
    return a.reshape(N,2,N,2,-1).mean((1,3))
def save(name,a,**o):
    Image.fromarray(np.clip(a*255+.5,0,255).astype(np.uint8).squeeze()).save(OUT/name,method=6,**o)
    print(f'{name:24s} {(OUT/name).stat().st_size//1024:5d} KB')

def scan(name,size,cut,ao=1.,own=1.):
    """Light over its own mean within `cut` metres, darkened in its hollows; own: how much of its own colour is kept."""
    c=linear(read(f'{name}_diff.jpg'));o=read(f'{name}_ao.jpg','L');o=linear(o)**ao;s=cut/size*1024/2.5
    y=c@LUMA;r=c/np.maximum(wrap(c,s),1e-3);g=(y/np.maximum(wrap(y,s),1e-3))[...,None]
    r=(g+(r-g)*own)*np.clip(o/np.maximum(wrap(o,s),1e-3),0,1.6)[...,None]
    return r/r.mean((0,1))
def tilt(name):
    n=read(f'{name}_nor_gl.jpg')*2-1;n[...,:2]-=n[...,:2].mean((0,1));return half(n)
def tufts(ratio,size,seed):
    """Tufts two to six fingers wide, few wider, and the blades in them; 0 the earth, 1 the tips. Wider ones read as waves on water."""
    def noise(k,width):
        a=wrap(np.random.default_rng(k).normal(size=(1024,1024)),1024/(size/width)/2.6);return a/a.std()
    h=sum(m*noise(seed+i,w) for i,(m,w) in enumerate(((.9,.028),(1.,.055),(.55,.11),(.3,.32))));f=ratio@LUMA
    h=h/h.std()+.8*(f-1)/f.std();lo,hi=np.percentile(h,[1,99]);return np.clip((h-lo)/(hi-lo),0,1)

def grounds():
    for out,name,size,cut,ao,own,seed in (('turf','Grass004',1.4,.35,.7,.6,5),('straw','withered_grass',2.,.35,1.,1.,31),('gravel','gravel_floor',2.25,.4,1.,1.,0),
            ('litter','winter_leaves',2.,.6,1.,1.,0),('chips','wood_chips',2.,.4,1.,1.,0),('slab','granular_concrete',2.4,.25,.5,1.,0)):
        r=scan(name,size,cut,ao,own);save(f'{out}-color.webp',coded(np.clip(half(r)/4,0,1)),quality=84)
        if seed: save(f'{out}-height.webp',half(tufts(r,size,seed)),quality=88)
        else: save(f'{out}-normal.webp',tilt(name)*.5+.5,quality=80)

def beach():
    """The sand stands as it did (sand_01), brought to the same terms as the rest."""
    c=linear(np.asarray(Image.open(OUT/'sand-color.webp').convert('RGB').resize((N,N),Image.LANCZOS),float)/255);r=c/np.maximum(wrap(c,60),1e-3)
    save('beach-color.webp',coded(np.clip(r/r.mean((0,1))/4,0,1)),quality=84)

def cut_leaves(set_,long,light,own):
    """Single leaves off an atlas: colour, cover, slope."""
    part=lambda k,mode:np.asarray(Image.open(SCANS/f'leaf/{set_}/LeafSet{set_}_1K-JPG_{k}.jpg').convert(mode),float)/255
    a,c,n=part('Opacity','L'),linear(part('Color','RGB'))*light,part('NormalGL','RGB')*2-1
    g=(c@LUMA)[...,None];c=g+(c-g)*own;names,_=label(a>.5);out=[]
    for j,b in enumerate(find_objects(names),1):
        ys,xs=np.nonzero(names[b]==j);tall,wide=np.ptp(ys),np.ptp(xs)
        if len(ys)<900 or min(tall,wide)<18 or max(tall,wide)>4*min(tall,wide): continue
        one=(names[b]==j)*a[b];z=np.maximum(n[b][...,2],.3)
        # A leaf gone black in the scan is a hole in the road at ten metres: every one is brought most of the way to the light of a dry leaf.
        lit=(.2/max(.02,(g[b][...,0]*one).sum()/one.sum()))**.65
        out.append((np.dstack([np.minimum(c[b]*lit,.8)*one[...,None],one,-n[b][...,0]/z*one,n[b][...,1]/z*one]),long))
    return out
def lay(kinds,share,seed,tile=2.4,n=1024):
    """Leaves thrown down one over another until `share` of the ground is hidden, each with the dark line it keeps under it and a rank of its own."""
    R=np.random.default_rng(seed);px=n/tile;ready=[]
    for leaf,long in kinds:
        z=long*px*1.1/max(leaf.shape[:2])
        if z<1: leaf=np.dstack([np.asarray(Image.fromarray(leaf[...,k].astype(np.float32)).resize((max(4,int(leaf.shape[1]*z)),max(4,int(leaf.shape[0]*z))),Image.BOX)) for k in range(6)])
        ready.append((np.pad(leaf,((1,1),(1,1),(0,0))),long))
    rgb=np.zeros((n,n,3));cover=np.zeros((n,n));slope=np.zeros((n,n,2));rank=np.full((n,n),.5)
    while cover.mean()<share:
        leaf,long=ready[R.integers(len(ready))];h,w=leaf.shape[:2];z=long*R.uniform(.62,1.2)*px/max(h,w);t=R.uniform(0,2*math.pi);flat=R.uniform(.62,1.);c,s=math.cos(t),math.sin(t);q=int(max(h,w)*z*1.1)+6
        m=np.array([[c/z,s/z],[-s/z/flat,c/z/flat]]);off=np.array([h/2,w/2])-m@np.array([q/2,q/2])
        p=np.dstack([affine_transform(leaf[...,k],m,off,(q,q),order=1) for k in range(6)]);a=np.clip(p[...,3],0,1);yy,xx=np.mgrid[:q,:q]/q-.5
        # Dry leaves curl: one side of each stands up, so that a low sun lights half of it.
        curl,lean=R.uniform(-1.6,1.6,2),R.normal(0,.28,2);tip=np.dstack([(p[...,4]*c+p[...,5]*s)*1.2+(curl[0]*xx+lean[0])*a,(p[...,5]*c-p[...,4]*s)*1.2+(curl[1]*yy+lean[1])*a])
        col=p[...,:3]*np.array([1,R.uniform(.9,1.08),R.uniform(.8,1.15)])*R.uniform(.55,1.25);g=(col@LUMA)[...,None];col=col*.85+g*.15
        dark=np.clip(gaussian_filter(np.pad(a,8),2.2)[8:-8,8:-8]*1.05,0,.62);y,x=R.integers(n,size=2);at=np.ix_((np.arange(q)+y)%n,(np.arange(q)+x)%n)
        rank[at]=np.where(np.maximum(a,dark)>.04,R.uniform(.02,.98),rank[at])
        for f,top,tips in ((dark,0,0),(a,col,tip)):
            rgb[at]=rgb[at]*(1-f[...,None])+top;cover[at]=cover[at]*(1-f)+f;slope[at]=slope[at]*(1-f[...,None])+tips
    return rgb,cover,slope,rank
def leaves():
    kinds=2*(cut_leaves('030',.115,.62,.8)+cut_leaves('012',.10,.8,.8))+3*(cut_leaves('011',.07,.62,.8)+cut_leaves('008',.075,.45,.8))+cut_leaves('028',.10,.55,.8)
    few,many=lay(kinds,.2,2),lay(kinds,.74,3);both=lambda k:np.concatenate([few[k],many[k]])
    save('leaves-color.webp',coded(np.clip(both(0)*2,0,1)),quality=70)
    save('leaves-cover.webp',both(1),quality=50)
    save('leaves-slope.webp',np.dstack([both(2)[::2,::2]/4+.5,np.full((1024,512),.5)]),quality=72)
    save('leaves-rank.webp',np.round(both(3)[::2,::2]*32)/32,lossless=True)

OUT.mkdir(parents=True,exist_ok=True)
if 'leaves' not in sys.argv[3:]: grounds();beach()
leaves()
