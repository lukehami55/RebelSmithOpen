"""side-by-side.py OUT.jpg LABEL=DIR LABEL=DIR ...  Rows are the shared poses, columns the builds."""
import sys
from PIL import Image,ImageDraw,ImageFont
out=sys.argv[1]; cols=[a.split('=',1) for a in sys.argv[2:]]
names=['residential','arterial','junction','junctionAir','neighborhood','drone','housefront','retail']
W,H=800,450
sheet=Image.new('RGB',(W*len(cols),36+(H)*len(names)),'#10242b')
d=ImageDraw.Draw(sheet)
try: font=ImageFont.truetype('segoeui.ttf',22)
except OSError: font=ImageFont.load_default()
for c,(label,folder) in enumerate(cols):
    d.text((c*W+12,4),label,fill='#eaf2f0',font=font)
    for r,n in enumerate(names):
        try: im=Image.open(f'{folder}/{n}.png').convert('RGB').resize((W,H),Image.LANCZOS)
        except OSError: continue
        sheet.paste(im,(c*W,36+r*H))
sheet.save(out,quality=86)
