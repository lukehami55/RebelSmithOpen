# car.py <class> [h] : a body from taut surfaces, from the numbers in classes.py. z forward, y up, x = distance from the middle.
import sys,time,types,numpy as np,msh
from field import *;from panel import *
M=lambda k:msh.MATS.index(k)
def ribs(v,a,b,w,r,s0,s1):  # a raised or sunk band between a and b, edges w wide
    return step((v-a)/w)*step((b-v)/w)
def make(p,mid=False):  # mid: without the lines too thin to be seen from 36 m
    P_=p;p=types.SimpleNamespace(**p);p.bed=(p.bed[0]+.07,*p.bed[1:]) if mid and p.bed else p.bed;C={};hw=p.hw;AX=p.axles;R=p.R;RA=p.RA;cv=lambda k:curve(*getattr(p,k))
    plan,shoulder,belt,nose,hood,tail,roofl,ghalf=[cv(k) for k in ('plan','shoulder','belt','nose','hood','tail','roof','ghalf')];low=cv('low') if p.low else None;deckb=curve(*p.trunk) if p.trunk else None
    arch=lambda y,z:np.minimum(np.hypot(y-R,z-AX[0]),np.hypot(y-R,z-AX[1]))
    def width(y,z):
        ys=shoulder(z);w=hw+plan(z);upper=-np.tan(np.radians(p.lean))*(y-ys)-.35*np.maximum(y-ys-.06,0)**2;main=p.side*(y-ys)-p.tuck*np.maximum(ys-.18-y,0)**2;s=smin(upper,main,p.crease)
        s=s-p.hollow*np.exp(-((ys-.075-y)/.045)**2)*step((z-p.tailz-.4)/.5)*step((p.nosez-.45-z)/.5)
        if low is not None:
            d=step((z-AX[1]-.37)/.25)*step((AX[0]-.37-z)/.25);s=s-.020*step((low(z)-y)/.045)*d+.016*step((low(z)-.075-y)/.06)*d
        a=arch(y,z);s=s+p.flare*step((RA+p.lip-a)/p.lipw)*step((y-.2)/.2)
        return w+s+p.haunch*np.exp(-((z-AX[1]+.1)/.55)**2)*np.exp(-((y-ys+.02)/.13)**2)
    side=level(lambda x,y,z:x-width(y,z))
    fin=curve(*p.fin) if p.fin else None
    def frontz(x,y):
        u=x/hw;z=nose(y)-p.bow[0]*u**2-p.bow[1]*u**4
        if fin is not None: z=z-p.find*step((x-fin(y))/.03)*step((p.finy[1]-y)/.05)*step((y-p.finy[0])/.05)
        return z
    front=level(lambda x,y,z:z-frontz(x,y))
    ridge=curve(*p.ridge)
    def decky(x,z):
        y=hood(z)-p.hcrown*(x/hw)**2-p.dome*step((x-ridge(z)+.05)/.10);back=(deckb(z)-p.tcrown*(x/hw)**2) if deckb is not None else belt(z)-.012;t=step((p.wind[0]-z)/.10);return y*(1-t)+back*t
    deck=level(lambda x,y,z:y-decky(x,z))
    rear=level(lambda x,y,z:(tail(y)+p.tbow[0]*(x/hw)**2+p.tbow[1]*(x/hw)**6)-z)
    floor=lambda x,y,z:(p.sill+p.lift[0]*step((z-AX[0]-.25)/.6)+p.lift[1]*step((AX[1]-.25-z)/.6))-y
    ry=lambda x,z:roofl(z)-p.crown*(x/.6)**2-.03*(x/p.roofhw)**6
    roof=level(lambda x,y,z:y-ry(x,z))
    green=level(lambda x,y,z:x-(ghalf(z)-p.tumble*(y-belt(z))-p.tcurve*np.maximum(y-belt(z),0)**2))
    wz,wy,ws_,wb=p.wind;wind=level(lambda x,y,z:z-(wz-(y-wy)*ws_+.10*(y-wy)*(1.62-y)*p.wcurve-wb*(x/.72)**2))
    bz,by,bs,bb=p.back;back=level(lambda x,y,z:(bz+(y-by)*bs+bb*(x/.7)**2)-z)
    f=dict(side=side,front=front,deck=deck,rear=rear,floor=floor,roof=roof,green=green,wind=wind,back=back);r=p.r
    def shell(x,y,z):
        tub=both(side(x,y,z),deck(x,y,z),r['deck']);tub=both(tub,front(x,y,z),r['nose']);tub=both(tub,rear(x,y,z),r['tail']);tub=both(tub,floor(x,y,z),.03)
        if p.bed: z0,z1,by_,bx=p.bed;tub=less(tub,np.maximum.reduce([z0-z,z-z1,by_-y,x-bx]),.012)
        house=both(green(x,y,z),roof(x,y,z),r['roof']);house=both(house,wind(x,y,z),r['wind']);house=both(house,back(x,y,z),r['back']);house=np.maximum(np.maximum(house,p.root-y),rear(x,y,z)+p.shelf);b=either(tub,house,p.fillet)
        if p.spoil:
            a,e,th=p.spoil;rf=roof(x,y,z);b=either(b,np.maximum.reduce([rf-.004,-rf-th,e+.10*(x/.7)**2+.5*np.maximum(green(x,y,z)+.09,0)-z,z-a,green(x,y,z)+.014]),.013)
        for a in AX: b=less(b,np.maximum(np.hypot(y-R,z-a)-RA,p.well-x),.013)
        return b
    comps=lambda P:{k:g(*P.T) for k,g in f.items()}
    near=lambda c,t:(lambda P,C:-C[c]-t);U=lambda P:P[:,0]+np.maximum(p.uz[0]-P[:,2],0)*.9;US=lambda P:P[:,0]+np.maximum(P[:,2]-p.uz[1],0)*.9
    def on(q,view,*lim):
        g=inside(q)
        def h(P,C):
            x,y,z=P.T;u=dict(side=lambda:(z,y),front=lambda:(x,y),rear=lambda:(x,y),top=lambda:(x,z),nose=lambda:(U(P),y),stern=lambda:(US(P),y))[view]();s=g(*u)
            for l in lim: s=np.maximum(s,l(P,C))
            return s
        return h
    ahead=lambda P,C:p.nosez-1.05-P[:,2];astern=lambda P,C:P[:,2]-p.tailz-.85
    L=[];add=lambda *a,**k:L.append(Layer(*a,**k));seam=lambda g,w=.0055:mid or add(lambda P,C:np.abs(g(P,C))-w/2,'under',-.012,mid=g)
    sidey=lambda P,C:np.maximum(.5*hw-P[:,0],np.minimum(-C['side'],-C['green'])-.05)
    cl=p.clad
    if cl:
        yb,fy,ry_=cl[0],cl[1],cl[2]
        add(lambda P,C:np.minimum(P[:,1]-(yb+(fy-yb)*step((P[:,2]-AX[0]-.42)/.12)+(ry_-yb)*step((AX[1]-.42-P[:,2])/.12)),arch(P[:,1],P[:,2])-RA-cl[3]),cl[4] if len(cl)>4 else 'black',.006)
    for q,r_ in p.doors: seam(on(outline(q,r_),'side',sidey))
    if p.hoodq: seam(on(outline(p.hoodq,.04),'top',lambda P,C:-C['deck']-.09,lambda P,C:p.hoody-P[:,1]))
    if p.gate: seam(on(outline(p.gate,.04),'rear',lambda P,C:P[:,2]-p.tailz-(p.gatez if hasattr(p,'gatez') else .75)))
    if p.trunkq: seam(on(outline(p.trunkq,.05),'top',lambda P,C:-C['deck']-.06,lambda P,C:P[:,2]-p.trunkz))
    if p.flap: seam(on(outline(p.flap,.02),'side',near('side',.02)),.0035)
    for y0,x0,e in ([] if mid else p.cuts): # bumper joints
        g=lambda P,C,y0=y0:P[:,1]-y0;add(lambda P,C,y0=y0,x0=x0,e=e:np.maximum(np.abs(P[:,1]-y0)-.0028,np.maximum((P[:,2]-p.tailz-.35)*(1 if e<0 else -1)-(0 if e<0 else -(p.nosez-p.tailz-.75)),x0-P[:,0])),'under',-.012,mid=g)
    if p.gapz and not mid: # between cab and bed
        g=lambda P,C:P[:,2]-p.gapz;add(lambda P,C:np.maximum(np.abs(P[:,2]-p.gapz)-.011,np.maximum(.55-P[:,0],-C['side']-.06)),'under',-.03,mid=g)
    if p.marker: add(on(outline(p.marker,.008),'side',near('side',.03)),'amber',.002,6)
    if p.wind: add(lambda P,C:np.maximum.reduce([np.abs(P[:,2]-(wz-.025-wb*(P[:,0]/.72)**2))-.05,P[:,0]-hw*.77,wy-.10-P[:,1]]),'black',-.012)
    pane=lambda c,m,lo,rm:(lambda P,C:np.maximum.reduce([-C[c]-.02,C['green']+m,C['roof']+rm,lo-P[:,1]]))
    add(pane('wind',.036,wy+.018,.036),'glass',-.003)
    if p.backglass: bp=pane('back',*p.backglass);add(lambda P,C:np.maximum(bp(P,C),P[:,2]-(p.backz)),'glass',-.003)
    if p.spoil: a=p.spoil[0];add(lambda P,C:np.maximum.reduce([P[:,2]-a-.10+.10-.10*(P[:,0]/.7)**2+.09,-C['roof']-.06,1.1-P[:,1]]),p.spoilm,0)
    if p.dlo:
        g=on(outline(p.dlo,p.dlor),'side',near('green',.03),lambda P,C:.4-P[:,0]);fr=lambda P,C:g(P,C)-.016
        if p.trim: add(fr,p.trim,.003);add(lambda P,C:g(P,C)-.004,'gloss',0)
        else: add(fr,'gloss',.002)
        add(g,'glass',-.006)
        for z0,w,k in p.posts: add(lambda P,C,z0=z0,w=w,k=k:np.maximum(np.abs(P[:,2]-(z0+(P[:,1]-1.1)*k))-w/2,fr(P,C)+.006),'gloss',-.002)
    # ---- the face ----
    z1=(0,0,1);bars={}
    def mouth(q,r_,view,deep,mat,kind,pitch,bar,y0,rim=None):
        if mid and kind=='bigbars': kind,bar='slats',.03 # from 36 m on a sheet of slats: open bars would not live through the thinning
        g=on(outline(q,r_),view,ahead)
        if rim: add(lambda P,C:g(P,C)-.014,rim,.004)
        add(g,{'mesh':'mesh','slats':'slats'}.get(kind,'under'),-deep if kind not in('mesh','slats') else -bar,dir=z1)
        if kind=='bars': m=lambda P,C:((P[:,1]-y0)/pitch)%1-.5;add(lambda P,C:np.maximum(g(P,C)+.006,np.abs(m(P,C))*pitch-bar/2),mat,-.014,dir=z1,mid=m)
        if kind=='bigbars': # a few bold bars
            for yb in bar: add(lambda P,C,yb=yb:np.maximum(g(P,C)+.0,np.abs(P[:,1]-yb)-pitch/2),mat,-.004,dir=z1,mid=lambda P,C,yb=yb:P[:,1]-yb)
        return g
    for m in p.mouths: mouth(*m)
    for q,r_,view,mat,off in p.pockets:
        if mid and view=='side': continue
        add(on(outline(q,r_),view,dict(rear=astern,stern=astern,side=sidey).get(view,ahead)),mat,off)
    lp=on(outline(p.lamp,p.lampr),'nose',ahead);add(lambda P,C:lp(P,C)-.004,'under',-.006) if not mid else 0;add(lp,p.lampm,-.003)
    if p.eyes and not mid:
        cs,ey,ew,eh,ek=p.eyes;add(lambda P,C:np.maximum(np.minimum.reduce([(np.maximum(np.abs(U(P)-c)-ew,np.abs(P[:,1]-ey-(c-cs[0])*ek)-eh) if not p.eyer else np.hypot(U(P)-c,P[:,1]-ey-(c-cs[0])*ek)-ew) for c in cs]),ahead(P,C)),'lamp',-.016,1)
    for pts,w in p.drl: d=curve(*pts,k=min(3,len(pts)-1));m=lambda P,C,d=d:P[:,1]-d(U(P));add(lambda P,C,m=m,w=w,a=pts[0][0],b=pts[-1][0]:np.maximum.reduce([np.abs(m(P,C))-w/2,a-U(P),U(P)-b,ahead(P,C)]),'lamp',.001,14,mid=m)
    if p.blink: add(on(outline(p.blink,.006),'nose',ahead),'amber',-.001,3)
    # ---- the tail ----
    tl=on(outline(p.tlamp,p.tlampr),'stern',astern);add(lambda P,C:tl(P,C)-.004,'under',-.006) if not mid else 0;add(tl,'red',.004,2);mid or add(lambda P,C:tl(P,C)+.012,'gloss',-.004)
    in_=lambda k:(lambda P,C:tl(P,C)+k)
    mid or add(in_(.019),'red',-.001,15)
    if p.tguide and not mid: d=curve(*p.tguide,k=min(3,len(p.tguide)-1));m=lambda P,C:P[:,1]-d(US(P));add(lambda P,C:np.maximum(np.abs(m(P,C))-.006,tl(P,C)+.006),'gloss',-.003,mid=m)
    if p.trev: q=on(outline(p.trev,.006),'stern',astern);add(lambda P,C:np.maximum(q(P,C),tl(P,C)+.019),'lamp',0,5)
    if p.tturn: q2=on(outline(p.tturn,.006),'stern',astern);add(lambda P,C:np.maximum(q2(P,C),tl(P,C)+.019),'amber',0,3)
    if p.plateq: add(on(outline(p.plateq,.02),'rear',lambda P,C:P[:,2]-p.tailz-.3),p.platem,-.024,dir=(0,0,-1))
    if p.refl: add(on(outline(p.refl,.006),'rear',lambda P,C:P[:,2]-p.tailz-.3),'red',.003)
    add(lambda P,C:np.maximum(arch(P[:,1],P[:,2])-RA-.004,P[:,0]-width(P[:,1],P[:,2])+.02),'under',0);add(lambda P,C:np.maximum(P[:,1]-p.sill-.02,-C['floor']-.004),'under',0)
    if p.bed: z0,z1_,by_,bx=p.bed;add(lambda P,C:np.maximum.reduce([z0-.004-P[:,2],P[:,2]-z1_-.004,P[:,0]-bx-.004,by_-.004-P[:,1],P[:,1]-hood(0)*0-p.bedtop+.012]),'bed',0)
    if mid:
        for l in L: l.off=0  # one closed sheet: colours only, nothing set in or out
    def extras():
        out=[]
        def put(f,lo,hi,h,mat):
            V,N,F=mesh(f,lo,hi,h,False);K=mat(V,N) if callable(mat) else np.full(len(V),M(mat));out.append((V,N,K,np.zeros(len(V),int),F))
        mx,my,mz,mw,mh,md=p.mirror;m=rbox((mx,my,mz),(mw,mh,md),min(mh,md)*.62);x0=float(ghalf(np.array(mz)))-p.tumble*.05
        def mir(x,y,z): q=z+.28*(x-mx);d=np.maximum(m(x,y,q),mz-md*.62-q);arm=rbox((x0+(mx-x0)*.35,my-mh*.86,mz),((mx-x0)*.55,.014,.028),.012)(x,y-.25*(x-x0),z);return either(d,arm,.014)
        put(mir,(x0-.08,my-mh-.09,mz-md-.08),(mx+mw+.02,my+mh+.02,mz+md+.08),.008,lambda V,N:np.where((N[:,2]<-.88)&(V[:,0]>mx-mw+.012)&(V[:,1]>my-mh),M('chrome'),np.where((V[:,1]<my-mh*.35)|(V[:,0]<mx-mw*.9),M('gloss'),M(p.mirm))))
        for z,dy in ([] if mid else p.handles):
            y=float(belt(z))-dy;w=float(width(np.array([y]),np.array([z]))[0]);put(lambda X,Y,Z:np.maximum(rbox((w+.017,y,z),(.013,.0145,.098),.011)(X,Y,Z),-(np.maximum(np.maximum(np.abs(Z-z)-.072,X-w-.012),np.abs(Y-y)-.03))),(w-.01,y-.03,z-.12),(w+.045,y+.03,z+.12),.007,p.handm)
        if p.rails:
            a,b,xr0,lift=p.rails;zc=(a+b)/2;hl=(b-a)/2
            def rail(x,y,z): xr=xr0-.03*((z-zc)/hl)**2;h=y-ry(xr,z);return np.minimum(np.maximum(np.hypot(x-xr,h-lift)-.012,np.abs(z-zc)-hl),np.minimum.reduce([rbox((0,lift*.4,q),(.012,lift*.8,.055),.01)(x-xr,h,z) for q in (b-.05,zc,a+.05)]))
            put(rail,(xr0-.06,float(ry(xr0,a))-.05,a-.05),(xr0+.05,float(max(ry(xr0,zc),ry(xr0,b)))+.09,b+.05),.011,'gloss')
        for q in (P_.get('boxes') or []): c,h_,r_,m_=q;put(rbox(c,h_,r_),[c[k]-h_[k]-.02 for k in range(3)],[c[k]+h_[k]+.02 for k in range(3)],max(.006,min(h_)/2.5),m_)
        return out
    return types.SimpleNamespace(shell=shell,comps=comps,layers=L,extras=extras,p=p,s=f)
def bake(name,h=.016,mid=False):
    import classes;t=time.time();b=make(classes.CLASSES[name],mid);p=b.p;tag='m' if mid else 'h'
    V,N,F=mesh(b.shell,(0,p.sill-.08,p.tailz-.12),(p.hw+.12,p.top+.08,p.nosez+.1),h);print(name,'mesh',len(F),round(time.time()-t),'s',flush=True)
    def fit(V,N):
        g=grad(b.shell,V);d=b.shell(*V.T);l=np.maximum((g*g).sum(1),.3);V=V-np.clip(d/l,-.004,.004)[:,None]*g;mid=np.abs(V[:,0])<1e-6;n=g/np.maximum(np.linalg.norm(g,axis=1),1e-9)[:,None];n[mid,0]=0;V[mid,0]=0;return V,n
    V,N,K,L,F,_=cut(V,N,F,b.layers,b.comps,fit)
    # a pane is one clean curve: it mirrors by its own surface, not by the soft corners near its edge
    s=b.s;gl=np.flatnonzero(K==M('glass'));n=N[gl];w=np.where(np.abs(n[:,0])>.55,0,np.where(n[:,2]>0,1,2))
    for k,fn in enumerate((s['green'],s['wind'],s['back'] if p.backglass else s['rear'])):
        q=gl[w==k]
        if len(q): g=grad(fn,V[q]);N[q]=g/np.maximum(np.linalg.norm(g,axis=1),1e-9)[:,None]
    for a in b.extras(): F=np.r_[F,a[4]+len(V)];V=np.r_[V,a[0]];N=np.r_[N,a[1]];K=np.r_[K,a[2]];L=np.r_[L,a[3]]
    m=tidy(V,N,K,L,F);msh.save(f'out/{name}{tag}.msh',*m);print(name,'half',len(m[4]));print(round(time.time()-t),'s',m[0].min(0).round(3),m[0].max(0).round(3),flush=True)
if __name__=='__main__': bake(sys.argv[1],float(sys.argv[2]) if len(sys.argv)>2 else .016,'mid' in sys.argv)
