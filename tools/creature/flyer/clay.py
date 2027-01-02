"""The flyer in clay, before anything is baked: python tools/creature/flyer/clay.py out.png [voxel] [views] [hide]"""
import os
import sys
import bpy  # before the others: it brings its own libraries
D = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [D, os.path.dirname(D)]
import numpy as np
import sdf
import look
import parts
import sculpt

look.VIEWS.update({'top': ((0, 160, -4), (0, 30, -4.001), 62), 'front': ((0, 32, 130), (0, 31, 0), 52), 'side': ((110, 34, -4), (0, 30, -4), 50), 'hero': ((48, 18, 74), (4, 31, 4), 40),
                   'head': ((26, 40, 46), (0, 36, 22), 60), 'headside': ((38, 36, 24), (0, 36, 21), 62), 'headfront': ((6, 34, 62), (0, 35, 22), 70), 'under': ((18, 6, 60), (4, 31, 0), 34),
                   'foot': ((24, 18, 8), (5, 18, -6), 45), 'wing': ((44, 62, 44), (20, 33, -2), 45), 'chest': ((14, 20, 34), (1, 29, 6), 55), 'back': ((22, 58, -30), (2, 32, 0), 45)})
voxel = float(sys.argv[2]) if len(sys.argv) > 2 else .3
if len(sys.argv) > 4:
    _, v, f, _ = sculpt.build(voxel)
else:
    X, Y, Z = sculpt.axes(voxel)
    v, f = sculpt.mesh(sdf.grid(sdf.ALL, X, Y, Z, 8, .5), X, Y, Z)
P = parts.everything()
print(len(v), 'points,', len(P), 'parts,', sum(len(p['f']) for p in P), 'triangles of parts')
look.sheet(look.scene([dict(v=v, f=f, tint=(.2, .23, .26))] + parts.models(P), 560, 8), (sys.argv[3] if len(sys.argv) > 3 else 'top,front,side,hero,head,headside').split(','), os.path.abspath(sys.argv[1]))
