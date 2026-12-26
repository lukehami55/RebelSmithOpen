# Same strength, but the same shape? How far the fine relief of a surface is from mere noise: 4th moment within a block (3 = noise) and
# skew (dark pits or bright chips), and how strongly neighbouring sizes rise together (0 = independent noise). real / game / key.
import sys;sys.path.insert(0,'kit');import numpy as np,cv2,os,maps;from grit import *
def look(im,m):
    B=bands(im);o=[]
    for i in range(1,4):
        k,s,c=[],[],[]
        for y in range(0,870,32):
            for x in range(0,1568,32):
                if m[y:y+32,x:x+32].mean()<.97: continue
                a=B[i][y:y+32,x:x+32];a=a-a.mean();v=a.std()+1e-6;k.append((a**4).mean()/v**4);s.append((a**3).mean()/v**3);u,w=np.abs(B[i][y:y+32,x:x+32]),np.abs(B[i+1][y:y+32,x:x+32]);c.append(np.corrcoef(u.ravel(),w.ravel())[0,1])
        o+= [np.median(k),np.median(s),np.median(c)] if len(k)>3 else [np.nan]*3
    return o
for n,Q,kind in (('road',ROAD,1),('leaf',LEAF,5),('lawn',LAWN,4)):
    T={}
    for k,q in Q.items():
        m0=np.zeros((900,1600),np.uint8);cv2.fillPoly(m0,[np.array(q)],1);kk,d=maps.load(f'game/main/{k}')
        for f,p in (('real',f'ref/{k}.png'),('game',f'game/main/{k}.png'),('key c',f'oracle/main/{k}_kc.png')):
            m=m0 if f=='real' else (kk==kind)&(d>4)&(d<45);T.setdefault(f,[]).append(look(maps.rgb(p),m))
    for f,v in T.items(): w=np.nanmedian(np.array(v),0);print(f'{n} {f:6}','  '.join(f'{w[3*i]:5.2f} skew {w[3*i+1]:5.2f} tie {w[3*i+2]:.2f}' for i in range(3)))
