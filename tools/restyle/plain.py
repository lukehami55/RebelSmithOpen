# The key against the photographs, in plain numbers; medians over the same places.
import sys;sys.path.insert(0,'kit');import maps,stats,json,os,numpy as np
P=json.load(open('ref/pose.json'));K=[k for k in P if os.path.exists(f'oracle/main/{k}_ka.png')]
for lab,pat in (('real','ref/{}.png'),('game','game/main/{}.png'),('key a','oracle/main/{}_ka.png'),('key c','oracle/main/{}_kc.png')):
    R=[stats.tone(maps.rgb(pat.format(k))) for k in K];print(f'{lab:6}',' '.join(f'{c}={np.median([r[c] for r in R]):5.2f}' for c in R[0]))
