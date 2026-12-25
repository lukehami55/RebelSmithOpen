# Which part alone makes the game's frame look like a photograph, by the judge, with every place judged by a reader that never saw it.
import sys,os,json,glob,itertools,numpy as np,cv2,torch
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import maps,parts,judge,turn
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
os.nice(10);sdir,s=sys.argv[1],sys.argv[2];POSE=json.load(open('ref/pose.json'))
place=lambda f:next((p for p in POSE if os.path.basename(f).startswith(p)),os.path.basename(f)[:3])
turn.take()
F=judge.feats
def photo(f):
    im=maps.rgb(f);h,w=im.shape[:2];ch=int(w*9/16);y=int((h-ch)*.45) if h>ch else 0;im=im[max(y,0):max(y,0)+ch];return cv2.resize(im,(1600,900),interpolation=cv2.INTER_AREA)
BAD=set(open('kit/bad.txt').read().split())
real=[(place(f),F(maps.rgb(f))) for f in sorted(glob.glob('ref/*.png'))]
real+=[(place(f),F(photo(f))) for f in sorted(glob.glob('ref/photos/*.jpg')) if os.path.basename(f)[:-4] not in BAD and os.path.basename(f)[:-4] not in POSE]
game=[(place(f),F(maps.rgb(f))) for f in sorted(glob.glob('game/main/*.png')+glob.glob('game/views/*.png'))]
print(len(real),'photographs',len(game),'frames',flush=True)
def reader(out):
    X=np.concatenate([x for p,x in real if p not in out]+[x for p,x in game if p not in out]);y=np.r_[np.ones(sum(len(x) for p,x in real if p not in out)),np.zeros(sum(len(x) for p,x in game if p not in out))]
    return make_pipeline(StandardScaler(),LogisticRegression(C=2e-4,max_iter=400,class_weight='balanced')).fit(X,y)
res={};names=parts.PARTS;combos=[()]+[(n,) for n in names]+list(itertools.combinations(names,2))+[tuple(names[:3]),tuple(names[:4]),tuple(names)]+[tuple(n for n in names if n!=q) for q in names]
folds=[list(POSE)[i::4] for i in range(4)];sh=[]
for fo in folds:
    R=reader(set(fo));sc=lambda x:float(np.median(R.decision_function(x)))
    for p,x in real:
        if p in fo: res.setdefault('real',[]).append((p,sc(x)))
    for p in fo:
        g=f'game/main/{p}';o=f'{sdir}/{p}_{s}.png'
        if not os.path.exists(o): continue
        k,d=maps.load(g);G,O=maps.rgb(g+'.png'),maps.rgb(o);x,P=parts.split(G,O,k,d);sh.append(parts.shares(x,P,k))
        for c in combos: res.setdefault('+'.join(c) or 'game',[]).append((p,sc(F(parts.lay(x,P,c)))))
        res.setdefault('answer',[]).append((p,sc(F(O))))
    turn.pause()
json.dump(res,open(f'tmp/ablate_{s}.json','w'))
m={k:np.median([v for _,v in r]) for k,r in res.items()};lo,hi=m['game'],m['real'];an=m['answer']
print('share of change',{n:round(float(np.mean([q[n] for q in sh])),3) for n in names})
for k,v in sorted(m.items(),key=lambda t:-t[1]): print(f'{v:7.2f}  way to the photo {100*(v-lo)/(hi-lo):5.0f}%  {k}')
