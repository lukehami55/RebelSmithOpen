# .msh: one JSON line {n,t}, then positions f32 x3, normals f32 x3, material u8, light u8, triangles u32 x3. Materials are the keys of shell.js M, in order.
import json,numpy as np
MATS='paint glass black gloss rubber chrome alloy dark under lamp lampDark red amber white plate bed boxWhite mesh slats'.split()
LIGHTS=dict(none=0,head=1,tail=2,left=3,right=4,reverse=5,marker=6,stop=10,front=11)
def save(f,V,N,K,L,F):
    h=json.dumps(dict(n=len(V),t=len(F)));h+=' '*(-(len(h)+1)%4)
    k=np.asarray(K,np.uint8).tobytes();l=np.asarray(L,np.uint8).tobytes();pad=b'\0'*(-len(k+l)%4)
    open(f,'wb').write(h.encode()+b'\n'+np.asarray(V,'<f4').tobytes()+np.asarray(N,'<f4').tobytes()+k+l+pad+np.asarray(F,'<u4').tobytes())
def load(f):
    b=open(f,'rb').read();i=b.index(b'\n')+1;h=json.loads(b[:i]);n,t=h['n'],h['t'];o=i
    V=np.frombuffer(b,'<f4',n*3,o).reshape(-1,3);o+=n*12;N=np.frombuffer(b,'<f4',n*3,o).reshape(-1,3);o+=n*12
    K=np.frombuffer(b,np.uint8,n,o);o+=n;L=np.frombuffer(b,np.uint8,n,o);o+=n;o+=-(2*n)%4
    return V.copy(),N.copy(),K.copy(),L.copy(),np.frombuffer(b,'<u4',t*3,o).reshape(-1,3).astype(int)
def creased(V,F,G,deg=32,weld=1e-4):
    """Split normals: corners share a normal within a group G where faces meet at less than deg. Returns V,N,gidx,F."""
    q=np.round(V/weld).astype(np.int64);_,w=np.unique(q,axis=0,return_inverse=True);w=w.ravel()
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);a=np.linalg.norm(fn,axis=1);u=fn/np.maximum(a,1e-20)[:,None]
    W=w[F];cor=W.ravel()*400+np.repeat(G,3);o=np.argsort(cor,kind='stable');cc=cor[o];st=np.r_[0,np.flatnonzero(np.diff(cc))+1,len(cc)];c=np.cos(np.radians(deg));fi=np.repeat(np.arange(len(F)),3)
    # angle weights keep long thin triangles from pulling the normal
    P=V[F];ang=np.empty((len(F),3))
    for k in range(3):
        e1=P[:,(k+1)%3]-P[:,k];e2=P[:,(k+2)%3]-P[:,k];d=(e1*e2).sum(1)/np.maximum(np.linalg.norm(e1,axis=1)*np.linalg.norm(e2,axis=1),1e-20);ang[:,k]=np.arccos(np.clip(d,-1,1))
    ang=ang.ravel();CN=np.empty((len(F)*3,3))
    for s,e in zip(st[:-1],st[1:]):
        id=o[s:e];f=fi[id];U=u[f];M=(U@U.T)>c;n=M@(U*ang[id][:,None]);CN[id]=n/np.maximum(np.linalg.norm(n,axis=1),1e-20)[:,None]
    key=np.c_[W.ravel(),np.repeat(G,3),np.round(CN*50).astype(int)];_,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
    return V[F.ravel()[first]],CN[first],np.repeat(G,3)[first],inv.reshape(-1,3)
