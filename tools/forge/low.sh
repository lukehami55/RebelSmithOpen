# low.sh class [whole|both] [low] [far] (both: half a skin, mirrored, for a body kept whole): the two farthest bodies, from a skin wrapped round the baked one
set -e; cd "$(dirname "$0")"; n=$1; w=$2; D=out; P=${PY:-python}; k=2; [ "$w" = whole ] && k=1
[ -n "$KEEP" ] || $P wrap.py $n $w
export PERM=Permissive VOTE=1; TOL=${TOL:-.06} LEAST=${LEAST:-.3} CAP=${CAP:-.45} WM=${WM:-.4} WN=.03 BOXES=$D/${n}w0.json node slimm.mjs $D/${n}w0.msh $D/${n}hl.msh $((${3:-230}/k)) | cut -c1-150
LEAST=9 WM=.3 WN=.015 node slimm.mjs $D/${n}w0.msh $D/${n}hf.msh $((${4:-120}/k)) | cut -c1-150
if [ $k = 2 ]; then $P full.py $D/${n}hl.msh $D/${n}3.msh | tail -1; $P full.py $D/${n}hf.msh $D/${n}4.msh | tail -1; else cp $D/${n}hl.msh $D/${n}3.msh; cp $D/${n}hf.msh $D/${n}4.msh; fi
if [ "$w" = both ]; then cp $D/${n}3.msh $D/${n}hl.msh; cp $D/${n}4.msh $D/${n}hf.msh; fi
