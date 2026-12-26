# A fair share for each part: all 64 mixtures of the six parts, judged; a part's share is what it adds, averaged over every order of adding.
import sys,json,os,itertools,math;sys.path.insert(0,'kit');import numpy as np,maps,parts,zero,turn
os.nice(10);N=parts.PARTS;P=['grr_2','fnl_0','lnk_0','lnk_1','A07','boi_2','aus_2','gsp_2'];turn.take();V={}
S=[c for r in range(7) for c in itertools.combinations(N,r)]
for p in P:
    G,O=maps.rgb(f'game/main/{p}.png'),maps.rgb(f'oracle/main/{p}_kc.png');k,d=maps.load(f'game/main/{p}');x,T=parts.split(G,O,k,d)
    for c in S: V.setdefault(c,[]).append(zero.score(parts.lay(x,T,c)))
    V.setdefault('real',[]).append(zero.score(maps.rgb(f'ref/{p}.png')));print(p,flush=True);turn.pause()
m={c:np.mean(v,0) for c,v in V.items()};lo,hi=m[()],m['real'];w=lambda v:100*(v-lo)/(hi-lo);print('all',w(m[tuple(N)]).round())
for n in N:
    s=sum(math.factorial(len(c))*math.factorial(5-len(c))/720*(w(m[tuple(q for q in N if q in c or q==n)])-w(m[c])) for c in S if n not in c);print(f'{n:8} fair share {s.round(1)}  alone {w(m[(n,)]).round()}  taken away {(w(m[tuple(N)])-w(m[tuple(q for q in N if q!=n)])).round()}')
for r in (2,3,4): print(r,[('+'.join(c),w(m[c]).round().tolist()) for c in sorted([c for c in S if len(c)==r],key=lambda c:-m[c].sum())[:3]])
