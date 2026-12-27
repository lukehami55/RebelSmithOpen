# side.py out.png class ... : what the flank of the near body looks like, for the bodies that have not the triangles for it. Seen square from the side, 16 mm a
# place: how the sheet leans (up, along) and how light it is: 1 paint, 0 a shut line, a moulding or the hollow of an arch. One strip of 384 x 128 for each class.
import sys,os,json,numpy as np,msh
from numba import njit
from scipy.ndimage import maximum_filter,minimum_filter,gaussian_filter,distance_transform_edt,label
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from PIL import Image
D='out/';W,H,MM,SS=384,128,.016,5;M=msh.MATS.index;FILE=dict(sedan='oldsedan',suv='oldsuv')
@njit(cache=True)
def cast(P,N,K,w,h):
    X=np.full((h,w),-1.);Q=np.zeros((h,w,3));C=np.full((h,w),-1)
    for t in range(len(P)):
        a,b,c=P[t,0],P[t,1],P[t,2];d=(b[2]-a[2])*(c[1]-a[1])-(c[2]-a[2])*(b[1]-a[1])
        if abs(d)<1e-9: continue
        x0=max(0,int(np.floor(min(a[2],b[2],c[2]))));x1=min(w-1,int(np.ceil(max(a[2],b[2],c[2]))));y0=max(0,int(np.floor(min(a[1],b[1],c[1]))));y1=min(h-1,int(np.ceil(max(a[1],b[1],c[1]))))
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                px,py=x+.5,y+.5;u=((px-a[2])*(c[1]-a[1])-(c[2]-a[2])*(py-a[1]))/d;v=((b[2]-a[2])*(py-a[1])-(px-a[2])*(b[1]-a[1]))/d
                if u<-1e-6 or v<-1e-6 or u+v>1.000001: continue
                q=a[0]*(1-u-v)+b[0]*u+c[0]*v
                if q>X[y,x]:
                    X[y,x]=q;C[y,x]=K[t]
                    for k in range(3): Q[y,x,k]=N[t,0,k]*(1-u-v)+N[t,1,k]*u+N[t,2,k]*v
    return X,Q,C
def side(name):
    n=FILE.get(name,name);f=D+n+('f' if os.path.exists(D+n+'f.msh') else 'h')+'.msh';V,N,K,L,F=msh.load(f);V=V.astype(float);N=N.astype(float)
    _,w=np.unique(np.round(V/2e-4).astype(int),axis=0,return_inverse=True);Wd=w.ravel()[F];m=Wd.max()+1
    l=connected_components(coo_matrix((np.ones(len(Wd)*2),(np.r_[Wd[:,0],Wd[:,1]],np.r_[Wd[:,1],Wd[:,2]])),shape=(m,m)),directed=False)[1][Wd[:,0]];l=np.unique(l,return_inverse=True)[1];t=V[F];big=np.bincount(l).argmax()
    out=float(np.percentile(np.abs(t[l==big][...,0]),99.5));ok=(np.abs(t[...,0]).max(1)<out+.03)&(t[...,0].mean(1)>.2);T=t[ok].copy();z0,z1=T[...,2].min(),T[...,2].max();zm=(z0+z1)/2
    T[...,2]=((T[...,2]-zm)/MM+W/2)*SS;T[...,1]=T[...,1]/MM*SS;X,Q,C=cast(T,N[F][ok],K[F[ok][:,0]],W*SS,H*SS)
    there=C>=0;kind=lambda *q:np.isin(C,[M(k) for k in q]);paint=kind('paint','boxWhite');dark=kind('black','gloss','dark','under','rubber','mesh','slats','bed');X0=np.where(there,X,0)
    deep=minimum_filter(maximum_filter(X0,9),9)-X0;hollow=np.clip((deep-.004)/.006,0,1)*paint;light=np.where(paint,1-.9*hollow,0.);use=paint|dark # a groove is darker than the sheet beside it
    box=lambda A:A.reshape(H,SS,W,SS).mean((1,3));wn=box((paint&(hollow<.5)).astype(float));Nn=[box(Q[...,k]*(paint&(hollow<.5)))/np.maximum(wn,1e-6) for k in range(3)];wl=box(use.astype(float));S=box(light*use)/np.maximum(wl,1e-6)
    # where glass or a lamp is, or nothing: what stands nearest
    i=distance_transform_edt(wn<.15,return_indices=True)[1];Nn=[q[tuple(i)] for q in Nn];j=distance_transform_edt(wl<.15,return_indices=True)[1];S=S[tuple(j)]
    if not os.path.exists(D+n+'f.msh'): # our own have no wells: what is inside an arch is in the dark
        import classes;p=classes.CLASSES[n];y=(np.arange(H)+.5)[:,None]*MM;z=((np.arange(W)+.5)[None]-W/2)*MM+zm
        for a in p['axles']: S=np.where(np.hypot(y-p['R'],z-a)<p['RA']-.004,0.,S)
    Z=np.sqrt(sum(q*q for q in Nn));Nn=[q/np.maximum(Z,1e-6) for q in Nn];im=np.stack([Nn[1]*.5+.5,Nn[2]*.5+.5,S],-1)[::-1];return (np.clip(im,0,1)*255+.5).astype(np.uint8),round(zm,4),round(out,3)
if __name__=='__main__':
    R=[];J={}
    for k,n in enumerate(sys.argv[2:]): im,zm,out=side(n);R.append(im);J[n]=[k,float(zm),float(out)];print(n,J[n])
    Image.fromarray(np.concatenate(R)).save(sys.argv[1]);json.dump(J,open(sys.argv[1].replace('.png','.json'),'w'));Image.fromarray(np.concatenate(R)).save(sys.argv[1].replace('.png','.webp'),lossless=True,quality=100,method=6);print(os.path.getsize(sys.argv[1].replace('.png','.webp')),'bytes webp')
