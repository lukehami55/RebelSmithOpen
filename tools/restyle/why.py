# What kind of detail is it? Laid over the game's frame: real structure or mere noise of the same strength, how strong, on which things.
import sys,os,json;sys.path.insert(0,'kit');import numpy as np,cv2,maps,parts,zero,turn,hand,judge
os.nice(10);POSE=json.load(open('ref/pose.json'));q=sys.argv[1];turn.take();R={}
def shuffled(D,k,seed=1): # the same strength in every place and size, but no structure: noise with the band's own local strength
    rng=np.random.RandomState(seed);out=np.zeros_like(D);n=rng.randn(*D.shape[:2]).astype(np.float32);b0=D
    for s in (.7,1.4,2.8,5.6,11.2):
        lo=parts.G(b0,s);b=b0-lo;b0=lo;m=n-parts.G(n,s);n2=parts.G(n,s);amp=np.sqrt(parts.G(b*b,14.)+1e-9);w=np.sqrt(parts.G(m*m,14.)+1e-9)[...,None];out+=m[...,None]/w*amp;n=n2*3
    return out
def add(n,im): R.setdefault(n,[]).append(zero.score(im))
def sharp(im,a,s): x=parts.lg(im);return parts.back(x+a*(x-parts.G(x,s)))
for p in POSE:
    o=f'oracle/main/{p}_{q}.png';g=f'game/main/{p}'
    if not os.path.exists(o): continue
    G,O=maps.rgb(g+'.png'),maps.rgb(o);k,d=maps.load(g);x,P=parts.split(G,O,k,d);S=P['curve']+P['kind']+P['light'];D=P['texture']+P['grain']+P['edges'];b=parts.back;H=hand.grade(G,k);xh=parts.lg(H)
    add('real',maps.rgb(f'ref/{p}.png'));add('game',G);add('answer',O);add('smooth parts',b(x+S));add('detail',b(x+D))
    for a in (.25,.5): add(f'smooth + {a} detail',b(x+S+a*D))
    add('smooth + noise as strong',b(x+S+shuffled(D,k)));add('smooth + half noise',b(x+S+.5*shuffled(D,k)))
    add('hand grade',H);add('hand grade + detail',b(xh+D));add('hand grade + half detail',b(xh+.5*D))
    add('sharpened 1px',sharp(G,1.,1.));add('sharpened 1.5px x2',sharp(G,2.,1.5));add('hand + sharpened 1px',sharp(H,1.,1.));add('clarity 12px',sharp(G,.6,12.))
    for n,ks in (('road+walk',(1,2,3)),('lawn',(4,)),('leaf',(5,6)),('buildings',(7,8,9)),('sky',(0,)),('the rest',(10,11,12))):
        m=parts.G(np.isin(k,ks).astype(np.float32),1.)[...,None];add('only '+n,b(x+(S+D)*m));add('all but '+n,b(x+(S+D)*(1-m)))
json.dump(R,open(f'tmp/why_{q}.json','w'));m={k:np.mean(np.array(v),0) for k,v in R.items()};lo,hi=m['game'],m['real']
for k,v in sorted(m.items(),key=lambda t:-t[1].sum()): print(f'whole {v[0]:5.2f} {100*(v[0]-lo[0])/(hi[0]-lo[0]):4.0f}%   crops {v[1]:5.2f} {100*(v[1]-lo[1])/(hi[1]-lo[1]):4.0f}%  {k}')
