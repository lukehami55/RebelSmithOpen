"""Compares a generated top view with the USDA photo of the same ground.
verify-air.py DIR NAME N            -> NAME-air.jpg, NAME-bare.jpg and one JSON line of agreement figures
verify-air.py DIR NAME street I BY  -> NAME-street<I>.jpg, photo beside game
"""
import json,sys,os
import numpy as np
from PIL import Image,ImageDraw,ImageFont
folder,name=sys.argv[1:3]
path=lambda s:os.path.join(folder,f'{name}-{s}')
try: font=ImageFont.truetype('segoeui.ttf',20)
except OSError: font=ImageFont.load_default()
def sheet(images,labels,out,w=640):
    hs=[round(im.height*w/im.width) for im in images];h=max(hs)
    s=Image.new('RGB',(w*len(images),h+30),'#0b0c0e');d=ImageDraw.Draw(s)
    for i,(im,l) in enumerate(zip(images,labels)):
        s.paste(im.convert('RGB').resize((w,hs[i]),Image.LANCZOS),(i*w,30));d.text((i*w+8,3),l,fill='#f5f7fa',font=font)
    s.save(out,quality=88)
if sys.argv[3]=='street':
    i,by=sys.argv[4:6]
    a=Image.open(path(f'street{i}-photo.jpg'));b=Image.open(path(f'street{i}-game.png'))
    sheet([a,b],[f'Photo: {by}','Generated'],path(f'street{i}.jpg'),800);sys.exit()
n=int(sys.argv[3])
full,bare=Image.open(path('full.png')),Image.open(path('bare.png'))
grid=np.array(list(open(path('classes.txt')).read().strip())).reshape(n,n)
result={}
if os.path.exists(path('photo.png')):
    photo=Image.open(path('photo.png')).convert('RGB')
    rgb=np.asarray(photo.resize((n,n),Image.BOX)).astype(float)
    if os.path.exists(path('infra.png')):
        cir=np.asarray(Image.open(path('infra.png')).convert('RGB').resize((n,n),Image.BOX)).astype(float)
        ndvi=(cir[...,0]-cir[...,1])/(cir[...,0]+cir[...,1]+1)
        nir=cir[...,0]
    else:
        ndvi=(2*rgb[...,1]-rgb[...,0]-rgb[...,2])/(rgb.sum(-1)+1)*2;nir=rgb[...,1]
    lum=rgb.mean(-1);chroma=(rgb.max(-1)-rgb.min(-1))/np.maximum(30,rgb.max(-1))
    # What the photo plainly shows. Everything else is left out of the score.
    green=ndvi>np.percentile(ndvi,50)*.5+.12
    pave=(~green)&(chroma<.17)&(lum>45)
    dark=(nir<38)&(lum<75)
    # Texture: crowns are rough and darker than lawn.
    fine=np.asarray(photo.convert('L').resize((n*4,n*4),Image.BOX)).astype(float).reshape(n,4,n,4).std((1,3))
    crown=green&(fine>9)&(lum<np.percentile(lum[green],55) if green.any() else False)
    lawn=green&~crown
    r=grid=='r';b=grid=='b';w=grid=='w';t=grid=='t';g=grid=='g'
    hard=r|b
    iou=lambda p,q:round(float((p&q).sum()/max(1,(p|q).sum())),2)
    result['pavement']=round(float((pave&hard).sum()/max(1,pave.sum())),2)          # of seen pavement or roof, built as such
    result['extra']=round(float((lawn&r).sum()/max(1,r.sum())),2)                   # built pavement the photo shows as grass
    result['building']=round(float((b&~green).sum()/max(1,b.sum())),2)
    result['water']=iou(dark,w) if w.sum()+dark.sum()>n*n*.01 else None
    result['trees']=round(float((crown&t).sum()/max(1,crown.sum())),2)
    # Whole crowns, not their rims: green and clearly darker than the turf here, over a 4.5 m patch.
    def around(m):
        q=np.pad(m.astype(float),1,mode='edge');return sum(q[1+j:1+j+n,1+i:1+i+n] for j in(-1,0,1) for i in(-1,0,1))/9
    soft=around(lum);turf=np.percentile(soft[green],65) if green.any() else 120
    mass=around(green&(soft<turf*.84))>.6;open_=around(green&(soft>turf*.94))>.75
    result['crowns']=round(float((mass&t).sum()/max(1,mass.sum())),2)               # of whole crowns in the photo, built as trees
    result['crownsFalse']=round(float((open_&t).sum()/max(1,t.sum())),2)            # of built crowns, over plainly open turf
    judged=pave|lawn|crown|(dark&w)
    good=(pave&hard)|(lawn&(g|t))|(crown&(t|g))|(dark&w)
    result['agreement']=round(float(good.sum()/max(1,judged.sum())),2)
    view=np.zeros((n,n,3),np.uint8);view[...]=40
    view[good&judged]=(58,64,71)
    view[pave&g]=(255,90,60)        # missing pavement
    view[lawn&r]=(255,210,60)       # pavement on grass
    view[lawn&b]=(255,60,200)       # building on grass
    view[crown&(r|b)]=(120,160,255) # crown over built (often fine)
    view[pave&t]=(160,255,90)       # tree over pavement
    view[dark&~w&~t]=(60,120,255)   # missing water
    agree=Image.fromarray(view).resize((900,900),Image.NEAREST)
    sheet([photo,full,agree],['USDA photo','Generated','red: missing pavement  yellow: paved grass  green: tree on pavement  blue: missing water'],path('air.jpg'))
    sheet([photo,bare],['USDA photo','Generated, vegetation off'],path('bare.jpg'),900)
else:
    sheet([full,bare],['Generated','Vegetation off'],path('air.jpg'))
print(json.dumps(result))
