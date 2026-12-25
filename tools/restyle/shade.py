# How dark is a tree's shade on the road beside the sunlit road, in light (not in screen steps)?
import sys;sys.path.insert(0,'kit');import maps,parts,numpy as np,cv2,os
Q={'grr_2':[(300,880),(1080,880),(800,600),(560,600)],'aus_2':[(200,860),(1200,860),(900,560),(560,560)],'A18':[(420,560),(1350,560),(1250,380),(800,380)],'lnk_1':[(300,840),(900,840),(760,620),(560,620)]}
for k,q in Q.items():
    r=[]
    for f,p in (('real',f'ref/{k}.png'),('game',f'game/main/{k}.png'),('key a',f'oracle/main/{k}_ka.png'),('key c',f'oracle/main/{k}_kc.png')):
        if not os.path.exists(p): continue
        im=maps.rgb(p);Y=cv2.GaussianBlur(parts.lin(im)@parts.Yw,(0,0),3);m=np.zeros(Y.shape,np.uint8);cv2.fillPoly(m,[np.array(q)],1)
        if f!='real': m&=(maps.load(f'game/main/{k}')[0]==1)
        v=Y[m>0];rgb=cv2.GaussianBlur(parts.lin(im),(0,0),3)[m>0];lo,hi=np.percentile(v,[12,90]);c=lambda s:s.mean(0)/s.mean()
        r.append(f'{f}: shade {lo:.3f} sun {hi:.3f} ratio {lo/hi:.2f} shade b/r {(lambda x:x[2]/x[0])(rgb[v<=lo].mean(0)):.2f} sun b/r {(lambda x:x[2]/x[0])(rgb[v>=hi].mean(0)):.2f}')
    print(k,*r,sep='\n   ')
