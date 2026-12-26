# Without the answer key: the same 224 px boxes, chosen by what the game shows there, in photograph, game, key and variants. Which surface gives it away?
import sys,json,os;sys.path.insert(0,'kit');import numpy as np,cv2,torch,maps,turn,zero
os.nice(10);POSE=json.load(open('ref/pose.json'));V=dict(a.split('=') for a in sys.argv[1:]);turn.take();m,t=zero.model();T={}
@torch.no_grad()
def s(C):
    x=((torch.from_numpy(np.stack([cv2.resize(c,(336,336),interpolation=cv2.INTER_CUBIC) for c in C]).astype(np.float32)/255).permute(0,3,1,2)-zero.mu)/zero.sd).to('mps');e=m.visual_projection(m.vision_model(x).pooler_output);return (100*((e/e.norm(dim=-1,keepdim=True))@t)).float().cpu().numpy()
K={'road':(1,2),'lawn':(4,),'leaf':(5,6),'building':(7,8,9),'sky':(0,)}
for p in POSE:
    if p in ('A03',): continue
    k,d=maps.load(f'game/main/{p}');I={'real':f'ref/{p}.png','game':f'game/main/{p}.png','key':f'oracle/main/{p}_kc.png',**{n:f'{d}/{p}.png' for n,d in V.items()}};I={n:maps.rgb(f) for n,f in I.items() if os.path.exists(f)}
    for n,ks in K.items():
        B=sorted([(-np.isin(k[y:y+224,x:x+224],ks).mean(),y,x) for y in range(0,676,56) for x in range(0,1376,56)])
        pick=[]
        for f,y,x in B:
            if -f<(.45 if n in('building','lawn') else .75) or len(pick)==4: break
            if all(abs(y-b)+abs(x-a)>=224 for b,a in pick): pick.append((y,x))
        if not pick: continue
        for w,im in I.items(): T.setdefault(n,{}).setdefault(w,{})[p]=s([im[y:y+224,x:x+224] for y,x in pick]).mean()
for n,D in T.items():
    c=set.intersection(*[set(v) for v in D.values()]);print(f'{n:9}',len(c),'places ',{w:round(float(np.mean([v[p] for p in c])),2) for w,v in D.items()},' places where the game reads as a photo:',sum(v>0 for v in D['game'].values()),' photo as photo:',sum(v>0 for v in D['real'].values()),'of',len(D['real']))
