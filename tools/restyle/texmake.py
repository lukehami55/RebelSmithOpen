# Ground pictures written by the image model once, on the desk: seen from straight above, flat light. Made to repeat, their slow clouds taken out.
import sys,os,torch,numpy as np,cv2;sys.path.insert(0,'kit');import turn
os.nice(10);from diffusers import Flux2KleinPipeline
F='Sharp photograph taken looking straight down, camera exactly level, overcast flat light, no shadows, no objects, evenly filled frame: '
T=dict(stone=F+'close view of two metres of an old worn grey asphalt road. Pale and dark aggregate stones of many sizes standing out of faded grey binder, small pits, a few hairline cracks.',
 road=F+'a drone view of eight metres of an old grey asphalt street surface filling the frame. Weathered, blotchy, fine wandering cracks, ravelled patches, small oil drips, tyre-polished paler areas, dust. No painted lines, no kerb.',
 lawn=F+'three metres of an ordinary mown suburban lawn. Uneven tufts, blades lying in many directions, some straw, clover, small bare gaps with soil showing, dark gaps between tufts.',
 concrete=F+'two metres of an old pale concrete sidewalk slab with no joints. Broom marks, exposed sand grains, stains, small chips, hairline cracks, dirt.')
turn.take();pipe=Flux2KleinPipeline.from_pretrained('weights/klein',torch_dtype=torch.bfloat16);pipe.text_encoder.to('mps')
with torch.no_grad(): E={k:pipe.encode_prompt(v,device='mps')[0] for k,v in T.items()}
pipe.text_encoder=None;torch.mps.empty_cache();pipe.transformer.to('mps');pipe.vae.to('mps')
for k in T:
    for s in (1,2):
        with torch.no_grad(): o=pipe(prompt_embeds=E[k],height=1024,width=1024,num_inference_steps=4,guidance_scale=1.,generator=torch.Generator('cpu').manual_seed(s)).images[0]
        o.save(f'tex/raw/{k}_{s}.png');print(k,s,flush=True)
