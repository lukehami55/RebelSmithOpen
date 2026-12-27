# full.py half.msh out.msh: the other half, mirrored, joined along the middle.
import sys,msh,numpy as np
from panel import tidy,mirror
V,N,K,L,F=msh.load(sys.argv[1]);E=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1)
_,j=np.unique(np.round(V/2e-5).astype(np.int64),axis=0,return_inverse=True);E=np.sort(j.ravel()[E],1);u,c=np.unique(E,axis=0,return_counts=True);x=np.zeros(j.max()+1);x[j.ravel()]=V[:,0];o=u[c==1];print('open edges',len(o),'off the middle',int((x[o]>1e-4).any(1).sum()))
m=tidy(*mirror(V.astype(float),N.astype(float),K,L,F));msh.save(sys.argv[2],*m);print(sys.argv[2],len(m[4]),'triangles',len(m[0]),'vertices')
