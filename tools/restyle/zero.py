# The second judge knows nothing of us: a general picture-and-words model asked "photograph or video game?", on whole views and on 1:1 crops.
import torch,numpy as np,cv2,os,sys
from transformers import CLIPModel,CLIPTokenizerFast
N='openai/clip-vit-large-patch14-336';M=None
PHOTO=['a photo taken with a phone of a street','a dashcam photo of a road','a real photograph of a neighborhood street','an unedited snapshot of a suburb','a photograph of real trees and a road']
GAME=['a video game screenshot of a street','a 3D render of a road','a computer generated image of a neighborhood street','a screenshot from a driving simulator','a CGI scene of trees and a road']
mu=torch.tensor([.48145466,.4578275,.40821073]).view(1,3,1,1);sd=torch.tensor([.26862954,.26130258,.27577711]).view(1,3,1,1)
def model():
    global M,T
    if M is None:
        M=CLIPModel.from_pretrained(N,cache_dir='weights/clip',use_safetensors=True).to('mps').eval();t=CLIPTokenizerFast.from_pretrained(N,cache_dir='weights/clip')
        with torch.no_grad():
            q=lambda L:(lambda e:e/e.norm(dim=-1,keepdim=True))(M.text_projection(M.text_model(**t(L,return_tensors='pt',padding=True).to('mps')).pooler_output)).mean(0)
            a,b=q(PHOTO),q(GAME);T=a/a.norm()-b/b.norm()
    return M,T
@torch.no_grad()
def score(im):
    ok,b=cv2.imencode('.jpg',im[...,::-1],[1,92]);im=cv2.imdecode(b,1)[...,::-1];m,t=model()
    C=[cv2.resize(im[:,x:x+900],(336,336),interpolation=cv2.INTER_AREA) for x in (0,350,700)];n=len(C)
    C+=[im[y:y+336,x:x+336] for y in (60,300,540) for x in (0,420,840,1264)]
    x=((torch.from_numpy(np.stack(C).astype(np.float32)/255).permute(0,3,1,2)-mu)/sd).to('mps')
    e=m.visual_projection(m.vision_model(x).pooler_output);e=e/e.norm(dim=-1,keepdim=True);s=(100*(e@t)).float().cpu().numpy();return float(s[:n].mean()),float(np.median(s[n:]))
if __name__=='__main__':
    import json,itertools;sys.path.insert(0,'kit');import maps,parts,turn
    os.nice(10);POSE=json.load(open('ref/pose.json'));q=sys.argv[1];turn.take();R={}
    names=parts.PARTS;combos=[()]+[(n,) for n in names]+list(itertools.combinations(names,2))+[tuple(names[:3]),tuple(names[:4]),tuple(names)]+[tuple(n for n in names if n!=k) for k in names]
    for p in POSE:
        o=f'oracle/main/{p}_{q}.png';g=f'game/main/{p}'
        if not os.path.exists(o): continue
        G,O=maps.rgb(g+'.png'),maps.rgb(o);k,d=maps.load(g);x,P=parts.split(G,O,k,d)
        R.setdefault('real',[]).append(score(maps.rgb(f'ref/{p}.png')));R.setdefault('answer',[]).append(score(O))
        for c in combos: R.setdefault('+'.join(c) or 'game',[]).append(score(parts.lay(x,P,c)))
    json.dump(R,open(f'tmp/zero_{q}.json','w'));m={k:np.mean(np.array(v),0) for k,v in R.items()};lo,hi=m['game'],m['real']
    for k,v in sorted(m.items(),key=lambda t:-t[1].sum()): print(f'whole {v[0]:5.2f} {100*(v[0]-lo[0])/(hi[0]-lo[0]):4.0f}%   crops {v[1]:5.2f} {100*(v[1]-lo[1])/(hi[1]-lo[1]):4.0f}%  {k}')
