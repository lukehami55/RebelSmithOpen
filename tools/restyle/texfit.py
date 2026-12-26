# Makes the written pictures repeat, takes out their slow clouds, gives them the game's mean and a chosen contrast.
import cv2,numpy as np,sys
G=lambda a,s:cv2.GaussianBlur(a,(0,0),s,borderType=cv2.BORDER_WRAP) if False else cv2.GaussianBlur(np.tile(a,(3,3,1)),(0,0),s)[a.shape[0]:2*a.shape[0],a.shape[1]:2*a.shape[1]]
def tile(a,m=160): # cross-fade a border with the shifted picture
    h=a.shape[0];n=h-m;o=a[:n,:n].copy();t=np.linspace(0,1,m)[:,None];w=np.sqrt(t);v=np.sqrt(1-t);mu=a.mean((0,1))
    b=a-mu;x=b[:n].copy();x[:m]=b[:m]*w[...,None]+b[n:]*v[...,None];y=x[:,:n].copy();y[:,:m]=x[:,:m]*w[None]+x[:,n:]*v[None];return y+mu
def fit(src,dst,slow,like,gain=1.,size=1024):
    a=np.log(np.maximum(cv2.imread(src).astype(np.float32),2)/255);a=cv2.resize(tile(a),(size,size),interpolation=cv2.INTER_AREA);a=a-G(a,slow)
    g=cv2.imread(like).astype(np.float32).mean((0,1))/255;o=np.exp(a*gain);o=o/o.mean((0,1))*g;cv2.imwrite(dst,(o*255).clip(0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,95]);print(dst,'contrast',a.mean(2).std().round(3))
L='repo/public/assets/ground/';n=sys.argv[1]if len(sys.argv)>1 else '1'
fit(f'tex/raw/stone_{n}.png','tex/set1/asphalt-color.webp',90,L+'asphalt-color.webp');fit(f'tex/raw/road_{n}.png','tex/set1/sand-color.webp',220,L+'asphalt-color.webp')
fit(f'tex/raw/lawn_{n}.png','tex/set1/lawn-color.webp',150,L+'lawn-color.webp');fit(f'tex/raw/concrete_{n}.png','tex/set1/concrete-color.webp',200,L+'concrete-color.webp')
