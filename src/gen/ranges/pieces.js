// Main thread. Range and venue prototypes, true size. +z faces play (down the range, or out of a bay).
import * as THREE from 'three';
import {Model,METAL,PLASTIC,WOOD,CLOTH,MATTE,LAMP,STONE} from '../recreation/model.js';
import {panel} from '../buildings/panels.js';

const STEEL={c:'#8c9296',m:METAL},DARK={c:'#25282b',m:METAL},WHITE={c:'#ecebe6',m:PLASTIC},GREEN={c:'#2f5a35',m:CLOTH},RUBBER={c:'#1a1b1d',m:MATTE},WOODEN={c:'#6f5238',m:WOOD};
const SEGMENTS=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'];
function digits(m,text,x,y,z,h,paint,depth=.012) {
  const w=h*.56,t=h*.17,step=w+t*1.3;
  [...String(text)].forEach((d,i,all)=>{
    const cx=x+(i-(all.length-1)/2)*step,bar=(u,v,long)=>m.box(long?w:t,long?t:h/2,depth,cx+u,y+v,z,paint);
    for (const s of SEGMENTS[Number(d)] ?? '') ({a:()=>bar(0,h/2-t/2,true),d:()=>bar(0,-h/2+t/2,true),g:()=>bar(0,0,true),b:()=>bar(w/2-t/2,h/4,false),c:()=>bar(w/2-t/2,-h/4,false),f:()=>bar(-w/2+t/2,h/4,false),e:()=>bar(-w/2+t/2,-h/4,false)})[s]();
  });
}

const pieces={
  // Forty metres of tapered steel (scaled to height), a cross arm for the cable, a base.
  netPole(m) {m.post(0,0,0,40,.42,STEEL,10,.2);m.box(1.1,.25,1.1,0,.1,0,{c:'#9c978c',m:STONE});m.bar([-.9,39.6,0],[.9,39.6,0],.07,STEEL,6);m.ball(0,40.05,0,.22,STEEL,8,5);},
  // Two floodlights on a bracket twenty metres up (scaled to their height on the pole), looking along +z and down.
  flood(m) {m.bar([0,20,0],[0,20,.7],.06,DARK,6);for (const x of [-.55,.55]) {m.box(.7,.55,.3,x,20.1,.85,DARK,{rx:.5});m.add(m.place(new THREE.PlaneGeometry(.6,.45),x,19.98,1.0,.5),{c:'#f6f2e2',m:LAMP});}},
  // A target, unit radius (scaled to its own): a dish of pale netting falling to a cup in the middle, a padded rim of its colour
  // standing at the edge, a ring of its colour and a white ring on the net between, ribs running in to the cup.
  target(m) {
    const RIM={s:6,m:PLASTIC},NET={c:'#bfc3bd',m:CLOTH};
    m.lathe([[1,0],[1,.34],[.985,.43],[.95,.46],[.915,.4]],RIM,40);
    m.lathe([[.915,.4],[.66,.29]],NET,40);m.lathe([[.66,.29],[.6,.265]],RIM,40);m.lathe([[.6,.265],[.31,.14]],NET,40);
    m.lathe([[.31,.14],[.27,.122]],{c:'#f1f0ea',m:PLASTIC},40);m.lathe([[.27,.122],[.09,.05]],NET,32);
    m.lathe([[.09,.05],[.07,.03],[0,.03]],{c:'#16171a',m:MATTE},16);
    for (let k=0;k<16;k++) {const a=k/16*Math.PI*2,c=Math.cos(a),s=Math.sin(a);m.bar([c*.91,.405,s*.91],[c*.1,.06,s*.1],.004,{c:'#9fa39d',m:PLASTIC},3);}
  },
  // A spill of range balls over a few metres.
  balls(m) {
    let s=7;const r=()=>{s=(s*16807)%2147483647;return s/2147483647;};
    for (let k=0;k<36;k++) {const a=r()*6.283,d=Math.sqrt(r())*3.2;m.ball(Math.cos(a)*d,.021,Math.sin(a)*d,.021,{c:k%9?'#f2f1ea':'#e9c43a',m:PLASTIC},5,3);}
  },
  // A utility cart with a cage, towing a gang of picker reels.
  picker(m) {
    const BODY={c:'#3d6b3e',m:PLASTIC};
    for (const x of [-.5,.5]) for (const z of [-.75,.8]) m.add(m.place(new THREE.CylinderGeometry(.24,.24,.18,12),x,.24,z,0,0,Math.PI/2),RUBBER);
    m.box(1.15,.12,2.1,0,.34,0,DARK);m.box(1.1,.5,.8,0,.62,.6,BODY);m.box(1,.14,.5,0,.74,-.25,{c:'#d9d3c4',m:CLOTH});
    for (const x of [-.55,.55]) for (const z of [-.75,.95]) m.bar([x,.4,z],[x,1.9,z*.95],.025,STEEL,5);
    for (const y of [1.2,1.6,1.9]) {m.bar([-.55,y,-.75],[.55,y,-.75],.015,STEEL,4);m.bar([-.55,y,.95],[.55,y,.95],.015,STEEL,4);m.bar([-.55,y,-.75],[-.55,y,.95],.015,STEEL,4);m.bar([.55,y,-.75],[.55,y,.95],.015,STEEL,4);}
    m.box(1.2,.04,1.8,0,1.92,.1,STEEL);
    m.bar([0,.3,-1.05],[0,.3,-1.7],.03,DARK,5);
    for (const x of [-1.05,0,1.05]) {m.add(m.place(new THREE.CylinderGeometry(.22,.22,.9,10),x,.22,-2.1,0,0,Math.PI/2),{c:'#b9bec0',m:METAL});m.bar([x,.45,-2.1],[0,.32,-1.7],.02,DARK,4);}
  },
  // One hitting bay on one floor, 4.6 m wide: a mat and tee at the edge, the dispenser and its screen, a sofa and table behind.
  bay(m) {
    m.box(1.6,.03,1.6,0,.015,.6,GREEN);m.post(0,.03,.6,.05,.02,RUBBER,5);
    m.box(.55,1.1,.45,-1.5,.55,.2,{s:5,m:PLASTIC});m.box(.47,.36,.06,-1.5,1.27,.391,DARK);
    panel(m,.405,.282,-1.5,1.27,.426,{c:'#2c4f6e',m:LAMP});panel(m,.29,.15,-1.5,.43,.434,RUBBER);
    // The display has a dark, solid back toward the lounge and a face
    // toward the mat. Extend the mounting post into the bezel.
    m.box(1.16,.7,.055,1.4,1.55,-.93,DARK);m.bar([1.4,0,-.93],[1.4,1.31,-.93],.038,DARK,6);
    panel(m,1.074,.614,1.4,1.55,-.896,{c:'#33597a',m:LAMP});
    panel(m,.33,.56,1.73,1.55,-.89,{c:'#183448',m:LAMP});
    for (const y of [1.39,1.51,1.63,1.75]) panel(m,.24,.027,1.73,y,-.884,{c:'#68b9ae',m:LAMP});
    m.box(2.6,.42,.85,0,.21,-2.6,{s:4,m:CLOTH});m.box(2.6,.5,.2,0,.62,-2.95,{s:4,m:CLOTH});m.box(1.2,.05,.6,0,.45,-1.7,WOODEN);m.bar([0,0,-1.7],[0,.43,-1.7],.05,DARK,6);
  },
  // One stall of a tee line: a mat, a rubber tee, a ball tray, a low divider to one side.
  stall(m) {
    m.box(1.5,.025,1.5,0,.0125,0,GREEN);m.post(0,.025,.2,.04,.018,RUBBER,6);
    m.box(.4,.12,.3,-.55,.06,-.45,{c:'#2a2c2f',m:PLASTIC});for (let k=0;k<7;k++) m.ball(-.65+k%4*.07,.15,-.5+Math.floor(k/4)*.08,.021,{c:'#f2f1ea',m:PLASTIC},5,3);
    m.box(.05,1.05,1.3,1.5,.52,-.1,{c:'#5a6a5e',m:PLASTIC});m.box(.08,.06,1.32,1.5,1.07,-.1,DARK);
  },
};
// Yardage boards: big, white, black digits both sides, on two posts; read from the tee line.
for (const yards of [50,75,100,125,150,175,200,250,300]) pieces[`yard${yards}`]=m=>{
  for (const s of [-1,1]) m.box(.12,1.9,.12,s*1.15,.95,0,WOODEN);
  m.box(2.8,1.4,.08,0,1.95,0,WHITE);m.box(2.84,.12,.1,0,2.7,0,{c:'#b3271f',m:PLASTIC});
  for (const z of [.045,-.045]) digits(m,yards,0,1.9,z,.95,{c:'#151719',m:MATTE},.014);
};
// Mini golf obstacles, about a metre or two, bright.
const mini={
  windmill(m) {m.lathe([[.55,0],[.45,1.4],[.3,1.6],[0,1.6]],{s:5,m:WOOD},8);m.lathe([[.34,1.6],[0,2.05]],{s:4,m:PLASTIC},8);for (let k=0;k<4;k++) {const a=k*Math.PI/2+.3;m.box(.12,.9,.03,Math.cos(a)*.0,1.55+Math.sin(a)*.45,.4,{s:6,m:WOOD},{rx:0});}m.box(.36,.5,.05,0,.25,.5,{c:'#141516',m:MATTE});},
  bridge(m) {m.sheet([[[-.7,.02,-.9],[.7,.02,-.9]],[[-.7,.35,0],[.7,.35,0]],[[-.7,.02,.9],[.7,.02,.9]]],.05,{s:2,m:WOOD});for (const x of [-.72,.72]) m.tube([[x,.3,-.9],[x,.75,0],[x,.3,.9]],.03,{s:1,m:WOOD},{n:5,steps:8});},
  rocks(m) {for (const [x,z,r] of [[0,0,.5],[.55,.2,.35],[-.4,.3,.3],[.2,-.45,.28]]) m.ball(x,r*.55,z,r,{c:'#8a8378',m:STONE},7,5,.75);},
  lighthouse(m) {m.lathe([[.45,0],[.32,1.6],[.36,1.65],[.36,1.7],[0,1.7]],{c:'#e8e6e0',m:PLASTIC},12);for (const y of [.4,1]) m.lathe([[.43-y*.075,y],[.4-y*.075,y+.25]],{c:'#b3271f',m:PLASTIC},12);m.post(0,1.7,0,.35,.22,{c:'#f6f2e2',m:LAMP},10);m.lathe([[.26,2.05],[0,2.35]],{c:'#b3271f',m:PLASTIC},10);},
};
const RANGE={netPole:1400,flood:600,target:420,balls:120,picker:260,bay:220,stall:180};

export function rangePieces(make) {
  const out={};
  for (const [name,build] of Object.entries(pieces)) {
    const m=new Model();
    build(m);
    out['range.'+name]=make(m.build(),RANGE[name] ?? 420,!/balls|target/.test(name));
  }
  for (const [name,build] of Object.entries(mini)) {const m=new Model();build(m);out['mini.'+name]=make(m.build(),160,true);}
  return out;
}
