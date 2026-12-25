# The picture model draws the photograph of the game's frame: same shapes (depth and edges), from `s` of noise. Answer key only.
import sys,os,json,time,torch,numpy as np,cv2,argparse
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import turn,maps
os.nice(10)
P=argparse.ArgumentParser();P.add_argument('--in',dest='src');P.add_argument('--out');P.add_argument('--only',default='');P.add_argument('--s',default='.5');P.add_argument('--depth',type=float,default=.5);P.add_argument('--edge',type=float,default=.35);P.add_argument('--seed',type=int,default=7);P.add_argument('--tag',default='');P.add_argument('--steps',type=int,default=8)
A=P.parse_args();W=os.path.dirname(os.path.abspath(__file__))+'/../';os.makedirs(A.out,exist_ok=True)
from diffusers import ZImageControlNetModel,ZImageTransformer2DModel,AutoencoderKL
from transformers import AutoTokenizer,AutoModel
dev='mps';dt=torch.bfloat16;Z=W+'weights/zit'
SKY=dict(clear='clear blue sky, hard sunlight and deep shadows',fair='white clouds in a blue sky, sunlight',high='thin high cloud, soft sun',broken='broken grey-white clouds, soft light',grey='overcast grey sky, flat light',rained='grey rain clouds, wet road')
POSE=json.load(open(W+'ref/pose.json'))
def season(p): return 'winter, bare trees, dormant tan grass' if p<.2 or p>.93 else 'early spring' if p<.3 else 'late spring, fresh leaves' if p<.45 else 'summer, green leaves' if p<.72 else 'autumn, turning leaves'
def prompt(k):
    p=POSE[k];return f"An unedited photograph from a phone camera on a car dashboard, an ordinary street in an American town. {season(p['season'])}, {SKY[p['sky']]}. Worn asphalt with grit, stains and cracks, uneven mown grass, real trees with thousands of small leaves, houses, parked cars. Everyday, plain, unposed, natural colours, true to life, fine detail into the distance, slight sensor noise."
jobs=[f[:-4] for f in sorted(os.listdir(A.src)) if f.endswith('.png')]
if A.only: jobs=[j for j in jobs if any(j.startswith(o) for o in A.only.split(','))]
S=[float(v) for v in A.s.split(',')];name=lambda j,s:f"{A.out}/{j}{A.tag}_s{int(round(s*100)):03d}.png"
jobs=[(j,s) for j in jobs for s in S if not os.path.exists(name(j,s))]
if not jobs: sys.exit()
turn.take()
tok=AutoTokenizer.from_pretrained(Z+'/tokenizer');enc=AutoModel.from_pretrained(Z+'/text_encoder',dtype=dt).to(dev).eval();E={}
with torch.no_grad():
    for k in {next(p for p in POSE if j.startswith(p)) for j,_ in jobs}:
        t=tok.apply_chat_template([{'role':'user','content':prompt(k)}],tokenize=False,add_generation_prompt=True,enable_thinking=True)
        i=tok([t],padding='max_length',max_length=512,truncation=True,return_tensors='pt').to(dev);m=i.attention_mask.bool()
        E[k]=enc(input_ids=i.input_ids,attention_mask=m,output_hidden_states=True).hidden_states[-2][0][m[0]]
del enc;torch.mps.empty_cache()
tr=ZImageTransformer2DModel.from_pretrained(Z+'/transformer',torch_dtype=dt)
cn=ZImageControlNetModel.from_single_file(W+'weights/zcn/Z-Image-Turbo-Fun-Controlnet-Union-2.1-2602-8steps.safetensors',torch_dtype=dt)
cn=ZImageControlNetModel.from_transformer(cn,tr);tr=tr.to(dev).eval();cn=cn.to(dev).eval()
vae=AutoencoderKL.from_pretrained(Z+'/vae',torch_dtype=torch.float32).to(dev).eval();sf,sh=vae.config.scaling_factor,vae.config.shift_factor
def encode(a):
    x=torch.from_numpy(a[2:898].astype(np.float32)/127.5-1).permute(2,0,1)[None].to(dev);return (vae.encode(x).latent_dist.mode()-sh)*sf
g3=lambda a:np.repeat(a[...,None],3,2)
print('loaded',flush=True)
with torch.no_grad():
    for j,s in jobs:
        turn.pause();t0=time.time();img=maps.rgb(f'{A.src}/{j}.png');k,d=maps.load(f'{A.src}/{j}')
        x0=encode(img);C=[(w,encode(g3(m))) for w,m in ((A.depth,maps.disparity(k,d)),(A.edge,maps.edges(img,k,d))) if w>0]
        C=[(w,torch.cat([c.unsqueeze(2),torch.zeros(1,cn.config.control_in_dim-16,1,*c.shape[2:],device=dev)],1).to(dt)) for w,c in C]
        noise=torch.randn(x0.shape,generator=torch.Generator('cpu').manual_seed(A.seed)).to(dev)
        a=s/(3-2*s);n=max(3,int(np.ceil(A.steps*a))+(s<1));sig=[3*u/(1+2*u) for u in np.linspace(a,0,n+1)]
        x=(1-s)*x0+s*noise;pe=[E[next(p for p in POSE if j.startswith(p))]]
        for q,r in zip(sig[:-1],sig[1:]):
            T=torch.tensor([1-q],device=dev,dtype=torch.float32);li=list(x.to(dt).unsqueeze(2).unbind(0));B={}
            for w,c in C:
                for key,v in cn(li,T,pe,c,conditioning_scale=w).items(): B[key]=B[key]+v if key in B else v
            v=-torch.stack([o.float() for o in tr(li,T,pe,controlnet_block_samples=B)[0]],0).squeeze(2);x=x+(r-q)*v
        o=((vae.decode((x/sf+sh).float()).sample[0].permute(1,2,0).float().cpu().numpy()+1)*127.5).clip(0,255)
        f=img.copy();f[2:898]=o.round().astype(np.uint8);cv2.imwrite(name(j,s),f[...,::-1]);print(j,s,n,'steps',round(time.time()-t0,1),'s',flush=True)
