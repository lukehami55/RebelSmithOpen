#!/usr/bin/env python3
"""Turns Poly Haven sky panoramas (CC0) into the game's skies: python tools/sky-photos.py <folder with the 4k .hdr files> [name,name: only these, the others stay]

Writes public/assets/sky/<name>.webp (the upper half of the sky, its sun in the middle column and taken out, so that the only sun
is the clock's) and src/render/sky-photos.js (the same skies very small, for the light they give, and the air at their horizon).
Needs numpy and OpenCV. The game reads the pictures as ordinary 8 bit images, REACH times brighter."""
import re,sys
from pathlib import Path
import numpy as np, cv2

ROOT=Path(__file__).resolve().parent.parent
REACH=2.0          # what white in the file stands for
W,H=4096,1024      # the picture: all the way round, horizon to overhead
CELLS=(36,9)
# file, gain, clear-air tint (red, green, blue of blue sky: a panorama's own blue is thin beside what a camera records), cloud tint,
# how much of the picture's white is cloud (0: a bare sky, its white is glare).
SKIES={
 'fair':('kloofendal_48d_partly_cloudy',1.3,(.80,1.10,.98),(.975,1.0,.97),1),
 'clear':('kloofendal_43d_clear',.98,(.80,1.03,1.03),(.95,1.0,1.04),0),
 'high':('kloofendal_38d_partly_cloudy',1.22,(.72,1.02,1.18),(1.0,1.0,1.0),.8),
 'broken':('sunflowers',1.04,(.80,.98,1.22),(.98,.98,1.09),1),
 'grey1':('overcast_soil',.57,(1.0,1.0,1.03),(.97,1.0,1.05),1),
 'veil':('kloppenheim_03',1.12,(.78,1.0,1.15),(1.0,1.0,1.02),1),
 'white':('mud_road',1.4,(1.0,1.0,1.0),(1.02,1.0,.9),1),
 # a second day of the same kind (sky-kinds.js takes one or the other)
 'broken2':('farm_field',.42,(.85,1.03,1.05),(.97,1.0,1.0),1),
 'broken1':('sunflowers',1.04,(.80,.98,1.22),(.98,.98,1.09),1),
 'high2':('aristea_wreck',.48,(1.5,1.3,1.0),(.97,1.0,1.0),1),
 'grey2':('citrus_orchard_road',.55,(1.0,1.0,1.0),(1.0,1.0,1.0),1),
}
# low cloud at sunset and with holes in it, made a grey day's: how much of its colour is drawn out
DRAIN=dict(grey2=.85,broken1=.6)
# cloud that is made to tell dark from light more than its picture does (relief, sky-kinds.js) shows the blocks of a coarse file
FINE=dict(grey1=96,grey2=93,broken1=92,broken2=92)
# a sun just over the horizon leaves a smear on the cloud before it: the same rows from so many degrees beside it are laid over that
BESIDE=dict(grey2=-32)
# how much of the wide difference between its bright side and its dark one is taken out before the highlights are rolled off: else the cloud
# about a hidden sun comes out as one blank white field, while the panorama has it all
LEVEL=dict(grey2=.8)
# a hole as wide as a street's whole view would leave it a blank sky, and toward the sun a broken sky has only small dark clouds before a pale one:
# cloud from elsewhere is laid over it, with a wide soft edge (middle: degrees round from the sun, degrees up; half its width and height; how far
# round the cloud is taken from; seen from how much further off, and turned about: else the same clouds stand there twice)
HOLE=dict(grey2=(30,21,36,12,-115,1,0),broken1=(0,10,48,30,72,1.2,0),broken2=(0,12,46,28,62,1.5,1))
# the same field of cloud seen from further off, by so much: a street shows the lowest fifteen degrees of the sky, and there the panorama has only
# single small clouds; the great joined ones with their torn bright rims hang far above it. Cloud lies on a level, so nothing is bent by it
FIELD=dict(broken1=2.4,broken2=2.4)
# what a camera makes of blue sky, beside the panorama
DEEP=(.56,.86,1.14)
# with cloud about, the air between is damp and paler
PALE=dict(broken1=(.84,.92,.95),fair=(.78,.94,1.06),high=(.66,.9,1.1),broken=(.7,.92,1.08),veil=(.68,.9,1.08),broken2=(.7,.92,1.08),high2=(.66,.9,1.1),grey2=(1,1,1))
LUM=np.array([.2126,.7152,.0722],np.float32)
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))

def read(path):
 h=cv2.imread(str(path),-1)
 if h is None: raise SystemExit(f'no {path}')
 h=h[...,2::-1].astype(np.float32);n=h.shape[0]//2;u=h[:n]
 y,x=np.unravel_index(cv2.GaussianBlur(u.sum(-1),(0,0),2).argmax(),u.shape[:2])
 return np.roll(u,u.shape[1]//2-x,1),(.5-(y+.5)/(2*n))*180

def further(u,s):
 "the cloud of a sky as it stands s times as far off, on its level"
 n,w=u.shape[:2];e=np.pi/2*(1-(np.arange(3*n)+.5)/(3*n));y=((1-np.arctan2(s*np.sin(e),np.cos(e))/(np.pi/2))*n-.5).astype(np.float32);q=w//4
 return np.concatenate([cv2.resize(cv2.remap(u,np.tile(np.arange(k,k+q,dtype=np.float32),(3*n,1)),np.repeat(y[:,None],q,1),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE),(q,n),interpolation=cv2.INTER_AREA) for k in range(0,w,q)],1)

def make(src,gain,air,cloud,white,deepest=DEEP,drain=0,beside=0,level=0,hole=None,field=1):
 u,sun=read(src);n,w=u.shape[:2]
 if field!=1:
  u=further(u,field)
  sun=float(np.degrees(np.arctan(np.tan(np.radians(sun))/field)))
 if level:
  low=cv2.resize(np.minimum(u*gain@LUM,8),(512,128),interpolation=cv2.INTER_AREA);low=np.log(np.pad(np.pad(low,((60,60),(0,0)),'edge'),((0,0),(100,100)),'wrap')+1e-3)
  low=cv2.GaussianBlur(low,(0,0),11)[60:-60,100:-100];u=u*cv2.resize(np.exp((low.mean()-low)*level),(w,n),interpolation=cv2.INTER_CUBIC)[...,None]
 # The sun and the glare close about it are rolled off to the brightness of a lit cloud, colour kept.
 u=u*gain;top=u.max(-1,keepdims=True);knee=.9
 u=u*np.where(top>knee,(knee+(REACH*.98-knee)*(1-np.exp(-(top-knee)/(REACH-knee))))/np.maximum(top,1e-6),1)
 el=np.radians(90*(1-(np.arange(n)+.5)/n));az=(np.arange(w)+.5)/w*2*np.pi-np.pi
 A,E=np.meshgrid(az,el);near=np.arccos(np.clip(np.sin(E)*np.sin(np.radians(sun))+np.cos(E)*np.cos(np.radians(sun))*np.cos(A),-1,1))
 # what is left of the disc itself, and of cloud burnt out round it, is filled from about it: a bright coin would hang where no sun is
 glare=1-step(np.radians(2),np.radians(9),near)[...,None];keep=(near>np.radians(5)).astype(np.float32)[...,None]
 q=lambda m:cv2.resize(cv2.GaussianBlur(cv2.resize(m,(w//8,n//8),interpolation=cv2.INTER_AREA),(0,0),w/8/70),(w,n)).reshape(n,w,-1)
 soft=q(u*keep)/np.maximum(q(keep),1e-3);u=u+(soft-u)*glare
 if beside:
  over=((1-step(np.radians(9),np.radians(17),np.abs(A)))*(1-step(np.radians(sun+3),np.radians(sun+9),E)))[...,None]
  u=u+(np.roll(u,-round(beside/360*w),1)-u)*over
 if hole:
  a,e,rx,ry,far=np.radians(hole[:5]);over=1-step(.45,1,np.hypot((A-a)/rx,(E-e)/ry))[...,None]
  k=round(far/(2*np.pi)*w);v=further(u,hole[5]) if hole[5]!=1 else u;u=u+((np.roll(v[:,::-1],k,1) if hole[6] else np.roll(v,-k,1))-u)*over
 blue=step(*((1.15,2.2) if white else (1,1.6)),u[...,2]/np.maximum(u[...,0],.01))[...,None]
 u=u*(np.array(cloud,np.float32)*(1-blue)+np.array(air,np.float32)*blue)
 u=u+((u@LUM)[...,None]*np.array((.97,1,1.06),np.float32)-u)*drain
 # Cloud and ice burnt out about the sun leave pink behind.
 u[...,0]=np.minimum(u[...,0],u[...,1]*1.01)
 if not white:
  # A bare sky is smooth all over: its side away from the sun, brightened toward the sun by a fraction of what the panorama is. In
  # photographs of clear days the side of the sun is not much the paler, and the last wisp of ice cloud would hang there all year.
  far=np.median(np.concatenate([u[:,:W//6],u[:,-W//6:]],1),1);far=cv2.GaussianBlur(far[:,None],(1,0),1,sigmaY=6)
  rise=np.maximum(cv2.resize(u,(256,64),interpolation=cv2.INTER_AREA)@LUM,1e-3);rise=np.pad(rise,((24,24),(40,40)),'edge')
  rise=cv2.resize(cv2.GaussianBlur(rise,(0,0),9)[24:-24,40:-40],(W,H),interpolation=cv2.INTER_CUBIC)[...,None]
  gain=np.power(np.clip(rise/(far@LUM)[...,None],1,6),.3);u=far*gain+(far@LUM)[...,None]*(gain-1)*.35;blue=np.ones_like(blue)
 deep=blue*step(np.radians(1.5),np.radians(8),E)[...,None]
 u=u*(1-deep*(1-np.array(deepest,np.float32)))
 u=cv2.resize(u,(W,H),interpolation=cv2.INTER_AREA if w>=W else cv2.INTER_CUBIC)
 return np.clip(u,0,REACH),sun

def band(u,centre,spread,e0,e1):
 """the clear air between two heights: of a sky with cloud in it, the bluer part"""
 a=np.abs((np.arange(W)+.5)/W*2*np.pi-np.pi);a=a if centre=='sun' else np.pi-a
 y0,y1=int(H*(1-e1/90)),int(np.ceil(H*(1-e0/90)));v=u[y0:y1][:,a<=spread].reshape(-1,3);r=v[:,2]/(v[:,0]+.01);o=np.argsort(-r)
 return v[o[int(len(o)*.08):int(np.ceil(len(o)*.6))]].mean(0)

def main():
 only=sys.argv[2].split(',') if len(sys.argv)>2 else None;src=Path(sys.argv[1]);out=ROOT/'public/assets/sky';out.mkdir(parents=True,exist_ok=True);rows=[]
 for name,(file,gain,air,cloud,white) in SKIES.items():
  if only and name not in only: continue
  u,sun=make(src/f'{file}_puresky_4k.hdr',gain,air,cloud,white,PALE.get(name,DEEP),DRAIN.get(name,0),BESIDE.get(name,0),LEVEL.get(name,0),HOLE.get(name),FIELD.get(name,1))
  v=u/REACH;s=np.where(v<=.0031308,v*12.92,1.055*np.power(np.maximum(v,1e-9),1/2.4)-.055)*255
  rnd=np.random.default_rng(1);img=np.clip(s+rnd.uniform(-.5,.5,s.shape),0,255).round().astype(np.uint8)
  cv2.imwrite(str(out/f'{name}.webp'),img[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,FINE.get(name,86)])
  cw,ch=CELLS;small=cv2.resize(u,(cw,ch),interpolation=cv2.INTER_AREA)
  el=np.radians(90*(1-(np.arange(H)+.5)/H));k=np.sin(el)*np.cos(el);E=(u*k[:,None,None]).sum((0,1))/W/k.sum()*np.pi
  f=lambda a:'['+','.join(f'{x:.3f}'.lstrip('0').rstrip('0').rstrip('.') or '0' for x in np.asarray(a).ravel())+']'
  rows.append(f"  {name}:{{white:{white},away:{f(band(u,'far',1.4,.4,4))},toward:{f(band(u,'sun',.8,.4,4))},highAway:{f(band(u,'far',1.4,7,12))},highToward:{f(band(u,'sun',.8,7,12))},\n    cells:{f(small)}}},")
  print(name,'sun was',round(sun,1),'light',E.round(3),'lum %.2f'%(E@LUM),(out/f'{name}.webp').stat().st_size//1024,'KB')
 if only:
  p=ROOT/'src/render/sky-photos.js';js=p.read_text();end='\n};\n'
  for n,row in zip([n for n in SKIES if n in only],rows): js=re.sub(rf'\n  {n}:.*?\n.*?(?=\n)','',js).replace(end,'\n'+row+end)
  p.write_text(js,newline='\n');return
 js=f"""// Made by tools/sky-photos.py from Poly Haven panoramas (CC0). Do not edit by hand.
// white: how much of the picture's white is cloud; away and toward: clear air at the horizon, from the sun's side and the other;
// cells: the sky {CELLS[0]} round by {CELLS[1]} high (top row first, the sun in the middle), for the light it gives.
export const REACH={REACH:g},CELLS=[{CELLS[0]},{CELLS[1]}];
export const PHOTOS={{
"""+'\n'.join(rows)+'\n};\n'
 (ROOT/'src/render/sky-photos.js').write_text(js,newline='\n')
if __name__=='__main__': main()
