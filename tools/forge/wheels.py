# wheels.py in.msh out.msh z-front z-rear radius half-track : the game's four wheels, moved
import sys,msh,numpy as np
i,o,a,b,r,x=sys.argv[1],sys.argv[2],*map(float,sys.argv[3:7]);V,N,K,L,F=msh.load(i)
f=V[:,2]>0;s=np.sign(V[:,0]);z0=V[f,2];ca=(z0.min()+z0.max())/2;zb=V[~f,2];cb=(zb.min()+zb.max())/2;R=(V[:,1].max()-V[:,1].min())/2;xo=np.abs(V[:,0]).max()
V[:,2]=np.where(f,(V[:,2]-ca)*r/R+a,(V[:,2]-cb)*r/R+b);V[:,1]=V[:,1]*r/R;V[:,0]+=s*(x-xo);msh.save(o,V,N,K,L,F)
