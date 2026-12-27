# lifted.py schoolbus|oldsedan|oldsuv : a vehicle of the two CC BY packs (see SOURCES.md) made ours: straightened, brought to real size, its colours read
# into our materials, its lettering and wheels left out, lamps told apart -> data/forge/<name>f.msh (whole, not half) + sizes printed.
import sys,json,numpy as np,msh
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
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
 B=[(0,0,0,1.6),(0,1.6,.86,1.6),(.86,1.6,.86,.8),(0,.8,1,.8),(1,.8,1,0),(1,0,0,0)],U=[(0,1.6,0,0),(0,0,1,0),(1,0,1,1.6)],T=[(0,1.6,1,1.6),(.5,1.6,.5,0)],P=[(0,0,0,1.6),(0,1.6,1,1.6),(1,1.6,1,.75),(1,.75,0,.75)])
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
    n=sys.argv[1];T,Q,info=dict(schoolbus=bus,oldsedan=sedan,oldsuv=suv)[n]();zc=sum(info['axles'])/2;T[...,2]-=zc;info['axles']=[a-zc for a in info['axles']] # the ground's middle between the axles
    if 'arm' in info: info['arm'][1]-=zc
    V=T.reshape(-1,3);_,i,j=np.unique(np.round(V/1e-4).astype(int),axis=0,return_index=True,return_inverse=True);F=j.ravel().reshape(-1,3);V=V[i];k=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2]);F,Q,T=F[k],Q[k],T[k]
    V2,N,KK,F2=msh.creased(V,F,Q,55 if n=='oldsuv' else 34);msh.save(f'out/{n}f.msh',V2,N,KK%32,KK//32,F2);info=dict(info,length=float(np.ptp(V[:,2])),lo=V.min(0).round(3).tolist(),hi=V.max(0).round(3).tolist(),triangles=len(F2));print(json.dumps(info,default=float));json.dump(info,open(f'out/{n}f.json','w'),default=float)
    solid=T[np.isin(Q%32,[M(q) for q in ('paint','chrome','black','dark')])];py=dict(schoolbus=(.66,.68),oldsedan=(.45,.70),oldsuv=(.62,.95))[n];z=[]
    for e,y in zip((1,-1),py): f=front_at(solid,e);z.append(max((f(x,y+d) for x in (0.,.08,-.08,.15,-.15) for d in (-.07,0,.07)),key=lambda v:-9 if v!=v else v*e))
    json.dump(dict(forged=dict(whole=1,plates=[round(z[0]+.012,3),round(z[1]-.012,3)],**({'arm':[round(v,3) for v in info['arm']]} if 'arm' in info else {}))),open(f'out/{n}.json','w'));print('plates',z)
    import subprocess;subprocess.run([sys.executable,'wheels.py','out/w.msh',f'out/{n}w.msh',str(info['axles'][0]),str(info['axles'][1]),str(info['R']),str(info['track']/2+.12)],check=True)
