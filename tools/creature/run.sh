#!/bin/sh
# Runs one of these scripts in the sculpting environment (python 3.11 with bpy, numba, scipy, scikit-image): CREATURE_ENV, else .venv beside
# these scripts (git ignores it). The .mjs tools find it the same way.
ENV=${CREATURE_ENV:-$(dirname "$0")/.venv}
PYTHONDONTWRITEBYTECODE=1 NUMBA_CACHE_DIR="$ENV/nb" "$ENV/v/Scripts/python.exe" "$@"
