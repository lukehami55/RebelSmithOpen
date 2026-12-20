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
/** Its skin, drawn once: brick above on the left, on the right what is behind it (plaster), broken concrete below. */
function skin() {
  const R=rng(77),canvas=document.createElement('canvas'),c=canvas.getContext('2d'),N=512,H=N/2,paint=(r,g,b,k=1)=>`rgb(${r*k|0},${g*k|0},${b*k|0})`;
  canvas.width=canvas.height=N;
  c.fillStyle=paint(112,104,96);c.fillRect(0,0,H,H);
  for (let row=0;row<32;row++) for (let i=-1;i<16;i++) {c.fillStyle=paint(128,62,46,.62+.55*R());c.fillRect(i*16+(row%2)*8+1,row*8+1,14.6,6.6);}
  c.fillStyle=paint(176,166,146);c.fillRect(H,0,H,H);
  for (let i=0;i<900;i++) {c.fillStyle=`rgba(${R()<.5?'60,52,44':'214,206,190'},${.05+.12*R()})`;c.beginPath();c.arc(H+R()*H,R()*H,2+R()*16,0,7);c.fill();}
  c.fillStyle=paint(128,125,120);c.fillRect(0,H,N,H);
  for (let i=0;i<5200;i++) {const k=R();c.fillStyle=`rgba(${k<.45?'52,50,48':k<.8?'176,172,164':'104,92,80'},${.12+.3*R()})`;c.beginPath();c.ellipse(R()*N,H+6+R()*(H-12),.6+R()*R()*7,.6+R()*R()*5,R()*3,0,7);c.fill();}
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  return map;
}
/** A corner of a building: two walls of brick with their windows, the floors between them, bars and beams sticking out, and every
 *  edge of it broken off brick by brick. */
function shape() {
  const R=rng(411),r=(a,b)=>a+R()*(b-a),parts=[],C=.5;
  // Which part of the skin, per face: x sides, y sides, z sides.
  const BRICK=[0,.5,.5,1],PLASTER=[.5,.5,1,1],STONE=[0,0,1,.5];
  const add=(g,{tone=1,uv=null}={})=>{
    const p=g.attributes.position,n=p.count,col=new Float32Array(n*3).fill(tone);
    if (uv) {
      const q=g.attributes.uv,N=g.attributes.normal;
      for (let i=0;i<n;i++) {
        const ax=Math.abs(N.getX(i)),ay=Math.abs(N.getY(i)),u=ax>.5?p.getZ(i):p.getX(i),v=ay>.5?p.getZ(i):p.getY(i),[u0,v0,u1,v1]=uv(N.getX(i),N.getY(i),N.getZ(i)),w=u1-u0,h=v1-v0,S=uv.size ?? 4,f=(x,y)=>Math.max(.004,Math.min(.996,((x/y)%1+1)%1));
        q.setXY(i,u0+w*f(u+3.6,S*w*2+.001),v0+h*f(v+3.6,S*h*2+.001));
      }
    }
    g.setAttribute('color',new THREE.BufferAttribute(col,3));parts.push(g.index?g.toNonIndexed():g);
  };
  const face=Object.assign((x,y,z)=>z<-.5||x<-.5?BRICK:z>.5||x>.5?PLASTER:STONE,{size:8.02}),stone=Object.assign(()=>STONE,{size:7.02});
  // The walls, in cells of half a metre: gone where a window is and beyond a ragged line.
  const W=14,H=13,ragged=Array.from({length:40},()=>r(-1.2,1.2));
  for (const side of [0,1]) for (let i=0;i<W-side*3;i++) for (let j=0;j<H;j++) {
    const top=H-1.4-Math.max(0,i-4)*.55+ragged[(i>>1)+side*9],end=W-side*3-1.5-Math.abs(j-5)*.35+ragged[(j>>1)+20],low=-.2+(i>6?(i-6)*.22:0)+ragged[(i>>1)+28]*.5;
    if (j>top || i>end || j<low || j>=2 && j<5 && (i>=3 && i<6 || i>=8 && i<10) || j>=8 && j<11 && i>=3 && i<6) continue;
    const g=new THREE.BoxGeometry(side?.42:C,C,side?C:.42),u=(i+.5)*C-3.5,v=(j+.5)*C-3.2;
    g.translate(side?-3.5:u,v,side?u+.95:-2.55);
    // What is near the break has come a little loose.
    if (j>top-1.2 || i>end-1.2) g.rotateY(r(-.03,.03)).translate(r(-.07,.07),r(-.06,.04),r(-.07,.07));
    add(g,{tone:r(.8,1.06),uv:face});
  }
  // Window frames, and the dark rooms' sills.
  for (const [x,y,w] of [[-1.25,-1.45,1.5],[1,-1.45,1],[-1.25,1.55,1.5]]) for (const [dx,dy,a,b] of [[0,.78,w+.1,.12],[0,-.78,w+.3,.16],[-w/2,0,.1,1.5],[w/2,0,.1,1.5],[0,0,.07,1.5]]) add(new THREE.BoxGeometry(a,b,.3).translate(x+dx,y+dy,-2.66),{tone:1.25,uv:stone});
  // The floors: thick slabs whose free edge is bitten away, the bars of them bent out of it.
  for (const [y,w,d] of [[-3.1,6.6,5],[-.05,6.1,4.5],[2.9,4.2,3.2]]) {
    const n=9,m=7;
    for (let i=0;i<n;i++) for (let j=0;j<m;j++) {
      if (i/n+j/m*1.1>1.28+.32*(R()-.5)) continue;
      const g=new THREE.BoxGeometry(w/n+.01,.42+r(0,.06),d/m+.01);g.translate(-3.3+(i+.5)*w/n,y+r(-.025,.025),-2.4+(j+.5)*d/m);add(g,{tone:r(.82,1.05),uv:stone});
    }
    for (let k=0;k<7;k++) {
      const t=(k+.5)/7,x=-3.2+w*t,z=-2.4+d*Math.min(1,1.15-t*.95),a=new THREE.Vector3(x,y,z-.4),e=new THREE.Vector3(x+r(0,.8),y+r(-.9,.5),z+r(.7,1.7)),path=new THREE.QuadraticBezierCurve3(a,new THREE.Vector3(x+.1,y+.05,z+.6),e);
      add(new THREE.TubeGeometry(path,5,.045,5),{tone:.42,uv:stone});
    }
  }
  // Two joists, a door left hanging, and rubble that has not fallen off yet.
  for (const [x,y,z,l,a] of [[-.6,-.5,.6,5.6,.14],[1.3,2.45,-.4,4.6,-.2]]) add(new THREE.BoxGeometry(.26,.36,l).rotateX(a).translate(x,y,z),{tone:.55,uv:stone});
  for (let k=0;k<34;k++) {const b=r(.2,.75),y=[-2.8,.25][k%2];add(new THREE.BoxGeometry(b,b*r(.35,.8),b*r(.6,1.2)).rotateY(r(0,3)).rotateX(r(-.5,.5)).translate(r(-3,.8),y+b*.2,r(-2.2,.6)),{tone:r(.6,1.1),uv:k%3?stone:Object.assign(()=>BRICK,{size:8.02})});}
  const g=mergeGeometries(parts);
  for (const q of parts) q.dispose();
  return g;
}

export function createHurled({scene,effects}) {
  const geometry=shape(),material=new THREE.MeshStandardMaterial({map:skin(),vertexColors:true,roughness:.93,emissive:0xff5a14,emissiveIntensity:.035}),mesh=new THREE.Mesh(geometry,material);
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
