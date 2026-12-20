// A piece of the town it tears loose and throws at the player: it comes in a low slow arc, large and burning at the edges, and can be
// struck in the air. What comes of it either way is told by `broke` and `home`.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {rng} from '../../core/rng.js';

export const SIZE=4.4;
/** Seconds after it reaches out until it has hold of something. */
const GRASP=2.1;
/** How far it bows upward on its way, as a share of the distance. A true arc so slow would leave by the top of the picture and come
 *  down out of the sky on the player's head: what is to be struck has to be seen all the way. */
const BOW=.1;
/** Speed now, to be at b in t seconds with such a bow, and how fast it falls off. */
export function lob(a,b,t) {
  const g=2*BOW*Math.hypot(b.x-a.x,b.z-a.z)/(t*t);
  return {x:(b.x-a.x)/t,y:(b.y-a.y)/t+g*t/2,z:(b.z-a.z)/t,g};
}
/** A corner of a building: two floors, a piece of wall with its window gone, beams sticking out, all of it broken off unevenly. */
function shape() {
  const R=rng(411),r=(a,b)=>a+R()*(b-a),parts=[];
  const add=(w,h,d,x,y,z,a=0,b=0,c=0,tone=[.36,.345,.325])=>{
    const g=new THREE.BoxGeometry(w,h,d,Math.ceil(w/1.4),1,Math.ceil(d/1.4)).toNonIndexed(),p=g.attributes.position,memo=new Map();
    for (let i=0;i<p.count;i++) {const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(2)).join();let o=memo.get(k);if (!o) memo.set(k,o=[r(-.32,.32),r(-.12,.12),r(-.32,.32)]);p.setXYZ(i,p.getX(i)+o[0],p.getY(i)+o[1],p.getZ(i)+o[2]);}
    g.deleteAttribute('uv');g.rotateX(a);g.rotateY(b);g.rotateZ(c);g.translate(x,y,z);
    const col=new Float32Array(p.count*3);
    for (let i=0;i<p.count;i+=3) {const v=r(.72,1.15);for (let k=0;k<3;k++) col.set(tone.map(t=>t*v),(i+k)*3);}
    g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();
    parts.push(g);
  };
  add(7,.7,5.4,0,-1.9,0);add(6,.6,4.8,.3,1.5,.2,.06,.05,.05);
  add(7,3.2,.6,0,-.2,-2.6,.05,0,0,[.4,.23,.17]);add(.6,3.4,4,-3.1,-.2,-.4,0,0,.06,[.4,.23,.17]);add(2.2,1.6,.5,2.2,2.6,-2.3,.1,0,.1,[.4,.23,.17]);
  for (let i=0;i<5;i++) add(.34,.4,r(3,5),r(-2.6,2.6),r(-1.6,1.4),r(1.4,2.8),r(-.2,.2),r(-.3,.3),0,[.15,.11,.09]);
  for (let i=0;i<7;i++) add(r(1,2.2),r(.6,1.3),r(1,2),r(-2.4,2.4),r(-1.4,.6),r(-1.6,1.6),r(0,3),r(0,3),0);
  const g=mergeGeometries(parts);
  for (const q of parts) q.dispose();
  return g;
}

export function createHurled({scene,effects}) {
  const geometry=shape(),material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.93,emissive:0xff5a14,emissiveIntensity:.16}),mesh=new THREE.Mesh(geometry,material);
  Object.assign(mesh,{castShadow:true,name:'hurled piece',visible:false,frustumCulled:false});
  scene.add(mesh);
  const at={id:'rock',x:0,y:0,z:0,r:5.2,state:'armoured'},v={x:0,y:0,z:0,g:0},axis=new THREE.Vector3(.5,.3,.8).normalize(),body=[{part:'rock',ax:0,ay:0,az:0,bx:0,by:0,bz:0,r:SIZE}];
  const R=Math.random,r=(a,b)=>a+R()*(b-a);
  let left=0,clock=0,held=0,flying=false,goal=null,hand=null,whole=1;
  return {
    /** Where it is, as a spot to strike; none while there is nothing to see of it. */
    get spot() {return at.state==='open' && mesh.visible?at:null;},
    get flying() {return flying;},
    get volumes() {if (!flying) return null;const b=body[0];b.ax=b.bx=at.x;b.ay=b.by=at.y;b.az=b.bz=at.z;return body;},
    /** It reaches for it. claw(): where its hand is. */
    reach(claw) {hand=claw;held=0;at.state='open';Object.assign(at,claw());flying=false;mesh.visible=false;},
    /** It is off: to `to` (a function, the player moves) in `seconds`. */
    loose(to,seconds) {if (at.state!=='open') return;if (hand) Object.assign(at,hand());hand=null;goal=to;left=whole=seconds;flying=true;mesh.visible=true;mesh.position.set(at.x,at.y,at.z);},
    /** Struck, or let go of: it is no more. */
    take() {const was=flying;at.state='armoured';flying=false;mesh.visible=false;hand=goal=null;return was;},
    update(dt) {
      if (hand && at.state==='open') {
        Object.assign(at,hand());
        // Torn loose: from then on it is seen in the claw, and can be struck there.
        if ((held+=dt)>GRASP) {
          if (!mesh.visible) {mesh.visible=true;v.x=v.y=v.z=0;for (let i=0;i<16;i++) effects.debris.piece('chunk',{x:at.x+r(-3,3),y:at.y+r(-3,1),z:at.z+r(-3,3),vx:r(-6,6),vy:r(-2,5),vz:r(-6,6),size:[r(.3,.9),r(.2,.4),r(.3,.7)],color:[.3,.29,.27],life:16},R);}
          mesh.position.set(at.x,at.y,at.z);mesh.rotateOnAxis(axis,dt*.25);
        }
        return;
      }
      if (!flying) return;
      left=Math.max(.02,left-dt);
      // It is thrown to where the player is, not to where they were.
      Object.assign(v,lob(at,goal(),left));
      at.x+=v.x*dt;at.y+=v.y*dt-v.g/2*dt*dt;at.z+=v.z*dt;
      mesh.position.set(at.x,at.y,at.z);mesh.rotateOnAxis(axis,dt*1.15);
      for (clock+=dt;clock>.028;clock-=.028) {
        effects.smoke({x:at.x+r(-2,2),y:at.y+r(-1.5,1.5),z:at.z+r(-2,2),vx:v.x*.12,vy:v.y*.1,vz:v.z*.12,size:r(1,1.8),sizeEnd:r(3.4,5.4),r:.3,g:.285,b:.265,r2:.5,g2:.49,b2:.47,alpha:.34,life:r(1.2,2.2),drag:1,spin:r(-.6,.6),wind:.5,fadeIn:.05,heat:.35});
        if (R()<.4) effects.particles.fire({x:at.x+r(-2.5,2.5),y:at.y+r(-2,2),z:at.z+r(-2.5,2.5),vx:v.x*.4,vy:v.y*.3,vz:v.z*.4,size:.28,sizeEnd:.06,r:3.4,g:1.5,b:.3,life:r(.5,1.1),lift:-6,drag:.5,fadeIn:.02,stretch:.08});
        if (R()<.2) effects.debris.piece('chunk',{x:at.x,y:at.y-1.5,z:at.z,vx:v.x*.6+r(-2,2),vy:v.y*.5,vz:v.z*.6+r(-2,2),size:[r(.2,.6),r(.15,.3),r(.2,.5)],color:[.3,.29,.27],life:12},R);
      }
    },
    /** 0…1 of its way. */
    get progress() {return flying?1-left/whole:0;},
    get arrived() {return flying && left<=.03;},
    /** Blown apart where it is. near: before the player's face, where a ball of fire would be all there is to see. */
    burst(dx=0,dz=0,near=false) {
      if (!near) effects.explosion(at.x,at.y,at.z,9,{kind:'fuel'});
      for (let i=0;i<46;i++) {const a=R()*6.283,e=r(-.5,1.2),s=r(6,24),big=r(.4,1.7);effects.debris.piece(i%3?'chunk':'slab',{x:at.x+r(-2,2),y:at.y+r(-1.5,1.5),z:at.z+r(-2,2),vx:Math.cos(a)*Math.cos(e)*s+v.x*.3+dx*14,vy:Math.sin(e)*s+4,vz:Math.sin(a)*Math.cos(e)*s+v.z*.3+dz*14,size:[big,big*.4,big*.8],color:i%4?[.3,.29,.27]:[.3,.16,.12],life:28,trail:i%4===0?1.6:0},R);}
      for (let i=0;i<16;i++) {const a=R()*6.283,s=r(4,14);effects.smoke({x:at.x,y:at.y,z:at.z,vx:Math.cos(a)*s,vy:r(-3,8),vz:Math.sin(a)*s,size:r(2,3.4),sizeEnd:r(8,13),r:.4,g:.38,b:.35,r2:.6,g2:.58,b2:.55,alpha:.5,life:r(2,3.6),drag:1.5,spin:r(-.5,.5),wind:.5,fadeIn:.04});}
    },
    clear() {at.state='armoured';flying=false;mesh.visible=false;hand=goal=null;},
    rehearse(on,p=null) {mesh.visible=on;if (p) mesh.position.set(p.x,p.y,p.z);},
  };
}
