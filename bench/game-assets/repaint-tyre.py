# repaint-tyre.py <side wall relief as png (texture 11 of the model)> <folder for the results>; then repaint-tyre.mjs puts them in.
# Paint the two marks out of the tyre's relief: each patch takes the plain ring from another part of the same side wall, turned to its place.
import sys
import numpy as np
from PIL import Image
a=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float)/127.5-1
n=a.shape[0];c=(n-1)/2
yy,xx=np.mgrid[0:n,0:n];dx=(xx-c)/c;dy=(yy-c)/c;r=np.hypot(dx,dy);t=np.degrees(np.arctan2(dy,dx)) # 0 right, 90 down, 180 left
def ring(t0,t1,src,r0,r1):
    global a
    d=(t-t0+180)%360-180;w=(t1-t0+360)%360
    m=(d>=0)&(d<=w)&(r>r0)&(r<r1)
    # every plain wedge used, back and forth, so that no run of ribs repeats its ends
    s0,s1=src;span=s1-s0;q=d[m]%(2*span);q=np.where(q>span,2*span-q,q);st=np.radians(s0+q);rr=r[m]*c
    X=c+np.cos(st)*rr;Y=c+np.sin(st)*rr;x0=np.clip(np.floor(X).astype(int),0,n-2);y0=np.clip(np.floor(Y).astype(int),0,n-2);fx=(X-x0)[:,None];fy=(Y-y0)[:,None]
    v=(a[y0,x0]*(1-fx)+a[y0,x0+1]*fx)*(1-fy)+(a[y0+1,x0]*(1-fx)+a[y0+1,x0+1]*fx)*fy
    # its slope turns with it: along the radius and round it (image y down, normal map y up)
    cs,sn=np.cos(st),np.sin(st);rad=v[:,0]*cs-v[:,1]*sn;tan=-v[:,0]*sn-v[:,1]*cs
    th=np.radians(t[m]);ct,s2=np.cos(th),np.sin(th);tan=0*tan
    out=np.stack([rad*ct-tan*s2,-(rad*s2+tan*ct),v[:,2]],1);out/=np.maximum(np.linalg.norm(out,axis=1,keepdims=True),1e-6)
    b=a.copy();b[m]=out;a=b
ring(148,212,(28,44),.85,1.002)
ring(-24,24,(28,44),.862,1.002)
im=Image.fromarray(np.clip((a+1)*127.5+.5,0,255).astype('uint8')).resize((768,768),Image.LANCZOS)
im.save(sys.argv[2]+'/tyre-side.jpg',quality=90,subsampling=0)
Image.new('RGB',(4,4),(0,0,0)).save(sys.argv[2]+'/none.png')
