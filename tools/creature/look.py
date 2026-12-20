"""Clay and colour stills of a sculpt, before anything is baked: python look.py mesh.npz out.png [view,view] [size] [samples]"""
import sys
import numpy as np
import bpy
from mathutils import Vector

VIEWS = {  # eye, target, lens
    'front': ((0, 14, 150), (0, 28, 0), 62), 'side': ((160, 22, -12), (0, 28, -14), 62), 'back': ((-30, 40, -150), (0, 28, -10), 60),
    'hero': ((52, 6, 92), (0, 33, 0), 40), 'quarter': ((95, 30, 95), (0, 28, -8), 55), 'low': ((-22, 3, 60), (0, 36, 2), 30),
    'head': ((22, 47, 44), (0, 50, 12), 60), 'headside': ((45, 50, 14), (0, 50, 12), 60), 'headfront': ((0, 48, 52), (0, 50, 12), 60),
    'hand': ((42, 20, 26), (16, 18, 5), 60), 'foot': ((26, 8, 32), (8, 5, 1), 50), 'rear': ((45, 70, -75), (0, 34, -8), 45), 'torso': ((20, 34, 62), (3, 38, 0), 50),
}


def scene(meshes, size=900, samples=24, sun=(.5, .62, .6)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S = bpy.context.scene
    S.render.engine = 'CYCLES'
    S.cycles.device = 'CPU'
    S.cycles.samples = samples
    S.cycles.use_denoising = True
    S.cycles.max_bounces = 3
    S.render.resolution_x = S.render.resolution_y = size
    S.view_settings.view_transform = 'AgX'
    for M in meshes:
        v, f = M['v'], M['f']
        me = bpy.data.meshes.new('m')
        me.vertices.add(len(v))
        me.vertices.foreach_set('co', np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).astype('f4').ravel())
        me.loops.add(f.size)
        me.loops.foreach_set('vertex_index', f.astype('i4').ravel())
        me.polygons.add(len(f))
        me.polygons.foreach_set('loop_start', np.arange(0, f.size, 3, dtype='i4'))
        me.polygons.foreach_set('loop_total', np.full(len(f), 3, 'i4'))
        me.update()
        me.polygons.foreach_set('use_smooth', np.full(len(f), not M.get('flat', False)))
        mat = bpy.data.materials.new('m')
        mat.use_nodes = True
        b = mat.node_tree.nodes['Principled BSDF']
        b.inputs['Roughness'].default_value = .75
        b.inputs['Base Color'].default_value = (*M.get('tint', (.3, .28, .26)), 1)
        if 'c' in M:
            a = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT')
            a.data.foreach_set('color', np.concatenate([M['c'], np.ones((len(v), 1))], 1).astype('f4').ravel())
            n = mat.node_tree.nodes.new('ShaderNodeVertexColor')
            n.layer_name = 'c'
            mat.node_tree.links.new(n.outputs[0], b.inputs['Base Color'])
        if 'e' in M:
            a = me.color_attributes.new('e', 'FLOAT_COLOR', 'POINT')
            a.data.foreach_set('color', np.concatenate([M['e'], np.ones((len(v), 1))], 1).astype('f4').ravel())
            n = mat.node_tree.nodes.new('ShaderNodeVertexColor')
            n.layer_name = 'e'
            mat.node_tree.links.new(n.outputs[0], b.inputs['Emission Color'])
            b.inputs['Emission Strength'].default_value = 6
        me.materials.append(mat)
        S.collection.objects.link(bpy.data.objects.new('m', me))
    w = bpy.data.worlds.new('w')
    S.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs[0].default_value = (.45, .6, .85, 1)
    bg.inputs[1].default_value = .55
    l = bpy.data.lights.new('s', 'SUN')
    l.energy = 4.2
    l.angle = .01
    l.color = (1, .94, .84)
    o = bpy.data.objects.new('s', l)
    o.rotation_euler = Vector((sun[0], -sun[2], sun[1])).to_track_quat('Z', 'Y').to_euler()
    S.collection.objects.link(o)
    bpy.ops.mesh.primitive_plane_add(size=900)
    g = bpy.data.materials.new('g')
    g.use_nodes = True
    g.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.2, .2, .19, 1)
    bpy.context.object.data.materials.append(g)
    return S


def shoot(S, name, path):
    eye, to, lens = VIEWS[name]
    c = bpy.data.cameras.new('c')
    c.lens = lens
    c.clip_end = 2000
    o = bpy.data.objects.new('c', c)
    e, t = Vector((eye[0], -eye[2], eye[1])), Vector((to[0], -to[2], to[1]))
    o.location = e
    o.rotation_euler = (t - e).to_track_quat('-Z', 'Y').to_euler()
    S.collection.objects.link(o)
    S.camera = o
    S.render.filepath = path
    bpy.ops.render.render(write_still=True)


def sheet(S, names, out, columns=3):
    from PIL import Image
    files = []
    for n in names:
        p = out[:-4] + f'.{n}.png'
        shoot(S, n, p)
        files.append(p)
    ims = [Image.open(p).convert('RGB') for p in files]
    w, h = ims[0].size
    c = min(columns, len(ims))
    s = Image.new('RGB', (w * c, h * -(-len(ims) // c)))
    for i, im in enumerate(ims):
        s.paste(im, (i % c * w, i // c * h))
    s.save(out)
    import os
    for p in files:
        os.remove(p)


if __name__ == '__main__':
    d = np.load(sys.argv[1], allow_pickle=True)
    M = {k: d[k] for k in d.files}
    sheet(scene([M], int(sys.argv[4]) if len(sys.argv) > 4 else 700, int(sys.argv[5]) if len(sys.argv) > 5 else 16), (sys.argv[3] if len(sys.argv) > 3 else 'front,side,back,quarter,head,headside').split(','), sys.argv[2])
