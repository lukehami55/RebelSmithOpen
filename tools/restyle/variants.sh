#!/bin/zsh
cd ${0:h}; P=${P:-grr_2,fnl_0,lnk_0,lnk_1,A07,A18,boi_2,aus_2}
S() { ./shootall.sh --set main --nokd --only $P "$@" 2>&1 | grep -v waiting; }
AO='rebel.view.ao.configuration.intensity=1.5'
S --out ../var/lens --patch ../patch/lens.json
S --out ../var/light --patch ../patch/light.json --eval "$AO"
S --out ../var/ss --patch ../patch/lens.json --ratio 2
S --out ../var/all --patch ../patch/both.json --ratio 2 --eval "$AO"
