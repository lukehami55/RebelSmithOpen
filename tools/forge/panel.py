# Cut a body into panels along its layers, set each panel in or out, close the steps with walls.
import numpy as np,msh
class Layer:
    """where(P,C)->signed field (inside below 0); C are the distances to the body's own surfaces by name."""
    def __init__(s,where,mat,off=0,light=0,dir=None,mid=None): s.where,s.mat,s.off,s.light,s.dir,s.mid=where,msh.MATS.index(mat),off,light,dir,mid
def split(V,N,F,s,eps=2e-4):
    """Cut triangles where s changes sign; new vertices on the line itself."""
    s=np.where(np.abs(s)<eps,0,s);sg=np.sign(s)
    E=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1);cut=sg[E[:,0]]*sg[E[:,1]]<0
    if not cut.any(): return V,N,F,s,None
    key=E[:,0].astype(np.int64)*len(V)+E[:,1];uk,first=np.unique(key[cut],return_index=True);e=E[cut][first];t=(s[e[:,0]]/(s[e[:,0]]-s[e[:,1]]))[:,None]
    nv=V[e[:,0]]*(1-t)+V[e[:,1]]*t;nn=N[e[:,0]]*(1-t)+N[e[:,1]]*t;nn/=np.maximum(np.linalg.norm(nn,axis=1),1e-9)[:,None];base=len(V);n=len(F)
    idx=np.full(len(key),-1);idx[cut]=base+np.searchsorted(uk,key[cut]);m=np.c_[idx[:n],idx[n:2*n],idx[2*n:]];k=(m>=0).sum(1);out=[F[k==0]]
    for r in range(3):
        f=np.roll(F,-r,1);q=np.roll(m,-r,1)
        o=(k==1)&(q[:,0]>=0);a,b,c,i=f[o,0],f[o,1],f[o,2],q[o,0];out+=[np.c_[a,i,c],np.c_[i,b,c]]
        o=(k==2)&(q[:,0]>=0)&(q[:,1]>=0);a,b,c,i,j=f[o,0],f[o,1],f[o,2],q[o,0],q[o,1];out+=[np.c_[i,b,j],np.c_[a,i,j],np.c_[a,j,c]]
    return np.r_[V,nv],np.r_[N,nn],np.concatenate(out),np.r_[s,np.zeros(len(nv))],(e,t)
def cut(V,N,F,layers,comps,fit=None):
    """Returns welded mesh pieces: V,N,K,L,F with walls."""
    C=comps(V)
    def go(q,near=None):
        nonlocal V,N,F,C
        n=len(V);d=q(V,C)
        if near is not None: w=near(V,C);d=np.where(w>.04,1.,d)  # only where the strip is, or its stripes would cut the whole car
        V,N,F,_,_=split(V,N,F,d)
        if len(V)>n: D=comps(V[n:]);C={k:np.concatenate([C[k],D[k]]) for k in C}
    for l in layers:
        for q in (l.mid if isinstance(l.mid,(list,tuple)) else [l.mid] if l.mid else []): go(q,l.where)  # a narrow strip: its middle first, or it falls between the points
        go(l.where)
    if fit is not None: V,N=fit(V,N)
    c=V[F].mean(1);C=comps(c);R=np.zeros(len(F),int)
    for i,l in enumerate(layers): R[l.where(c,C)<0]=i+1
    mats=np.array([0]+[l.mat for l in layers]);lights=np.array([0]+[l.light for l in layers])
    def moved(v,r):
        P=V[v].copy();D=N[v].copy()
        for i,l in enumerate(layers):
            m=r==i+1
            if m.any():
                d=np.asarray(l.dir,float) if l.dir is not None else D[m];P[m]=P[m]+d*(l.off(V[v[m]])[:,None] if callable(l.off) else l.off)
        return P
    key=np.stack([F.ravel(),np.repeat(R,3)],1);u,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel()
    PV=moved(u[:,0],u[:,1]);PN=N[u[:,0]];PK=mats[u[:,1]];PL=lights[u[:,1]];PF=inv.reshape(-1,3)
    # walls where two panels stand at different depths
    E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);own=np.tile(np.arange(len(F)),3);G=np.concatenate([PF[:,[0,1]],PF[:,[1,2]],PF[:,[2,0]]]);k=np.sort(E,1);k=k[:,0].astype(np.int64)*len(V)+k[:,1];o=np.argsort(k,kind='stable');same=np.flatnonzero(k[o][1:]==k[o][:-1]);a,b=o[same],o[same+1];d=R[own[a]]!=R[own[b]];a,b=a[d],b[d]
    A0,A1=PV[G[a,0]],PV[G[a,1]];B1,B0=PV[G[b,0]],PV[G[b,1]];gap=np.maximum(np.linalg.norm(A0-B0,axis=1),np.linalg.norm(A1-B1,axis=1))>4e-4;a,b,A0,A1,B0,B1=[q[gap] for q in (a,b,A0,A1,B0,B1)]
    # the wall wears the colour of the higher panel at its lip: dark if either is a gap or a hole
    off=np.array([0]+[1 if callable(l.off) else abs(l.off) for l in layers]);hi=np.where((((A0-B0)*(N[E[a,0]]+N[E[a,1]])).sum(1))>0,R[own[a]],R[own[b]]);un=msh.MATS.index('under');dk=np.array([0]+[l.mat==un and (callable(l.off) or l.off<0) for l in layers],bool);dark=dk[R[own[a]]]|dk[R[own[b]]];W=np.stack([A0,B0,B1,A1],1);n=np.cross(W[:,1]-W[:,0],W[:,3]-W[:,0])+np.cross(W[:,3]-W[:,2],W[:,1]-W[:,2]);n/=np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None]
    m=len(PV);q=len(W);WV=W.reshape(-1,3);WN=np.repeat(n,4,0);WK=np.repeat(np.where(dark,un,mats[hi]),4);WF=np.arange(4*q).reshape(-1,4)+m
    return np.r_[PV,WV],np.r_[PN,WN],np.r_[PK,WK],np.r_[PL,np.zeros(4*q,int)],np.r_[PF,WF[:,[0,1,2]],WF[:,[0,2,3]]],(m,)
def tidy(V,N,K,L,F,weld=2e-5,nq=24):
    """One vertex per place, normal, material: walls then share smooth normals along their run."""
    key=np.c_[np.round(V/weld).astype(np.int64),np.round(N*nq).astype(int),K,L];_,i,j=np.unique(key,axis=0,return_index=True,return_inverse=True);j=j.ravel();F=j[F];ok=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,2]!=F[:,0]);return V[i],N[i],K[i],L[i],F[ok]
def mirror(V,N,K,L,F):
    n=len(V);M=np.array([-1,1,1]);return np.r_[V,V*M],np.r_[N,N*M],np.r_[K,K],np.r_[L,np.where(L==3,4,L)],np.r_[F,F[:,::-1]+n]
