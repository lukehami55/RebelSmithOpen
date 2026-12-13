import * as THREE from 'three';
import {alloy,steel,teak,rubber,cleat,rod,path} from './pieces-hull.js';

const timber={c:'#82705e',s:7,m:3},tarp={c:'#eee9de',s:7,m:4},rope={c:'#bea983',m:4};

// A pair of dock cleats, short slack warps and suspended vinyl fenders.
// Local +z goes onto the deck. Scale x to the span and y to the deck rise.
export function tackle(m) {
  for (const side of [-1,1]) {
    m.box(.15,.06,.084,side,1.03,.115,steel);
    m.box(.053,.1,.06,side,1.09,.115,steel);
    m.box(.22,.055,.05,side,1.15,.115,alloy);
    m.tube([[side,1.13,.115],[side*.92,1.06,.015],[side*.73,.83,-.36],[side*.53,.96,-1.25]],.018,rope,{n:4,steps:6});
    const x=side*.85;
    m.bar([side,1.12,.11],[x,.84,-.103],.012,rope,4);
    m.post(x,.2,-.103,.52,.064,{c:'#e0e4dc',m:2},8);
    m.post(x,.72,-.103,.12,.064,{c:'#2f4568',m:2},8,.029);
    m.post(x,.12,-.103,.08,.04,{c:'#2f4568',m:2},8,.064);
  }
}

export function pile(m) {
  // Y is scaled from bed to pile head. Keep piling hardware inside the dock margin.
  // Continuous shaft, darkened towards the submerged foot. Roll the
  // retaining band and cap lip without buried discs at every joint.
  m.lathe([[.113,0],[.106,.97]],timber,11);
  const c=m.parts.at(-1).attributes.color;
  for (let i=0;i<c.count;i+=2) c.setXYZ(i,c.getX(i)*.42,c.getY(i)*.5,c.getZ(i)*.45);
  m.lathe([[.106,.908],[.116,.91],[.116,.931],[.106,.933]],alloy,11);
  m.lathe([[.106,.966],[.119,.97],[.114,.99]],rubber,11);
  m.lathe([[.114,.99],[.037,1],[0,1]],alloy,11);
}
export function buoy(m) {
  const n=28,profile=[[0,-.25],[.13,-.224],[.215,-.165],[.252,-.09],[.265,.013],
    [.263,.085],[.251,.16],[.222,.229],[.183,.277],[.124,.318],[.067,.343],[0,.35]];
  const swatch={c:'#ede9d7',s:7,m:2},stripe={c:'#be563a',m:2};
  const curve=profile.map(p=>new THREE.Vector2(...p));
  const whole=new THREE.LatheGeometry(curve,n);
  for (const [lo,hi,paint] of [[0,3,rubber],[3,6,swatch],[6,8,stripe],[8,11,swatch]]) {
    const band=new THREE.LatheGeometry(curve.slice(lo,hi+1),n);
    for (let j=0;j<=n;j++) for (let k=lo;k<=hi;k++) {
      const i=j*curve.length+k,norm=whole.attributes.normal;
      band.attributes.normal.setXYZ(j*(hi-lo+1)+k-lo,norm.getX(i),norm.getY(i),norm.getZ(i));
    }
    m.add(band,paint);
  }
  m.torus(0,.386,0,.047,.012,steel,{n:6,m:16,flat:false});
}
export function lift(m) {
  for (const x of [-1.45,1.45]) {
    for (const z of [-2.2,2.2]) {
      m.box(.091,3.18,.091,x,.10,z,alloy);
      m.box(.43,.048,.43,x,-1.47,z,alloy);
      m.box(.115,.07,.115,x,1.665,z,rubber);
      rod(m,[x,-.43,z],[x,.31,z*.60],.031,alloy,4);
      rod(m,[x,.28,z],[x*.47,.25,z],.035,alloy,5);
    }
    m.box(.095,.11,4.48,x,.21,0,alloy);
    m.box(.15,.105,4.32,x*.43,.255,0,rubber,{rz:Math.sign(x)*.19});
  }
  for (const z of [-2.2,2.2]) m.box(2.97,.12,.1,0,.021,z,alloy);
  // Side-mounted handwheel on its winch axle.
  const x=1.54,y=1.28,z=2.2;
  m.box(.15,.21,.23,1.46,y,z,rubber);
  m.add(new THREE.TorusGeometry(.37,.023,4,16).rotateY(Math.PI/2).translate(x,y,z),alloy);
  for (let i=0;i<3;i++) {
    const a=2.094*i;rod(m,[x,y,z],[x,y+.37*Math.sin(a),z+.37*Math.cos(a)],.015,alloy,4);
  }
  rod(m,[x,y,z+.32],[x+.12,y,z+.32],.022,rubber,5);
}
export function canopy(m) {
  const profile=[[-1.6,2.78],[-1.46,2.96],[-1.19,3.10],[-.77,3.19],[0,3.235],[.77,3.19],[1.19,3.10],[1.46,2.96],[1.6,2.78]];
  for (const z of [-2.2,2.2]) for (const s of [-1,1]) {
    // Canopy is placed 5 cm higher and a little wider than the lift.
    const x=s*1.425;
    m.post(x,1.54,z,1.17,.039,alloy,8);
    m.post(x,1.56,z,.10,.065,alloy,8);
    rod(m,[x,2.37,z],[s*1.13,3.025,z],.024,alloy,6);
  }
  for (const z of [-3.14,-2.2,0,2.2,3.14]) path(m,profile.map(([x,y])=>[x,y-.087,z]),.026,alloy,6);
  for (const x of [-1.49,0,1.49]) m.box(.052,.054,6.40,x,x===0?3.105:2.68,0,alloy);
  function fabric(rows) {
    const pos=rows.flat(2),idx=[],n=rows[0].length;
    for (let j=0;j<rows.length-1;j++) for (let i=0;i<n-1;i++) {
      const a=j*n+i;idx.push(a,a+n,a+1,a+1,a+n,a+n+1);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();m.add(g,tarp);
  }
  const sections=Array.from({length:13},(_,j)=>6.6*(j/12-.5));
  fabric(sections.map(z=>profile.map(([x,y])=>[x,y-.027*Math.cos(z*Math.PI/2.2)**2,z])));
  for (const s of [-1,1]) {
    const hem=Array.from({length:49},(_,j)=>{
      const z=6.6*(j/48-.5),y=2.57+.045*Math.cos(j*Math.PI/4);
      return [[s*1.60,2.78-.027*Math.cos(z*Math.PI/2.2)**2,z],[s*1.603,y,z]];
    });
    fabric(hem);path(m,hem.map(row=>row[1]),.009,tarp,3);
  }
}
export function raft(m) {
  const float={c:'#304146',m:2};
  for (const x of [-.77,.77]) {
    m.box(.56,.39,2.19,x,-.005,0,float);
    m.box(.108,.21,2.36,x,.241,0,timber);
  }
  for (let i=0;i<14;i++) m.box(.163,.059,2.4,(i-6.5)*.17,.399,0,i%4===1?timber:teak);
  for (const z of [-1.16,1.16]) m.box(2.38,.134,.08,0,.324,z,teak);
  for (const x of [-1.155,1.155]) {
    m.box(.09,.134,2.25,x,.324,0,teak);
    // Rub blocks have rounded noses to keep tied boats clear of the plank ends.
    for (const z of [-.75,.75]) {
      const block=new THREE.CapsuleGeometry(.065,.26,3,8).rotateX(Math.PI/2);
      m.add(block.translate(x*1.034,.305,z),rubber);
    }
  }
  for (const x of [-.225,.225]) path(m,[[x,.427,.83],[x,.74,.83],[x,.84,.92],[x,.84,1.13],[x,.74,1.27],[x,-.53,1.27]],.023,steel,6);
  for (const y of [-.37,-.10,.17,.44]) rod(m,[-.225,y,1.27],[.225,y,1.27],.024,alloy,5);
  cleat(m,.98,.43,-.94);cleat(m,-.98,.43,.77,.86);
  for (let i=0;i<3;i++) {
    const g=new THREE.TorusGeometry(.095+i*.019,.01,4,12).rotateX(Math.PI/2).scale(1,1,1.42);
    m.add(g.translate(.79,.438,-.68),rope);
  }
  path(m,[[.8,.45,-.83],[.89,.45,-.92],[.98,.49,-.97]],.011,rope,5);
}
