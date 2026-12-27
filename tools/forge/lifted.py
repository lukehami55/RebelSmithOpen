# lifted.py schoolbus|oldsedan|oldsuv : a vehicle of the two CC BY packs (see SOURCES.md) made ours: straightened, brought to real size, its colours read
# into our materials, its lettering and wheels left out, lamps told apart -> data/forge/<name>f.msh (whole, not half) + sizes printed.
import sys,json,numpy as np,msh
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from garbage import garbage
M=lambda k:msh.MATS.index(k)
def load(n,flip):
    d=np.load(f'out/{n}.npz');V,F,K,C,ok,names=[d[k] for k in('V','F','K','C','ok','names')];V=V.copy()
    if flip: V[:,0]*=-1;V[:,2]*=-1
    F,K,C=F[ok],K[ok],C[ok];N=np.array([str(x).lower() for x in names])[K]
    _,w=np.unique(np.round(V/1e-3).astype(int),axis=0,return_inverse=True);W=w.ravel()[F];m=W.max()+1
    l=connected_components(coo_matrix((np.ones(len(W)*2),(np.r_[W[:,0],W[:,1]],np.r_[W[:,1],W[:,2]])),shape=(m,m)),directed=False)[1][W[:,0]]
    return V,F,C[:,:3],N,np.unique(l,return_inverse=True)[1]
def boxes(V,F,l):
    n=l.max()+1;lo=np.full((n,3),9.);hi=np.full((n,3),-9.);t=V[F]
    for a in range(3): np.minimum.at(lo[:,a],l,t[...,a].min(1));np.maximum.at(hi[:,a],l,t[...,a].max(1))
    return lo[l],hi[l],np.bincount(l)[l]
def paint_of(C,N,opt):
    r,g,b=C.T;lum=C.mean(1);sat=C.max(1)-C.min(1)
    G=np.where(lum<.13,M('black'),np.where(sat<.12,np.where(lum>.55,M('chrome'),M('dark')),M('paint')))
    red=(r>.3)&(g<.55*r)&(b<.5*r);lampy=np.char.find(N,'optic')>=0
    G=np.where(lampy,np.where(red,np.where(g>.35*r,M('amber'),M('red')),np.where(lum>.35,M('lamp'),M('black'))),G)
    G=np.where(np.char.find(N,'glass')>=0,M('glass'),G);G=np.where(np.char.find(N,'decal')>=0,M('paint'),G);return G # under a sticker the panel itself was left out: the sticker's own faces, painted, close it
def slab(V3,G,a,b): # triangles (n,3,3) cut to a<z<b
    out,og=[],[]
    for t,g in zip(V3,G):
        if t[:,2].max()<=a or t[:,2].min()>=b: continue
        P=[*t]
        for s,c in ((1,a),(-1,b)):
            if all(s*(p[2]-c)>=0 for p in P): continue
            Q=[]
            for i,p in enumerate(P):
                q=P[(i+1)%len(P)];dp,dq=s*(p[2]-c),s*(q[2]-c)
                if dp>=0: Q.append(p)
                if dp*dq<0: x=p+(q-p)*(dp/(dp-dq));x[2]=c;Q.append(x)
            P=Q
            if len(P)<3: break
        for i in range(1,len(P)-1):
            q=np.array([P[0],P[i],P[i+1]])
            if np.linalg.norm(np.cross(q[1]-q[0],q[2]-q[0]))>1e-7: out.append(q);og.append(g)
    return np.array(out).reshape(-1,3,3),np.array(og,int)
# letters of straight strokes, a cell 1 wide and 1.6 high
STROKES=dict(S=[(1,1.6,0,1.6),(0,1.6,0,.8),(0,.8,1,.8),(1,.8,1,0),(1,0,0,0)],C=[(1,1.6,0,1.6),(0,1.6,0,0),(0,0,1,0)],H=[(0,0,0,1.6),(1,0,1,1.6),(0,.8,1,.8)],O=[(0,0,0,1.6),(0,1.6,1,1.6),(1,1.6,1,0),(1,0,0,0)],L=[(0,1.6,0,0),(0,0,1,0)],
 B=[(0,0,0,1.6),(0,1.6,.86,1.6),(.86,1.6,.86,.8),(0,.8,1,.8),(1,.8,1,0),(1,0,0,0)],U=[(0,1.6,0,0),(0,0,1,0),(1,0,1,1.6)],T=[(0,1.6,1,1.6),(.5,1.6,.5,0)],P=[(0,0,0,1.6),(0,1.6,1,1.6),(1,1.6,1,.75),(1,.75,0,.75)],
 A=[(0,0,0,1.6),(0,1.6,1,1.6),(1,0,1,1.6),(0,.7,1,.7)],M=[(0,0,0,1.6),(0,1.6,1,1.6),(1,0,1,1.6),(.5,.5,.5,1.6)],N=[(0,0,0,1.6),(0,1.6,1,1.6),(1,0,1,1.6)],E=[(0,0,0,1.6),(0,1.6,1,1.6),(0,.8,.85,.8),(0,0,1,0)])
def write(text,h,t):  # -> quads (n,4,2), centred
    out=[];s=h/1.6;adv=s*1.55;x0=-(len(text)-1)*adv/2-s/2
    for i,c in enumerate(text):
        for a,b,c_,d in STROKES.get(c,[]):
            lo=(min(a,c_)*s-t/2,min(b,d)*s-t/2);hi=(max(a,c_)*s+t/2,max(b,d)*s+t/2);x=x0+i*adv;out.append([(x+lo[0],lo[1]),(x+hi[0],lo[1]),(x+hi[0],hi[1]),(x+lo[0],hi[1])])
    return np.array(out)-np.array([0,h/2])
def front_at(T,s): # the outermost surface looking along -s*z: z at (x,y)
    A,B,C=T[:,0],T[:,1],T[:,2]
    def z(x,y):
        d=(B[:,1]-C[:,1])*(A[:,0]-C[:,0])+(C[:,0]-B[:,0])*(A[:,1]-C[:,1]);ok=np.abs(d)>2e-4;d=np.where(ok,d,1)
        u=((B[:,1]-C[:,1])*(x-C[:,0])+(C[:,0]-B[:,0])*(y-C[:,1]))/d;v=((C[:,1]-A[:,1])*(x-C[:,0])+(A[:,0]-C[:,0])*(y-C[:,1]))/d;k=ok&(u>=-1e-4)&(v>=-1e-4)&(u+v<=1.0001)
        q=(u*A[:,2]+v*B[:,2]+(1-u-v)*C[:,2])[k];return float((q*s).max()*s) if len(q) else float('nan')
    return z
def wells(T,Q,axles,R,half,sill,reach=1.42): # dark liners over the wheels, so that no light falls through the arches
    c=T.mean(1);n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);n/=np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None] # what of the panels looks down on a wheel is the well, not the outside
    for z in axles: d=np.c_[c[:,1]-R*.8,c[:,2]-z];l=np.linalg.norm(d,axis=1);Q=np.where((l<R*reach)&((n[:,1:]*d).sum(1)/np.maximum(l,1e-9)<-.45)&(c[:,1]>.3)&(np.abs(n[:,0])<.8),M('black'),Q)
    out=[]
    for z in axles:
        for s in (1,-1):
            a=np.radians(np.linspace(-12,192,10));p=[(z+R*np.cos(t),R*.86+R*np.sin(t)) for t in a];x0,x1=s*(half-.05),s*(half-.42)
            for (za,ya),(zb,yb) in zip(p,p[1:]): q=[(x0,ya,za),(x1,ya,za),(x1,yb,zb),(x0,yb,zb)];out+=[t if s<0 else t[::-1] for t in quad(q)]
            for i in range(1,9): t=np.array([(x1,p[0][1],p[0][0]),(x1,p[i][1],p[i][0]),(x1,p[i+1][1],p[i+1][0])]);out.append(t[::-1] if s<0 else t)
    out=np.array(out);c=out.mean(1);n=np.cross(out[:,1]-out[:,0],out[:,2]-out[:,0]);zc=np.array([min(axles,key=lambda q:abs(q-v)) for v in c[:,2]]);want=np.where((np.abs(n[:,0])>np.linalg.norm(n[:,1:],axis=1))[:,None],np.c_[np.sign(c[:,0]),0*zc,0*zc],np.c_[0*zc,R*.86-c[:,1],zc-c[:,2]]);b=(n*want).sum(1)<0;out[b]=out[b][:,::-1]
    return np.concatenate([T,out]),np.r_[Q,np.full(len(out),M('under'))]
def flares(T,Q,axles,R,yc,r0,r1): # a dark moulding round every arch: the pack's own edge is a row of odd triangles
    S=T[np.isin(Q%32,[M('paint'),M('chrome'),M('dark')])];out=[]
    for s in (1,-1):
        W=S[(S.mean(1)[:,0]*s>.45)][:,:,[2,1,0]].copy();f=front_at(W,s) # x at (z,y)
        for z in axles:
            a=np.radians(np.linspace(-8,188,23));rows=[]
            q=[f(z+r1*np.cos(t),yc+r1*np.sin(t)) for t in a];q=np.array(q)*s;ok=~np.isnan(q)&(q>.6);q=np.interp(np.arange(len(q)),np.flatnonzero(ok),q[ok]);q=np.maximum(q,np.convolve(np.pad(q,2,'edge'),np.ones(5)/5,'valid'))
            for t,x in zip(a,q): c,n_=np.cos(t),np.sin(t);rows.append([(s*(x+.002),yc+(r1+.004)*n_,z+(r1+.004)*c),(s*(x+.016),yc+(r1-.008)*n_,z+(r1-.008)*c),(s*(x+.016),yc+(r0+.006)*n_,z+(r0+.006)*c),(s*(x-.07),yc+r0*n_,z+r0*c)])
            for A,B in zip(rows,rows[1:]):
                for i in range(3): out+=[u if s>0 else u[::-1] for u in quad([A[i],A[i+1],B[i+1],B[i]])]
    out=np.array(out);m=out.mean(1);n=np.cross(out[:,1]-out[:,0],out[:,2]-out[:,0]);bad=(n[:,0]*np.sign(m[:,0])<0)&(np.abs(n[:,0])>.3*np.linalg.norm(n,axis=1));out[bad]=out[bad][:,::-1];return np.concatenate([T,out]),np.r_[Q,np.full(len(out),M('black'))]
def quad(p): p=np.array(p,float);return [p[[0,1,2]],p[[0,2,3]]]
def bus():
    V,F,C,N,l=load('schoolbus',True);lo,hi,cnt=boxes(V,F,l);G=paint_of(C,N,0);T=V[F];c=T.mean(1);n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);area=np.linalg.norm(n,axis=1)/2;main=cnt==cnt.max()
    wheel=(lo[:,1]<.02)&(hi[:,1]<.9)&(np.abs((lo+hi)/2)[:,0]>.4);arm=(lo[:,0]>1.08)&(lo[:,1]>.95)&(hi[:,1]<1.6)&(hi[:,2]<1.9);G[wheel|arm]=-1
    flank=main&(np.abs(n[:,0])>1.7*area)&(c[:,1]<1.52)&(c[:,2]<np.where(c[:,0]>0,2.45,1.62))&((area>.012)|(C.mean(1)>.2))&(G!=M('glass'));G[flank]=M('paint');G[(G==M('chrome'))&(np.abs(n[:,0])>1.7*area)&(np.abs(c[:,0])<1.115)&(c[:,1]>.85)&(c[:,1]<1.55)&(c[:,2]<1.62)]=M('paint')
    sign=main&(c[:,1]>2.05)&(np.abs(c[:,0])<.62)&(np.abs(n[:,2])>1.2*area)&(G!=M('glass'));G[sign]=M('paint')
    L=np.zeros(len(F),int);x,y,z=c.T;up=(cnt>85)&(cnt<95)&(lo[:,1]>2.1);lens=np.isin(G,[M('red'),M('amber')])&up;outer=np.abs((lo+hi)/2)[:,0]>.68
    G[lens]=np.where(outer,M('red'),M('amber'))[lens];L[lens&outer]=np.where(x>0,16,17)[lens&outer]
    low=~up&(y<1.6);L[low&(z>0)&(G==M('lamp'))]=1;L[low&(z<0)&(G==M('red'))]=2;L[low&(G==M('amber'))]=np.where(x>0,3,4)[low&(G==M('amber'))];L[low&(z<0)&(G==M('lamp'))]=5;L[(y>2.3)&~up&np.isin(G,[M('amber'),M('red')])]=6
    k=G>=0;T,Q=T[k],(G+32*L)[k]
    # longer by three window bays, 0.65 m each before scaling: one behind the axle, two before it
    P=.65;parts=[slab(T,Q,-9,-2.88)];sh=[0]
    for a,b,m in ((-2.88,-2.23,2),(-2.23,-.935,1),(-.935,-.285,3),(-.285,9,1)):
        for i in range(m): parts.append(slab(T,Q,a,b));sh.append(sh[-1] if i==0 else sh[-1]+P)
    T=np.concatenate([p[0]+[0,0,s] for p,s in zip(parts,sh)]);Q=np.concatenate([p[1] for p in parts]);S=np.array([1.122,1.142,1.12]);mid=(T[...,2].min()+T[...,2].max())/2;T=(T-[0,0,mid])*S
    axles=[(3.025+3*P-mid)*S[2],(-1.575+P-mid)*S[2]];add=[]
    solid=T[np.isin(Q%32,[M('paint'),M('chrome')])]
    for s in (1,-1):
        f=front_at(solid,s);yc=(2.285 if s>0 else 2.27)*S[1]
        for q in write('SCHOOL BUS',.13,.024):
            p=[(a*s*.80,b+yc) for a,b in q];p=[(a,b,f(a,b)+.006*s) for a,b in p];add+=[(t,M('black')) for t in quad(p if True else p)]
    print('sign',f(0,yc),yc,[round(f(0,q),2) for q in (1.5,2,2.4,2.5,2.6,2.7,2.8,2.9)])
    # the stop arm: folded along the flank here, swung out by the shader about its front edge (kind 18)
    zh=(1.62+3*P-mid)*S[2];x0=1.108*S[0]+.02;yc=1.27*S[1];R=.235;o=[(np.cos(a)*R,np.sin(a)*R) for a in np.radians(np.arange(22.5,360,45))];zc=zh-.09-R
    for r,x_,m in ((1,.012,'white'),(.9,.0145,'red')):
        for side in (1,-1):
            p=[(x0+x_*side,yc+b*r,zc+a*r) for a,b in o]
            for i in range(1,7): add.append((np.array([p[0],p[i],p[i+1]]),M(m)+32*18))
    for side in (1,-1):
        for q in write('STOP',.125,.024): p=[(x0+.0165*side,yc+b,zc-a*side) for a,b in q];add+=[(t,M('white')+32*18) for t in quad(p)]
        for e in (1,-1): # its two lamps
            p=[(x0+.022*side,yc+e*(R-.035)+.030*np.sin(a),zc+.030*np.cos(a)) for a in np.radians(np.arange(0,360,60))]
            for i in range(1,5): add.append((np.array([p[0],p[i],p[i+1]]),M('red')+32*(19 if e>0 else 20)))
    for y_ in (.1,-.1): add+=[(t,M('black')+32*18) for t in quad([(x0,yc+y_-.012,zh),(x0,yc+y_+.012,zh),(x0,yc+y_+.012,zh-.12),(x0,yc+y_-.012,zh-.12)])]
    A=np.array([a for a,_ in add]);g=np.array([m for _,m in add])
    # turn every added face outward: flank ones by their side of the arm's plane, signs by their end
    m=A.mean(1);nn=np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]);want=np.where((np.abs(m[:,0])<1)[:,None],np.c_[0*m[:,0],0*m[:,0],np.sign(m[:,2])],np.c_[np.sign(m[:,0]-x0)+1e-3,0*m[:,0],0*m[:,0]]);bad=(nn*want).sum(1)<0;A[bad]=A[bad][:,::-1]
    T,Q=wells(np.concatenate([T,A]),np.r_[Q,g],axles,.60,1.16,0)
    return T,Q,dict(axles=axles,R=.435*S[1],track=2*.93*S[0],arm=[x0,zh])
def car(name,flip,size,wheels):
    V,F,C,N,l=load(name,flip);lo,hi,cnt=boxes(V,F,l);G=paint_of(C,N,0)
    a,b=np.array(wheels[0]),np.array(wheels[1]);t=np.arctan2(a[0]-b[0],a[1]-b[1]);R=np.array([[np.cos(t),0,np.sin(t)],[0,1,0],[-np.sin(t),0,np.cos(t)]]);mid=np.array([(a[0]+b[0])/2,0,0]);V=(V-mid)@R
    T=V[F];c=T.mean(1);x,y,z=c.T;return V,F,T,G,N,C,lo,hi,cnt,c
def mirrored(v): return v
def lenses(G,N,C,z,T):
    o=(np.char.find(N,'optic')>=0)&(G>=0);r,g,b=C.T;amber=(r>.35)&(g<.72*r)&(b<.45*r);white=(C.mean(1)>.62)
    n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);n/=np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None];x=np.abs(T.mean(1)[:,0]);amber=amber&(z<0)|(z>0)&(np.abs(n[:,0])>.62)&(x>.6)
    G=np.where(o&(z>0),np.where(amber,M('amber'),M('lamp')),G);w=o&(z<0)&white;hi=T.mean(1)[:,1]>np.median(T.mean(1)[w,1]) if w.any() else amber;return np.where(o&(z<0),np.where(amber|white&hi,M('amber'),np.where(white,M('lamp'),M('red'))),G)
def lamps(T,Q,turn,back,axis): # clean lamp fields, cut by straight lines: outside |x|=turn the front lamp is the turn signal, behind the reversing lamp lies in back=(from,to) along axis 0 (|x|) or 1 (y)
    g=Q%32;lens=np.isin(g,[M('lamp'),M('amber'),M('red')]);n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);n/=np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None];z=T.mean(1)[:,2]
    rim=lens&((n[:,2]*np.sign(z)<.12)&(np.abs(n[:,0])<.5)|(np.abs(n[:,1])>.85));Q=np.where(rim,M('black'),Q);lens&=~rim;front=lens&(z>0);outT,outQ=[T[~lens]],[Q[~lens]] # the sides of the case do not shine
    def cut(P,a,b,ax):
        o=[2,1,0] if ax==0 else [0,2,1];R,_=slab(P[:,:,o],np.zeros(len(P),int),a,b);return R[:,:,o]
    def add(P,k,l): outT.append(P);outQ.append(np.full(len(P),M(k)+32*l))
    for s in (1,-1):
        S=T[front];S=S[(S.mean(1)[:,0]*s>0)];low=S.mean(1)[:,1]<.55;add(S[low],'lamp',1);S=S[~low]
        add(cut(S,-turn,0,0) if s<0 else cut(S,0,turn,0),'lamp',1);add(cut(S,-9,-turn,0) if s<0 else cut(S,turn,9,0),'amber',3 if s>0 else 4)
        S=T[lens&(z<0)];S=S[(S.mean(1)[:,0]*s>0)];p,q=back;p,q=(-q,-p) if axis==0 and s<0 else (p,q);add(cut(S,-9,p,axis),'red',2);add(cut(S,q,9,axis),'red',2);add(cut(S,p,q,axis),'lamp',5)
    return np.concatenate(outT),np.concatenate(outQ)
def liner(T,Q,x,y,z): # a dark wall behind the doors: their gaps are open in the pack, daylight fell through
    P=np.array([t for s in (1,-1) for t in quad([(s*x,y[0],z[0]),(s*x,y[1],z[0]),(s*x,y[1],z[1]),(s*x,y[0],z[1])][::s])]);return np.concatenate([T,P]),np.r_[Q,np.full(4,M('black'))]
def band(T,Q,want,y0,y1,k): # a stripe along the flanks: the panels it crosses are cut at its edges
    a=T[want];g=Q[want];o=[0,2,1];out,q=[T[~want]],[Q[~want]]
    for lo,hi,m in ((-9,y0,None),(y0,y1,k),(y1,9,None)):
        P,G=slab(a[:,:,o],g,lo,hi);out.append(P[:,:,o]);q.append(G if m is None else np.full(len(G),M(m)))
    return np.concatenate(out),np.concatenate(q)
def spell(T,Q,text,h,t,at,mat): # letters laid on the panels: at = (axis they look along, side, middle along the panel, height)
    ax,s,m,yc=at;solid=T[np.isin(Q%32,[M('paint'),M('chrome'),M('white'),M('red'),M('black'),M('gloss')])];solid=solid if ax==2 else solid[:,:,[2,1,0]];f=front_at(solid,s);out=[]
    for q in write(text,h,t):
        p=[(m+a*s*(1 if ax==2 else -1),yc+b) for a,b in q];z=[f(a,b) for a,b in p]
        if any(v!=v for v in z): z=[np.nanmax(np.array(z)*s)*s if any(v==v for v in z) else 0]*4
        w=[(a,b,c+.006*s) if ax==2 else (c+.006*s,b,a) for (a,b),c in zip(p,z)];out+=quad(w)
    A=np.array(out);n=np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]);bad=n[:,ax]*s<0;A[bad]=A[bad][:,::-1];return np.concatenate([T,A]),np.r_[Q,np.full(len(A),M(mat))]
def ambulance(dress=True):
    V,F,C,N,l=load('ambulance',True);lo,hi,cnt=boxes(V,F,l);G=paint_of(C,N,0);T=V[F];x,y,z=T.mean(1).T;m=(lo+hi)/2;n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);n/=np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None];lum=C.mean(1);glass=G==M('glass')
    big=np.isin(cnt,[1834,887]);opt=np.char.find(N,'optic')>=0
    G[(lo[:,1]<.02)&(hi[:,1]<.8)]=-1 # wheels: ours
    G[~glass&~opt&big&(lum>.16)]=M('paint') # box and cab are white, whatever was stuck on them
    G[~glass&~opt&big&(z>2.9)&(y<.66)]=M('chrome');G[(cnt==232)|(cnt==50)]=M('dark')
    G[big&~glass&~opt&(np.abs(n[:,0])>.6)&(y>.70)&(y<1.5)]=M('paint');G[cnt==138]=M('dark') # the dark ends of its stickers; the grille
    G[(cnt==84)&(z>0)|(cnt==80)]=M('white') # mirrors
    L=np.zeros(len(F),int);f=opt&(z>2.9);amber=(C[:,0]>.45)&(C[:,1]<.75*C[:,0]);G[f]=np.where(amber,M('amber'),M('lamp'))[f];L[f]=np.where(amber,np.where(x>0,3,4),1)[f]
    for s in (1,-1): # three round lamps on either side behind: brake, turn, reverse
        for k,(a,g_,q) in enumerate(((1.035,'red',2),(.905,'amber',3 if s>0 else 4),(.78,'lamp',5))): u=(cnt==84)&(z<-3)&(np.abs(m[:,0]-s*a)<.05)&opt;G[u]=M(g_);L[u]=q
    top=(y>1.8)&(opt|(cnt==20)&(lo[:,1]>2.1));G[top]=M('red');L[top]=np.where(x>0,8,8)[top];w=top&(np.abs(m[:,0])<.42)&(z>0);G[w]=M('white');L[w]=0
    s=big&~glass&~opt&(y<.66)&(T[...,2].min(1)<2.9)&(T[...,2].max(1)>2.9)&np.isin(G,[M('chrome'),M('paint')]);e=[slab(T[s],G[s],a,b)[0] for a,b in ((2.9,9),(-9,2.9))];add=[len(q) for q in e] # the bumper ends in one upright line, not in the teeth of the pack's triangles
    T=np.concatenate([T[~s],*e]);G=np.r_[G[~s],np.repeat([M('chrome'),M('paint')],add)];L=np.r_[L[~s],np.zeros(sum(add),int)];n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);n/=np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None]
    k=G>=0;S=np.array([1.02,1.07,1.0]);T=T[k]*S;Q=(G+32*L)[k];n=n[k];ax=[2.555,-1.445]
    if not dress: return (*wells(T,Q,ax,.47,1.09,0),None)
    flank=(Q==M('paint'))&(np.abs(n[:,0])>.6)&(np.abs(T.mean(1)[:,0])>.8);T,Q=band(T,Q,flank,1.03,1.22,'red');n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);back=(Q==M('paint'))&(np.abs(n[:,2])>.8*np.linalg.norm(n,axis=1))&(T.mean(1)[:,2]<-3);T,Q=band(T,Q,back,1.03,1.22,'red')
    for s in (1,-1): T,Q=spell(T,Q,'AMBULANCE',.17,.034,(0,s,-.95,1.40),'red')
    T,Q=wells(T,Q,ax,.45,1.17,0);return T,Q,dict(axles=ax,R=.39,track=1.90)
def cuboid(a,b,m,l=0): # a box between two corners, its faces outward
    x0,y0,z0,x1,y1,z1=*a,*b;P=[[(x1,y0,z0),(x1,y1,z0),(x1,y1,z1),(x1,y0,z1)],[(x0,y0,z1),(x0,y1,z1),(x0,y1,z0),(x0,y0,z0)],[(x0,y1,z0),(x0,y1,z1),(x1,y1,z1),(x1,y1,z0)],[(x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1)],[(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)],[(x1,y0,z0),(x0,y0,z0),(x0,y1,z0),(x1,y1,z0)]]
    return [(t,M(m)+32*l) for p in P for t in quad(p)]
def truck(): # the cab of the pack's van chassis before a cargo box of our own
    T,Q,_=ambulance(False);c=T.mean(1);k=c[:,2]>.86;T,Q=T[k]-[0,0,.355],Q[k];k=~((T.mean(1)[:,1]>2.12)|(T.mean(1)[:,1]>1.96)&(np.abs(T.mean(1)[:,0])>.40)&(T.mean(1)[:,2]<1.12));T,Q=T[k],Q[k];ax=[2.2,-2.3];A=[]
    X,Y0,Y1,Z0,Z1=1.215,1.00,3.26,-4.45,.42;add=lambda *a:A.extend(cuboid(*a))
    add((-X,Y0,Z0),(X,Y1,Z1),'boxWhite')
    e=.012
    for sx in (1,-1):
        for z in (Z0,Z1): x0,x1=sorted((sx*(X-.05),sx*(X+e)));z0,z1=(z-e,z+.055) if z==Z0 else (z-.055,z+e);add((x0,Y0-.02,z0),(x1,Y1+e,z1),'alloy') # corner posts
        x0,x1=sorted((sx*(X-.03),sx*(X+e)));add((x0,Y1-.09,Z0),(x1,Y1+e,Z1),'alloy');add((x0,Y0-.03,Z0),(x1,Y0+.10,Z1),'alloy') # rails above and below
        for i in range(1,8): z=Z0+(Z1-Z0)*i/8;q0,q1=sorted((sx*X,sx*(X+.003)));add((q0,Y0+.10,z-.006),(q1,Y1-.09,z+.006),'dark') # joints of the panels
        for z,m,l in ((Z0+.14,'red',6),((Z0+Z1)/2,'amber',6),(Z1-.14,'amber',6)): q0,q1=sorted((sx*X,sx*(X+.026)));add((q0,Y0+.02,z-.05),(q1,Y0+.07,z+.05),m,l);add((q0,Y1-.07,z-.04),(q1,Y1-.03,z+.04),m,l)
        x0,x1=sorted((sx*.36,sx*.44));add((x0,.62,Z0+.05),(x1,.86,.9),'under') # the frame
        x0,x1=sorted((sx*.80,sx*1.10));add((x0,.30,-3.02),(x1,.95,-3.00),'black') # flaps behind the wheels
        x0,x1=sorted((sx*.72,sx*1.05));add((x0,.50,-1.35),(x1,.92,-.55),'dark') # tank and tool box
        for a,b,m,l in ((1.10,1.00,'red',2),(.985,.885,'amber',3 if sx>0 else 4),(.87,.78,'lamp',5)): x0,x1=sorted((sx*a,sx*b));add((x0,.86,Z0-.03),(x1,.955,Z0+.01),m,l)
        x0,x1=sorted((sx*.66,sx*.72));add((x0,.46,Z0+.02),(x1,.86,Z0+.09),'black')
    add((-X,Y1-.11,Z0-e),(X,Y1+e,Z0+.05),'alloy');add((-X,Y1-.09,Z1-.05),(X,Y1+e,Z1+e),'alloy');add((-X,.84,Z0-.014),(X,Y0+.03,Z0+.06),'black');add((-1.05,.42,Z0-.02),(1.05,.52,Z0+.09),'black') # sill and the bar under it
    for i in range(1,9): y=Y0+.05+(Y1-Y0-.18)*i/9;add((-X+.06,y-.008,Z0-.004),(X-.06,y+.008,Z0+.01),'dark') # the slats of the roller door
    add((-.07,Y0+.12,Z0-.03),(.07,Y0+.17,Z0),'dark');add((-.95,.95,Z0+.06),(.95,Y0,Z1),'under')
    for x in (-.16,0,.16): add((x-.04,Y1-.075,Z0-.03),(x+.04,Y1-.035,Z0),'red',6);add((x-.04,Y1-.075,Z1),(x+.04,Y1-.035,Z1+.03),'amber',6)
    T=np.concatenate([T,np.array([a for a,_ in A])]);Q=np.r_[Q,np.array([m for _,m in A])];return T,Q,dict(axles=ax,R=.41,track=1.90)
def city():
    V,F,C,N,l=load('citybus',True);lo,hi,cnt=boxes(V,F,l);G=paint_of(C,N,0);t=np.arctan2(.030-.165,3.055+2.985);R=np.array([[np.cos(t),0,np.sin(t)],[0,1,0],[-np.sin(t),0,np.cos(t)]]);V=(V-[.098,0,0])@R;lo,hi,cnt=boxes(V,F,l) # it stands a little askew in the pack
    T=V[F];x,y,z=T.mean(1).T;m=(lo+hi)/2;n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);n/=np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None];lum=C.mean(1);opt=np.char.find(N,'optic')>=0;main=cnt==cnt.max()
    G[(lo[:,1]<.02)&(hi[:,1]<.9)|(cnt==24)|(cnt==22)]=-1
    G[main&(G!=M('glass'))&~opt&(lum>.24)]=M('paint');G[main&~opt&(lum<=.24)&(C.max(1)-C.min(1)<.12)&(G!=M('glass'))]=M('gloss');G[main&~opt&(C.max(1)-C.min(1)>=.12)&(G!=M('glass'))]=M('paint')
    L=np.zeros(len(F),int);amber=(C[:,0]>.4)&(C[:,1]<.75*C[:,0])&(C[:,1]>.12);red=(C[:,0]>.25)&(C[:,1]<=.12);f=opt&(z>4)&(y<1.4);G[f]=np.where(amber,M('amber'),M('lamp'))[f];L[f]=np.where(amber,np.where(x>0,3,4),1)[f];b=opt&(z<-4)&(y<1.6);G[b]=np.where(amber,M('amber'),np.where(red,M('red'),M('lamp')))[b];L[b]=np.where(amber,np.where(x>0,3,4),np.where(red,2,5))[b]
    u=opt&(y>2.2);G[u]=M('amber');L[u]=6
    k=G>=0;T,Q=T[k],(G+32*L)[k];S=np.array([1.11,1.19,1.17]);T=T*S;zm=(T[...,2].min()+T[...,2].max())/2;T[...,2]-=zm;ax=[3.055*S[2]-zm,-2.985*S[2]-zm]
    n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);T,Q=band(T,Q,(Q==M('paint'))&(np.abs(n[:,0])>.6*np.linalg.norm(n,axis=1)),1.14,1.40,'bed') # the operator's band; 'bed' takes its colour in the game (forged.js, livery)
    T,Q=spell(T,Q,'LOCAL',.17,.030,(2,1,0,2.70),'amber');Q[-len(write('LOCAL',.17,.030))*2:]+=32*6 # what the sign over the windscreen says
    Q=np.where((Q%32==M('amber'))&(Q//32!=6),M('lamp')+32*np.where(T.mean(1)[:,2]>0,1,5),Q);A=[] # the pack has a turn signal on one side only: one at every corner
    for s in (1,-1):
        for e,x0,x1,y0,y1 in ((1,1.0,1.13,1.055,1.155),(-1,1.0,1.11,1.12,1.25)):
            g=front_at(T,e);z=np.nanmax([g(s*a,b)*e for a in (x0,x1) for b in (y0,y1)])*e+.008*e;q=[(s*x0,y0,z),(s*x1,y0,z),(s*x1,y1,z),(s*x0,y1,z)];A+=[(p,M('amber')+32*(3 if s>0 else 4)) for p in quad(q if s*e>0 else q[::-1])]
    T=np.concatenate([T,np.array([p for p,_ in A])]);Q=np.r_[Q,[m for _,m in A]]
    T,Q=wells(T,Q,ax,.60,1.22,0);return T,Q,dict(axles=ax,R=.50,track=2.12)
def sedan():
    V,F,T,G,N,C,lo,hi,cnt,c=car('oldsedan',False,None,[(.0325,1.525),(-.0725,-1.26)]);x,y,z=c.T;m=(lo+hi)/2;aw=np.minimum(np.abs(m[:,2]-1.52),np.abs(m[:,2]+1.25))
    wheel=(hi[:,1]<.7)&(aw<.16)&(np.abs(m[:,0])>.45)&(cnt<400);sign=(lo[:,1]>1.40);G[wheel|sign]=-1;G[(cnt<14)&(np.abs(m[:,0])<.2)&(np.abs(m[:,2])>2.2)&(hi[:,0]-lo[:,0]<.12)]=-1 # no maker's badge
    G=lenses(G,N,C,z,T)
    n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);area=np.linalg.norm(n,axis=1)/2;flat=(cnt==cnt.max())&(np.abs(n[:,0])>1.6*area)&(area>.01)&(y>.5)&(y<.9)&(G!=M('glass'));G[flat]=M('paint')
    L=np.zeros(len(F),int);f=z>0;L[f&(G==M('lamp'))]=1;L[~f&(G==M('red'))]=2;L[G==M('amber')]=np.where(x>0,3,4)[G==M('amber')];L[~f&(G==M('lamp'))]=5;r=f&(G==M('red'));G[r]=M('amber');L[r]=np.where(x>0,3,4)[r]
    k=G>=0;S=np.array([.95,1.,.975]);T=T[k]*S;zm=(T[...,2].min()+T[...,2].max())/2;T[...,2]-=zm;ax=[1.52*S[2]-zm,-1.25*S[2]-zm];T,Q=wells(T,(G+32*L)[k],ax,.40,.88,0);T,Q=lamps(T,Q,.70,(.40,.47),0);T,Q=liner(T,Q,.785,(.3,.78),(-.80,1.06));return T,Q,dict(axles=ax,R=.34,track=1.55)
def suv():
    V,F,T,G,N,C,lo,hi,cnt,c=car('oldsuv',True,None,[(0,1.43),(0,-1.295)]);x,y,z=c.T;r,g,b=C.T;lum=C.mean(1)
    body=(cnt==cnt.max())&(G==M('black'))|(cnt==cnt.max())&(G==M('dark'))&(lum<.3);G[body]=M('paint');G[cnt==8]=M('gloss');G=lenses(G,N,C,z,T)
    L=np.zeros(len(F),int);f=z>0;L[f&(G==M('lamp'))]=1;L[~f&(G==M('red'))]=2;L[G==M('amber')]=np.where(x>0,3,4)[G==M('amber')];L[~f&(G==M('lamp'))]=5;q=f&(G==M('red'));G[q]=M('amber');L[q]=np.where(x>0,3,4)[q]
    k=G>=0;S=np.array([1.055,1.06,1.06]);T=T[k]*S;T[...,1]+=.225;zm=(T[...,2].min()+T[...,2].max())/2;T[...,2]-=zm;ax=[1.43*S[2]-zm,-1.295*S[2]-zm];T,Q=wells(T,(G+32*L)[k],ax,.47,.86,0,1.02);T,Q=lamps(T,Q,.765,(.90,.965),1);T,Q=flares(T,Q,ax,.38,.40,.425,.485);return T,Q,dict(axles=ax,R=.38,track=1.62)
if __name__=='__main__':
    n=sys.argv[1];T,Q,info=dict(schoolbus=bus,oldsedan=sedan,oldsuv=suv,ambulance=ambulance,citybus=city,boxtruck=truck,garbage=garbage)[n]();zc=sum(info['axles'])/2;T[...,2]-=zc;info['axles']=[a-zc for a in info['axles']] # the ground's middle between the axles
    if 'arm' in info: info['arm'][1]-=zc
    V=T.reshape(-1,3);_,i,j=np.unique(np.round(V/1e-4).astype(int),axis=0,return_index=True,return_inverse=True);F=j.ravel().reshape(-1,3);V=V[i];k=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2]);F,Q,T=F[k],Q[k],T[k]
    V2,N,KK,F2=msh.creased(V,F,Q,55 if n=='oldsuv' else 34);msh.save(f'out/{n}f.msh',V2,N,KK%32,KK//32,F2);info=dict(info,length=float(np.ptp(V[:,2])),lo=V.min(0).round(3).tolist(),hi=V.max(0).round(3).tolist(),triangles=len(F2));print(json.dumps(info,default=float));json.dump(info,open(f'out/{n}f.json','w'),default=float)
    solid=T[np.isin(Q%32,[M(q) for q in ('paint','chrome','black','dark','boxWhite')])];py=dict(schoolbus=(.66,.68),oldsedan=(.45,.70),oldsuv=(.62,.95),ambulance=(.52,.62),citybus=(.60,.95),boxtruck=(.52,.90),garbage=(.57,.73))[n];z=[]
    for e,y in zip((1,-1),py): f=front_at(solid,e);z.append(max((f(x,y+d) for x in (0.,.08,-.08,.15,-.15) for d in (-.07,0,.07)),key=lambda v:-9 if v!=v else v*e))
    json.dump(dict(forged=dict(whole=1,**({'livery':[.03,.12,.32,0,.36,.2]} if n=='citybus' else {}),plates=[round(z[0]+.012,3),round(z[1]-.012,3)],**({'arm':[round(v,3) for v in info['arm']]} if 'arm' in info else {}))),open(f'out/{n}.json','w'));print('plates',z)
    import subprocess;subprocess.run([sys.executable,'wheels.py','out/w.msh',f'out/{n}w.msh',str(info['axles'][0]),str(info['axles'][1]),str(info['R']),str(info['track']/2+.12)],check=True)
