# wrap.py class [whole]: a closed skin round the baked body, for what is seen from 110 m on. From an axis through the car a ray goes out every way, and the
# farthest it meets is the outside: no wells, no gaps, no inside, so that a few hundred triangles keep the true outline. -> <class>w0.msh (dense) + mirrors and rails as boxes in <class>w0.json
import sys,os,json,numpy as np,msh
from numba import njit,prange
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
G_=float(os.environ.get('GRID',.014));D='out/';M=lambda k:msh.MATS.index(k)
@njit(parallel=True,cache=True)
def cast(O,R,A,E1,E2):
    n=len(O);T=np.full(n,-1.);I=np.full(n,-1);UV=np.zeros((n,2))
    for i in prange(n):
        o=O[i];d=R[i]
        for k in range(len(A)):
            e1=E1[k];e2=E2[k];px=d[1]*e2[2]-d[2]*e2[1];py=d[2]*e2[0]-d[0]*e2[2];pz=d[0]*e2[1]-d[1]*e2[0];det=e1[0]*px+e1[1]*py+e1[2]*pz
            if abs(det)<1e-12: continue
            tx=o[0]-A[k,0];ty=o[1]-A[k,1];tz=o[2]-A[k,2];u=(tx*px+ty*py+tz*pz)/det
            if u<-1e-5 or u>1.00001: continue
            qx=ty*e1[2]-tz*e1[1];qy=tz*e1[0]-tx*e1[2];qz=tx*e1[1]-ty*e1[0];v=(d[0]*qx+d[1]*qy+d[2]*qz)/det
            if v<-1e-5 or u+v>1.00001: continue
            t=(e2[0]*qx+e2[1]*qy+e2[2]*qz)/det
            if t>T[i]: T[i]=t;I[i]=k;UV[i,0]=u;UV[i,1]=v
    return T,I,UV
NAMES=['paint','glass','black','lampDark','red','chrome','under','boxWhite'];KIND=np.array([NAMES.index(q) for q in ['paint','glass','black','black','black','chrome','chrome','black','under','lampDark','lampDark','red','lampDark','boxWhite','boxWhite','black','boxWhite','black','black']])
def wrap(name,whole):
    lifted=os.path.exists(D+name+'f.json') # one from a pack: its sheet is whole, the skin round it may still be half a car
    V,N,K,L,F=msh.load(D+name+('f' if lifted else 'm')+'.msh');V=V.astype(float)
    _,w=np.unique(np.round(V/2e-4).astype(int),axis=0,return_inverse=True);W=w.ravel()[F];m=W.max()+1
    l=connected_components(coo_matrix((np.ones(len(W)*2),(np.r_[W[:,0],W[:,1]],np.r_[W[:,1],W[:,2]])),shape=(m,m)),directed=False)[1][W[:,0]];l=np.unique(l,return_inverse=True)[1]
    n=l.max()+1;lo=np.full((n,3),9.);hi=np.full((n,3),-9.);t=V[F]
    for a in range(3): np.minimum.at(lo[:,a],l,t[...,a].min(1));np.maximum.at(hi[:,a],l,t[...,a].max(1))
    body=np.bincount(l).argmax();half=np.abs(V[:,0]).max();side=np.percentile(np.abs(t[l==body][...,0]),99.5);top=hi[body,1];ax=np.minimum(np.abs(lo[:,0]),np.abs(hi[:,0]))*(lo[:,0]*hi[:,0]>0)
    mir=(ax>.6*side)&(np.maximum(np.abs(lo[:,0]),np.abs(hi[:,0]))>side+.05)&(lo[:,1]>.6);rail=(hi[:,1]>top+.01)&(hi[:,2]-lo[:,2]>.8)&(ax>.2);boxes=[]
    if os.environ.get('PLAIN'): # a box on wheels made of many pieces: only small things that stand off its sides are left out
        side=float(np.percentile(np.abs(t[np.isin(K[F[:,0]],[M('paint'),M('boxWhite')])][...,0]),99.8));top=float(hi[:,1].max());rail[:]=False;mir=(np.maximum(np.abs(lo[:,0]),np.abs(hi[:,0]))>side+.05)&(hi[:,2]-lo[:,2]<.45)&(hi[:,1]-lo[:,1]<1)
    def box(q,pad=0.):
        p=V[F[q]].reshape(-1,3);k=np.bincount(K[F[q]].ravel(),minlength=19);boxes.append([*p.min(0).round(3).tolist(),*p.max(0).round(3).tolist(),int(k.argmax())])
    for s in ((1,-1) if whole else (1,)): 
        q=mir[l]&(t[...,0].mean(1)*s>0)
        if q.any(): p=V[F[q]].reshape(-1,3);far=np.abs(p[:,0])>np.abs(p[:,0]).max()-.17;k=np.bincount(K[F[q]].ravel(),minlength=19);p=p[far];boxes.append([*p.min(0).round(3).tolist(),*p.max(0).round(3).tolist(),int(k.argmax())])
        q=rail[l]&(t[...,0].mean(1)*s>0)
        if q.any(): box(q);b=boxes[-1];b[1],b[4]=round(b[1]-.014,3),round(min(b[4],b[1]+.046),3) # a rail and not a plank
    use=~(mir|rail)[l]&(np.abs(t[...,0]).min(1)<side+.03);G=K[F[:,0]];use&=G!=M('under');T,Kt,Fu=t[use],G[use],F[use]
    # a dark disc stands in every arch, just behind the wheel's face: the gap round the tyre, and nothing to simplify behind it
    if lifted: J=json.load(open(D+name+'f.json'));axles,Rw_,xf,Ra=J['axles'],J['R'],J['track']/2+J['R']*.31,J['R']*1.13+.02
    else:
        import classes;p=classes.CLASSES[name];axles,Rw_,xf,Ra=p['axles'],p['R'],p['hw']+p['flare']*.8-.006,p['RA']+.012
    c=T.mean(1);T_=[];a=np.radians(np.arange(0,361,20));well=np.zeros(len(T),bool)
    for z in axles:
        well|=(np.hypot(c[:,1]-Rw_,c[:,2]-z)<Ra-.02)&(np.abs(c[:,0])>.3)&(np.abs(c[:,0])<xf+.02)
        for s in (1,-1): T_+=[[(s*(xf-.03),Rw_,z),(s*(xf-.03),Rw_+Ra*np.sin(u),z+Ra*np.cos(u)),(s*(xf-.03),Rw_+Ra*np.sin(v),z+Ra*np.cos(v))] for u,v in zip(a,a[1:])]
    T,Kt,Fu=T[~well],Kt[~well],Fu[~well];Kt=np.r_[Kt,np.full(len(T_),M('black'))];Fu=np.r_[Fu,np.zeros((len(T_),3),int)];T=np.concatenate([T,np.array(T_)])
    sill=float(np.percentile(T[:-len(T_)][...,1],1));za,zb=T[...,2].min(),T[...,2].max();e=.5;ya=.42*top+.02
    st=np.linspace(za+e,zb-e,int((zb-za-2*e)/G_));ph=np.radians(np.linspace(90,0,int(.9/G_)+1))[1:];rows=[(za+e,-np.sin(np.pi/2-p),np.sin(p)) for p in ph[::-1]]+[(z,0.,1.) for z in st]+[(zb-e,np.sin(np.pi/2-p),np.sin(p)) for p in ph]
    th=np.radians(np.linspace(0,360,4*int(1.05/G_)+1)[:-1]-90) if whole else np.radians(np.linspace(-90,90,2*int(1.05/G_)+1));nc=len(th);nr=len(rows)
    Rw=np.array(rows)
    def rays(u,v): # places on the skin's own sheet (row, column, fractions too) as rays
        i=np.clip(np.floor(u).astype(int),0,nr-2);g=(u-i)[:,None];q=Rw[i]*(1-g)+Rw[i+1]*g;l=np.hypot(q[:,1],q[:,2]);c_,s_=q[:,1]/l,q[:,2]/l;a_=th[0]+v*(th[1]-th[0]);d=np.c_[np.cos(a_)*s_,np.sin(a_)*s_,c_];d[np.abs(d)<1e-9]=0;return np.c_[0*u,0*u+ya,q[:,0]],d
    def shoot(u,v):
        O,R=rays(u,v);t_,i_,uv=cast(O,R,T[:,0],T[:,1]-T[:,0],T[:,2]-T[:,0]);y=O[:,1]+R[:,1]*t_;m_=Kt[np.maximum(i_,0)];ok=(t_>.12)&~(np.isin(m_,[M('under'),M('rubber')])&(y>sill+.06)&(R[:,1]<.2));kd=KIND[m_];kd=np.where(np.isin(kd,[3,7])&(O[:,2]+R[:,2]*t_<0)&lifted,5,kd);return O,R,t_,i_,uv,ok,np.where(ok,kd,0) # the clear stripes of an old tail lamp are part of it
    U_,V_=[q.ravel().astype(float) for q in np.meshgrid(np.arange(nr),np.arange(nc),indexing='ij')];kind=shoot(U_,V_)[-1].reshape(nr,nc)
    # what is narrower than a hand is not there from so far: every place takes the kind most of its neighbours have
    w_=int(round(.035/G_));cnt=np.zeros((len(NAMES),nr,nc))
    for c in range(len(NAMES)):
        f=(kind==c).astype(float);acc=np.zeros_like(f)
        for dv in range(-w_,w_+1): acc+=np.roll(f,dv,1) if whole else f[:,np.abs(np.clip(np.arange(nc)+dv,0,nc-1))]
        ac2=np.zeros_like(f)
        for du in range(-w_,w_+1): ac2+=acc[np.clip(np.arange(nr)+du,0,nr-1)]
        cnt[c]=ac2
    if lifted: cnt[NAMES.index('red')]*=2.2;cnt[NAMES.index('lampDark')]*=1.6 # their lamps are cut up by bright bars
    raw=kind;kind=cnt.argmax(0)
    # places next to another kind move onto the line between, so that the line is a line and no stair
    best=np.full((nr,nc),.62);du,dv=np.zeros((nr,nc)),np.zeros((nr,nc));on=np.zeros((nr,nc),bool)
    for a_,b_ in ((1,0),(-1,0),(0,1),(0,-1)):
        r_,c_=np.meshgrid(np.arange(nr),np.arange(nc),indexing='ij');r2=np.clip(r_+a_,0,nr-1);c2=(c_+b_)%nc if whole else np.clip(c_+b_,0,nc-1);q=(kind!=kind[r2,c2])&(raw==kind)&(raw[r2,c2]!=kind)
        i=np.flatnonzero(q.ravel());lo_,hi_=np.zeros(len(i)),np.ones(len(i));own=kind.ravel()[i]
        for _ in range(7): m_=(lo_+hi_)/2;same=shoot(np.clip(r_.ravel()[i]+a_*m_,0,nr-1.001),c_.ravel()[i]+b_*m_)[-1]==own;lo_=np.where(same,m_,lo_);hi_=np.where(same,hi_,m_)
        m_=(lo_+hi_)/2;f=best.ravel()[i]>m_;j=i[f];best.ravel()[j]=m_[f];du.ravel()[j]=a_*m_[f];dv.ravel()[j]=b_*m_[f];on.ravel()[j]=True
    if not whole: dv[:,[0,-1]]=0
    U2=np.clip(U_+du.ravel(),0,nr-1.001);V2=V_+dv.ravel();O,R,t_,i_,uv,ok,_=shoot(U2,V2);low=R[:,1]<-.35;y=O[:,1]+R[:,1]*t_
    X=O+R*t_[:,None];k=np.array([M(q) for q in NAMES])[kind.ravel()];f=Fu[np.maximum(i_,0)];Nn=N[f[:,0]]*(1-uv.sum(1))[:,None]+N[f[:,1]]*uv[:,:1]+N[f[:,2]]*uv[:,1:]
    r=np.where(ok,t_,np.nan).reshape(nr,nc);floor=np.where(R[:,1]<-1e-3,(sill-ya)/np.minimum(R[:,1],-1e-3),9.).reshape(nr,nc)
    for c in range(nc): # over the wheels: straight on from the sheet before to the sheet behind
        g=np.flatnonzero(~np.isnan(r[:,c]))
        if len(g)>3: x=np.interp(np.arange(nr),g,r[g,c]);r[:,c]=np.where(np.isnan(r[:,c]),x,r[:,c])
        else: r[:,c]=9.
    down=(r>=floor-1e-6)|((~ok).reshape(nr,nc)&(R[:,1].reshape(nr,nc)<-.75));r=np.minimum(r,floor);r=np.where(down,floor,r);wide=(side+.0)/np.maximum(np.abs(R[:,0]),1e-3).reshape(nr,nc);r=np.minimum(r,wide)
    ends=np.where(R[:,2]>1e-3,(zb-O[:,2])/np.maximum(R[:,2],1e-3),np.where(R[:,2]<-1e-3,(O[:,2]-za)/np.maximum(-R[:,2],1e-3),9.)).reshape(nr,nc);r=np.minimum(r,ends) # nor past its bumpers
    X=O+R*r.reshape(-1)[:,None];k=np.where(down.ravel(),M('under'),k);Nn=np.where(ok[:,None]&~down.ravel()[:,None],Nn,np.where(down.ravel()[:,None],[0,-1.,0],np.c_[np.sign(R[:,0]),0*r.ravel(),0*r.ravel()]))
    if not whole: X[np.abs(R[:,0])<1e-6,0]=0
    q=[];nxt=nc if whole else nc-1
    for a in range(nr-1):
        for b in range(nxt): c=(b+1)%nc;A,B,C,E=a*nc+b,a*nc+c,(a+1)*nc+c,(a+1)*nc+b;q+=[(A,B,C),(A,C,E)]
    q=np.array(q);P=X[q];ar=np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1);q=q[ar>1e-10];P=X[q];vol=(P[:,0]*np.cross(P[:,1],P[:,2])).sum()
    if vol<0: q=q[:,::-1]
    q=q[(k[q]!=M('under')).any(1)] # nobody looks under a car from there
    G3=X.reshape(nr,nc,3);pad=lambda A:np.concatenate([A[:,-1:],A,A[:,:1]],1) if whole else np.concatenate([A[:,1:2]*[-1,1,1],A,A[:,-2:-1]*[-1,1,1]],1)
    for _ in range(3): Q3=pad(G3);S3=(Q3[:,:-2]+Q3[:,2:]+2*G3)/4;S3[1:-1]=(S3[:-2]+S3[2:]+2*S3[1:-1])/4;G3=S3
    Q3=pad(G3);Nn=np.cross(np.gradient(G3,axis=0),Q3[:,2:]-Q3[:,:-2]).reshape(-1,3);Nn*=np.sign((Nn*R).sum(1))[:,None]
    # each triangle one material, its corners split where two meet
    on=on.ravel()|np.where(True,False,False);kq=k[q];free=~on[q];first=np.where(free.any(1),kq[np.arange(len(q)),free.argmax(1)],np.sort(kq,1)[:,1]);kt=np.where(first==M('under'),M('black'),first);key,inv=np.unique(q*32+kt[:,None],return_inverse=True);inv=inv.reshape(-1,3);v=key//32;nn=Nn[v];nn=nn/np.maximum(np.linalg.norm(nn,axis=1),1e-9)[:,None];kk=key%32;red=kk==M('red')
    lt=np.where(red&(X[v][:,2]<0),2,np.where((kk==M('lampDark'))&(X[v][:,2]>0)&(X[v][:,1]<1.3),1,0))
    msh.save(D+name+'w0.msh',X[v],nn,kk,lt,inv);json.dump(boxes,open(D+name+'w0.json','w'));print(name,'wrapped',len(q),'boxes',boxes,'sill',round(sill,3),'side',round(side,3),'missed',int((~ok).sum()))
if __name__=='__main__': wrap(sys.argv[1],'whole' in sys.argv)
