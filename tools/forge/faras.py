# faras.py class like : the farthest body of a class from the pack whose own skin is too patchy to thin: that of a class of ours of the same build, brought to its size.
import sys,numpy as np,msh
D='out/';n,like=sys.argv[1:3];A=msh.load(D+n+'3.msh');V,N,K,L,F=msh.load(D+like+'4.msh');V=V.astype(float);a,b=A[0].min(0),A[0].max(0);c,d=V.min(0),V.max(0);S=(b-a)/(d-c);w=lambda P:np.abs(P[P[:,1]<1.,0]).max();S[0]=w(A[0])/w(V);a[0]=c[0]*S[0] # the flanks, not the mirrors
V=(V-c)*S+a;N=N/S;N/=np.maximum(np.linalg.norm(N,axis=1),1e-9)[:,None];msh.save(D+n+'hf.msh',V,N,K,L,F);print(n,'far as',like,len(F),'triangles, scaled',S.round(3))
