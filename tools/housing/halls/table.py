"""Ages of all halls, written into homes.bin: python table.py IN.bin OUT.bin (homes as they are, halls behind them).
Layout: README.md."""
import sys,struct,json,math,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import shape as F,ages as both
from shape import *
A=json.load(open('shapes.json'));H={o['id']:o for o in json.load(open('halls.json'))}
# learnt on every dated hall
V=vocab(range(len(D)));Bm=F.fit(design(range(len(D)),V),Y,(3,5),len(gk));T=both.tables(range(len(D)))
h=np.bincount(both.bc,minlength=both.nb)+1.;w=np.array([h[k]/h[both.kb==both.kb[k]].sum() for k in range(both.nb)])
G=[geo(o) for o in A];W=np.array([[v in s for v in V] for s in map(words,A)],float);X=np.hstack([np.ones((len(A),1)),np.array([[g[k] for k in gk] for g in G]),W]);P=prob(X,Bm)
both.D=A;F.D=A;out=[];mid=(both.E[:-1]+both.E[1:])/2;stat=collections.Counter()
def point(r):
    n=len(r)-1;best=None
    ys=[p[1] for p in r];lo,hi=min(ys),max(ys);k=math.cos(math.radians(lo))
    for f in(.5,.4,.6,.3,.7,.2,.8,.12,.88):
        y=lo+(hi-lo)*f;c=sorted((r[i+1][0]-r[i][0])*(y-r[i][1])/(r[i+1][1]-r[i][1])+r[i][0] for i in range(n) if (r[i][1]>y)!=(r[i+1][1]>y))
        for a,b in zip(c[::2],c[1::2]):
            s=min((b-a)*k/2,(y-lo)*1.,(hi-y)*1.)+1e-9
            if best is None or s>best[0]*1.15: best=(s,(a+b)/2,y)
    return best and best[1:]
for i,o in enumerate(A):
    l=np.log(P[i][both.kb]*w+1e-9)+both.like(i,T)
    if o.get('year'):
        # what a map or an encyclopedia says is right nine times in ten; the sheets can speak against it
        y=o['year'];l+=np.where(both.kb==cls(y),0,-4.2 if o['src']=='osm' else -3.4)-np.minimum(2,abs(mid-y)/12)
    l=np.exp(l-l.max());l/=l.sum();p=[l[both.kb==k].sum() for k in range(3)];c=int(np.argmax(p));q=point(H[o['id']]['ring'])
    if not q: continue
    out.append((q[1],q[0],c,p[c]));stat[c]+=1
b=open(sys.argv[1],'rb').read();m,R,C,S,Wt=struct.unpack('<4sHHhh',b[:12]);n=R*C+1;old=m==b'HOM1';off=b[12:12+4*n];tot=struct.unpack('<I',off[-4:])[0];s0=12+4*n*(1 if old else 2);rec=b[s0:s0+10*tot]
cell=collections.defaultdict(list)
for la,lo,c,p in out:
    j,i=math.floor(la)-S,math.floor(lo)-Wt
    if 0<=j<R and 0<=i<C: cell[j*C+i].append(struct.pack('<HHB',min(65535,int((la-math.floor(la))*65536)),min(65535,int((lo-math.floor(lo))*65536)),c<<6|min(63,int(p*63))))
o2=[0];body=b''
for k in range(R*C): q=sorted(cell.get(k,[]));body+=b''.join(q);o2.append(o2[-1]+len(q))
open(sys.argv[2],'wb').write(struct.pack('<4sHHhh',b'HOM2',R,C,S,Wt)+off+struct.pack(f'<{n}I',*o2)+rec+body);print(len(out),'halls',stat,len(body),'bytes')
