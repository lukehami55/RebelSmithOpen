import sys;sys.path.insert(0,'kit');import maps,parts,cv2,os
key=sys.argv[1]
for k in sys.argv[2:]:
    g=f'game/main/{k}';kk,d=maps.load(g);x,P=parts.split(maps.rgb(g+'.png'),maps.rgb(f'oracle/main/{k}_{key}.png'),kk,d);print(k,parts.shares(x,P,kk))
    for n,c in [(n,(n,)) for n in parts.PARTS]+[('three',('curve','kind','light')),('all',parts.PARTS)]: cv2.imwrite(f'tmp/{k}_{key}_{n}.png',parts.lay(x,P,c)[...,::-1])
