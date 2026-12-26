#!/bin/zsh
cd ${0:h}/..; P=venv/bin/python
$P kit/texmake.py > tex.log 2>&1
$P kit/klein.py --in game/views --out oracle/views --ask c --only $1 > or6.log 2>&1
$P kit/klein.py --in game/main --out oracle/main --ask d --only grr_2,fnl_0,A07,aus_2,lnk_1,A18 > or5.log 2>&1
