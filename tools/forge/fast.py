# fast.py out.jpg clay|real "view view" a.msh[+w.msh] ... : quick look without Blender: z-buffer, sun, sky with a horizon, screen-space shade. Rows = meshes, columns = views (name:at:to:fov).
import sys,numpy as np,msh,os
from numba import njit
from PIL import Image
@njit(cache=True)
def raster(P,F,W,H,Z,I,B):
    for t in range(len(F)):
        a,b,c=P[F[t,0]],P[F[t,1]],P[F[t,2]]
        if a[2]<.05 or b[2]<.05 or c[2]<.05: continue
        d=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if d>=0: continue
        x0=max(0,int(min(a[0],b[0],c[0])));x1=min(W-1,int(max(a[0],b[0],c[0]))+1);y0=max(0,int(min(a[1],b[1],c[1])));y1=min(H-1,int(max(a[1],b[1],c[1]))+1)
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                u=((b[0]-x)*(c[1]-y)-(b[1]-y)*(c[0]-x))/d;v=((c[0]-x)*(a[1]-y)-(c[1]-y)*(a[0]-x))/d;w=1-u-v
                if u<-1e-9 or v<-1e-9 or w<-1e-9: continue
                q=u/a[2]+v/b[2]+w/c[2]
                if q>Z[y,x]: Z[y,x]=q;I[y,x]=t;B[y,x,0]=u/a[2]/q;B[y,x,1]=v/b[2]/q;B[y,x,2]=w/c[2]/q
C=dict(paint=(.12,.16,.22),glass=(.01,.014,.018),black=(.02,.02,.021),gloss=(.012,.012,.013),rubber=(.02,.02,.021),chrome=(.55,.57,.6),alloy=(.3,.31,.33),dark=(.03,.03,.033),under=(.008,.008,.009),lamp=(.78,.8,.82),lampDark=(.05,.052,.055),red=(.3,.008,.01),amber=(.62,.2,.02),white=(.72,.72,.7),plate=(.6,.62,.64),bed=(.02,.02,.02),boxWhite=(.78,.79,.8),mesh=(.02,.02,.02),slats=(.02,.02,.02))
G={'glass':.07,'rubber':.07,'under':.03,'black':.16,'gloss':.10,'bed':.1,'lampDark':.15,'mesh':.09,'slats':.09}
def sky(d):
    y=d[...,1:2];g=lambda c:np.array(c);t=np.clip(y/.5,0,1)**.6;s=g((.85,.9,.97))*(1-t)+g((.3,.45,.75))*t;return np.where(y<0,g((.13,.13,.13)),np.where(y<.13,g((.12,.13,.11)),s))
def look(files,at,to,fov,W,H,mode,S=2):
    W*=S;H*=S;V=[];N=[];K=[];F=[];n=0
    for q in files: v,m,k,l,f=msh.load(q);V.append(v);N.append(m);K.append(k);F.append(f+n);n+=len(v)
    V,N,K,F=[np.concatenate(q) for q in (V,N,K,F)];at=np.array(at,float);to=np.array(to,float);z=to-at;z/=np.linalg.norm(z);x=np.cross(z,[0,1,0]);x/=np.linalg.norm(x);y=np.cross(x,z);d=V-at;k=H/2/np.tan(np.radians(fov/2));D=d@z;P=np.c_[W/2+k*(d@x)/D,H/2-k*(d@y)/D,D]
    Z=np.zeros((H,W));I=np.full((H,W),-1);B=np.zeros((H,W,3));raster(P.astype(float),F.astype(np.int64),W,H,Z,I,B)
    X,Y=np.meshgrid(np.arange(W),np.arange(H));ray=z+((X-W/2)/k)[...,None]*x-((Y-H/2)/k)[...,None]*y;ray/=np.linalg.norm(ray,axis=2)[...,None];img=np.where((ray[...,1:2]<0),(.2,.2,.2),(.62,.68,.76)).astype(float)
    h=I>=0;f=F[I[h]];b=B[h][...,None];n=(N[f]*b).sum(1);n/=np.linalg.norm(n,axis=1)[:,None];pos=(V[f]*b).sum(1);kk=K[f[:,0]].astype(int);tab=np.array([(G.get(m,.22),)*3 if mode=='clay' else C[m] for m in msh.MATS]);c=tab[kk]
    sun=np.array([-.45,.75,.5]) if at[2]>=0 else np.array([-.6,.72,-.35]);sun/=np.linalg.norm(sun);r=ray[h];dif=np.clip(n@sun,0,1)[:,None]*2.0+(.45+.4*n[:,1:2])*.9;rf=r-2*(r*n).sum(1)[:,None]*n;fr=.04+.6*np.clip(1+(r*n).sum(1),0,1)[:,None]**5;shiny=np.array([{'glass':1,'paint':1,'gloss':1,'lamp':1,'lampDark':1,'red':1,'chrome':12,'alloy':3}.get(m,.12) for m in msh.MATS])[kk][:,None]
    if mode=='clay': shiny=np.where(tab[kk][:,:1]==.07,1.,.55)
    out=c*dif+sky(rf)*np.clip(fr*shiny,0,1)+2.5*(np.clip((rf@sun),0,1)[:,None]**180)*fr*8*shiny.clip(0,1)
    img[h]=out
    # a little shade in hollows: how far neighbours stand in front
    dep=np.where(h,1/np.maximum(Z,1e-9),1e3);ao=np.zeros((H,W))
    for r_ in (4,9,18):
        for a in range(8):
            dx,dy=int(round(r_*S/2*np.cos(a*.785))),int(round(r_*S/2*np.sin(a*.785)));q=dep-np.roll(np.roll(dep,dy,0),dx,1);ao+=(q>.012)&(q<.35)
    img*=np.where(h,1-.55*np.clip(ao/24-.12,0,1),1)[...,None]
    img=img/(img+.55)*1.35;img=np.clip(img,0,1)**(1/2.2);img=img.reshape(H//S,S,W//S,S,3).mean((1,3));return (img*255).astype(np.uint8)
if __name__=='__main__':
    out,mode,views=sys.argv[1:4];W,H=int(os.environ.get('W',720)),int(os.environ.get('H',460));D='out/';rows=[]
    for m in sys.argv[4:]:
        row=[]
        for v in views.split():
            _,a,t,f=v.split(':');row.append(look([D+q for q in m.split('+')],eval('['+a+']'),eval('['+t+']'),float(f),W,H,mode))
        rows.append(np.concatenate(row,1))
    Image.fromarray(np.concatenate(rows)).save(D+out,quality=92)
