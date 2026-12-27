# coat.py out class ... : box-shaped vehicles (buses, trucks, an ambulance) as pictures of the near body from their left, their right, from ahead and from behind, for
# the tiers from 36 m on, which are then a plain skin of a few hundred triangles. 24 mm a place, one row of 1280 x 144 for each class: 528 + 528 + 112 + 112 wide.
# <out>-a.webp: colour, dark where the vehicle's own paint goes, and in alpha how much of that there is; <out>-b.webp: how the sheet leans across and up, glass, and in alpha lamps.
import sys,os,json,numpy as np,msh
from side import cast
from scipy.ndimage import distance_transform_edt
from PIL import Image
D='out/';M=msh.MATS.index;MM,SS,H,WS,WE=.024,4,144,528,112;FILE=dict(bus='citybus',truck='boxtruck')
COL=np.array([[1,1,1],[.012,.016,.02],[.016,.016,.017],[.01,.01,.011],[.018,.018,.019],[.42,.43,.45],[.3,.31,.33],[.03,.031,.033],[.008,.008,.009],[.5,.51,.52],[.05,.052,.055],[.3,.008,.01],[.62,.2,.02],[.72,.72,.7],[.6,.62,.64],[.02,.02,.021],[.78,.79,.8],[.012,.012,.013],[.015,.015,.016]])
def coat(name,livery):
    n=FILE.get(name,name);V,N,K,L,F=msh.load(D+n+'f.msh');V=V.astype(float);N=N.astype(float);t=V[F];lf=L[F[:,0]].astype(int);kf=K[F[:,0]].astype(int);J=json.load(open(D+n+'f.json'))
    big=np.isin(kf,[M('paint'),M('boxWhite')]);out=float(np.percentile(np.abs(t[big][...,0]),99.8));z0,z1=t[big][...,2].min(),t[big][...,2].max();zm=(z0+z1)/2;ok=(np.abs(t[...,0]).max(1)<out+.04)&(lf<15)
    col=COL.copy();col[M('bed')]=livery or col[M('bed')];ims=[]
    for ax,s,w in ((0,1,WS),(0,-1,WS),(2,1,WE),(2,-1,WE)):
        q=ok&(np.abs(t[...,0]).max(1)>.3) if ax==0 else ok;T=np.stack([t[q][...,ax]*s,t[q][...,1]/MM*SS,((t[q][...,2]-zm) if ax==0 else t[q][...,0])/MM*SS+w*SS/2],-1)
        if ax==2: T[...,0]+=20 # cast keeps what lies above -1
        X,Q,C=cast(T,N[F][q],kf[q]*32+lf[q],w*SS,H*SS);there=C>=0;k=np.where(there,C//32,0);box=lambda A:A.reshape(H,SS,w,SS).mean((1,3))
        W=np.maximum(box(there.astype(float)),1e-6);paint=there&(k==M('paint'));glass=there&(k==M('glass'));lamp=there&np.isin(k,[M('lamp'),M('red'),M('amber')])&np.isin(C%32,[3,4,6] if ax==0 else [1,2,3,4,5,6]);hue=lamp*np.select([k==M('lamp'),k==M('amber')],[.9,.4],0.); # beacons are for the shader's other lamps, a tail lamp's case does not shine
        c=col[k]
        A=[box(np.where(there&~paint,c[...,j],0))/W for j in range(3)]+[box(paint.astype(float))/W];a,b=(2,1) if ax==0 else (0,1);B=[box(Q[...,j]*there)/W*.5+.5 for j in (a,b)]+[box(glass+hue)/W,box(lamp.astype(float))/W]
        i=tuple(distance_transform_edt(box(there.astype(float))<.3,return_indices=True)[1]);A=[p[i] for p in A];B=[p[i] for p in B]
        A[:3]=[np.where(p<=.0031308,p*12.92,1.055*np.maximum(p,1e-9)**(1/2.4)-.055) for p in A[:3]];ims.append((np.stack(A,-1)[::-1],np.stack(B,-1)[::-1]))
    A,B=[(np.clip(np.concatenate([p[j] for p in ims],1),0,1)*255+.5).astype(np.uint8) for j in (0,1)];return A,B,round(float(zm),4),round(out,3)
if __name__=='__main__':
    R=[];J={}
    for k,n in enumerate(sys.argv[2:]): A,B,zm,out=coat(n,[.03,.12,.32] if n=='bus' else None);R.append((A,B));J[n]=[k,zm,out];print(n,J[n])
    for j,s in enumerate('ab'): im=Image.fromarray(np.concatenate([r[j] for r in R]),'RGBA');im.save(f'{sys.argv[1]}-{s}.webp',lossless=True,quality=100,method=6,exact=True);print(im.size,os.path.getsize(f'{sys.argv[1]}-{s}.webp'))
    json.dump(J,open(sys.argv[1]+'.json','w'))
    a=np.concatenate([r[0] for r in R]).astype(float)/255;p=np.array([.95,.72,.1]);Image.fromarray(((a[...,:3]+a[...,3:]*p).clip(0,1)*255).astype(np.uint8)).save(sys.argv[1]+'.jpg',quality=93)
