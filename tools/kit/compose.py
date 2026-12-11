"""Compose a kit build with the base build (non-road surfaces) into a scorer candidate dir, then score.
    python tools/kit/compose.py <place> <tag> [--base current|build] [--score] [--trip]
Base triangles of road codes inside the kit's zone are cut away (exact polygon difference); what the kit does not cover
inside the zone becomes ground. Output: work/k1/<place>/<tag>/cand/{tris.bin, meta.json}."""
import sys, os, json, subprocess, numpy as np, shapely
from shapely.ops import unary_union
RS = __import__('os').environ.get('REBELSMITH_ROOT', __import__('os').path.abspath('..'))  # the folder that holds the worktrees
sys.path.insert(0, f'{RS}/roads-l/tools/roads/vec')
import emit as REmit
place,tag=sys.argv[1],sys.argv[2]
base='build' if '--base' in sys.argv and sys.argv[sys.argv.index('--base')+1]=='build' else 'current'
W=f'work/k1/{place}/{tag}'
roots={'nwblvd':'roads-l','basslake-nw':'roads-l','zachary':'roads-l','larch':'roads-l'}
R=f'{RS}/{roots[place]}/work/rl/{place}'
meta=json.load(open(f'{R}/current/meta.json'))
cur=np.fromfile(f'{R}/{base}/tris.bin',np.float32).reshape(-1,8)
kit=np.fromfile(f'{W}/kit.bin',np.float32).reshape(-1,7)
zt=np.fromfile(f'{W}/zone.bin',np.float32).reshape(-1,6)
zone=unary_union(list(shapely.polygons(zt.reshape(-1,3,2)))).buffer(0)
ROAD=(14,20,21,22,30,31,100,101,102,103)
keep=REmit.cut_current(cur,zone,ROAD)
recs=[keep]
# kit triangles -> records with tile ids; leftover zone -> ground
kitT=kit[:,:6].astype(np.float64)
for code in np.unique(kit[:,6]).astype(int):
    recs.append(REmit.records(meta,kitT[kit[:,6]==code],code))
cover=unary_union(list(shapely.polygons(kitT[np.isin(kit[:,6].astype(int),(20,21,22,30))].reshape(-1,3,2)))).buffer(0)
left=zone.difference(cover)
if not left.is_empty:
    recs.append(REmit.records(meta,REmit.tri(left),1))
out=f'{W}/cand';os.makedirs(out,exist_ok=True)
np.concatenate(recs).astype(np.float32).tofile(f'{out}/tris.bin')
json.dump(meta,open(f'{out}/meta.json','w'))
print('cand',out,sum(len(r) for r in recs),'tris')
TAG={'nwblvd':'nwblvd@2025','basslake-nw':'basslake-nw@2025','zachary':'zachary@2022','larch':'larch@2025'}
if '--score' in sys.argv:
    subprocess.run([sys.executable,f'{RS}/roads-t2/tools/truth/score3.py',TAG[place],os.path.abspath(out),'--labels','v2','--name',tag,'--json',os.path.abspath(f'{W}/score3.json')],cwd=f'{RS}/roads-t2/tools/truth')
if '--trip' in sys.argv:
    subprocess.run([sys.executable,f'{RS}/roads-l/tools/roads/vec/score.py',place,os.path.abspath(out),os.path.abspath(f'{W}/trip')])
