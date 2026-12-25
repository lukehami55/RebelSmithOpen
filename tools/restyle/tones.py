# Tone of each kind of thing at the same place in the photograph, the game and the keys: light (linear, of 1), spread inside the kind, and colour.
import sys;sys.path.insert(0,'kit');import maps,parts,grit,numpy as np,cv2,os
SKY={'A05':[(60,20),(600,20),(600,120),(60,120)],'A07':[(620,30),(900,30),(900,200),(620,200)],'A11':[(700,20),(1500,60),(1300,180),(760,120)],'A13':[(30,60),(400,60),(300,180),(30,200)],'A18':[(100,30),(700,30),(700,180),(100,180)],'A20':[(100,60),(700,60),(700,250),(100,300)],'boi_2':[(750,40),(1350,40),(1300,200),(750,200)],'lnk_0':[(500,60),(1300,60),(1100,300),(600,300)],'gsp_2':[(600,120),(1000,120),(1000,200),(700,200)],'oly_2':[(100,60),(700,60),(700,230),(100,200)],'fnl_0':[(350,60),(1000,60),(800,250),(450,250)],'grr_2':[(580,140),(700,100),(690,280),(660,280)],'aus_2':[(500,60),(900,60),(850,250),(650,300)],'pit_0':[(200,60),(900,60),(900,300),(200,260)],'alb_1':[(200,30),(800,30),(800,80),(200,90)],'lnk_1':[(560,60),(850,60),(850,300),(620,300)]}
def one(im,m):
    v=parts.lin(cv2.GaussianBlur(im,(0,0),1.2))[m>0];Y=v@parts.Yw;c=v.mean(0);c=c/ (c@parts.Yw)
    return np.array([np.median(Y),np.percentile(Y,10),np.percentile(Y,90),c[0],c[2]])
for n,Q,kd in (('sky',SKY,0),('road',grit.ROAD,1),('leaf',grit.LEAF,5),('lawn',grit.LAWN,4)):
    T={}
    for k,q in Q.items():
        m0=np.zeros((900,1600),np.uint8);cv2.fillPoly(m0,[np.array(q)],1);kk,d=maps.load(f'game/main/{k}')
        for f,p in (('real',f'ref/{k}.png'),('game',f'game/main/{k}.png'),('key a',f'oracle/main/{k}_ka.png'),('key c',f'oracle/main/{k}_kc.png')):
            if not os.path.exists(p): continue
            m=m0 if f=='real' else m0*(kk==kd) if kd<2 else ((kk==kd)&(d>5)&(d<60)).astype(np.uint8)
            if m.sum()>800: T.setdefault(f,[]).append(one(maps.rgb(p),m))
    for f,v in T.items():
        a=np.median(np.array(v),0);print(f'{n:5}{f:6} light {a[0]:.3f}  10% {a[1]:.3f}  90% {a[2]:.3f}  spread {np.median([x[2]/max(x[1],1e-3) for x in v]):5.1f}x  red {a[3]:.2f} blue {a[4]:.2f}  n={len(v)}')
