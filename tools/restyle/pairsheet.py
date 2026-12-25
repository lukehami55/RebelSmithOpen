# pairsheet.py OUT H name=path ... rows separated by '/': labelled rows of pictures
import sys
from PIL import Image,ImageDraw,ImageFont
out,h=sys.argv[1],int(sys.argv[2]);rows=[[]]
for a in sys.argv[3:]:
    if a=='/': rows.append([]);continue
    n,p=a.split('=',1);box=None
    if '@' in p: p,b=p.split('@');box=[int(v) for v in b.split(',')]
    im=Image.open(p).convert('RGB')
    if box: im=im.crop((box[0],box[1],box[0]+box[2],box[1]+box[3]))
    im=im.resize((round(im.width*h/im.height),h),Image.LANCZOS) if im.height!=h else im
    rows[-1].append((n,im))
f=ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',max(13,h//26));t=max(18,h//20)
S=Image.new('RGB',(max(sum(i.width+4 for _,i in r) for r in rows),(h+t)*len(rows)),(16,16,16));D=ImageDraw.Draw(S)
for y,r in enumerate(rows):
    x=0
    for n,i in r: S.paste(i,(x,y*(h+t)+t));D.text((x+4,y*(h+t)+1),n,fill='white',font=f);x+=i.width+4
S.save(out,quality=92)
