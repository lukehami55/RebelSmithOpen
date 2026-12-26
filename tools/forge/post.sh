# post.sh class [near triangles] [mid] [normal weight, .18; .12 for pickupn, or its hood seam opens]: thin what is baked, mirror, stand on wheels, a quick look -> data/forge/<class>.jpg
set -e; cd "$(dirname "$0")"; n=$1; P=${PY:-python}; D=out
node slim.mjs $D/${n}h.msh $D/${n}hn.msh $((${2:-6900}/2)) ${4:-.18} .02 Permissive; PERM= WM=.1 WN=.12 node slimm.mjs $D/${n}m.msh $D/${n}hm.msh $((${3:-1160}/2))
$P full.py $D/${n}hn.msh $D/${n}1.msh; $P full.py $D/${n}hm.msh $D/${n}2.msh; $P stand.py $n; bash low.sh $n
$P fast.py $n.jpg clay "${VIEWS:-f:-3.6,1.6,4.6:-.1,.8,.1:36 s:-6.2,1.35,.05:0,.8,-.02:44 r:-3.6,1.65,-4.7:-.1,.8,-.15:37}" ${n}1.msh+${n}w.msh ${n}2.msh+${n}w.msh ${n}3.msh+${n}w.msh ${n}4.msh+${n}w.msh
