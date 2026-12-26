# tiers.sh lifted-name [near]: near and mid of a whole vehicle
set -e; cd "$(dirname "$0")"; n=$1; D=out
node slim.mjs $D/${n}f.msh $D/${n}hn.msh ${2:-9000} .14 .02 Permissive
PERM= WM=.1 WN=.04 node slimm.mjs $D/${n}f.msh $D/${n}hm.msh ${3:-1900}
