"""How much ink of a building each old sheet has inside each hall's outline: python ink.py halls.json ink.txt [three|all] [seconds] [part/of]. Goes on where it stopped."""
import sys,os,json,collections,math,threading,time,warnings;warnings.filterwarnings('ignore');sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from concurrent.futures import ThreadPoolExecutor
from topo import *
from PIL import ImageDraw
from PIL.ImageFilter import MaxFilter
src,out,sel=sys.argv[1],sys.argv[2],sys.argv[3] if len(sys.argv)>3 else 'three'
BUDGET=float(sys.argv[4]) if len(sys.argv)>4 else 1e9
B='https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/'
cells=json.load(open('sheets.json'));H=json.load(open(src));K=lambda o:f"{int((o['x']+180)*8)},{int(o['y']*8)}"
G=collections.defaultdict(list)
for o in H: G[K(o)].append(o)
base=lambda r:r[7] or r[6]
last=lambda r:max(r[9] or 0,base(r))
def pick(L,hs):
    """Few sheets that say most: one soon after the war, one of about 1970, the latest before 2001; at large scale where there is one."""
    seen={};
    x=sum(h['x'] for h in hs)/len(hs);y=sum(h['y'] for h in hs)/len(hs);L=[r for r in L if r[2]-1e-3<=x<=r[4]+1e-3 and r[3]-1e-3<=y<=r[5]+1e-3]
    for r in L:
        if r[1]<=31680: seen.setdefault((base(r),r[9]),r)
    S=list(seen.values())
    if sel=='all': return S[:7]
    o=[]
    e=[r for r in S if 1943<=base(r)<=1958];m=[r for r in S if 1959<=base(r)<=1978];l=[r for r in S if 1976<=last(r)<=2002]
    if e: o.append(min(e,key=lambda r:abs(base(r)-1948)))
    if l: o.append(max(l,key=lambda r:(min(last(r),1990),-abs(last(r)-1988))))
    if m: o.append(min(m,key=lambda r:abs(base(r)-1968)))
    if not o and S: o=S[:2]
    return list({r[0]:r for r in o}.values())
done={}
try:
    for l in open(out,encoding='utf8'): done[l.split('|',1)[0]]=1
except OSError: pass
lock=threading.Lock();fo=open(out,'a',encoding='utf8');t0=time.time();stat=collections.Counter()
def work(job):
    key,r,halls=job
    if time.time()-t0>BUDGET: stat['late']+=1;return
    try:
        s=Sheet(B+r[13]);res=[];m=s.sx if s.sx<50 else 2.03;hs=[]
        old='clrk66' in s.crs.to_proj4() or 'NAD27' in s.crs.to_proj4();ways=[0,1] if old else [0]
        for h in halls:
            lon=[p[0] for p in h['ring']];lat=[p[1] for p in h['ring']];W=[]
            for w in ways:
                X,Y=s.px(lon,lat) if w==0 else s.raw(lon,lat)
                if X.min()<0 or Y.min()<0 or X.max()>s.w or Y.max()>s.h: W=None;break
                pad=int(26/m)+2;im,a,b=s.crop(X.min()-pad,Y.min()-pad,X.max()+pad,Y.max()+pad)
                if im.width>420 or im.height>420: W=None;break
                A=np.asarray(im,np.int16);mask=Image.new('L',im.size);ImageDraw.Draw(mask).polygon([(u-a,v-b) for u,v in zip(X-.5,Y-.5)],fill=1);M=np.asarray(mask,bool)
                if M.sum()<8: W=None;break
                R,Gr,Bl=A[...,0],A[...,1],A[...,2];top=A.max(2);sat=top-A.min(2)
                if ((sat<34)&(top>80)&(top<195)).mean()>.35: W=None;stat['photo']+=1;break
                black=(top<118).astype(np.float32);purple=((Bl>Gr+22)&(R>Gr+22)&(R<215)&(Gr<150)&(Bl>R-45)).astype(np.float32)
                tint=((R>200)&(Gr<205)&(R-Gr>45)&(Bl>Gr-25)&(Bl<R-15)).astype(np.float32)
                W.append((mask,M,black,purple,tint))
            if W: hs.append((h,W))
        if hs:
            k=2;N=int(16/m/k);off=[(dy*k,dx*k) for dy in range(-N,N+1) for dx in range(-N,N+1)];best=(-9,)
            cov={}
            for w in ways:
                tot=np.zeros(len(off))
                for n,(h,W) in enumerate(hs):
                    _,M,bl,pu,_=W[w];ys,xs=np.nonzero(M);I=bl+pu;f=np.array([I[np.clip(ys+dy,0,I.shape[0]-1),np.clip(xs+dx,0,I.shape[1]-1)].mean() for dy,dx in off]);cov[w,n]=f;tot+=np.maximum(0,f-.3)*min(1,len(ys)/300)
                v=tot-.004*len(hs)*np.array([math.hypot(*o) for o in off]);j=int(v.argmax())
                if v[j]>best[0]+(.02*len(hs) if w else 0): best=(v[j],w,j)
            _,w,j0=best;oy,ox=off[j0]
            if tot.max()<=0: oy=ox=0
            for n,(h,W) in enumerate(hs):
                mask,M,bl,pu,ti=W[w];near=[j for j,(dy,dx) in enumerate(off) if math.hypot(dy-oy,dx-ox)*m<=9];f=cov[w,n]
                j=max(near,key=lambda j:f[j]-.012*math.hypot(off[j][0]-oy,off[j][1]-ox)*m);dy,dx=off[j];ys,xs=np.nonzero(M);yy=np.clip(ys+dy,0,bl.shape[0]-1);xx=np.clip(xs+dx,0,bl.shape[1]-1)
                ring=np.asarray(mask.filter(MaxFilter(2*max(1,round(10/m))+1)),bool)&~M
                res.append('|'.join(map(str,(h['id'],r[0],r[1],r[6],r[7] or '',r[8] or '',r[9] or '',r[11] or '',round(float(bl[yy,xx].mean()),2),round(float(pu[yy,xx].mean()),2),round(math.hypot(dy,dx)*m,1),w,round(float((bl+pu)[ring].mean()) if ring.any() else 0,2),round(float(ti[ring].mean()) if ring.any() else 0,2)))))
        with lock: fo.write('\n'.join([f'{key}|ok']+res)+'\n');fo.flush();stat['ok']+=1;stat['bytes']+=s.read;stat['halls']+=len(res)
    except Exception as e:
        with lock: stat['bad']+=1;stat['E '+str(e)[:40]]+=1
        if any(w in str(e) for w in('strips','projection','lzw','compression','404')):
            with lock: fo.write(f'{key}|bad\n')
jobs=[];part,of=map(int,(sys.argv[5] if len(sys.argv)>5 else '0/1').split('/'))
for c,hs in sorted(G.items()):
    if sum(map(int,c.split(',')))%of!=part: continue
    for r in pick(cells.get(c,[]),hs):
        k=f'S{r[0]}@{c}'
        if k not in done: jobs.append((k,r,hs))
print(len(jobs),'sheets to read',flush=True)
with ThreadPoolExecutor(16) as ex: list(ex.map(work,jobs))
print(stat,round(time.time()-t0),'s')
