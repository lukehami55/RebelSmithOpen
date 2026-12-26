# train.py KEY NAME [--smooth] [--steps N] [--colour] : learns the look from game/key pairs. Whole places are kept out and used only for the test.
import sys,os,glob,json,time;sys.path.insert(0,'kit');import numpy as np,torch,torch.nn.functional as F,cv2,maps,turn
from fine import Both,Critic
os.nice(10);q,name=(sys.argv+['',''])[1:3];smooth='--smooth' in sys.argv;plain='--colour' in sys.argv;N=int(sys.argv[sys.argv.index('--steps')+1]) if '--steps' in sys.argv else 6000
OUT=('A07','A18','grr_2','lnk_0','aus_2');D=os.environ.get('ON','mps');torch.manual_seed(3);rng=np.random.RandomState(3)
def prep(g):
    k,d=maps.load(g);im=maps.rgb(g+'.png');dist=np.log(np.clip(d,.5,3000))/8
    low=cv2.resize(im,(256,144),interpolation=cv2.INTER_AREA);lk=cv2.resize(k,(256,144),interpolation=cv2.INTER_NEAREST);ld=cv2.resize(dist.astype(np.float32),(256,144),interpolation=cv2.INTER_NEAREST)
    gx=np.gradient(ld,axis=1)*20;gy=np.gradient(ld,axis=0)*20;yy=np.linspace(-1,1,144,dtype=np.float32)[:,None].repeat(256,1)
    return dict(im=torch.from_numpy(im).permute(2,0,1),k=torch.from_numpy(k.astype(np.int64)).to(torch.uint8),d=torch.from_numpy(dist.astype(np.float16)),low=torch.from_numpy(low).permute(2,0,1).float()/255,lk=torch.from_numpy(lk.astype(np.int64)),geo=torch.from_numpy(np.stack([ld,gx.clip(-1,1),gy.clip(-1,1),yy])).float())
if __name__=='__main__':
    S=[]
    for o in sorted(glob.glob(f'oracle/main/*_k{q}.png'))+sorted(glob.glob(f'oracle/views/*_k{q}.png')):
        j=os.path.basename(o)[:-len(f'_k{q}.png')];g=('game/views/' if '/views/' in o else 'game/main/')+j
        if j.startswith(OUT) or not os.path.exists(g+'.kd.gz'): continue
        e=prep(g);e['o']=torch.from_numpy(maps.rgb(o)).permute(2,0,1);S.append(e)
    print(len(S),'pairs; kept out',OUT,flush=True)
    turn.take();M=Both(fine=not smooth,kinds=not plain,geo=not plain).to(D);C=Critic().to(D);print(sum(p.numel() for p in M.parameters()),'numbers',flush=True)
    from transformers import AutoModel
    dino=AutoModel.from_pretrained('facebook/dinov2-small',cache_dir='weights/dino').to(D).eval().requires_grad_(False);mu=torch.tensor([.485,.456,.406],device=D).view(1,3,1,1);sd=torch.tensor([.229,.224,.225],device=D).view(1,3,1,1)
    feat=lambda x:dino((x-mu)/sd,output_hidden_states=True).hidden_states
    opt=torch.optim.Adam(M.parameters(),2e-3,betas=(.8,.99));oc=torch.optim.Adam(C.parameters(),4e-4,betas=(.5,.99));sch=torch.optim.lr_scheduler.OneCycleLR(opt,3e-3,total_steps=N);P=196 if not smooth else 448;B=6 if smooth else 4;t0=time.time()
    low=lambda x:F.avg_pool2d(x,8)
    for i in range(N):
        ii=rng.randint(len(S),size=B);X=[S[j] for j in ii];ys=rng.randint(0,(900-P)//2,size=B)*2;xs=rng.randint(0,(1600-P)//2,size=B)*2;cut=lambda n:torch.stack([e[n][...,y:y+P,x:x+P] for e,y,x in zip(X,ys,xs)]).to(D)
        rgb=cut('im').float()/255;o=cut('o').float()/255;k=cut('k').long();d=cut('d').float()[:,None];st=lambda n:torch.stack([e[n] for e in X]).to(D)
        gy,gx=np.mgrid[0:P,0:P].astype(np.float32);at=torch.from_numpy(np.stack([np.stack([(gx+x+.5)/800-1,(gy+y+.5)/450-1],-1) for y,x in zip(ys,xs)]).astype(np.float32)).to(D)
        lowk=F.one_hot(st('lk'),13).permute(0,3,1,2).float();lo=st('low')
        if rng.rand()<.5: # steadiness: the light of the frame wanders a little, the look must follow smoothly
            s=float(np.exp(rng.normal(0,.05)));lo=(lo*s).clamp(0,1);rgb=(rgb*s).clamp(0,1);o=(o*s).clamp(0,1)
        y,g=M(rgb,lo,st('geo'),lowk,k,d,at);L=F.l1_loss(low(y),low(o))*4+F.l1_loss(y,o)*(1. if smooth else .5)
        L=L+.02*((g[:,:,1:]-g[:,:,:-1])**2).mean()+.02*((g[...,1:]-g[...,:-1])**2).mean()+.02*((g[...,1:,:]-g[...,:-1,:])**2).mean()
        if not smooth:
            a,b=feat(y),feat(o);L=L+sum(F.l1_loss(a[n],b[n])/b[n].abs().mean() for n in (2,4,8))*.25
            if i>N*.1: L=L-.05*C(y).mean()
        opt.zero_grad();L.backward();torch.nn.utils.clip_grad_norm_(M.parameters(),1.);opt.step();sch.step()
        if not smooth:
            z=F.relu(1-C(o)).mean()+F.relu(1+C(y.detach())).mean();oc.zero_grad();z.backward();oc.step()
        if i%100==0: turn.pause()
        if i%300==0: print(i,round(float(L),4),round(time.time()-t0),'s',flush=True)
    torch.save(M.state_dict(),f'tmp/{name}.pt');print('done',flush=True)
