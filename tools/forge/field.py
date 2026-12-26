# Taut surfaces and how they meet. A surface is a height function made into a distance (divided by its slope);
# two meet in a true round of radius r, as rolled sheet does. Half a car: x is the distance from the middle.
import numpy as np
from scipy.interpolate import make_interp_spline
from skimage.measure import marching_cubes
def curve(*p,k=3):
    p=sorted(p);x=[a for a,_ in p];y=[b for _,b in p];k=min(k,len(p)-1);s=make_interp_spline(x,y,k=k,bc_type='natural' if k==3 else None);a,b=x[0],x[-1];da,db=float(s(a,1)),float(s(b,1));ya,yb=float(s(a)),float(s(b))
    n=6000;T=np.linspace(a,b,n);Y=s(T)
    def f(t):
        t=np.asarray(t,float);v=np.interp(t,T,Y)
        if t.size and (t.min()<a or t.max()>b): v=v+np.minimum(t-a,0)*da+np.maximum(t-b,0)*db
        return v
    return f
def both(a,b,r):  # inside both, edge rounded with radius r (a number or a field)
    return np.minimum(-r,np.maximum(a,b))+np.hypot(np.maximum(a+r,0),np.maximum(b+r,0))
def either(a,b,r): return -both(-a,-b,r)
def less(a,b,r): return both(a,-b,r)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def step(t): t=np.clip(t,0,1);return t*t*t*(t*(6*t-15)+10)
def level(h):
    """Height field -> distance: divided by the length of its gradient."""
    e=1e-3
    def f(x,y,z):
        v=h(x,y,z);gx=(h(x+e,y,z)-h(x-e,y,z))/(2*e);gy=(h(x,y+e,z)-h(x,y-e,z))/(2*e);gz=(h(x,y,z+e)-h(x,y,z-e))/(2*e);return v/np.sqrt(np.maximum(gx*gx+gy*gy+gz*gz,.25))
    return f
def grad(f,P,e=6e-4):
    x,y,z=P.T;g=np.c_[f(x+e,y,z)-f(x-e,y,z),f(x,y+e,z)-f(x,y-e,z),f(x,y,z+e)-f(x,y,z-e)]/(2*e);return g
def mesh(f,lo,hi,h,wall=True):
    """Marching cubes in slabs, then every vertex set on the true surface. wall: x=0 is the middle plane, left open."""
    B=5;m=[int(np.ceil((hi[k]-lo[k])/h/B)) for k in range(3)];n=[B*q+1 for q in m];ax=[lo[k]+h*np.arange(n[k]) for k in range(3)]
    # coarse first: only blocks the surface can pass through are worked out finely
    X,Y,Z=np.meshgrid(*[lo[k]+h*B*(np.arange(m[k])+.5) for k in range(3)],indexing='ij');c=f(X.ravel(),Y.ravel(),Z.ravel()).reshape(m)
    D=np.repeat(np.repeat(np.repeat(np.sign(c)*h*3,B,0),B,1),B,2);D=np.pad(D,((0,1),)*3,mode='edge').astype(np.float32)
    I=np.argwhere(np.abs(c)<h*B*1.35);o=np.arange(B+1);ox,oy,oz=[q.ravel() for q in np.meshgrid(o,o,o,indexing='ij')]
    for k in range(0,len(I),4000):
        q=I[k:k+4000]*B;ix=(q[:,0:1]+ox).ravel();iy=(q[:,1:2]+oy).ravel();iz=(q[:,2:3]+oz).ravel();D[ix,iy,iz]=f(ax[0][ix],ax[1][iy],ax[2][iz])
    V,F,_,_=marching_cubes(D,0.0);V=V*h+np.array(lo);mid=V[:,0]<1e-6 if wall else np.zeros(len(V),bool)
    for _ in range(2):
        g=grad(f,V);d=f(*V.T);s=np.clip(d/np.maximum((g*g).sum(1),.2),-h*.6,h*.6);V=V-s[:,None]*g
        if wall: V[mid,0]=0
    N=grad(f,V);N/=np.maximum(np.linalg.norm(N,axis=1),1e-9)[:,None]
    if wall: N[mid,0]=0
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    if (fn*N[F[:,0]]).sum()<0: F=F[:,::-1]
    return V,N,F
# ---- flat outlines -----
import shapely.geometry as sg
def outline(pts,r=0,inner=None):
    """Closed outline, corners rounded with r. pts may hold lists from a curve."""
    p=sg.Polygon(pts)
    while r>5e-4:  # a thin strip bears only a small round
        o=p.buffer(-r,quad_segs=6)
        if o.geom_type=='Polygon' and o.area>.6*p.area: p=o.buffer(2*r,quad_segs=6).buffer(-r,quad_segs=6);break
        r*=.6
    q=np.array(p.exterior.coords)[:-1];return q
def inside(q):
    """Signed distance to an outline: below nought inside."""
    a=q;b=np.roll(q,-1,0);lo,hi=q.min(0),q.max(0)
    def f(u,v):
        u=np.asarray(u,float).ravel();v=np.asarray(v,float).ravel();far=np.maximum.reduce([lo[0]-u,u-hi[0],lo[1]-v,v-hi[1]]);near=far<.08
        if not near.all(): far[near]=f(u[near],v[near]) if near.any() else 0;return far
        out=np.empty(len(u))
        for i in range(0,len(u),20000):
            p=np.c_[u[i:i+20000],v[i:i+20000]][:,None];d=b-a;w=p-a;t=np.clip((w*d).sum(2)/np.maximum((d*d).sum(1),1e-12),0,1);D=np.sqrt((((w-t[...,None]*d))**2).sum(2).min(1))
            c=((a[:,1]<=p[...,1])!=(b[:,1]<=p[...,1]))&(p[...,0]<a[:,0]+(p[...,1]-a[:,1])*d[:,0]/np.where(d[:,1]==0,1e-12,d[:,1]));out[i:i+20000]=np.where(c.sum(1)%2,-D,D)
        return out
    return f
def ribbon(pts,w):
    """Distance to a drawn line less half its width."""
    p=np.array(pts,float);a=p[:-1];b=p[1:]
    def f(u,v):
        q=np.c_[np.ravel(u),np.ravel(v)][:,None];d=b-a;s=q-a;t=np.clip((s*d).sum(2)/np.maximum((d*d).sum(1),1e-12),0,1);return np.sqrt(((s-t[...,None]*d)**2).sum(2).min(1))-w/2
    return f
def rbox(c,h,r):
    """Rounded box about c with half sizes h."""
    def f(x,y,z):
        q=[np.abs(v-a)-(b-r) for v,a,b in zip((x,y,z),c,h)];return np.sqrt(sum(np.maximum(k,0)**2 for k in q))+np.minimum(np.maximum.reduce(q),0)-r
    return f
