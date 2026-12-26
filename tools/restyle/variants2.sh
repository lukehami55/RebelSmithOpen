#!/bin/zsh
cd ${0:h}; P=${P:-grr_2,fnl_0,lnk_0,lnk_1,A07,A18,boi_2,aus_2}
S() { ./shootall.sh --set main --nokd --only $P "$@" 2>&1 | grep -v waiting; }
AO='rebel.view.ao.configuration.intensity=1.5'
S --out ../var/ground2 --patch ../patch/ground2.json --swap ../tex/set2
S --out ../var/ground2light --patch ../patch/ground2light.json --swap ../tex/set2 --eval "$AO"
