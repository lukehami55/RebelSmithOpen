# score.py DIR DIR ... : the untrained judge on whole folders of frames (same places in each), against the photographs and the game.
import sys,os,glob;sys.path.insert(0,'kit');import numpy as np,maps,zero
os.nice(10);import turn;turn.take();D=sys.argv[1:];ps=[p for p in [os.path.basename(f)[:-4] for f in sorted(glob.glob(D[0]+'/*.png')) if '.big' not in f] if all(os.path.exists(f'{d}/{p}.png') for d in D)]
s=lambda f:np.mean([zero.score(maps.rgb(f.format(p))) for p in ps],0)
hi=s('ref/{}.png');lo=s('game/main/{}.png');print(len(ps),'places','real',hi.round(2),'game',lo.round(2))
for d in D: v=s(d+'/{}.png');print(d,v.round(2),(100*(v-lo)/(hi-lo)).round().astype(int),'%')
