// A piece of the town it tears loose and throws at the player: it comes in a low slow arc, shedding dust and bricks, and can be
// struck in the air. What comes of it either way is told by `broke` and `home`.
import * as THREE from 'three';
import {torn,courses,cast} from './masonry.js';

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
/** The piece itself: a corner of a house (masonry.js) in what it is made of. */
export function createPiece() {
  const group=new THREE.Group(),shapes=torn(),put=({color,height,size},repeat=1)=>[color,height].map((data,i)=>{
    const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
    t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;
    if (!i) t.colorSpace=THREE.SRGBColorSpace;
    return t;
  });
  const [wall,deep]=put(courses()),[grey,rough]=put(cast());
  const made={
    brick:new THREE.MeshStandardMaterial({map:wall,bumpMap:deep,bumpScale:2.2,vertexColors:true,roughness:.94}),
    stone:new THREE.MeshStandardMaterial({map:grey,bumpMap:rough,bumpScale:1.6,vertexColors:true,roughness:.95}),
    matter:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8}),
  };
  // Its shaded side takes the light of the sky and of the street below it: against the bright sky it would be a black shape.
  for (const m of Object.values(made)) {m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*.13;');};m.customProgramCacheKey=()=>'hurled';}
  for (const [k,g] of Object.entries(shapes)) {const m=new THREE.Mesh(g,made[k]);Object.assign(m,{castShadow:true,receiveShadow:true,frustumCulled:false,name:'hurled '+k});group.add(m);}
  group.name='hurled piece';
  return group;
}

export function createHurled({scene,effects}) {
  const mesh=createPiece();
  mesh.visible=false;
  scene.add(mesh);
  const at={id:'rock',x:0,y:0,z:0,r:5.2,state:'armoured'},v={x:0,y:0,z:0,g:0},axis=new THREE.Vector3(.5,.3,.8).normalize(),body=[{part:'rock',ax:0,ay:0,az:0,bx:0,by:0,bz:0,r:SIZE}];
  const R=Math.random,r=(a,b)=>a+R()*(b-a);
  /** Something of it comes off, near where it is: mostly bricks, one by one or still in a lump, now and then concrete or a board. */
  function shed(vx,vy,vz,off=2.6,life=12) {
    const k=R(),lump=r(.16,.5),[size,color]=k<.62?[[.21,.07,.1],[.3,.145,.1].map(c=>c*r(.7,1.1))]:k<.8?[[lump,lump*.55,lump*.6],[.27,.135,.1]]:k<.95?[[lump*.8,lump*.5,lump*.7],[.33,.32,.3]]:[[r(.5,1.3),.03,.13],[.2,.12,.065]];
    effects.debris.piece(k<.95?'chunk':'slab',{x:at.x+r(-off,off),y:at.y+r(-off,off*.6),z:at.z+r(-off,off),vx,vy,vz,size,color,life},R);
  }
  /** The dust of plaster and mortar that blows off it. */
  const dust=(vx,vy,vz,off=2.4)=>effects.smoke({x:at.x+r(-off,off),y:at.y+r(-off,off)*.8,z:at.z+r(-off,off),vx:vx+r(-1,1),vy:vy+r(-1,.6),vz:vz+r(-1,1),size:r(.5,1.3),sizeEnd:r(2.6,4.8),r:.37,g:.345,b:.31,r2:.47,g2:.45,b2:.42,alpha:r(.15,.32),life:r(1,2.3),drag:1.1,lift:-.5,spin:r(-.6,.6),wind:.5,fadeIn:.06});
  /** The turn it takes on its way, chosen as it leaves the claw: a second before it is there its torn side is to the player, the rooms open. */
  const turn={axis:new THREE.Vector3(0,1,0),rate:0},TORN=[new THREE.Vector3(.82,.26,-.12).normalize(),new THREE.Vector3(0,1,0)],basis=(out,a,up)=>{const s=new THREE.Vector3().crossVectors(up,a).normalize();return out.makeBasis(s,new THREE.Vector3().crossVectors(a,s),a);};
  function tumble(to,seconds) {
    const from=new THREE.Vector3(to.x-at.x,to.y-at.y,to.z-at.z).normalize(),up=new THREE.Vector3(0,1,0).applyAxisAngle(from,R()<.5?.42:-.42),own=basis(new THREE.Matrix4(),...TORN),want=basis(new THREE.Matrix4(),from,up).multiply(own.transpose());
    const q=new THREE.Quaternion().setFromRotationMatrix(want).multiply(mesh.quaternion.clone().invert());if (q.w<0) q.set(-q.x,-q.y,-q.z,-q.w);
    const angle=2*Math.acos(Math.min(1,q.w)),l=Math.hypot(q.x,q.y,q.z),time=Math.max(.8,seconds-1),far=angle-2*Math.PI;
    turn.axis.set(...(l>1e-4?[q.x/l,q.y/l,q.z/l]:[0,1,0]));
    // The short way round or the long one, whichever is nearer to a heavy, steady roll.
    const pace=a=>Math.abs(Math.abs(a)/time-1);turn.rate=(pace(angle)<pace(far)?angle:far)/time;
  }
  let left=0,clock=0,held=0,flying=false,goal=null,hand=null,whole=1,size=1,gone=0;
  return {
    /** Where it is, as a spot to strike; none while there is nothing to see of it. */
    get spot() {return at.state==='open' && mesh.visible?at:null;},
    get flying() {return flying;},
    get volumes() {if (!flying) return null;const b=body[0];b.ax=b.bx=at.x;b.ay=b.by=at.y;b.az=b.bz=at.z;return body;},
    /** It reaches for it. claw(): where its hand is. */
    reach(claw) {hand=claw;held=gone=0;size=1;mesh.scale.setScalar(1);at.state='open';Object.assign(at,claw());flying=false;mesh.visible=false;},
    /** It is off: to `to` (a function, the player moves) in `seconds`. */
    loose(to,seconds,big=1) {if (at.state!=='open') return;size=big;at.r=5.2*Math.max(1,big);body[0].r=SIZE*Math.max(1,big);if (hand) Object.assign(at,hand());hand=null;goal=to;left=whole=seconds;flying=true;mesh.visible=true;mesh.position.set(at.x,at.y,at.z);tumble(to(),seconds);},
    /** Struck, or let go of: it is no more. */
    take() {gone=0;const was=flying;at.state='armoured';flying=false;mesh.visible=false;hand=goal=null;return was;},
    update(dt) {
      if (hand && at.state==='open') {
        Object.assign(at,hand());
        // Torn loose: from then on it is seen in the claw, and can be struck there.
        if ((held+=dt)>GRASP) {
          if (!mesh.visible) {mesh.visible=true;v.x=v.y=v.z=0;for (let i=0;i<46;i++) shed(r(-6,6),r(-2,5),r(-6,6),3);for (let i=0;i<14;i++) dust(0,0,0,3);}
          mesh.position.set(at.x,at.y,at.z);mesh.rotateOnAxis(axis,dt*.25);
        }
        return;
      }
      if (!flying && !gone) return;
      if (mesh.scale.x!==size) mesh.scale.setScalar(mesh.scale.x+Math.sign(size-mesh.scale.x)*Math.min(Math.abs(size-mesh.scale.x),dt*.35));
      if (gone) {if ((gone-=dt)<=0) {gone=0;mesh.visible=false;return;}v.g=9.81;v.y-=v.g*dt;}
      else {
        left=Math.max(.02,left-dt);
        // It is thrown to where the player is, not to where they were; the last bit it only goes on as it goes, or it would turn round there.
        if (left>.25) Object.assign(v,lob(at,goal(),left));else v.y-=v.g*dt;
      }
      at.x+=v.x*dt;at.y+=v.y*dt-v.g/2*dt*dt;at.z+=v.z*dt;
      mesh.position.set(at.x,at.y,at.z);mesh.rotateOnWorldAxis(turn.axis,dt*turn.rate);
      for (clock+=dt;clock>.028;clock-=.028) {
        dust(v.x*.16,v.y*.12,v.z*.16);if (R()<.5) dust(v.x*.3,v.y*.2,v.z*.3,1.6);
        // Small things show only near by: far off fewer of them are let go.
        for (let n=left<2 || gone?2:R()<.4?1:0;n>0;n--) shed(v.x*r(.55,.92)+r(-2.5,2.5),v.y*.6+r(-1.5,2),v.z*r(.55,.92)+r(-2.5,2.5),2.6,gone?3:7);
      }
    },
    /** 0…1 of its way. */
    get progress() {return flying?1-left/whole:0;},
    get arrived() {return flying && left<=.03;},
    /** Seconds until it is there. */
    get left() {return left;},
    /** It has gone by and flies on, out of the picture, and falls. Returns how fast. */
    pass() {const l=Math.hypot(v.x,v.z) || 1,k=Math.max(1,24/l);v.x*=k;v.z*=k;flying=false;at.state='armoured';goal=null;gone=2.6;return {x:v.x,y:v.y,z:v.z};},
    get passed() {return gone>0;},
    /** Shot down: what is left of it comes on and rushes by the player to either side, under and over. near 0…1: how far it had come. */
    shower(e,near) {
      const l=Math.hypot(e.x-at.x,e.y-at.y,e.z-at.z) || 1,sx=(e.z-at.z)/l,sz=-(e.x-at.x)/l;
      for (let i=0;i<30;i++) {
        // Never at the door itself: four metres off at the least.
        const a=R()*6.283,m=r(4.5,13),px=e.x+sx*Math.cos(a)*m,py=e.y+Math.sin(a)*m*.8,pz=e.z+sz*Math.cos(a)*m,t=l/r(38,62),s=r(.12,.62)*(.7+.5*near);
        effects.debris.piece(i%3?'chunk':'slab',{x:at.x+r(-2,2),y:at.y+r(-1.5,1.5),z:at.z+r(-2,2),vx:(px-at.x)/t,vy:(py-at.y)/t+4.9*t,vz:(pz-at.z)/t,size:i%2?[.21,.07,.1]:[s,s*.45,s*.8],color:i%3?[.29,.14,.1]:[.3,.29,.27],life:t+3,trail:i%4===0?1.1:0},R);
      }
    },
    /** Blown apart where it is. near: before the player's face, where a ball of fire would be all there is to see. */
    burst(dx=0,dz=0,near=false) {
      if (!near) effects.explosion(at.x,at.y,at.z,9,{kind:'fuel'});
      for (let i=0;i<70;i++) {const a=R()*6.283,e=r(-.5,1.2),s=r(6,24),big=r(.4,1.7);effects.debris.piece(i%3?'chunk':'slab',{x:at.x+r(-2,2),y:at.y+r(-1.5,1.5),z:at.z+r(-2,2),vx:Math.cos(a)*Math.cos(e)*s+v.x*.3+dx*14,vy:Math.sin(e)*s+4,vz:Math.sin(a)*Math.cos(e)*s+v.z*.3+dz*14,size:i%2?[.21,.07,.1]:[big,big*.4,big*.8],color:i%4<2?[.29,.14,.1]:[.3,.29,.27],life:28,trail:i%4===0?1.6:0},R);}
      for (let i=0;i<16;i++) {const a=R()*6.283,s=r(4,14);effects.smoke({x:at.x,y:at.y,z:at.z,vx:Math.cos(a)*s,vy:r(-3,8),vz:Math.sin(a)*s,size:r(2,3.4),sizeEnd:r(8,13),r:.4,g:.38,b:.35,r2:.6,g2:.58,b2:.55,alpha:.5,life:r(2,3.6),drag:1.5,spin:r(-.5,.5),wind:.5,fadeIn:.04});}
    },
    clear() {gone=0;at.state='armoured';flying=false;mesh.visible=false;hand=goal=null;},
    rehearse(on,p=null) {mesh.visible=on;if (p) mesh.position.set(p.x,p.y,p.z);},
  };
}
