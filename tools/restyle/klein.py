# The second answer key: an editing model is shown the frame and asked for the photograph of it.
import sys,os,json,time,torch,numpy as np,cv2,argparse
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import turn,maps
os.nice(10)
P=argparse.ArgumentParser();P.add_argument('--in',dest='src');P.add_argument('--out');P.add_argument('--only',default='');P.add_argument('--steps',type=int,default=4);P.add_argument('--seed',type=int,default=7);P.add_argument('--tag',default='');P.add_argument('--ask',default='a');P.add_argument('--names',default='')
A=P.parse_args();os.makedirs(A.out,exist_ok=True)
from diffusers import Flux2KleinPipeline
from PIL import Image
POSE=json.load(open('ref/pose.json'))
SKY=dict(clear='clear sky, hard sun',fair='sun and white clouds',high='thin high cloud, soft sun',broken='broken cloud, soft light',grey='overcast, flat light',haze='hazy pale blue summer sky, soft sun',rained='just after rain, overcast')
def season(p): return 'a dry snowless winter day with bare trees and dull grass' if p<.2 or p>.93 else 'early spring' if p<.3 else 'late spring' if p<.45 else 'summer' if p<.72 else 'autumn'
ASK=dict(
 a="Turn this video game screenshot into a real unedited phone photograph of exactly the same scene. Keep every object, shape, position, edge and the camera exactly as they are. Only make materials and light real: {sky}, {season}. Real asphalt, real grass, real leaves, real daylight, natural colours.",
 b="The same scene, photographed for real with a phone camera from a car, {season}, {sky}. Same composition, same objects in the same places. Plain, unedited, natural colours and exposure.",
 d="Turn this computer-generated image into a real, unedited phone photograph of exactly the same street. Keep every object, shape, edge and the camera exactly in place; add nothing. {sky}, {season}. Plain daylight exposure: pale bright sky, dusty muted greens, light passing through leaves, open readable shade under the trees, grey worn asphalt. No HDR look, no added sharpness, no vivid colours.",
 e="Photograph of exactly this street, taken on an ordinary phone. {sky}, {season}. Same shapes, same places, nothing added. Muted true-to-life colours, soft open shade, pale sky.",
 c="Make this computer-generated image look like an ordinary, slightly dull street photograph from a phone. Do not move, add or remove anything. {sky}, {season}.")
jobs=[f[:-4] for f in sorted(os.listdir(A.src)) if f.endswith('.png')]
if A.only: jobs=[j for j in jobs if any(j.startswith(o) for o in A.only.split(','))]
name=lambda j,q:f"{A.out}/{j}{A.tag}_k{q}.png"
jobs=[(j,q) for j in jobs for q in A.ask.split(',') if not os.path.exists(name(j,q))]
if not jobs: sys.exit()
turn.take()
pipe=Flux2KleinPipeline.from_pretrained('weights/klein',torch_dtype=torch.bfloat16)
pipe.text_encoder.to('mps');E={}
place=lambda j:next(p for p in POSE if j.startswith(p))
with torch.no_grad():
    for k,q in {(place(j),q) for j,q in jobs}:
        p=POSE[k];E[k,q]=pipe.encode_prompt(ASK[q].format(sky=SKY[p['sky']],season=season(p['season'])),device='mps')[0]
pipe.text_encoder=None;torch.mps.empty_cache();pipe.transformer.to('mps');pipe.vae.to('mps');pipe.set_progress_bar_config(disable=True)
pipe.image_processor._resize_to_target_area=lambda i,a:i # shown at its own size: shapes stay to the pixel
print('loaded',flush=True)
for j,q in jobs:
    turn.pause();t0=time.time();img=maps.rgb(f'{A.src}/{j}.png')
    with torch.no_grad(): o=pipe(image=Image.fromarray(img[2:898]),prompt_embeds=E[place(j),q],height=896,width=1600,num_inference_steps=A.steps,guidance_scale=1.0,generator=torch.Generator('cpu').manual_seed(A.seed)).images[0]
    f=img.copy();f[2:898]=np.asarray(o.convert('RGB').resize((1600,896)));cv2.imwrite(name(j,q),f[...,::-1]);print(j,q,round(time.time()-t0,1),'s',flush=True)
