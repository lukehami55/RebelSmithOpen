// A tower that goes over: the whole of it turns about its foot as one, strikes the ground, crumples where it struck and
// lies there, solid, to be broken further. A tank full of water lets it go.
import * as THREE from 'three';
import {belongings,lift} from '../../world/destruction.js';
import {clamp} from '../core/math.js';
import {note} from '../../world/undo.js';
export {takeInstance,hideRow} from './bodies.js';

const AXIS=new THREE.Vector3(),M=new THREE.Matrix4(),V=new THREE.Vector3(),N=new THREE.Vector3();

export function createTopple(ctx) {
  const {world,effects,events,shells,ledger,materialFor,ruin,dirty,timers,random:R,groundCache}=ctx,list=[],lying=new Map(); // tile key -> what lies there, to put back
  /** Over toward (dx,dz). */
  function fall(b,{dx,dz}) {
    if (b.gone || b.toppling) return;
    b.toppling=true;b.gone=true;
    const tile=b.tile,R0=Math.sqrt(b.area/Math.PI),own=belongings(tile,b.id),pieces=[];
    // All of it goes over; close detail too large to carry along is let go (it would stand in the air).
    for (const {packet,triangles} of own.packets) if (!packet.patch) {if (!packet.fade || triangles.length<6000) pieces.push(lift(packet,triangles));ledger.triangles(tile,packet,triangles);ctx.erase(tile,packet,triangles);}
    pieces.push(...shells.strip(tile,b.id));
    for (const c of new Set([...b.colliders,...own.colliders])) {c.gone=true;ledger.collider(tile,c);}
    ledger.building(tile,b.id,{ring:b.ring});
    ctx.state.delete(b.id);
    if (!pieces.length) return; // nothing of it is drawn any more: there is nothing to go over
    // It goes over the edge of its footprint, on the far side from the blow.
    const g=world.groundAt(b.x+dx*R0,b.z+dz*R0,b.base+3)?.y ?? b.base,pivot=new THREE.Vector3(b.x+dx*R0*.75,g,b.z+dz*R0*.75),group=new THREE.Group();
    group.position.copy(pivot);group.name='toppling';
    for (const p of byMaterial(pieces)) {
      const geometry=new THREE.BufferGeometry();
      let o=0;
      for (const l of p.layout) {
        if (l.name==='aTag') {o+=l.size;continue;}
        const a=new l.type(p.count*l.size);
        for (let v=0;v<p.count;v++) for (let k=0;k<l.size;k++) {const q=p.data[v*p.stride+o+k]-(l.name==='position'?[pivot.x,pivot.y,pivot.z][k]:0);a[v*l.size+k]=a instanceof Float32Array?q:Math.round(q);}
        geometry.setAttribute(l.name,new THREE.BufferAttribute(a,l.size,l.normalized));
        o+=l.size;
      }
      geometry.computeBoundingSphere();
      const mesh=new THREE.Mesh(geometry,p.material==='ruin'?ruin:materialFor(p.material));
      Object.assign(mesh,{castShadow:true,receiveShadow:true,name:'toppling '+p.material});
      mesh.userData.piece=p;
      group.add(mesh);
    }
    ctx.groupOf(tile.key).add(group);
    const top=b.roof-g,tank=b.kind==='water_tower'?Math.max(top*.45,top-R0*1.6):0,t={b,group,pivot,dx,dz,angle:0,rate:.04,height:top,R0,limit:Math.PI/2-Math.atan2(R0*.6,top),water:b.kind==='water_tower'?b.level ?? b.roof-2:null,tile,tank,dent:Math.min(R0*.5,7)};
    list.push(t);
    note({run() {const i=list.indexOf(t);if (i>=0) {list.splice(i,1);t.group.parent?.remove(t.group);}}});
    events.emit('crash',{speed:9,x:pivot.x,y:g+2,z:pivot.z,kind:'pole'});
    effects.dust(pivot.x,g+.5,pivot.z,2.5,'concrete',10);
    dirty([pivot.x,pivot.y,pivot.z,t.height+t.R0+4]);
  }
  function byMaterial(pieces) {
    const map=new Map();
    for (const p of pieces) {const key=p.material+p.stride;if (!map.has(key)) map.set(key,[]);map.get(key).push(p);}
    return [...map.values()].map(l=>{const total=l.reduce((s,p)=>s+p.count,0),data=new Float32Array(total*l[0].stride);let o=0;for (const p of l) {data.set(p.data.subarray(0,p.count*p.stride),o);o+=p.count*p.stride;}return {...l[0],data,count:total};});
  }
  /** It has struck: crumple what met the ground, the rest stays as it lies; all of it becomes a patch, solid and breakable. */
  function land(t) {
    const {b,group,pivot}=t,tile=t.tile,ground=groundCache(pivot.y),id=b.id+':down',box=new THREE.Box3();
    group.updateMatrixWorld(true);
    for (const mesh of group.children) {
      const p=mesh.userData.piece,S=p.stride,m=mesh.matrixWorld,nm=new THREE.Matrix3().getNormalMatrix(m),hasN=p.layout[1]?.name==='normal';
      for (let v=0;v<p.count;v++) {
        const o=v*S;
        V.set(p.data[o]-pivot.x,p.data[o+1]-pivot.y,p.data[o+2]-pivot.z).applyMatrix4(m);
        const gy=ground(V.x,V.z),over=V.y-gy,w=Math.sin(V.x*2.1+V.z*1.3)*.5+Math.sin(V.x*.7-V.z*2.3)*.5;
        // Bent where it met the ground: the low side flattened, wrinkled, and nothing under the land. A tank full of
        // water is heavy and thin: its belly folds flat a long way up and spreads, creased.
        if (t.tank && p.data[o+1]-pivot.y>t.tank && over<t.dent) {
          const q=1-Math.max(0,over)/t.dent,ax=V.x-pivot.x,az=V.z-pivot.z,side=-ax*t.dz+az*t.dx,s=Math.sign(side)*q*q*t.dent*.22;
          V.x+=-t.dz*s;V.z+=t.dx*s;V.y=gy+.06+Math.max(0,over)*(.3+.2*(1-q))+Math.abs(w)*.3*q;
        } else if (over<1.6) V.y=gy+.05+Math.max(0,over)*.45+Math.abs(w)*.12;
        p.data[o]=V.x;p.data[o+1]=V.y;p.data[o+2]=V.z;
        if (hasN) {N.set(p.data[o+3],p.data[o+4],p.data[o+5]);const l=N.length();N.applyMatrix3(nm).normalize().multiplyScalar(l);p.data[o+3]=N.x;p.data[o+4]=N.y;p.data[o+5]=N.z;}
        box.expandByPoint(V);
      }
      shells.patchFor(tile,id,null,p,{name:p.material,material:mesh.material,like:{castShadow:true},room:p.count+300}).append(p);
      if (!lying.has(tile.key)) lying.set(tile.key,[]);
      lying.get(tile.key).push({id,piece:p,material:mesh.material,structure:null});
      mesh.geometry.dispose();
    }
    group.parent?.remove(group);
    // A body for it, so that it is hit and stood on, and a record so that it can be broken further.
    const ux=t.dx,uz=t.dz,len=t.height,w=t.R0,cx=(box.min.x+box.max.x)/2,cz=(box.min.z+box.max.z)/2,ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,c])=>[cx+ux*a*len*.5-uz*c*w,cz+uz*a*len*.5+ux*c*w]);
    const body={type:'prism',ring,y0:pivot.y-1,y1:box.max.y,kind:'building',id,material:'metal',open:true};
    tile.colliders.push(body);tile.grid=null;ledger.add(tile,[body]);
    (tile.meta.buildings ??={}).structures ??=[];
    const structure={id,kind:'wreck',material:'metal',height:box.max.y-pivot.y,floors:1,centre:[cx,(pivot.y+box.max.y)/2,cz],box:[box.min.x,pivot.y,box.min.z,box.max.x,box.max.y,box.max.z],ring,base:pivot.y,roof:box.max.y,colours:b.colours};
    tile.meta.buildings.structures.push(structure);
    for (const q of lying.get(tile.key)) if (q.id===id) q.structure=structure;
    note({run() {lying.set(tile.key,lying.get(tile.key)?.filter(q=>q.id!==id) ?? []);const all=tile.meta.buildings.structures,i=all.indexOf(structure);if (i>=0) all.splice(i,1);}});
    const far=[pivot.x+ux*len*.75,pivot.z+uz*len*.75];
    for (let k=0;k<6;k++) {const s=.3+k*.13,x=pivot.x+ux*len*s,z=pivot.z+uz*len*s;effects.dust(x,ground(x,z)+.6,z,2.4+w*.3,'concrete',8,ux*.5,uz*.5,.8,1.4);}
    effects.masonry(far[0],ground(...far)+1,far[1],0,1,0,3,'metal',null,14);
    events.emit('collapse',{x:far[0],y:pivot.y,z:far[1],size:len*.6,height:w*2,ring,material:'metal'});
    events.emit('thump',{x:far[0],y:pivot.y,z:far[1],k:1.4});
    ctx.onCrush?.(far[0],far[1],w*1.4,120);
    if (t.water!==null && t.water>pivot.y+1) { // the tank bursts: its water runs out over the ground
      const n=Math.round(140*Math.min(1.4,w/6));
      for (let k=0;k<n;k++) {const a=R()*6.283,s=2+R()*9;effects.particles.drop({x:far[0]+Math.cos(a)*w*.6,y:ground(...far)+.3+R()*w,z:far[1]+Math.sin(a)*w*.6,vx:Math.cos(a)*s,vy:1+R()*6,vz:Math.sin(a)*s,size:.4+R()*.6,sizeEnd:1.6,r:.75,g:.82,b:.88,alpha:.5,life:1.4+R(),lift:-9.8,floor:ground(...far)+.05,weak:k>n*.6});}
      for (let k=0;k<10;k++) timers.push({t:0,f:q=>{if (q<k*.25) return false;const a=R()*6.283;effects.dust(far[0]+Math.cos(a)*w,ground(...far)+.2,far[1]+Math.sin(a)*w,2+w*.3,'water',4,Math.cos(a)*2,Math.sin(a)*2,.2,1.2);return true;}});
      events.emit('splash',{x:far[0],y:ground(...far),z:far[1],speed:8,size:w*1.5});
    }
    dirty([pivot.x,pivot.y,pivot.z,t.height+t.R0+4]);
  }
  return {
    fall,
    /** A tile came back: what lay on it lies there again (what was cut from it since stays cut: its patches were cut, and are kept). */
    reapply(tile) {
      for (const q of lying.get(tile.key) ?? []) {
        shells.patchFor(tile,q.id,null,q.piece,{name:q.piece.material,material:q.material,like:{castShadow:true},room:q.piece.count+300}).append(q.piece);
        if (q.structure && !(tile.meta.buildings?.structures ?? []).some(s=>s.id===q.id)) ((tile.meta.buildings ??={}).structures ??=[]).push(q.structure);
      }
    },
    update(dt) {
      for (let i=list.length-1;i>=0;i--) {
        const t=list[i];
        t.rate+=1.5*9.81/Math.max(3,t.height)*Math.sin(Math.max(.05,t.angle))*dt;
        t.angle+=t.rate*dt;
        if (t.angle>=t.limit) {t.angle=t.limit;t.group.quaternion.setFromAxisAngle(AXIS.set(t.dz,0,-t.dx),t.angle);land(t);list.splice(i,1);continue;}
        t.group.quaternion.setFromAxisAngle(AXIS.set(t.dz,0,-t.dx),t.angle);
        // Struts and plates give as it goes.
        if (R()<dt*3*clamp(t.rate,0,1)) effects.sparks(t.pivot.x,t.pivot.y+.5,t.pivot.z,t.dx,t.dz,.6,6);
      }
    },
    get moving() {return list.length;},
    reset() {for (const t of list) t.group.parent?.remove(t.group);list.length=0;lying.clear();},
  };
}
