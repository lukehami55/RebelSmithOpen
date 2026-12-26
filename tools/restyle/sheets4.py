import sys;sys.path.insert(0,'kit');from sheets import *;import hand
rows=[]
for p,(x,y) in (('grr_2',(440,130)),('lnk_0',(700,250)),('A18',(700,200)),('aus_2',(850,300))):
    k,_=maps.load(f'game/main/{p}');G=maps.rgb(f'game/main/{p}.png');rows.append([(n,a[y:y+420,x:x+600]) for n,a in (('real '+p,maps.rgb(f'ref/{p}.png')),('game',G),('hand-made grade',hand.grade(G,k)),('learned smooth look',maps.rgb(f'learned/{p}_smooth.png')),('learned look + 5 layers for detail',maps.rgb(f'learned/{p}_fine.png')),('answer key',maps.rgb(f'oracle/main/{p}_kc.png')))])
sheet('sheets/7_learned_look.jpg','Learned looks on places never seen in training: 2 to 4 % of the way, and they flicker; the hand-made grade is steady but no nearer',rows,600,420,['grr_2','lnk_0','A18','aus_2'])
