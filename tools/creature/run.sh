#!/bin/sh
# Runs one of these scripts in the sculpting environment (python 3.11 with bpy, numba, scipy, scikit-image), outside the repository.
PYTHONDONTWRITEBYTECODE=1 NUMBA_CACHE_DIR=${CREATURE_ENV:-C:/Users/lmh20/creature-venv}/nb ${CREATURE_ENV:-C:/Users/lmh20/creature-venv}/v/Scripts/python.exe "$@"
