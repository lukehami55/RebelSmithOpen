# tiers.sh lifted-name [near]: near and mid of a whole vehicle
set -e; cd "$(dirname "$0")"; n=$1; D=out
node slim.mjs $D/${n}f.msh $D/${n}hn.msh ${2:-6900} .14 .02 Permissive
PERM= WM=.1 WN=.12 node slimm.mjs $D/${n}f.msh $D/${n}hm.msh ${3:-1160}
bash low.sh $n whole $4 $5
VIEWS=${VIEWS:-"f:-3.6,1.6,4.6:-.1,.8,.1:36 h:0,1.6,9:0,.8,0:17 r:-3.6,1.65,-4.7:-.1,.8,-.15:37"}
${PY:-python} fast.py $n.jpg real "$VIEWS" ${n}hn.msh+${n}w.msh ${n}hm.msh+${n}w.msh ${n}3.msh+${n}w.msh ${n}4.msh+${n}w.msh
