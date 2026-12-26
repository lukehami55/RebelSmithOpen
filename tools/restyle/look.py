# look.py NAME[:smooth|:colour] ... : lays trained looks over frames of places they never saw; judges them; checks a walk for flicker.
import sys,os,glob,json;sys.path.insert(0,'kit');import numpy as np,torch,torch.nn.functional as F,cv2,maps,turn,zero,hand
from fine import Both;from train import prep,OUT
os.nice(10);D='mps';turn.take()
def net(a):
    n,_,m=a.partition(':');M=Both(fine=m not in('smooth','colour'),kinds=m!='colour',geo=m!='colour');M.load_state_dict(torch.load(f'tmp/{n}.pt'));return n,M.to(D).eval()
@torch.no_grad()
def lay(M,g):
    e=prep(g);y,_=M(e['im'][None].to(D).float()/255,e['low'][None].to(D),e['geo'][None].to(D),F.one_hot(e['lk'],13).permute(2,0,1)[None].float().to(D),e['k'][None].long().to(D),e['d'][None,None].float().to(D));return (y[0].clamp(0,1)*255).round().byte().permute(1,2,0).cpu().numpy()
N=[net(a) for a in sys.argv[1:]];s=lambda im:zero.score(im);R={}
os.makedirs('learned',exist_ok=True)
for p in OUT:
    g=f'game/main/{p}';im=maps.rgb(g+'.png');k,d=maps.load(g);A={'real':maps.rgb(f'ref/{p}.png'),'game':im,'answer':maps.rgb(f'oracle/main/{p}_kc.png'),'hand':hand.grade(im,k)}
    for n,M in N: A[n]=lay(M,g);cv2.imwrite(f'learned/{p}_{n}.png',A[n][...,::-1])
    for n,x in A.items(): R.setdefault(n,[]).append(s(x))
m={k:np.mean(v,0) for k,v in R.items()};lo,hi=m['game'],m['real']
for k,v in m.items(): print(f'{k:12s} whole {v[0]:6.2f} {100*(v[0]-lo[0])/(hi[0]-lo[0]):4.0f}%  crops {v[1]:6.2f} {100*(v[1]-lo[1])/(hi[1]-lo[1]):4.0f}%')
G=lambda a,s:cv2.GaussianBlur(a,(0,0),s);flow=cv2.DISOpticalFlow_create(1);lg=lambda x:np.log(x.astype(np.float32)/255+.03)
for w in ('grr_2','lnk_0'):
    fr=sorted(glob.glob(f'game/walk/{w}_*.png'));E={}
    prev=None
    for f in fr:
        im=maps.rgb(f);k,_=maps.load(f[:-4]);C={'game':im,'hand':hand.grade(im,k),**{n:lay(M,f[:-4]) for n,M in N}};gy=cv2.cvtColor(im,cv2.COLOR_RGB2GRAY)
        if prev:
            fl=flow.calc(gy,prev[1],None);yy,xx=np.mgrid[0:900,0:1600].astype(np.float32);W=lambda a:cv2.remap(a,xx+fl[...,0],yy+fl[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);ok=(np.abs(lg(im)-W(lg(prev[0]['game']))).mean(2)<.15)
            for n in C: e=(lg(C[n])-W(lg(prev[0][n]))).mean(2)*ok;E.setdefault(n,[]).append((np.abs(e).mean(),np.abs(G(e,24)).mean(),abs(e.mean())))
        prev=(C,gy)
    for n,v in E.items(): v=np.mean(v,0);b=np.mean(E['game'],0);print(w,f'{n:12s} fine {v[0]:.4f} x{v[0]/b[0]:.2f}  slow {v[1]:.4f} x{v[1]/b[1]:.2f}  whole frame {v[2]:.4f} x{v[2]/b[2]:.2f}')
