# The proof sheets: real | game | each part alone | all, with credits.
import sys,json,os;sys.path.insert(0,'kit');import numpy as np,cv2,maps,parts
from PIL import Image,ImageDraw,ImageFont
P=json.load(open('ref/pose.json'));F=lambda s:ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',s)
def sheet(out,title,rows,w,h,ps):
    W=max(len(r) for r in rows)*(w+6)-6;S=Image.new('RGB',(W,44+len(rows)*(h+26)+26),(14,14,14));D=ImageDraw.Draw(S);D.text((8,8),title,fill='white',font=F(24))
    for y,r in enumerate(rows):
        for x,(n,a) in enumerate(r):
            if a.shape[1]!=w: a=cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA)
            S.paste(Image.fromarray(a),(x*(w+6),44+y*(h+26)+24));D.text((x*(w+6)+4,44+y*(h+26)+2),n,fill=(255,225,120),font=F(18))
    by=', '.join(dict.fromkeys(P[p]['by'] for p in ps));D.text((8,S.height-22),f'Photographs: Mapillary, {by}, CC BY-SA 4.0 (straightened and cropped). Map data: OpenStreetMap contributors, Overture Maps, USGS, USDA. Answer key: FLUX.2 klein 4B over the game frame. This sheet: CC BY-SA 4.0.',fill=(170,170,170),font=F(14))
    S.save(out,quality=88);print(out,S.size)
def nine(p,q='c'):
    G,O=maps.rgb(f'game/main/{p}.png'),maps.rgb(f'oracle/main/{p}_k{q}.png');k,d=maps.load(f'game/main/{p}');x,T=parts.split(G,O,k,d);b=parts.back
    N=dict(curve='1 one curve',kind='2 colour per thing',light='3 soft local light',texture='4 detail 2-16 px',grain='5 finest grain',edges='6 edges')
    return [('real',maps.rgb(f'ref/{p}.png')),('game',G)]+[(N[n]+' alone',b(x+T[n])) for n in parts.PARTS]+[('all but 4 and 5',b(x+sum(T[n] for n in parts.PARTS if n not in('texture','grain')))),('4 + 5, the best pair: 42 % of the way',b(x+T['texture']+T['grain'])),('1 + 2 + 3, all a smooth look can do: -1 %',b(x+T['curve']+T['kind']+T['light'])),('all = answer key: 73 % of the way',O)]
if __name__=='__main__':
    pass
if __name__=='__main__':
    grid=lambda L,n:[L[i:i+n] for i in range(0,len(L),n)];cut=lambda L,x,y,w,h:[(n,a[y:y+h,x:x+w]) for n,a in L]
    A=nine('grr_2');sheet('sheets/1_parts_whole_grr_2.jpg','Which part makes it real? One part at a time over the same game frame',grid(A,4),800,450,['grr_2'])
    sheet('sheets/2_parts_crop_grr_2.jpg','The same at 1:1',grid(cut(A,440,130,600,420),4),600,420,['grr_2'])
    B=nine('lnk_1');sheet('sheets/3_parts_crop_lnk_1.jpg','Another place at 1:1',grid(cut(B,150,230,600,420),4),600,420,['lnk_1'])
    I=lambda f:maps.rgb(f);ps=['A07','aus_2','fnl_0','lnk_0'];sheet('sheets/4_real_game_answer.jpg','Real | game | answer key, whole views',[[('real '+p,I(f'ref/{p}.png')),('game',I(f'game/main/{p}.png')),('answer key',I(f'oracle/main/{p}_kc.png'))] for p in ps],1000,562,ps)
