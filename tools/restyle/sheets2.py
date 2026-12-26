import sys;sys.path.insert(0,'kit');from sheets import *;sys.argv=['x','c']
def variants(p):
    V=[('real',f'ref/{p}.png'),('game',f'game/main/{p}.png'),('lens softness off','var/lens/main/%s.png'%p),('softness off + 4x samples','var/ss/main/%s.png'%p),('lighter leaves, paler sky, wider exposure','var/light/main/%s.png'%p),('those three together','var/all/main/%s.png'%p),('scanned asphalt and grass (CC0)','var/ground2/main/%s.png'%p),('answer key',f'oracle/main/{p}_kc.png')]
    return [(n,maps.rgb(f)) for n,f in V]
A,B=variants('grr_2'),variants('fnl_0');sheet('sheets/5_changed_in_the_game.jpg','The causes changed in the game itself: no single one, nor all light and lens fixes together, moves either judge',[A[:4],A[4:],[(n,a[450:900,380:1180]) for n,a in B[:4]],[(n,a[450:900,380:1180]) for n,a in B[4:]]],800,450,['grr_2','fnl_0'])
