import sys;sys.path.insert(0,'kit');from sheets import *
src=open('kit/why.py').read();i=src.index('def shuffled');exec(src[i:src.index('def add')])
rows=[]
for p,(x0,y0) in (('grr_2',(440,130)),('lnk_1',(150,230)),('aus_2',(850,300))):
    G,O=maps.rgb(f'game/main/{p}.png'),maps.rgb(f'oracle/main/{p}_kc.png');k,d=maps.load(f'game/main/{p}');x,T=parts.split(G,O,k,d);S=T['curve']+T['kind']+T['light'];D=T['texture']+T['grain']+T['edges'];b=parts.back
    rows.append([(n,a[y0:y0+420,x0:x0+600]) for n,a in (('real',maps.rgb(f'ref/{p}.png')),('game',G),('smooth parts + NOISE exactly as strong',b(x+S+shuffled(D,k))),('smooth parts + the answer key\'s own detail',b(x+S+D)))])
sheet('sheets/6_structure_not_noise.jpg','Same strength in every place and size; only the arrangement differs. Noise goes 9 % of the way, structure 75 %',rows,600,420,['grr_2','lnk_1','aus_2'])
