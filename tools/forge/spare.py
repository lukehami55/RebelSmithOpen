# spare.py class : the spare wheel on the tailgate of an off-roader, put on the baked bodies (near, middle, low): half a tyre and rim about the middle line, its
# axis along the car. The untouched body is kept beside as <file>.bare, so that it can be run again.
import sys,os,shutil,numpy as np,msh
D='out/';M=msh.MATS.index
AT=dict(boxy=(1.0,-2.165,.392)) # height of the axle, where the gate stands, radius
def ring(P,mats,n,y,z): # P: outline (radius, how far behind the gate) from the gate outward and in to the hub
    a=np.linspace(0,np.pi,n+1);V=[(r*np.sin(t),y+r*np.cos(t),z-d) for r,d in P for t in a];F=[];K=[]
    for i in range(len(P)-1):
        for j in range(n):
            q=[i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j]
            for f in ([q[0],q[1],q[2]],[q[0],q[2],q[3]]):
                if len({tuple(np.round(V[k],5)) for k in f})==3: F.append(f);K.append(mats[i])
    return V,F,K
def spokes(n,y,z,r0,r1,d,deep,w):
    V=[];F=[]
    for k in range(n):
        t=2*np.pi*k/n;u=np.array([np.sin(t),np.cos(t)]);v=np.array([u[1],-u[0]]);c=[]
        for r,b in ((r0,w*.62),(r1,w)):
            for s in (-1,1): c.append(u*r+v*s*b)
        c=np.array(c)
        if c[:,0].min()<-1e-6 and c[:,0].max()<=1e-6: continue
        c[:,0]=np.maximum(c[:,0],0);b=len(V);V+=[(x,y+h,z-d) for x,h in c]+[(x,y+h,z-d+deep) for x,h in c]
        F+=[[b,b+3,b+1],[b,b+2,b+3]]
        if deep: F+=[[b,b+6,b+2],[b,b+4,b+6],[b+1,b+7,b+5],[b+1,b+3,b+7]]
    return V,F,[M('alloy')]*len(F)
def make(tier,y,z,R):
    W=.245;r=R*.62;rub,al,dk=M('rubber'),M('alloy'),M('dark')
    if tier=='n':
        P=[(R*.7,0),(R*.96,.01),(R,.05),(R,W-.05),(R*.97,W-.018),(R*.88,W+.004),(r,W-.008),(r-.018,W-.012),(r-.03,W-.075),(.07,W-.07),(.055,W-.018),(0,W-.018)]
        return [ring(P,[rub]*6+[al]*2+[dk]+[al]*2,11,y,z),spokes(6,y,z,.06,r-.018,W-.022,.045,.032)]
    if tier=='m': return [ring([(R*.93,0),(R,.05),(R,W-.05),(R*.9,W),(r,W),(r-.03,W-.02),(0,W-.02)],[rub]*4+[al,dk],11,y,z),spokes(6,y,z,0,r-.02,W-.012,0,.034)]
    return [ring([(R*.97,0),(R*.97,W),(r,W),(0,W)],[rub,rub,al],6,y,z)]
for n in sys.argv[1:]:
    y,z,R=AT[n]
    for t in 'nml':
        f=f'{D}{n}h{t}.msh'
        if not os.path.exists(f+'.bare'): shutil.copy(f,f+'.bare')
        V,N,K,L,F=msh.load(f+'.bare');o=[V],[N],[K],[L],[F];b=len(V)
        for g,(v,f3,k) in enumerate(make(t,y,z,R)):
            v,f3,k=np.array(v,float),np.array(f3),np.array(k);c=np.cross(v[f3[:,1]]-v[f3[:,0]],v[f3[:,2]]-v[f3[:,0]])
            q,m,own,i=msh.creased(v,f3,k,42 if t!='l' else 60);k=own
            for s,e in zip(o,(q,m,k,np.zeros(len(q),int),i+b)): s.append(e)
            b+=len(q)
        o=[np.concatenate(s) for s in o];msh.save(f,*o);print(f,len(F),'->',len(o[4]))
