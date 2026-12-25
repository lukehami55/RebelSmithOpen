import sys,glob,os
from PIL import Image,ImageDraw
fs=sys.argv[3:];n=int(sys.argv[2]);w=330;h=205
S=Image.new('RGB',(w*n,h*((len(fs)+n-1)//n)),'black')
for i,f in enumerate(fs):
    im=Image.open(f).convert('RGB');s=im.size;im.thumbnail((w,h-14));x,y=i%n*w,i//n*h
    S.paste(im,(x,y+14));ImageDraw.Draw(S).text((x+3,y+1),os.path.basename(f)[:-4]+f' {s[0]}x{s[1]}',fill='yellow')
S.save(sys.argv[1],quality=88)
