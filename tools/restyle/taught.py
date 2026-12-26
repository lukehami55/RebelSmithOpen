# The taught judge on folders of frames, name=folder: every place judged by a reader that never saw it.
import sys,os,json,glob,itertools,numpy as np,cv2,torch
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import maps,parts,judge,turn
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
os.nice(10);V=dict(a.split('=') for a in sys.argv[1:]);POSE=json.load(open('ref/pose.json'))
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
res={};ps=[p for p in POSE if all(os.path.exists(f'{d}/{p}.png') for d in V.values())]
for fo in [list(POSE)[i::4] for i in range(4)]:
    R=reader(set(fo));sc=lambda f:float(np.median(R.decision_function(F(maps.rgb(f)))))
    for p in set(fo)&set(ps):
        for n,f in {'real':'ref/{}.png','game':'game/main/{}.png','answer':'oracle/main/{}_kc.png',**{n:d+'/{}.png' for n,d in V.items()}}.items():
            if os.path.exists(f.format(p)): res.setdefault(n,[]).append(sc(f.format(p)))
m={k:np.mean(v) for k,v in res.items()};lo,hi=m['game'],m['real']
for k,v in m.items(): print(f'{k:12}{v:6.2f} way to the photo {100*(v-lo)/(hi-lo):4.0f}%',len(res[k]),'better than the game in',sum(a>b for a,b in zip(res[k],res['game'])))
