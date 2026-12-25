# Splits what the answer key changed into named parts, and lays each part alone over the game's own frame.
import numpy as np,cv2,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import maps
lin=lambda a:np.where((x:=a.astype(np.float32)/255)<=.04045,x/12.92,((x+.055)/1.055)**2.4)
def srgb(l): l=np.clip(l,0,1);return (255*np.where(l<=.0031308,l*12.92,1.055*l**(1/2.4)-.055)).round().astype(np.uint8)
EPS=.004;lg=lambda a:np.log(lin(a)+EPS);back=lambda v:srgb(np.exp(v)-EPS)
G=lambda a,s:cv2.GaussianBlur(a,(0,0),s,borderType=cv2.BORDER_REFLECT)
Yw=np.array([.2126,.7152,.0722],np.float32)
def basis(x): # a smooth curve and colour turn of log rgb
    r,g,b=np.moveaxis(x,-1,0);y=(r+g+b)/3;return np.stack([np.ones_like(r),r,g,b,y*y,y*y*y,(r-g)*y,(b-g)*y],-1)
def fit(x,t,w=None,lam=1e-3):
    B=basis(x).reshape(-1,8);T=t.reshape(-1,3);w=np.ones(len(B),np.float32) if w is None else w.reshape(-1)
    for _ in range(3): # what does not agree (moved shapes) counts little
        A=(B*w[:,None]).T@B+lam*len(B)*np.eye(8);C=np.linalg.solve(A,(B*w[:,None]).T@T);e=np.abs(B@C-T).mean(1);w2=1/(1+(e/.35)**2);w=w2 if w is None else w2*(w>0)
    return C
def within(a,k,s): # blur that stays inside a kind
    out=np.zeros_like(a)
    for i in np.unique(k):
        m=(k==i).astype(np.float32);q=G(m,s);b=G(a*(m[...,None] if a.ndim==3 else m),s);v=b/np.maximum(q,1e-4)[...,None] if a.ndim==3 else b/np.maximum(q,1e-4);out[k==i]=v[k==i]
    return out
PARTS=['curve','kind','light','texture','grain','edges']
def split(g,o,k,d):
    x,t=lg(g),lg(o);D=t-x;soft=lambda a:G(a,3.)
    P={};xs,Ds=soft(x),soft(D)
    B=lambda C:(basis(x)@C).astype(np.float32)
    C=fit(xs[::4,::4],Ds[::4,::4]);P['curve']=B(C);R=Ds-(basis(xs)@C)
    K=np.zeros_like(x)
    for i in np.unique(k):
        m=k==i
        if m.sum()<4000: K[m]=np.median(R[m],0);continue
        Ck=fit(xs[m][::7],R[m][::7],lam=3e-3);K[m]=(basis(x[m])@Ck).astype(np.float32)
    P['kind']=np.clip(K,-1.6,1.6);R=D-P['curve']-P['kind']
    L=within(R@Yw,k,40.);P['light']=np.repeat(L[...,None],3,2);R=R-P['light']
    e=maps.edges(g,k,d);near=G((cv2.dilate(((np.abs(cv2.Laplacian(k.astype(np.float32)*0+k,cv2.CV_32F))>0)|(cv2.Canny((np.log(np.maximum(d,1))*25).clip(0,255).astype(np.uint8),40,80)>0)).astype(np.uint8),np.ones((3,3)))>0).astype(np.float32),1.2)[...,None]
    hi=R-G(R,1.6);P['edges']=hi*near+0;P['grain']=hi*(1-near);P['texture']=R-hi
    return x,P
def lay(x,P,names): return back(x+sum(P[n] for n in names)) if names else back(x)
def shares(x,P,k):
    tot=sum((P[n]**2).mean() for n in PARTS);return {n:round(float((P[n]**2).mean()/tot),3) for n in PARTS}
