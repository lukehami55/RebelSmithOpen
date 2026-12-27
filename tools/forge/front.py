# front.py file.msh : the older sedan's grille made anew on a finished body: a dark hollow, thin bright bars that stand in it, and a frame round it.
# The pack had thick bars on a flat plate, white from any distance.
import sys,numpy as np,msh
M=msh.MATS.index;f=sys.argv[1];near='hn' in f
V,N,K,L,F=msh.load(f);t=V[F];lo,hi=t.min(1),t.max(1);k=K[F[:,0]];l=L[F[:,0]];X=.362;x0=-.004
own=(k!=M('paint'))&(l==0)&(lo[:,0]>-X-.03)&(hi[:,0]<X+.016)&(lo[:,1]>.584)&(hi[:,1]<.7335)&(lo[:,2]>2.09)
F2=F[~own];front=lambda x,y,d=0.:2.291-.62*(y-.594)-.46*(x-x0)**2-d
P,Q,G=[],[],[]
def quad(a,b,c,d,n,m):
    i=len(P);P.extend((a,b,c,d));Q.extend([n]*4);G.extend([m]*4);w=np.cross(np.subtract(b,a),np.subtract(c,a));F3.extend([(i,i+1,i+2),(i,i+2,i+3)] if np.dot(w,n)>0 else [(i,i+2,i+1),(i,i+3,i+2)])
F3=[];n=8 if near else 4;U=np.linspace(-X,X,n+1)+x0;lean=lambda x:np.array([.92*(x-x0),.5,.85])
def bar(y0,y1,d,m,a,back=.04): # one bar along the car's width, its face d behind the front line
    for u,v in zip(U[:-1],U[1:]):
        c=lean((u+v)/2);c/=np.linalg.norm(c);quad((u,y0,front(u,y0,d)),(v,y0,front(v,y0,d)),(v,y1,front(v,y1,d)),(u,y1,front(u,y1,d)),c,M(m))
        if near:
            quad((u,y1,front(u,y1,d)),(v,y1,front(v,y1,d)),(v,y1,front(v,y1,back)),(u,y1,front(u,y1,back)),(0,1,0),M(a));quad((u,y0,front(u,y0,d)),(v,y0,front(v,y0,d)),(v,y0,front(v,y0,back)),(u,y0,front(u,y0,back)),(0,-1,0),M(a))
Y0,Y1=.592,.728
for u,v in zip(U[:-1],U[1:]): quad((u,Y0,front(u,Y0,.045)),(v,Y0,front(v,Y0,.045)),(v,Y1,front(v,Y1,.045)),(u,Y1,front(u,Y1,.045)),(0,0,1),M('black'))
bar(Y0,Y0+.011,0,'chrome','black');bar(Y1-.013,Y1,0,'chrome','black')
for y in np.linspace(Y0+.011,Y1-.013,7 if near else 5)[1:-1]: bar(y-.0028,y+.0028,.010,'chrome','black')
for s in (1,-1):
    a,b=x0+s*X,x0+s*(X-.012);quad((a,Y0,front(a,Y0)),(b,Y0,front(b,Y0)),(b,Y1,front(b,Y1)),(a,Y1,front(a,Y1)),(s*.3,.45,.84),M('chrome'));quad((b,Y0,front(b,Y0)),(b,Y1,front(b,Y1)),(b,Y1,front(b,Y1,.045)),(b,Y0,front(b,Y0,.045)),(-s,0,0),M('black'))
c=len(V);V=np.r_[V,np.array(P,float)];N=np.r_[N,np.array(Q,float)/np.linalg.norm(np.array(Q,float),axis=1)[:,None]];K=np.r_[K,G].astype(np.uint8);L=np.r_[L,np.zeros(len(P),int)].astype(np.uint8);F2=np.r_[F2,np.array(F3)+c]
u,j=np.unique(F2,return_inverse=True);msh.save(f,V[u],N[u],K[u],L[u],j.reshape(-1,3));print(f,own.sum(),'out',len(F3),'in',len(F2))
