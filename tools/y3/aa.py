# Scores tools/y3/aa.mjs frames: in the 25-150 m road band, error of the game frame against the 3x supersampled reference, and
# flicker (mean |frame k+1 - frame k|) of each; excess flicker = game / reference. Also writes a zoomed strip for eyes.
import json,sys
import numpy as np
from PIL import Image
d='work/y3/aa'
rows=[]
strips=[]
for place in sys.argv[1:] or ['basslake','nwblvd','zachary']:
    b=json.load(open(f'{d}/{place}-band.json'))
    y0,y1=b['d150']-2,b['d25']
    L=lambda k,key:np.asarray(Image.open(f'{d}/{place}-{key}-{k}.png').convert('L'),dtype=np.float32)[y0:y1]
    n=6
    x1=[L(k,'x1') for k in range(n)];x3=[L(k,'x3') for k in range(n)]
    err=np.mean([np.abs(a-b).mean() for a,b in zip(x1,x3)])
    edge=[np.abs(np.diff(b,axis=1)).max(0) if False else None for b in x3]
    # paint pixels: bright in the reference (lines are white/yellow on grey asphalt)
    m=[(b>np.percentile(b,92)) for b in x3]
    perr=np.mean([np.abs(a-b)[mm].mean() for a,b,mm in zip(x1,x3,m)])
    f1=np.mean([np.abs(x1[k+1]-x1[k]).mean() for k in range(n-1)])
    f3=np.mean([np.abs(x3[k+1]-x3[k]).mean() for k in range(n-1)])
    rows.append((place,y1-y0,err,perr,f1,f3,f1/f3))
    a=Image.open(f'{d}/{place}-x1-0.png').crop((200,y0-20,1080,y1+10));r=Image.open(f'{d}/{place}-x3-0.png').crop((200,y0-20,1080,y1+10))
    s=Image.new('RGB',(a.width,a.height*2+4),(255,0,0));s.paste(a,(0,0));s.paste(r,(0,a.height+4))
    strips.append(s.resize((s.width*2,s.height*2),Image.NEAREST))
print('place band_px err_all err_paint flicker_game flicker_ref excess')
for r in rows: print('%s %d %.2f %.2f %.2f %.2f %.2f'%r)
W=max(s.width for s in strips);H=sum(s.height+8 for s in strips)
o=Image.new('RGB',(W,H),(20,20,20));y=0
for s in strips: o.paste(s,(0,y));y+=s.height+8
o.save('work/y3/sheets/s4-far-band.png')
