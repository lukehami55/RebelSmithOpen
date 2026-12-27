# blender -b --factory-startup -P lift.py -- in.glb out.npz parent-regex : one vehicle out of a pack: triangles, their material's name, the mean colour of
# the picture under each triangle, and which face the open air (rays), turned to our axes (z forward unknown sign, y up).
import bpy,sys,re,random,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
src,out,keep=sys.argv[sys.argv.index('--')+1:][:3]
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=src)
V=[];F=[];K=[];UV=[];names=[];img={}
for o in sorted([o for o in bpy.context.scene.objects if o.type=='MESH' and re.search(keep,o.name)],key=lambda o:o.name):
    m=o.data;m.calc_loop_triangles();W=np.array(o.matrix_world);v=np.empty(len(m.vertices)*3);m.vertices.foreach_get('co',v);v=v.reshape(-1,3)@W[:3,:3].T+W[:3,3];n=len(m.loop_triangles)
    f=np.empty(n*3,int);m.loop_triangles.foreach_get('vertices',f);l=np.empty(n*3,int);m.loop_triangles.foreach_get('loops',l);u=np.empty(len(m.loops)*2)
    m.uv_layers[0].data.foreach_get('uv',u);u=u.reshape(-1,2)[l].reshape(-1,3,2);mt=m.materials[0];f=f.reshape(-1,3)
    if np.linalg.det(W[:3,:3])<0: f=f[:,::-1];u=u[:,::-1]
    if mt.name not in names:
        names.append(mt.name);im=next((q.image for q in mt.node_tree.nodes if q.type=='TEX_IMAGE' and q.image and any(k.to_socket.name=='Base Color' for k in q.outputs[0].links)),None);b=mt.node_tree.nodes.get('Principled BSDF')
        if im: a=np.empty(im.size[0]*im.size[1]*4,np.float32);im.pixels.foreach_get(a);img[len(names)-1]=a.reshape(im.size[1],im.size[0],4)
        print(mt.name,im and tuple(im.size),im and im.colorspace_settings.name,b and tuple(round(x,2) for x in b.inputs['Base Color'].default_value))
    F.append(f+sum(len(x) for x in V));K+=[names.index(mt.name)]*n;V.append(v);UV.append(u)
V=np.concatenate(V);F=np.concatenate(F);UV=np.concatenate(UV);K=np.array(K);C=np.full((len(F),4),.5)
rng=np.random.default_rng(1);B=rng.dirichlet((1,1,1),24)
for k,a in img.items():
    q=np.flatnonzero(K==k);uv=np.einsum('sk,tkc->tsc',B,UV[q]);h,w=a.shape[:2];x=(uv[...,0]%1*w).astype(int)%w;y=(uv[...,1]%1*h).astype(int)%h;C[q]=np.median(a[y,x],1)
T=BVHTree.FromPolygons(V.tolist(),F.tolist(),epsilon=0);random.seed(1);D=[]
while len(D)<70:
    d=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized()
    if d.z>-.12: D.append(d)
c=V[F].mean(1);N=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);L=np.linalg.norm(N,axis=1);ok=np.zeros(len(F),bool)
for i in range(len(F)):
    if L[i]<1e-12: continue
    n=Vector(N[i]/L[i]);t=V[F[i]]
    for w in ((1,1,1),(8,1,1),(1,8,1),(1,1,8),(5,5,1),(1,5,5),(5,1,5)): # a large face may hide its middle behind a rail
        k=0;p=Vector((t*np.array(w)[:,None]).sum(0)/sum(w))
        for d in D:
            if d.dot(n)<.08: continue
            if T.ray_cast(p+n*2e-4+d*2e-4,d)[0] is None: k+=1
            if k>1: break
        if k>1: ok[i]=True;break
xy=V[:,:2]-V[:,:2].mean(0);e=np.linalg.svd(xy[::7],full_matrices=False)[2]
# the long axis by the box that is smallest
best=min(np.arange(0,np.pi,np.pi/7200),key=lambda t:np.ptp(xy@[np.cos(t),np.sin(t)])*np.ptp(xy@[-np.sin(t),np.cos(t)]));ax=np.array([np.cos(best),np.sin(best)])
if np.ptp(xy@ax)<np.ptp(xy@[-ax[1],ax[0]]): ax=np.array([-ax[1],ax[0]])
z=xy@ax;x=xy@np.array([-ax[1],ax[0]]);z-=(z.min()+z.max())/2;x-=(x.min()+x.max())/2
W=np.c_[x,V[:,2]-V[:,2].min(),z]
np.savez_compressed(out,V=W,F=F,K=K,C=C,ok=ok,names=np.array(names));print('SEEN',ok.sum(),'of',len(F),'size',np.ptp(W,0).round(3))
