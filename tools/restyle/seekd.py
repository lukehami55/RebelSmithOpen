import sys,gzip,json,numpy as np
from PIL import Image
p=sys.argv[1];a=np.frombuffer(gzip.open(p+'.kd.gz').read(),np.float32).reshape(900,1600,2)[::-1];n=json.load(open(p+'.names.json'))
k=a[...,0].round().astype(int);d=a[...,1]
u,c=np.unique(k,return_counts=True)
for i in np.argsort(-c)[:40]: print(c[i],'SKY' if u[i]==0 else n[u[i]-1],round(float(np.median(d[k==u[i]])),1))
rng=np.random.RandomState(3);pal=rng.randint(40,255,(256,3)).astype(np.uint8);pal[0]=0
v=np.clip(np.log(np.maximum(d,.5)/.5)/np.log(2000),0,1);v[k==0]=1
Image.fromarray(np.hstack([pal[k%256],np.repeat((255*(1-v)).astype(np.uint8)[...,None],3,2)])).resize((1600,450)).save(sys.argv[2])
