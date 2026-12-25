// Main thread. Back-yard prototypes, true size, for render/instancer.js. +z is the front of a piece.
import * as THREE from 'three';
import {Model,METAL,PLASTIC,WOOD,CLOTH,STONE,MATTE} from '../recreation/model.js';
import {pieceFactories} from '../recreation/pieces.js';
import {backboard} from '../recreation/backboard.js';
import {createHomeFrontPrototypes} from '../homefront/pieces.js';

const CEDAR={c:'#9a7350',m:WOOD},DARKWOOD={c:'#6a4d36',m:WOOD},WHITE={c:'#e6e3dc',m:MATTE},GALV={c:'#a5abae',m:METAL},DARK={c:'#222528',m:METAL},GREY={c:'#9aa09f',m:METAL},SHINGLE={c:'#5a5652',m:STONE},
  STONY={c:'#8d867b',m:STONE},SOIL={c:'#3d2e22',m:STONE},LEAF={c:'#48683a',m:MATTE},WATER={c:'#57a9b8',m:PLASTIC},SIDING={s:5,m:MATTE},TRIM={s:1,m:MATTE};

const gable=(w,h,top)=>[[-w/2,0],[w/2,0],[w/2,h],[0,top],[-w/2,h]];
const pieces={
  // 2.4 x 3 m gabled shed, doors on +z.
  shed(m) {
    const w=2.4,d=3,h=1.9,t=2.65;
    m.plate(gable(w,h,t),d,0,.08,0,SIDING);
    m.box(w+.1,.1,d+.1,0,.05,0,DARKWOOD);
    for (const s of [-1,1]) m.sheet([[[s*(w/2+.16),h-.03,d/2+.16],[s*(w/2+.16),h-.03,-d/2-.16]],[[0,t+.14,d/2+.16],[0,t+.14,-d/2-.16]]].map(r=>s>0?r:r.slice().reverse()),.06,SHINGLE);
    for (const s of [-1,1]) for (const z of [-1,1]) m.box(.09,h,.09,s*(w/2),.08+h/2,z*(d/2),TRIM);
    const z=d/2+.015;
    m.box(1.34,1.72,.04,0,.96,z,TRIM);
    const laps=[],straps=[];
    for (const s of [-1,1]) {
      m.box(.6,1.62,.05,s*.31,.95,z+.012,SIDING);
      m.beam([s*.56,.2,z+.045],[s*.06,1.7,z+.045],.02,.07,TRIM);
      m.box(.05,.12,.06,s*.06,.98,z+.04,DARK);
      for (const y of [.32,1.58]) {
        const face=(x,v)=>[s*x,y+v,z+.043];
        const strap=[face(.39,-.012),face(.65,-.025),face(.65,.025),face(.39,.012)];
        straps.push(s>0?strap:strap.reverse());
      }
      for (let k=0;k<7;k++) {
        const x=s*(w/2+.003),y=.35+k*.24;
        laps.push([[x,y,s*1.45],[x,y,-s*1.45],[x,y+.012,-s*1.45],[x,y+.012,s*1.45]]);
      }
      m.box(.055,.12,d+.32,s*(w/2+.14),h-.08,0,TRIM);
      m.beam([0,t+.115,d/2+.16],[s*(w/2+.15),h-.05,d/2+.16],.05,.085,TRIM);
    }
    m.faces(laps,{c:'#4c4a46',m:MATTE}).faces(straps,DARK);
    m.box(.5,.42,.03,-w/2,1.3,.1,{c:'#39464c',m:PLASTIC},{ry:Math.PI/2}).box(.58,.5,.02,-w/2,1.3,.1,TRIM,{ry:Math.PI/2});
    m.box(.025,.45,.024,-w/2-.015,1.3,.1,TRIM).box(.024,.024,.5,-w/2-.015,1.3,.1,TRIM);
    m.box(.09,.045,.64,-w/2-.03,1.04,.1,TRIM);
  },
  trampoline(m) {
    const R=1.95,y=.88;
    m.disc(0,y,0,R-.28,{c:'#121315',m:CLOTH},28);
    m.lathe([[R-.3,y+.01],[R-.28,y+.04],[R+.06,y+.045],[R+.08,y+.005]].reverse(),{s:3,m:CLOTH},24);
    m.torus(0,y-.03,0,R,.028,GALV,{n:4,m:24});
    for (let k=0;k<4;k++) {const a=k/4*Math.PI*2+.39,b=a+.62,p=t=>[Math.cos(t)*R,0,Math.sin(t)*R];m.bar([p(a)[0],.03,p(a)[2]],[p(b)[0],.03,p(b)[2]],.024,GALV,5);for (const t of [a,b]) m.bar([p(t)[0],.03,p(t)[2]],[p(t)[0],y-.03,p(t)[2]],.024,GALV,5);}
    for (let k=0;k<8;k++) {const a=k/8*Math.PI*2+.39,c=Math.cos(a),s=Math.sin(a);m.tube([[c*(R+.02),.2,s*(R+.02)],[c*(R+.06),1.2,s*(R+.06)],[c*(R+.02),2.4,s*(R+.02)],[c*(R-.16),2.62,s*(R-.16)]],.024,{c:'#26282b',m:CLOTH},{n:4,steps:6});}
    m.torus(0,2.6,0,R-.16,.014,{c:'#26282b',m:CLOTH},{n:3,m:24});
  },
  trampolineNet:null,
  // Round above-ground pool, radius 1 in plan (scaled), 1.3 m tall.
  roundPool(m) {
    m.lathe([[1,.03],[1,1.28]],{s:5,m:METAL},32);
    m.lathe([[1.035,1.26],[1.04,1.3],[.955,1.31],[.95,1.25]],WHITE,32);
    m.lathe([[.95,1.25],[.95,1.14]],{c:'#34759b',m:PLASTIC},32);
    m.lathe([[1,0],[1.008,.065]],GREY,32);
    m.disc(0,1.16,0,.965,WATER,32);
    for (let k=0;k<12;k++) {const a=k/12*Math.PI*2;m.box(.035,1.28,.05,Math.cos(a)*1.012,.64,Math.sin(a)*1.012,WHITE,{ry:-a});}
  },
  poolSteps(m) {
    for (const s of [-1,1]) {m.bar([s*.28,0,-.45],[s*.28,2.0,-.02],.022,WHITE,6);m.bar([s*.28,0,.4],[s*.28,2.0,.1],.022,WHITE,6);}
    for (let k=1;k<5;k++) {m.box(.54,.03,.11,0,k*.27,-.45+k*.06,WHITE);m.box(.54,.03,.11,0,k*.27,.4-k*.045,WHITE);}
  },
  // Cedar playset: fort with slide, two-seat swing beam.
  playset(m) {
    for (const x of [-.7,.7]) for (const z of [-.7,.7]) m.box(.1,2.5,.1,x-1.3,1.25,z,CEDAR);
    for (let k=-4;k<=4;k++) m.box(1.5,.035,.15,-1.3,1.35,k*.165,CEDAR);
    // The side ladder and the slide each need an opening between the pickets.
    for (const z of [-.72,.72]) {
      for (const k of z<0?[0,1,2,3,4,5]:[0,1,4,5]) m.box(.1,.75,.025,-1.9+k*.24,1.75,z,CEDAR);
      if (z<0) m.box(1.5,.07,.07,-1.3,2.12,z,DARKWOOD);
      else for (const s of [-1,1]) m.box(.43,.07,.07,-1.3+s*.535,2.12,z,DARKWOOD);
    }
    for (const s of [-1,1]) {
      m.box(.025,.75,.18,-2.02,1.75,s*.5,CEDAR);
      m.box(.07,.07,.4,-2.02,2.12,s*.54,DARKWOOD);
    }
    for (const s of [-1,1]) m.sheet([[[.2,2.42,s*1.0],[-2.8+0,2.42,s*1.0]],[[.2,3.1,0],[-2.8,3.1,0]]].map(r=>s>0?r:r.slice().reverse()),.03,{s:4,m:CLOTH});
    const rows=[[1.38,.75],[1.34,.95],[1.0,1.4],[.55,2.0],[.25,2.5],[.2,2.9]].map(([y,z])=>[[-1.04,y+.14,z],[-1.06,y,z],[-1.54,y,z],[-1.56,y+.14,z]]);
    m.sheet(rows,.018,{s:3,m:PLASTIC},{ends:true});
    for (const s of [-1,1]) m.beam([-2.05-.65,0,s*.28],[-2.02,1.35,s*.28],.05,.09,CEDAR);
    for (let k=1;k<5;k++) m.box(.04,.05,.6,-2.7+k*.14,k*.28,0,CEDAR);
    m.beam([-.7,2.3,0],[2.6,2.3,0],.1,.16,CEDAR);
    for (const s of [-1,1]) m.beam([2.55,2.28,0],[2.75,0,s*1.15],.1,.1,CEDAR);
    m.beam([2.65,1.1,-.6],[2.65,1.1,.6],.05,.1,CEDAR);
    for (const x of [.45,1.7]) {for (const s of [-1,1]) m.bar([x+s*.22,2.24,0],[x+s*.22,.55,0],.01,GALV,4);m.box(.46,.03,.16,x,.54,0,{s:6,m:PLASTIC});}
  },
  // 1 m plan unit, scaled; rim stays near true thickness at bed sizes.
  gardenBed(m) {
    for (const s of [-1,1]) {m.box(1.02,.3,.04,0,.15,s*.49,CEDAR);m.box(.03,.3,.96,s*.495,.15,0,CEDAR);}
    m.box(.96,.02,.94,0,.25,0,SOIL);
    for (let k=0;k<10;k++) {const x=-.4+k%5*.2,z=k<5?-.22:.22,h=.16+((k*37)%7)*.03;m.add(m.place(new THREE.IcosahedronGeometry(.1,0),x,.25+h*.5,z),k%3?LEAF:{c:'#5d7d3c',m:MATTE});}
  },
  firePit(m) {
    m.lathe([[.36,.02],[.36,.36],[.56,.38],[.6,.34],[.6,0]].reverse(),STONY,14);
    m.disc(0,.1,0,.4,{c:'#191715',m:MATTE},14);
    for (const a of [0,1.1,2.2]) m.bar([Math.cos(a)*-.3,.12,Math.sin(a)*-.3],[Math.cos(a)*.3,.2,Math.sin(a)*.3],.05,DARKWOOD,6,true);
  },
  lawnChair(m) {
    for (let k=0;k<4;k++) m.box(.5,.025,.1,0,.36-k*.02,.2-k*.12,SIDING,{rx:.16});
    for (let k=-2;k<=2;k++) m.box(.1,.75,.022,k*.11,.66,-.34,SIDING,{rx:-.38});
    for (const s of [-1,1]) {m.box(.13,.025,.66,s*.32,.56,-.02,SIDING);m.box(.07,.56,.025,s*.31,.28,.26,SIDING);m.beam([s*.27,.4,.28],[s*.27,.08,-.42],.025,.11,SIDING);}
  },
  acUnit(m) {
    m.box(1.0,.1,1.0,0,.02,0,{c:'#a39e94',m:STONE});
    m.box(.76,.74,.76,0,.46,0,GREY);
    const fins=[];
    for (let k=0;k<15;k++) for (const s of [-1,1]) {
      const y=.14+k*.043,z=s*.388,w=s*.346;
      fins.push([[-w,y,z],[w,y,z],[w,y+.026,z],[-w,y+.026,z]],
        [[z,y,w],[z,y,-w],[z,y+.026,-w],[z,y+.026,w]]);
    }
    m.faces(fins,DARK);
    for (const s of [-1,1]) for (const t of [-1,1]) m.box(.056,.75,.056,s*.36,.465,t*.36,GREY);
    m.box(.8,.045,.8,0,.81,0,GREY);
    m.lathe([[.34,.83],[.34,.86],[.3,.86],[.28,.84]],DARK,18);m.disc(0,.838,0,.3,{c:'#191a1b',m:MATTE},18);
    for (let k=0;k<4;k++) m.box(.62,.01,.012,0,.865,0,DARK,{ry:k*Math.PI/4});
    m.post(0,.84,0,.035,.068,GREY,10);
    for (let k=0;k<3;k++) {
      const a=k*Math.PI*2/3;
      m.box(.21,.009,.075,Math.cos(a)*.17,.847,Math.sin(a)*.17,GREY,{ry:-a+.42});
    }
    m.bar([.3,.3,-.38],[.3,.3,-.8],.02,GALV,5);
  },
  cart(m) {
    const rows=[[.02,.21,.25],[.5,.25,.29],[.98,.29,.34]];
    const ring=([y,w,d])=>[[w,y,d],[-w,y,d],[-w,y,-d],[w,y,-d],[w,y,d]];
    m.sheet(rows.map(ring),.015,{s:1,m:PLASTIC});
    m.box(.62,.06,.74,0,1.0,.0,{s:1,m:PLASTIC},{rx:.04});m.box(.5,.04,.06,0,1.0,-.39,{s:1,m:PLASTIC});
    for (const s of [-1,1]) m.add(m.place(new THREE.CylinderGeometry(.12,.12,.05,12),s*.24,.12,-.27,0,0,Math.PI/2),DARK);
    m.box(.3,.2,.02,0,.72,.315,{c:'#d8d6cf',m:MATTE},{rx:-.08});
  },
  // Pole hoop at the edge of a drive: rim toward +z.
  driveHoop(m) {
    m.bar([0,0,-.45],[0,2.6,-.45],.06,DARK,8);
    m.bar([0,2.55,-.45],[0,3.35,-.014],.045,DARK,7);
    m.bar([0,2.2,-.45],[0,3.02,-.014],.03,DARK,6);
    backboard(m,true);
  },
  grill(m) {
    m.box(1.2,.05,.5,0,.86,0,DARK);m.box(.66,.28,.52,0,.98,0,DARK);
    m.add(m.place(new THREE.CylinderGeometry(.26,.26,.66,10,1,false,0,Math.PI),0,1.1,0,0,0,Math.PI/2),GREY);
    m.bar([-.22,1.2,.28],[.22,1.2,.28],.014,GALV,5);m.box(.7,.56,.46,0,.46,0,{c:'#33373a',m:METAL});
    for (const s of [-1,1]) for (const z of [-.2,.2]) m.box(.04,.84,.04,s*.5,.42,z,DARK);
  },
  patioSet(m) {
    m.box(1.5,.04,.95,0,.72,0,{s:1,m:METAL});for (const x of [-.65,.65]) for (const z of [-.4,.4]) m.box(.05,.72,.05,x,.36,z,{s:1,m:METAL});
    for (const [x,z,ry] of [[-.42,.78,Math.PI],[.42,.78,Math.PI],[-.42,-.78,0],[.42,-.78,0]]) {
      const s=ry?1:-1;
      m.box(.46,.05,.46,x,.43,z,{s:5,m:CLOTH});m.box(.46,.5,.04,x,.7,z+s*.23,{s:5,m:CLOTH});
      for (const p of [-1,1]) for (const q of [-1,1]) m.box(.03,.42,.03,x+p*.2,.21,z+q*.2,{s:1,m:METAL});
    }
  },
};
delete pieces.trampolineNet;
const RANGE={shed:300,trampoline:200,roundPool:260,poolSteps:140,playset:240,gardenBed:140,firePit:120,lawnChair:100,acUnit:110,cart:130,driveHoop:170,grill:110,patioSet:130};

export function createYardPrototypes(factories=pieceFactories()) {
  const out={};
  for (const [name,build] of Object.entries(pieces)) {
    const m=new Model();
    build(m);
    out['yard.'+name]=factories.make(m.build(),RANGE[name],true);
  }
  // Safety net round a trampoline: a drum of fine mesh.
  const R=1.95,n=24,p=[],nn=[],uv=[],idx=[];
  for (let k=0;k<=n;k++) {
    const a=k/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
    for (const [y,r] of [[.92,R-.16],[2.6,R-.16]]) {p.push(c*r,y,s*r);nn.push(c,0,s);uv.push(a*R,y);}
    if (k<n) {const o=k*2;idx.push(o,o+1,o+2,o+1,o+3,o+2);}
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(p.length).fill(1),3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  out['yard.trampolineNet']=factories.makeNet(g,160);
  return Object.assign(out,createHomeFrontPrototypes(factories));
}
