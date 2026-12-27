# spec.py class ... : the numbers the game's own far bodies, physics and painted skin need (src/game/vehicles/specs.js), read off the forged shape,
# so that the tiers that are not forged have the same outline. Writes data/forge/<class>.json.
import sys,json,numpy as np,classes,car
from field import curve
def dp(p,e):
    p=np.array(p);keep=np.zeros(len(p),bool);keep[[0,-1]]=True;st=[(0,len(p)-1)]
    while st:
        a,b=st.pop()
        if b-a<2: continue
        d=p[b]-p[a];l=np.hypot(*d);q=p[a+1:b]-p[a];h=np.abs(q[:,0]*d[1]-q[:,1]*d[0])/l;i=int(h.argmax())
        if h[i]>e: i+=a+1;keep[i]=True;st+=[(a,i),(i,b)]
    return p[keep]
r3=lambda v:round(float(v),3)
PLATES=dict(pickup=(.014,0),pickupn=(.014,0),van=(0,.010),sedann=(0,.003)) # how far a plate stands off where the bumper bulges before the drawn line
def spec(name):
    b=car.make(classes.CLASSES[name]);p=b.p;f=b.shell;Y=np.arange(.2,p.top+.05,.002)
    ny=np.linspace(p.nose[0][0],p.nose[-1][0],200);front=float(curve(*p.nose)(ny).max());ty=np.linspace(p.tail[0][0],p.tail[-1][0],200);rear=float(curve(*p.tail)(ty).min())
    Z=np.arange(rear+.002,front-.001,.01);top=[]
    for z in Z:
        d=f(np.zeros(len(Y)),Y,np.full(len(Y),z));k=np.flatnonzero(d<0);top.append(Y[k[-1]] if len(k) else np.nan)
    T=np.c_[Z,top];T=T[~np.isnan(T[:,1])];e=.004;W=T
    # the form sets nose and tail back by height itself (prow, stern): the outline is given as it is before that
    nz=curve(*p.nose);tz=curve(*p.tail);ys=[.24,.42,.66,.76,1.2];yp=[.22,.36,.55,.72,.92];st=[max(0,float(tz(y))-rear) for y in ys];pr=[max(0,front-float(nz(y))) for y in yp]
    ease=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1));G=np.arange(rear,front+.001,.002)
    def undo(z,y): m=G+np.interp(y,ys,st)*(1-ease((G-rear)/.5))-np.interp(y,yp,pr)*(1-ease((front-G)/.55));return float(G[np.abs(m-z).argmin()])
    y0=float(curve(*p.shoulder)(rear))-.02;y1=float(curve(*p.hood)(front))-.05;U=np.array([(undo(z,y),y) for z,y in T if (y>y0 or z>0) and (y>y1 or z<0)]);U=U[np.argsort(U[:,0],kind='stable')];T=np.r_[[(rear,y0)],U[(U[:,0]>rear+.004)&(U[:,0]<front-.004)],[(front,y1)]];T[:,1]=np.where(T[:,0]<rear+.3,np.maximum.accumulate(T[:,1]),T[:,1])
    while len(q:=dp(T,e))>17: e*=1.15
    H=T[:,1].max();q=[[r3(z),r3(y)] for z,y in q];i=max(range(len(q)),key=lambda k:q[k][1]);q[i][1]=r3(H);q[0][0]=r3(rear);q[-1][0]=r3(front);at=lambda z:float(np.interp(z,T[:,0],T[:,1]))
    wz,wy,ws,wb=p.wind;steep=lambda a,b:[z for z in T[:,0] if a<z<b]
    at=lambda z:float(np.interp(z,W[:,0],W[:,1]));sf=next(z for z in np.arange(wz+.06,wz-.3,-.005) if at(z)>wy+.04);sh=next(z for z in np.arange(sf,-1,-.005) if abs(at(z-.03)-at(z+.03))/.06<.30)
    bz,by,bs,bb=p.back;ztop=next(z for z in np.arange(rear+.05,0,.005) if at(z)>=curve(*p.roof)(z)-.05) if not p.bed else bz+(p.belt_ if False else 0)
    belt=curve(*p.belt);sd=curve(*p.shoulder);gh=curve(*p.ghalf);mz=-.5;hb=belt(mz);dh=H-.06-hb;out=dict(length=r3(front-rear),width=r3(2*(p.hw+p.flare*.5)),height=r3(H),front=r3(front),rear=r3(rear),axles=list(p.axles),radius=p.R,track=r3(2*(p.hw+p.flare*.8-.006-(.922-.805)*p.R/.363)),clear=p.sill)
    half=out['width']/2;z2=[rear+.3,rear+1.15,0,sf,front-.42]
    out.update(top=q,belt=[[r3(rear),q[0][1]],*[[r3(z),r3(min(belt(z),at(z)-.06) if z<sf-.01 else at(z)-.055)] for z in z2],[r3(front),q[-1][1]]],screen=[r3(sf),r3(sh)])
    out['back']=[r3(ztop),r3(bz+.01)] if p.backglass else None
    out['tumble']=r3((gh(mz)-p.tumble*dh-p.tcurve*dh*dh)/half);out['bow']=r3(p.bow[0]+p.bow[1]*.5);out['crown']=.03
    if p.dlo:
        d=np.array(p.dlo);a,b_=d[:,0].min(),d[:,0].max();c=[(z0-w/2,z0+w/2) for z0,w,k in sorted(p.posts)];e_=[a+.05,*[v for u in c for v in u],b_-.03];out['panes']=[[r3(e_[k]),r3(e_[k+1])] for k in range(0,len(e_),2)]
    g=lambda fn,ys,s:[[r3(y),r3(max(0,s(fn(y))))] for y in ys];out['prow']=g(nz,[.22,.36,.55,.72,.92],lambda v:front-v);out['stern']=g(tz,[.24,.42,.66,.76,1.2],lambda v:v-rear)
    def lamps(poly,uz):
        P=np.array(poly);x0=P[:,0].min();xc=float(p.hw+curve(*p.plan)(front-.25 if uz>0 else rear+.25));m=P[:,0].max();n=P[P[:,0]<x0+.2];c=P[(P[:,0]>xc-.3)&(P[:,0]<xc+.25)];c=c if len(c)>1 else P;s=P[P[:,0]>m-.35]
        return dict(x=r3(x0/half),y=[r3(n[:,1].min()),r3(n[:,1].max())],Y=[r3(c[:,1].min()),r3(c[:,1].max())],z=r3(min(.45,max(.12,(m-xc)*.75))),S=[r3(s[:,1].min()),r3(s[:,1].max())])
    out['lamp']=lamps(p.lamp,1);out['tails']=lamps(p.tlamp,-1);L=np.array(p.lamp)[:,1];Q=np.array(p.tlamp)[:,1];out['light']=[r3(L.min()),r3(L.max())];out['tail']=[r3(Q.min()),r3(Q.max())]
    def mth(m): P=np.array(m[0]);y0,y1=P[:,1].min(),P[:,1].max();return [r3(P[P[:,1]<y0+.06][:,0].max()/half),r3(P[P[:,1]>y1-.06][:,0].max()/half),r3(y0),r3(y1)]
    out['mouth']=mth(p.mouths[0])
    if len(p.mouths)>1: out['intake']=mth(p.mouths[1])
    pq=np.array(p.plateq or [(0,.7)]);py=p.platerear[0] if hasattr(p,'platerear') else (pq[:,1].min()+pq[:,1].max())/2;pf=p.platefront if hasattr(p,'platefront') else (.5 if out['mouth'][2]>.5 else .45)
    out['place']=[r3(pf),r3(py)];out['glass']=[*out['screen'],*(out['back'] or [r3(rear+.1)]*2)]
    # not for the skin, but for what stands on the forged body: plates, high brake lamp, wipers
    zn=max(float(nz(y)) for y in (pf-.07,pf,pf+.07));zt=p.platerear[1] if hasattr(p,'platerear') else float(tz(py))+.024
    out['forged']=dict(**({'at':p.plateat} if hasattr(p,'plateat') else {}),plates=[r3(zn+PLATES.get(name,(0,0))[0]),r3(zt-PLATES.get(name,(0,0))[1])],stop=[r3(at((p.spoil[1] if p.spoil else ztop)+.05)-.055),r3((p.spoil[1]+.012) if p.spoil else ztop-.03)],wind=[wz,wy,ws,p.wcurve,wb])
    json.dump(out,open(f'out/{name}.json','w'));return out
if __name__=='__main__':
    for n in sys.argv[1:]: print(n,json.dumps(spec(n)))
