# one.sh class [near triangles] [mid]: bake both tiers, then post.sh
set -e; cd "$(dirname "$0")"; P=${PY:-python}
$P car.py $1 .016; $P car.py $1 .028 mid
bash post.sh "$@"
