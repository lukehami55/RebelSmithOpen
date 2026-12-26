#!/bin/zsh
cd ${0:h}/..; P=venv/bin/python

$P kit/train.py c fine --steps 2400 > tr2.log 2>&1
$P kit/look.py smooth:smooth fine > look.log 2>&1
