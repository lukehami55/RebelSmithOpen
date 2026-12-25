// Draws once, behind the loading screen, one of everything that breaking things will draw, so that the first house to fall
// does not stop the picture while its shaders are made. Nothing of the world is touched.
import * as THREE from 'three';
import {lift} from '../../world/destruction.js';
import {isLand} from '../../world/matter.js';
import {byMaterial} from '../../game/destruction/buildings.js';
import {panels} from '../../game/destruction/panels.js';
import {buildMound} from '../../game/destruction/walls.js';
import {STRIDE} from '../../core/packets.js';

/** Returns a function that takes it all away again. */
export function rehearse({stage,destruct,discView,ring}) {
  const {world,scene,camera}=stage,group=new THREE.Group(),undo=[()=>scene.remove(group)],p=camera.position,at={x:p.x,y:p.y-40,z:p.z};
  scene.add(group);
  const guard=f=>{try {f();} catch (error) {console.warn('rehearsal',error);}};
  // The picture is drawn into a target and finished after, so programs are made for that, not for the screen.
  const target=new THREE.WebGLRenderTarget(1,1);undo.push(()=>target.dispose());
  const compile=(root,target2=scene)=>{const r=stage.renderer,was=r.getRenderTarget();r.setRenderTarget(target);try {r.compile(root,camera,target2);} finally {r.setRenderTarget(was);}};
  // A triangle of each thing walls and fittings are made of, as fallen pieces.
  guard(()=>{
    const seen=new Map(),ruin=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide}),bases=new Set([ruin]);
    for (const tile of world.tiles.values()) for (const packet of tile.packets ?? []) {
      const key=packet.material+Boolean(packet.color)+Boolean(packet.uv)+Object.keys(packet.extra ?? {}).join(),base=world.materials?.[packet.material];
      if (seen.has(key) || !packet.index?.length || isLand(packet.material) || !base?.isMaterial) continue;
      for (let t=0;t<packet.index.length/3;t++) if (packet.index[t*3]!==packet.index[t*3+1]) {seen.set(key,lift(packet,[t]));bases.add(base);break;}
    }
    destruct.wreck.warm([...bases]);
    const clusters=[...seen.values()].flatMap(piece=>panels(byMaterial([piece]),{cell:3,seed:1,limit:200}));
    const handle=clusters.length && destruct.wreck.add(clusters,{materialFor:name=>world.materials[name],ruin,ground:()=>at.y,random:()=>.5,parent:group,core:destruct.wreck.core.concrete,stuff:'concrete',move:c=>({x:c.c[0],z:c.c[2],start:0,vy:0,spin:0,sink:0,bulk:0})});
    if (handle) {for (const m of handle.meshes) m.frustumCulled=false;undo.push(()=>handle.remove());}
  });
  // A loose one of each kind of piece there is here.
  guard(()=>{
    const kinds=new Set();
    for (const tile of world.tiles.values()) for (const packet of tile.instances ?? []) if (kinds.size<70 && packet.count && !/^(veg:|car\.|wire$|light|glow|halo|pool\.light|shadow|decal|water)/.test(packet.kind)) {
      if (kinds.has(packet.kind)) continue;
      kinds.add(packet.kind);
      const row=packet.data.slice(0,STRIDE);
      row[0]=at.x;row[1]=at.y;row[2]=at.z;
      const list=destruct.bodies.loosen(packet.kind,row,{});
      for (const o of list) {o.rest=true;undo.push(()=>destruct.bodies.remove(o));}
    }
  });
  // A felled tree of each form, and its stump.
  guard(()=>{
    // Of every form there is, not only those planted yet: the plants may still be arriving.
    const plants=world.plants,forms=new Set(Object.values(plants?.kinds ?? {}).map(k=>k.form).filter(f=>f.group==='tree'));
    const rowOf=form=>{const cell=plants.cells.find(c=>c.kind.form===form && c.count);if (cell) return cell.data.slice(0,STRIDE);const row=new Float32Array(STRIDE);row.set([at.x,at.y,at.z,0,1,1,1,1,1,1,1,1]);return row;};
    for (const form of forms) {
      const object=plants.felling.object(form,rowOf(form));
      object.position.set(at.x,at.y,at.z);
      scene.add(object);
      undo.push(()=>object.userData.dispose());
    }
    plants?.felling.stump([at.x,at.y,at.z],.1,.1);
    // Every tree knocked over is drawn with leaves that can burn, near and (past 70 m from the eye, as a grown one's is) far.
    // Taken away but not disposed, so their programs are kept for them.
    for (const form of forms) for (const far of [false,true]) {
      const object=plants.felling.object(form,rowOf(form),{burn:{value:new THREE.Vector2(0,0)},far});
      object.position.set(at.x,at.y,at.z);
      scene.add(object);
      undo.push(()=>object.removeFromParent());
    }
  });
  // The heap a fallen house leaves, of the same stuff as its pieces.
  guard(()=>{
    const r=4,ring=[[at.x-r,at.z-r],[at.x+r,at.z-r],[at.x+r,at.z+r],[at.x-r,at.z+r]],ruin=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide});
    const mound=buildMound({ring,base:at.y-.3,depth:()=>1,ground:()=>at.y,top:1,material:'concrete',seed:1,id:'rehearsal:rubble'},ruin);
    mound.mesh.frustumCulled=false;
    group.add(mound.mesh);
  });
  // Every form of plant at every distance, crops' far rows among them: a long flight meets kinds the start has none of.
  guard(()=>{
    const plants=world.plants,root=plants?.group,was=[],swapped=[];
    if (!root || !stage.renderer.compile) return;
    // Each pool's own geometry is empty until it holds a plant: lend it its form's, whose attributes choose the program.
    for (const k of Object.values(plants.kinds ?? {})) k.pools.forEach((pool,i)=>{
      const g=k.form.tiers[i]?.geometry;
      if (!g) return;
      for (const m of [pool.mesh,pool.first]) if (m) {swapped.push([m,m.geometry]);m.geometry=g;}
    });
    root.traverse(o=>{was.push([o,o.visible]);o.visible=true;});
    try {compile(root);} finally {for (const [o,v] of was) o.visible=v;for (const [m,g] of swapped.reverse()) m.geometry=g;}
  });
  // Everything put out here, whether the eye looks at it or not: a felled tree's burning leaves are made below the picture.
  // A car's wheels are drawn only once one moves, as a thrown one does.
  guard(()=>{
    const was=[];
    stage.fleet?.group?.traverse(o=>{was.push([o,o.visible]);o.visible=true;});
    try {compile(scene);} finally {for (const [o,v] of was) o.visible=v;}
  });
  // The disc, with all that it throws off.
  discView.show(true);
  discView.broke({x:at.x,y:at.y,z:at.z,q:1,gain:.1,matter:'wood',tall:1,vx:0,vz:1});
  for (let k=0;k<3;k++) discView.trail.add(at.x,at.y,at.z+k,0,1,ring);
  undo.push(()=>discView.show(false));
  return ()=>{for (const f of undo) guard(f);};
}
