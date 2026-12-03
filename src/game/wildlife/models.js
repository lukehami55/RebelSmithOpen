// Animal shapes: a few dozen triangles each, vertex-coloured, one instanced draw per kind.
// Every vertex carries `limb` = (swing, flap, pivot height, phase): the shader swings legs
// and tail and beats wings from two numbers per animal, so no skeleton is needed.
import * as THREE from 'three';

class Body {
  constructor() {this.p=[];this.c=[];this.l=[];this.i=[];}
  vertex(x,y,z,color,limb) {this.p.push(x,y,z);this.c.push(...color);this.l.push(...limb);return this.p.length/3-1;}
  /** Rings along z: [[z, y, halfWidth, halfHeight, back colour, belly colour?], ...], closed at both ends by their own narrowness. */
  hull(rings,sides=6,limb=[0,0,0,0]) {
    let last=-1;
    rings.forEach(([z,y,w,h,color,under])=>{
      const row=this.p.length/3;
      for (let s=0;s<sides;s++) {const a=s/sides*Math.PI*2,c=Math.cos(a);this.vertex(Math.sin(a)*w,y+c*h,z,under && c<-.2?under:color,limb);}
      if (last>=0) for (let s=0;s<sides;s++) {const t=(s+1)%sides;this.i.push(last+s,row+s,row+t,last+s,row+t,last+t);}
      last=row;
    });
  }
  /** A leg: a thin three-sided spike from hip to foot. */
  leg(x,top,z,foot,r,color,phase,lean=0) {
    const limb=[1,0,top,phase],ring=(y,k,dz)=>[0,1,2].map(s=>this.vertex(x+Math.sin(s*2.094)*r*k,y,z+dz+Math.cos(s*2.094)*r*k,color,limb));
    const a=ring(top,1.5,0),b=ring((top+foot)/2,.8,lean),c=ring(foot,.6,0);
    for (const [u,v] of [[a,b],[b,c]]) for (let s=0;s<3;s++) {const t=(s+1)%3;this.i.push(u[s],v[s],v[t],u[s],v[t],u[t]);}
  }
  /** A flat panel of points [[x,y,z],...] as a fan. */
  fan(points,color,limb) {
    const ids=points.map(q=>this.vertex(...q,color,limb));
    for (let k=1;k+1<ids.length;k++) this.i.push(ids[0],ids[k],ids[k+1]);
  }
  geometry() {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
    g.setAttribute('limb',new THREE.Float32BufferAttribute(this.l,4));
    g.setIndex(this.i);
    g.computeVertexNormals();
    return g;
  }
}

// Noses point along +z. Sizes are in metres.
function squirrel() {
  const b=new Body(),fur=[.15,.115,.085],belly=[.38,.33,.27],tail=[.19,.155,.125],tip=[.3,.26,.22];
  // Haunch, back, shoulder, neck, head.
  b.hull([[-.118,.062,.004,.004,fur],[-.112,.068,.026,.03,fur],[-.09,.076,.044,.05,fur,belly],[-.055,.082,.05,.056,fur,belly],[-.015,.079,.044,.048,fur,belly],[.03,.073,.034,.039,fur,belly],[.065,.078,.029,.033,fur,belly],
    [.088,.092,.025,.027,fur,belly],[.11,.104,.03,.029,fur,belly],[.13,.102,.027,.025,fur,belly],[.148,.095,.016,.016,fur,belly],[.16,.091,.003,.003,[.05,.04,.04]]],8);
  for (const x of [-.02,.02]) b.fan([[x-.009,.126,.106],[x+.009,.126,.104],[x*1.15,.15,.1]],fur,[0,0,0,0]);
  for (const [x,z,ph] of [[-.036,-.06,0],[.036,-.06,.4],[-.024,.055,3.1],[.024,.055,3.5]]) b.leg(x,.06,z,0,z<0?.014:.009,fur,ph,z<0?-.02:.01);
  // The tail stands in an S over the back and flicks.
  b.hull([[-.104,.066,.008,.008,tail],[-.128,.085,.02,.022,tail],[-.152,.118,.032,.034,tail],[-.165,.16,.037,.036,tail,tip],[-.158,.2,.036,.034,tail,tip],[-.135,.232,.032,.028,tail,tip],[-.108,.244,.022,.018,tip],[-.09,.24,.003,.003,tip]],7,[.3,0,.08,1.2]);
  return b.geometry();
}
function rabbit() {
  const b=new Body(),fur=[.23,.18,.13],pale=[.46,.41,.35],white=[.78,.76,.72];
  b.hull([[-.205,.1,.004,.004,white],[-.195,.104,.026,.028,white],[-.175,.115,.052,.06,fur,pale],[-.13,.13,.078,.088,fur,pale],[-.07,.132,.084,.094,fur,pale],[0,.118,.072,.08,fur,pale],[.055,.108,.058,.064,fur,pale],
    [.09,.122,.045,.05,fur,pale],[.125,.148,.044,.046,fur,pale],[.155,.15,.041,.04,fur,pale],[.185,.137,.027,.027,fur,pale],[.203,.13,.004,.004,[.2,.14,.12]]],8);
  for (const x of [-.024,.024]) b.hull([[.128,.18,.01,.006,fur],[.112,.21,.018,.009,fur],[.095,.25,.017,.008,fur],[.08,.285,.003,.003,fur]],5,[.1,0,.18,x>0?.5:0]);
  for (const [x,z,ph] of [[-.062,-.1,0],[.062,-.1,.2],[-.035,.07,3.1],[.035,.07,3.4]]) b.leg(x,.08,z,0,z<0?.026:.015,fur,ph,z<0?-.03:.01);
  return b.geometry();
}
function deer() {
  const b=new Body(),coat=[.27,.165,.09],pale=[.55,.47,.36],dark=[.12,.085,.06];
  b.hull([[-.62,.98,.01,.01,pale],[-.6,.97,.07,.09,coat,pale],[-.52,.95,.15,.18,coat,pale],[-.3,.92,.185,.2,coat,pale],[-.05,.9,.19,.205,coat,pale],[.2,.92,.18,.21,coat,pale],[.4,.97,.14,.18,coat,pale],[.52,1.06,.095,.13,coat],[.62,1.2,.068,.088,coat],[.7,1.33,.058,.068,coat],[.755,1.42,.062,.066,coat],[.82,1.43,.063,.064,coat,pale],[.9,1.4,.05,.05,coat,pale],[.98,1.365,.033,.033,coat,pale],[1.02,1.35,.005,.005,dark]],9);
  for (const x of [-.06,.06]) b.fan([[x,1.47,.76],[x*2.6,1.56,.72],[x*1.6,1.49,.7]],coat,[0,0,0,0]);
  for (const [x,z,ph] of [[-.1,-.45,0],[.1,-.45,3.14],[-.09,.38,3.14],[.09,.38,0]]) b.leg(x,.86,z,0,.036,coat,ph,z<0?-.07:.02);
  b.fan([[-.03,1.0,-.6],[.03,1.0,-.6],[0,.84,-.66]],pale,[.2,0,1,0]);
  return b.geometry();
}
// One bird for all: a body, a tail, two two-part wings. Tint and scale make the species.
function bird() {
  const b=new Body(),body=[.8,.8,.8],dark=[.42,.42,.42],bill=[.75,.5,.18];
  b.hull([[-.2,.0,.03,.012,dark],[-.12,.005,.05,.04,body],[0,0,.07,.065,body],[.09,.01,.055,.055,body],[.14,.045,.04,.04,body],[.185,.05,.026,.026,body],[.23,.045,.006,.006,bill]],6);
  b.fan([[-.03,.005,-.16],[.03,.005,-.16],[.055,.0,-.3],[-.055,0,-.3]],dark,[0,0,0,0]);
  for (const s of [-1,1]) {
    const k=s>0?1:-1;
    // flap = how far out along the wing (0 root .. 1 tip); the shader folds it when it is down.
    const P=[[.05*k,.03,.09,0],[.05*k,.03,-.09,0],[.2*k,.035,-.1,.5],[.2*k,.035,.1,.5],[.44*k,.035,-.07,1],[.4*k,.035,.05,1]];
    const ids=P.map(([x,y,z,f])=>b.vertex(x,y,z,f>.6?dark:body,[0,f*k+(f?0:0),.03,0]));
    const tri=k>0?[[0,3,2],[0,2,1],[3,5,4],[3,4,2]]:[[0,2,3],[0,1,2],[3,4,5],[3,2,4]];
    for (const t of tri) b.i.push(ids[t[0]],ids[t[1]],ids[t[2]]);
  }
  for (const x of [-.03,.03]) b.leg(x,-.03,-.005,-.1,.007,[.45,.3,.16],x>0?0:3.14);
  return b.geometry();
}
// Ducks and geese: the bird's wings on a deeper body with a neck.
function fowl() {
  const b=new Body(),body=[.8,.78,.74],dark=[.16,.15,.14],chest=[1.1,1.05,.98],bill=[.2,.17,.1];
  b.hull([[-.26,.03,.004,.004,dark],[-.22,.025,.04,.025,dark,body],[-.14,.01,.085,.07,body],[-.02,-.005,.1,.085,body,chest],[.1,.0,.085,.08,body,chest],[.16,.035,.055,.06,chest],[.185,.09,.032,.04,dark],[.195,.15,.027,.032,dark],[.215,.2,.034,.034,dark],[.25,.21,.03,.028,dark,[.8,.8,.78]],[.28,.2,.02,.014,bill],[.325,.193,.016,.004,bill]],8);
  for (const s of [-1,1]) {
    const k=s,ids=[[.07*k,.04,.1,0,body],[.07*k,.04,-.12,0,body],[.24*k,.045,-.12,.5,body],[.24*k,.045,.1,.5,body],[.5*k,.045,-.08,1,dark],[.45*k,.045,.05,1,dark]].map(([x,y,z,f,c])=>b.vertex(x,y,z,c,[0,f*k,.03,0]));
    for (const t of k>0?[[0,3,2],[0,2,1],[3,5,4],[3,4,2]]:[[0,2,3],[0,1,2],[3,4,5],[3,2,4]]) b.i.push(ids[t[0]],ids[t[1]],ids[t[2]]);
  }
  for (const x of [-.04,.04]) b.leg(x,-.04,-.01,-.13,.009,[.3,.24,.14],x>0?0:3.14);
  return b.geometry();
}
function butterfly() {
  const b=new Body(),wing=[1,1,1],edge=[.16,.13,.11];
  b.hull([[-.025,0,.003,.003,edge],[0,0,.005,.005,edge],[.028,0,.003,.003,edge]],3);
  for (const k of [-1,1]) {
    const ids=[[0,0,.012,0,wing],[.052*k,0,.036,1,edge],[.06*k,0,.01,1,wing],[.044*k,0,-.034,1,edge],[0,0,-.018,0,wing]].map(([x,y,z,f,c])=>b.vertex(x,y,z,c,[0,f*k,0,0]));
    for (let q=1;q<4;q++) if (k>0) b.i.push(ids[0],ids[q],ids[q+1]);else b.i.push(ids[0],ids[q+1],ids[q]);
  }
  return b.geometry();
}
export const SHAPES={squirrel,rabbit,deer,bird,fowl,butterfly};

/** Lambert with legs and wings. aMove per instance = (gait phase, gait size, wing angle, wing spread 0 folded..1 open). */
export function animalMaterial() {
  const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  m.name='wildlife';
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 limb;
attribute vec4 aMove;`).replace('#include <begin_vertex>',`
vec3 transformed=position;
if (limb.x>0.) {
  float swing=sin(aMove.x+limb.w)*aMove.y*limb.x;
  float down=limb.z-transformed.y;
  transformed.z+=sin(swing)*down;
  transformed.y+=(1.-cos(swing))*down;
}
if (limb.y!=0.) {
  float out_=abs(limb.y),side=sign(limb.y);
  float a=aMove.z*(.55+.45*out_);
  float x=abs(transformed.x);
  // Folded wings lie back along the body.
  vec3 open=vec3(side*x*cos(a),transformed.y+x*sin(a),transformed.z);
  vec3 shut=vec3(side*(.045+.02*out_)*sign(x),transformed.y-.01*out_,transformed.z*.8-x*.5);
  transformed=mix(shut,open,aMove.w);
}`);
  };
  m.customProgramCacheKey=()=>'wildlife-1';
  return m;
}

/** An instanced kind with room for `room` animals. */
export class Herd {
  constructor(scene,geometry,material,room,name) {
    this.mesh=new THREE.InstancedMesh(geometry,material,room);
    this.move=new THREE.InstancedBufferAttribute(new Float32Array(room*4),4);
    this.move.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('aMove',this.move);
    this.mesh.setColorAt(0,new THREE.Color(1,1,1));
    Object.assign(this.mesh,{count:0,frustumCulled:false,castShadow:false,receiveShadow:true,name:'wildlife:'+name});
    this.room=room;
    scene.add(this.mesh);
  }
  begin() {this.n=0;}
  add(matrix,tint,phase,gait,wing,open) {
    if (this.n>=this.room) return;
    const k=this.n++,m=this.move.array;
    matrix.toArray(this.mesh.instanceMatrix.array,k*16);
    this.mesh.instanceColor.array.set(tint,k*3);
    m[k*4]=phase;m[k*4+1]=gait;m[k*4+2]=wing;m[k*4+3]=open;
  }
  end() {
    this.mesh.count=this.n;
    this.mesh.visible=this.n>0;
    if (!this.n) return;
    this.mesh.instanceMatrix.needsUpdate=this.mesh.instanceColor.needsUpdate=this.move.needsUpdate=true;
  }
  dispose() {this.mesh.geometry.dispose();this.mesh.dispose();this.mesh.removeFromParent();}
}
