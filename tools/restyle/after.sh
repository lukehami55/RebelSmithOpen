#!/bin/zsh
cd ${0:h}/..
while pgrep -f variants2.sh >/dev/null; do sleep 5; done
venv/bin/python kit/where.py lens=var/lens/main light=var/light/main ss=var/ss/main all=var/all/main scans=var/ground2/main scanslight=var/ground2light/main > where2.log 2>&1
venv/bin/python kit/score.py var/ground2/main var/ground2light/main > score2.log 2>&1
