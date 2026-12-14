// Golf and disc golf prototypes, true size. Signs and carts look along +z.
import * as THREE from 'three';
import {Model,METAL,PLASTIC,WOOD,CLOTH,STONE,MATTE,FLAG} from '../recreation/model.js';

const WHITE={c:'#e9e8e2',m:PLASTIC},DARK={c:'#232629',m:METAL},GALV={c:'#a5abae',m:METAL},WOODEN={c:'#6f5238',m:WOOD},GREEN={c:'#1f4a33',m:METAL},RUBBER={c:'#1a1b1d',m:MATTE},SEAT={c:'#d9d3c4',m:CLOTH},YELLOW={c:'#e8bd1a',m:PLASTIC};
const FLIGHT=[50,75,100,125,150,175,200,250];

/** Enamel lettering. Mirror the frame on the back so each face reads left to right. */
const SEGMENTS=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'];
function distanceBoard(m,yards) {
  const digits=String(yards),ink=[],border=[];
  for (const side of [1,-1]) {
    const mark=(list,x,y,w,h)=>{
      const at=(u,v)=>[side*(x+u*w/2),1.05+y+v*h/2,side*.028];
      list.push([at(-1,-1),at(1,-1),at(1,1),at(-1,1)]);
    };
    for (const sign of [-1,1]) {
      mark(border,0,sign*.306,1.21,.018);
      mark(border,sign*.596,0,.018,.594);
    }
    for (let i=0;i<digits.length;i++) {
      const x=(i-(digits.length-1)/2)*.35;
      for (const s of SEGMENTS[digits[i]]) {
        if ('agd'.includes(s)) mark(ink,x,s==='g'?0:s==='a'?.2:-.2,.234,.06);
        else mark(ink,x+('bc'.includes(s)?.099:-.099),'bf'.includes(s)?.1:-.1,.06,.136);
      }
    }
  }
  m.faces(ink,{c:'#172525',m:MATTE});
  m.faces(border,GREEN);
}

const pieces={
  teeMarker(m) {m.lathe([[0,0],[.085,.01],[.1,.06],[.085,.12],[.04,.15],[0,.152]],{s:6,m:PLASTIC},12);m.post(0,-.08,0,.08,.012,GALV,5);},
  teeSign(m) {
    for (const s of [-1,1]) m.box(.09,1.15,.09,s*.34,.56,0,WOODEN);
    m.box(.86,.6,.05,0,1.02,0,WOODEN);
    m.box(.78,.52,.06,0,1.02,0,{c:'#244434',m:MATTE});
    // The hole drawn on it: a fairway, a green, a tee.
    m.plate([[-.1,-.2],[.02,-.2],[.1,-.02],[.06,.16],[-.06,.17],[-.02,0]],.066,.12,1.02,0,{c:'#79a557',m:MATTE});
    for (let k=0;k<4;k++) m.box(.2,.025,.066,-.22,1.14-k*.07,0,{c:'#dcd6bd',m:MATTE});
    m.box(.16,.14,.066,-.22,1.2-.36,0,{c:'#dcd6bd',m:MATTE});
  },
  ballWasher(m) {m.post(0,0,0,.72,.035,GREEN,8);m.box(.17,.3,.15,0,.86,0,GREEN);m.ball(0,1.06,0,.045,{c:'#b3271f',m:PLASTIC},8,5);m.post(0,1.0,0,.05,.012,GALV,5);m.box(.12,.02,.2,0,.6,.06,GREEN);},
  yardPost(m) {m.post(0,0,0,1.15,.045,WHITE,9);for (const y of [.45,.75]) m.post(0,y,0,.14,.048,{s:6,m:PLASTIC},9);m.ball(0,1.15,0,.045,WHITE,8,4);},
  rake(m) {m.bar([-.85,.03,0],[.85,.03,0],.013,{c:'#b89a62',m:WOOD},5);m.box(.04,.03,.55,.86,.03,0,GREEN);for (let k=-3;k<=3;k++) m.box(.02,.05,.012,.88,.0,k*.085,GREEN);},
  puttFlag(m) {m.post(0,0,0,.62,.009,{c:'#e9e6da',m:PLASTIC},5);m.plate([[0,.6],[.16,.55],[0,.5]],.004,0,0,0,{s:6,m:FLAG});},
  bagStand(m) {for (const s of [-1,1]) m.bar([s*.22,0,.16],[s*.1,.85,0],.014,DARK,5);m.bar([0,0,-.3],[0,.85,0],.014,DARK,5);m.box(.4,.03,.03,0,.85,0,DARK);m.box(.3,.26,.24,.55,.13,0,{c:'#2c5a3c',m:PLASTIC});},
  cart(m) {
    const BODY={c:'#d3d5cc',m:PLASTIC},roof={c:'#e4e0d2',m:PLASTIC};
    // Wheels, floor, nose, seat, roof on four posts, bags at the back. Front is +z.
    for (const x of [-.48,.48]) for (const z of [-.78,.84]) {
      m.add(m.place(new THREE.CylinderGeometry(.23,.23,.18,14),x,.23,z,0,0,Math.PI/2),RUBBER);
      const side=Math.sign(x);
      for (const [r,offset,paint] of [[.137,.093,GALV],[.104,.096,DARK],[.061,.099,GALV]]) {
        m.add(m.place(new THREE.CircleGeometry(r,12),x+side*offset,.23,z,0,side*Math.PI/2),paint);
      }
    }
    m.box(1.1,.1,2.2,0,.32,0,DARK);
    m.plate([[.55,.36],[1.2,.36],[1.22,.55],[1.05,.74],[.62,.86],[.55,.8]],1.1,0,0,0,BODY,{ry:-Math.PI/2});
    m.plate([[-1.15,.36],[-.35,.36],[-.35,.66],[-.95,.74],[-1.15,.66]],1.12,0,0,0,BODY,{ry:-Math.PI/2});
    m.box(1.04,.14,.46,0,.74,-.3,SEAT);m.box(1.04,.46,.1,0,1.04,-.58,SEAT,{rx:-.14});
    for (const s of [-1,1]) {m.bar([s*.5,.84,.7],[s*.5,1.84,.5],.02,DARK,6);m.bar([s*.5,.72,-.7],[s*.5,1.84,-.66],.02,DARK,6);m.bar([s*.5,.74,-.14],[s*.5,.92,-.12],.016,DARK,5);}
    m.plate([[-.6,0],[.6,0],[.56,.06],[-.56,.06]],1.66,0,1.83,-.08,roof,{});
    // Open windscreen, with a cowl sloping between the front uprights.
    m.box(1,.15,.035,0,.91,.69,DARK,{rx:-.196});
    m.box(1,.028,.04,0,1.77,.514,DARK);
    m.torus(-.24,1.0,.34,.17,.018,DARK,{n:4,m:16,flat:false});m.bar([-.24,1.0,.34],[-.24,.7,.62],.018,DARK,5);
    m.bar([-.41,1,.34],[-.07,1,.34],.014,DARK,5);
    for (const s of [-1,1]) {m.post(s*.25,.62,-.98,.78,.13,{c:s<0?'#22303f':'#6a1f22',m:CLOTH},10,.15);for (let k=0;k<3;k++) m.bar([s*.25+k*.05-.05,1.35,-.98],[s*.25+k*.07-.07,1.66,-1.0+k*.03],.014,GALV,4);m.ball(s*.25+.07,1.68,-.98,.045,DARK,6,4);}
    for (const s of [-1,1]) m.box(.12,.08,.03,s*.36,.62,1.2,{c:'#eef0ea',m:PLASTIC});
  },
  // Disc golf: pole, chain basket, yellow band.
  discBasket(m) {
    const CHAIN={c:'#b9bec0',m:METAL};
    m.post(0,0,0,1.52,.03,GALV,8);
    m.lathe([[.255,1.3],[.27,1.3],[.27,1.46],[.255,1.46]],YELLOW,24);
    m.torus(0,1.3,0,.26,.012,GALV,{n:4,m:24});m.torus(0,1.46,0,.26,.012,GALV,{n:4,m:24});
    for (let k=0;k<6;k++) {const a=k/6*Math.PI*2;m.bar([0,1.46,0],[Math.cos(a)*.26,1.46,Math.sin(a)*.26],.008,GALV,4);}
    for (let k=0;k<12;k++) {
      const a=k/12*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
      m.tube([[c*.25,1.31,s*.25],[c*.14,1.02,s*.14],[c*.045,.83,s*.045]],.008,CHAIN,{n:3,steps:6});
      if (k%2) m.tube([[c*.15,1.31,s*.15],[c*.1,1.05,s*.1],[c*.04,.85,s*.04]],.007,CHAIN,{n:3,steps:5});
    }
    m.torus(0,.82,0,.33,.012,GALV,{n:4,m:24});m.torus(0,.62,0,.33,.012,GALV,{n:4,m:24});m.torus(0,.62,0,.16,.009,GALV,{n:4,m:18});
    for (let k=0;k<20;k++) {const a=k/20*Math.PI*2,c=Math.cos(a),s=Math.sin(a);m.bar([c*.33,.62,s*.33],[c*.33,.82,s*.33],.006,GALV,4);if (k%2) m.bar([0,.62,0],[c*.33,.62,s*.33],.007,GALV,4);}
    m.box(.12,.16,.02,0,1.6,0,{c:'#f1c322',m:PLASTIC});
  },
  // 1.5 x 3.6 m slab, thrown along +z.
  discTee(m) {m.box(1.5,.12,3.6,0,-.02,0,{c:'#a29d93',m:STONE});for (let k=-2;k<=2;k++) m.box(1.46,.004,.02,0,.042,k*.7,{c:'#85817a',m:STONE});},
  discSign(m) {m.box(.1,1.5,.1,0,.74,0,WOODEN);m.box(.5,.62,.04,0,1.28,.06,{c:'#e4e0d2',m:MATTE});m.box(.5,.13,.045,0,1.52,.06,{s:6,m:MATTE});m.plate([[-.12,-.22],[-.04,-.22],[.02,0],[.12,.14],[.04,.16],[-.08,.02]],.046,.02,1.25,.06,{c:'#5c8a4a',m:MATTE});},
};
for (const yards of FLIGHT) pieces[`yardBoard${yards}`]=m=>{
  for (const s of [-1,1]) m.box(.07,.9,.07,s*.45,.45,0,WOODEN);
  m.box(1.3,.72,.05,0,1.05,0,WHITE);
  distanceBoard(m,yards);
};
const RANGE={teeMarker:80,teeSign:150,ballWasher:110,yardPost:150,rake:60,puttFlag:100,bagStand:100,cart:240,discBasket:200,discTee:150,discSign:140};
const NOSHADOW=new Set(['teeMarker','rake','puttFlag','discTee']);

export function discGeometry(name) {
  const m=new Model();
  pieces[name](m);
  return m.build();
}

export function golfPieces(make) {
  const out={};
  for (const [name,build] of Object.entries(pieces)) {
    const m=new Model();
    build(m);
    out['golf.'+name]=make(m.build(),RANGE[name] ?? 220,!NOSHADOW.has(name));
  }
  return out;
}
