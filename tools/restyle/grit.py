# How much fine relief does a surface show, by distance? Local contrast (log light) in five sizes, median over small blocks, real / game / key.
import sys;sys.path.insert(0,'kit');import maps,parts,numpy as np,cv2,os,json
ROAD={'A05':[(100,880),(1150,880),(800,500),(500,500)],'A07':[(560,760),(1100,780),(860,600),(700,600)],'boi_2':[(200,880),(1180,880),(830,420),(720,420)],'lnk_0':[(500,780),(1300,760),(830,590),(700,590)],'gsp_2':[(650,800),(1250,800),(960,470),(800,470)],'fnl_0':[(250,880),(780,880),(590,560),(460,560)],'grr_2':[(300,880),(1080,880),(800,600),(560,600)],'alb_1':[(250,880),(1400,880),(880,440),(720,440)],'pit_0':[(500,800),(1150,800),(850,640),(700,640)],'A11':[(500,880),(1580,880),(1580,740),(900,790)]}
LEAF={'grr_2':[(800,250),(1150,250),(1100,480),(800,480)],'boi_2':[(100,30),(500,100),(450,260),(100,280)],'A07':[(950,170),(1180,170),(1180,330),(950,330)],'fnl_0':[(1150,80),(1550,80),(1500,330),(1150,330)],'lnk_1':[(20,150),(230,150),(230,400),(20,400)],'A13':[(1050,80),(1550,80),(1550,560),(1150,500)]}
LAWN={'grr_2':[(900,610),(1330,650),(1250,780),(1000,660)],'boi_2':[(10,570),(560,410),(560,440),(10,650)],'alb_1':[(1000,460),(1580,740),(1580,560),(1100,470)],'A11':[(560,640),(900,620),(900,700),(560,740)],'lnk_1':[(1000,500),(1560,500),(1560,570),(1100,550)]}
G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
def bands(im):
    L=np.log(parts.lin(im)@parts.Yw+.004).astype(np.float32);q=[L,G(L,.8),G(L,1.6),G(L,3.2),G(L,6.4),G(L,12.8)];return [a-b for a,b in zip(q,q[1:])]
def read(im,m,rows):
    o=[]
    for b in bands(im):
        v=[]
        for y in range(rows[0],rows[1]-15,16):
            for x in range(0,1584,16):
                if m[y:y+16,x:x+16].mean()>.95: v.append(b[y:y+16,x:x+16].std())
        o.append(np.median(v) if len(v)>3 else np.nan)
    return o
def run(Q,kind,zones,label):
    for zn,(a,b) in zones.items():
        T={}
        for k,q in Q.items():
            m0=np.zeros((900,1600),np.uint8);cv2.fillPoly(m0,[np.array(q)],1);ys=np.where(m0.any(1))[0];y0,y1=ys.min(),ys.max();rows=(int(y0+(y1-y0)*a),int(y0+(y1-y0)*b))
            kk,d=maps.load(f'game/main/{k}')
            for f,p in (('real',f'ref/{k}.png'),('game',f'game/main/{k}.png'),('key a',f'oracle/main/{k}_ka.png'),('key c',f'oracle/main/{k}_kc.png')):
                if not os.path.exists(p): continue
                if f=='real': m,r=m0,rows
                elif kind==1: m,r=(kk==1),rows
                else: m,r=(kk==kind)&(d>6)&(d<45),(0,900)
                T.setdefault(f,[]).append(read(maps.rgb(p),m,r))
        for f,v in T.items(): print(f'{label:5}{zn:5}{f:6}',' '.join(f'{x:.3f}' for x in np.nanmedian(np.array(v),0)),len(v))
if __name__=='__main__':
    print('sizes in pixels: <1  1-2  2-4  4-8  8-16')
    run(ROAD,1,{'near':(.66,1),'mid':(.33,.66),'far':(0,.33)},'road');run(LEAF,5,{'all':(0,1)},'leaf');run(LAWN,4,{'all':(0,1)},'lawn')
