#!/bin/zsh
# runs shoot.mjs again and again, one turn of at most 15 minutes each, until nothing is left
cd ${0:h}
while :; do nice -n 10 node shoot.mjs "$@"; c=$?; [ $c = 3 -o $c = 2 ] || break; sleep 45; done; echo finished $c
