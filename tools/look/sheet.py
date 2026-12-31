# python tools/look/sheet.py list.json out.jpg [columns]: a list of [picture, words] on one sheet; the single pictures stay.
import json,sys
from PIL import Image,ImageDraw
shots=json.load(open(sys.argv[1]));columns=int(sys.argv[3]) if len(sys.argv)>3 else 4
wide=1920//columns
first=Image.open(shots[0][0]);high=round(wide*first.height/first.width)
sheet=Image.new('RGB',(wide*columns,high*-(-len(shots)//columns)))
draw=ImageDraw.Draw(sheet)
for i,(path,words) in enumerate(shots):
    x,y=i%columns*wide,i//columns*high
    sheet.paste(Image.open(path).convert('RGB').resize((wide,high),Image.LANCZOS),(x,y))
    draw.rectangle((x,y,x+8+7*len(words),y+15),fill=(0,0,0));draw.text((x+4,y+2),words,fill=(255,255,255))
sheet.save(sys.argv[2],quality=88)
