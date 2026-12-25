# Plain numbers of real and game frames, kind by kind and over the frame.
import sys,os,json,glob,numpy as np,cv2
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import maps
def tone(im):
    l=cv2.cvtColor(im,cv2.COLOR_RGB2LAB).astype(np.float32);L=l[...,0]/2.55;C=np.hypot(l[...,1]-128,l[...,2]-128)
    g=lambda s:cv2.GaussianBlur(L,(0,0),s);b=[L-g(1),g(1)-g(2.5),g(2.5)-g(6),g(6)-g(15),g(15)-g(40)]
    H=L.shape[0];low=slice(int(H*.62),H) # the ground half
    return dict(p1=np.percentile(L,1),p10=np.percentile(L,10),p50=np.median(L),p90=np.percentile(L,90),p99=np.percentile(L,99),chroma=C.mean(),c90=np.percentile(C,90),**{f'b{i}':q[low].std() for i,q in enumerate(b)})
if __name__=='__main__':
    P=json.load(open('ref/pose.json'));cols=None
    for lab,pat in (('real','ref/{}.png'),('game','game/main/{}.png')):
        R=[tone(maps.rgb(pat.format(k))) for k in P if os.path.exists(pat.format(k))];cols=list(R[0]);print(lab,len(R),' '.join(f'{c}={np.median([r[c] for r in R]):.2f}' for c in cols))
