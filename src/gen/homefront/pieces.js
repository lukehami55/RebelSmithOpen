// Main thread. What stands and hangs about a front door, true size, for render/instancer.js. +z is the front of a piece; what hangs on a
// wall has its origin on the wall. Few kinds, each with colour slots: every kind more is a draw more for the whole view.
import * as THREE from 'three';
import {Model,METAL,PLASTIC,CLOTH,STONE,MATTE,LAMP} from '../recreation/model.js';
import {pieceFactories} from '../recreation/pieces.js';

const DARK={c:'#1d1f21',m:METAL},BLACK={c:'#17181a',m:PLASTIC},WHITE={c:'#e4e1d8',m:MATTE},CHROME={c:'#a9afb2',m:METAL},GREY={c:'#8d9192',m:METAL},LEAF={c:'#3f6231',m:MATTE},PALE={c:'#5f8440',m:MATTE},
  OWN={s:5,m:MATTE},SOFT={s:3,m:CLOTH},SOIL={c:'#33261c',m:STONE},RUBBER={c:'#1a1a1b',m:MATTE};
const ring=(R,n,f)=>Array.from({length:n},(_,k)=>f(k/n*Math.PI*2,R));

// A clump of leaves: a lump with an uneven outline, so that ten of them do not read as balls.
function clump(m,x,y,z,r,paint,seed=1,squash=.8) {
  const g=new THREE.IcosahedronGeometry(r,1),p=g.attributes.position;
  for (let k=0;k<p.count;k++) {const a=p.getX(k)*91.7+p.getY(k)*57.3+p.getZ(k)*33.1+seed*7.7,j=.78+.44*Math.abs(Math.sin(a*3.1/r));p.setXYZ(k,p.getX(k)*j,p.getY(k)*j*squash,p.getZ(k)*j);}
  g.deleteAttribute('normal');g.computeVertexNormals();
  return m.add(m.place(g,x,y,z),paint);
}
const blooms=(m,list,r,paint)=>{for (const [x,y,z] of list) m.add(m.place(new THREE.OctahedronGeometry(r,0),x,y,z),paint);};

export const HOME_PIECES={
  // A three by five foot flag on a pole that leans out from the wall, hanging as cloth does on a still day.
  flag(m) {
    const at=t=>[0,.72*t,.78*t],n=13,down=1.42;
    m.bar([0,0,0],at(1.55),.014,WHITE,6,true);m.ball(...at(1.58),.024,{c:'#b08d3c',m:METAL},6,4);
    m.box(.05,.13,.03,0,.02,.012,CHROME);
    const cloth=(h,f)=>{const [,y,z]=at(1.5-h*.95),fold=Math.sin(h*17+f*1.3)*.055*Math.min(1,f*1.6);return [fold+.02*Math.sin(h*6),y-f*down+.05*Math.sin(h*3.1)*f,z-.13*f*(1-h)+.03*f];};
    const red=[],white=[],blue=[],stars=[],both=(list,a,b,c,d)=>{list.push([a,b,c,d],[d,c,b,a]);};
    for (let k=0;k<n;k++) for (let i=0;i<5;i++) {
      const canton=k<7 && i<2,h0=k/n,h1=(k+1)/n,f0=i/5,f1=(i+1)/5;
      both(canton?blue:k%2?white:red,cloth(h0,f0),cloth(h1,f0),cloth(h1,f1),cloth(h0,f1));
    }
    for (let k=0;k<6;k++) for (let i=0;i<4;i++) {
      const h=(k+.75)/n*.98,f=(i+.6)/11.5,s=.012,lift=(p,o)=>[p[0]+o,p[1],p[2]];
      for (const o of [-.006,.006]) {const q=[lift(cloth(h-s,f-s),o),lift(cloth(h+s,f-s),o),lift(cloth(h+s,f+s),o),lift(cloth(h-s,f+s),o)];stars.push(o>0?q:q.reverse());}
    }
    m.faces(red,{c:'#a3202c',m:CLOTH}).faces(white,{c:'#e6e3dc',m:CLOTH}).faces(blue,{c:'#27325c',m:CLOTH}).faces(stars,{c:'#dedbd4',m:CLOTH});
  },
  // Slat-backed rocking chair.
  rocker(m) {
    for (const s of [-1,1]) {
      m.tube([[s*.25,.09,.42],[s*.25,.025,.12],[s*.25,.03,-.2],[s*.25,.13,-.52]],.02,OWN,{n:5,steps:7});
      m.bar([s*.25,.05,.27],[s*.26,.63,.25],.02,OWN,6);m.bar([s*.23,.05,-.2],[s*.23,1.12,-.36],.02,OWN,6);
      m.box(.085,.025,.56,s*.27,.645,.02,OWN);
    }
    m.box(.52,.03,.5,0,.405,.02,OWN,{rx:.07});m.box(.44,.05,.42,0,.44,.02,SOFT,{rx:.07});
    for (let k=-2;k<=2;k++) m.box(.052,.62,.016,k*.087,.8,-.295,OWN,{rx:-.2});
    m.box(.5,.11,.024,0,1.1,-.355,OWN,{rx:-.2});m.box(.46,.05,.022,0,.5,-.235,OWN,{rx:-.2});
    for (const y of [.2,.3]) m.bar([-.25,y,.265],[.25,y,.265],.012,OWN,5);
  },
  // Swing seat on chains; the origin is under the beam it hangs from, 2.4 m up.
  swing(m) {
    const w=.66;
    for (let k=0;k<5;k++) m.box(w*2,.022,.082,0,.45-k*.006,.2-k*.095,OWN,{rx:.06});
    for (let k=0;k<4;k++) m.box(w*2,.075,.02,0,.56+k*.11,-.255-k*.028,OWN,{rx:-.24});
    for (const s of [-1,1]) {
      m.box(.06,.03,.5,s*w,.68,-.02,OWN);m.box(.05,.26,.05,s*w,.55,.19,OWN);m.box(.05,.56,.05,s*(w-.03),.66,-.28,OWN,{rx:-.24});
      m.bar([s*w,.66,.18],[s*w,1.45,.02],.009,DARK,4);m.bar([s*w,.8,-.3],[s*w,1.45,.02],.009,DARK,4);m.bar([s*w,1.45,.02],[s*w,2.4,.02],.009,DARK,4);
    }
    m.box(.36,.3,.12,-.38,.62,-.17,SOFT,{rx:-.3});
  },
  // Pot with a bushy plant in flower.
  pot(m) {
    m.lathe([[.0,.0],[.13,.0],[.19,.3],[.215,.31],[.215,.36],[.185,.36],[.18,.31]].reverse(),{s:1,m:STONE},12);m.disc(0,.325,0,.18,SOIL,10);
    [[0,.5,0,.2,LEAF],[.13,.43,.07,.14,PALE],[-.12,.45,.06,.15,LEAF],[.02,.44,-.13,.15,PALE]].forEach(([x,y,z,r,p],i)=>clump(m,x,y,z,r,p,i+1));
    blooms(m,ring(.17,9,(a,R)=>[Math.cos(a)*R*(1+.25*Math.sin(a*5)),.55+.07*Math.sin(a*3),Math.sin(a)*R]),.042,{s:6,m:MATTE});blooms(m,[[.03,.68,.03],[-.07,.64,-.04],[.09,.63,-.06]],.045,{s:6,m:MATTE});
  },
  // Hanging basket; the origin is the hook.
  basket(m) {
    for (const a of [.4,2.5,4.6]) m.bar([0,0,0],[Math.cos(a)*.17,-.42,Math.sin(a)*.17],.004,DARK,3);
    m.lathe([[0,-.6],[.1,-.585],[.17,-.5],[.185,-.42]].reverse(),{c:'#5b4a35',m:STONE},10);
    [[0,-.36,0,.18,LEAF],[.15,-.45,.05,.13,PALE],[-.14,-.46,.07,.14,LEAF],[.03,-.48,-.16,.13,PALE],[-.05,-.6,.16,.09,LEAF]].forEach(([x,y,z,r,p],i)=>clump(m,x,y,z,r,p,i+5,1));
    blooms(m,ring(.2,11,(a,R)=>[Math.cos(a)*R,-.4-.11*Math.abs(Math.sin(a*2.5)),Math.sin(a)*R]),.038,{s:6,m:MATTE});blooms(m,[[.05,-.22,.05],[-.08,-.25,-.02]],.04,{s:6,m:MATTE});
  },
  // Letter box screwed to the wall beside the door.
  letters(m) {
    m.box(.36,.2,.1,0,0,.052,{s:1,m:METAL});m.box(.38,.025,.125,0,.108,.06,{s:1,m:METAL},{rx:.22});
    for (const s of [-1,1]) m.tube([[s*.1,-.1,.07],[s*.1,-.15,.09],[s*.1,-.14,.13]],.006,{s:1,m:METAL},{n:4,steps:4});
  },
  // Air conditioner in the lower half of a window: origin at the sill, on the wall.
  aircon(m) {
    m.box(.52,.37,.42,0,.2,.2,{c:'#d3d0c6',m:METAL});
    const slots=[];
    for (const s of [-1,1]) for (let k=0;k<7;k++) {const y=.07+k*.038,x=s*.263;slots.push([[x,y,s*.36],[x,y,-s*.36+.4*(s<0)+.04*(s>0)],[x,y+.016,-s*.36+.4*(s<0)+.04*(s>0)],[x,y+.016,s*.36]].map(([a,b,c])=>[a,b,Math.max(.06,c)]));}
    for (let k=0;k<9;k++) {const y=.055+k*.033;slots.push([[-.2,y,.413],[.2,y,.413],[.2,y+.018,.413],[-.2,y+.018,.413]]);}
    m.faces(slots,{c:'#5b5d5c',m:METAL});
    for (const s of [-1,1]) m.box(.16,.36,.02,s*.34,.2,.03,WHITE);
    m.beam([0,-.3,.02],[0,.01,.36],.03,.03,GREY);
  },
  // Satellite dish on a bent arm.
  dish(m) {
    m.box(.12,.16,.03,0,0,.015,GREY);m.tube([[0,0,.02],[0,.02,.2],[0,.16,.28],[0,.42,.28]],.022,GREY,{n:6,steps:8});
    const g=new THREE.SphereGeometry(.62,14,5,0,Math.PI*2,0,.47);g.scale(1,.9,1.12);g.rotateX(Math.PI/2+.62);
    const b=g.clone(),i=b.index.array;for (let k=0;k<i.length;k+=3) [i[k],i[k+1]]=[i[k+1],i[k]];b.computeVertexNormals();
    m.add(m.place(g,0,.74,-.16),{c:'#a5a8a6',m:MATTE});m.add(m.place(b,0,.74,-.163),{c:'#b9bbb7',m:MATTE});
    m.bar([0,.3,.31],[0,.42,.78],.012,GREY,5);m.box(.07,.07,.12,0,.45,.79,GREY,{rx:-.5});
  },
  // Garden hose coiled on its hanger.
  hose(m) {
    m.box(.12,.2,.05,0,.02,.025,DARK);
    for (let k=0;k<4;k++) m.torus(0,-.02-k*.012,.05+k*.022,.19-.008*(k%2),.0125,{s:4,m:PLASTIC},{n:5,m:18,flat:false});
    m.tube([[.17,-.1,.07],[.2,-.4,.08],[.16,-.72,.14],[.02,-.78,.24]],.0125,{s:4,m:PLASTIC},{n:5,steps:9});
  },
  // A bicycle on its stand.
  bike(m) {
    const R=.31,A=[-.5,R,0],B=[.5,R,0],seat=[-.17,.74,0],head=[.33,.76,0],crank=[-.06,.29,0],FRAME={s:4,m:METAL};
    for (const [x] of [A,B]) {
      m.torus(x,R,0,R-.02,.022,RUBBER,{n:5,m:20,flat:false});m.torus(x,R,0,R-.045,.009,CHROME,{n:4,m:18,flat:false});
      for (let k=0;k<6;k++) {const a=k*Math.PI/6;m.bar([x+Math.cos(a)*(R-.04),R+Math.sin(a)*(R-.04),0],[x-Math.cos(a)*(R-.04),R-Math.sin(a)*(R-.04),0],.0028,CHROME,3);}
    }
    for (const [a,b,r] of [[seat,head,.017],[crank,head,.02],[crank,seat,.017],[head,B,.015]]) m.bar(a,b,r,FRAME,6);
    for (const s of [-1,1]) {m.bar(A,[-.17,.68,s*.03],.01,FRAME,5);m.bar(A,[-.06,.29,s*.03],.01,FRAME,5);}
    m.bar(seat,[-.2,.86,0],.013,CHROME,5);m.box(.25,.045,.13,-.2,.88,0,BLACK);
    m.bar(head,[.3,.92,0],.013,CHROME,5);m.tube([[.2,.96,.28],[.3,.95,.12],[.31,.93,0],[.3,.95,-.12],[.2,.96,-.28]],.012,DARK,{n:5,steps:10});
    m.torus(-.06,.29,.03,.085,.008,DARK,{n:4,m:12,flat:false});m.bar([-.06,.29,.05],[.02,.15,.07],.009,CHROME,4);m.bar([-.06,.29,-.05],[-.14,.43,-.07],.009,CHROME,4);
    m.bar([-.12,.27,.03],[-.17,.0,.19],.009,DARK,4);
  },
  // Child's three-wheeler, all plastic: one big wheel in front, two small behind.
  trike(m) {
    const wheel=(x,z,r,w,p)=>m.add(m.place(new THREE.CylinderGeometry(r,r,w,14),x,r,z,0,0,Math.PI/2),p);
    wheel(0,.34,.2,.09,BLACK);wheel(0,.34,.1,.1,{s:5,m:PLASTIC});for (const s of [-1,1]) {wheel(s*.23,-.3,.11,.09,BLACK);wheel(s*.23,-.3,.05,.1,{s:5,m:PLASTIC});}
    m.box(.12,.05,.5,0,.2,-.02,{s:3,m:PLASTIC},{rx:.1});m.box(.28,.06,.26,0,.2,-.24,{s:4,m:PLASTIC});m.box(.27,.24,.05,0,.34,-.37,{s:4,m:PLASTIC},{rx:-.25});
    m.bar([-.06,.2,.34],[-.05,.52,.22],.018,{s:3,m:PLASTIC},6);m.bar([.06,.2,.34],[.05,.52,.22],.018,{s:3,m:PLASTIC},6);m.bar([-.22,.54,.17],[.22,.54,.17],.017,{s:5,m:PLASTIC},6,true);
  },
  // Gas meter on its riser: valve, regulator and the pipe back into the wall. Origin on the ground at the wall.
  gas(m) {
    const PIPE={c:'#84888a',m:METAL},CASE={c:'#a9aca8',m:METAL};
    m.bar([-.2,-.1,.13],[-.2,.52,.13],.021,PIPE,6);m.bar([-.2,.52,.13],[-.08,.52,.13],.021,PIPE,6);m.box(.05,.05,.05,-.2,.22,.13,{c:'#6d5a35',m:METAL});
    m.add(m.place(new THREE.CylinderGeometry(.075,.075,.045,10),-.2,.42,.16,Math.PI/2),PIPE);
    m.box(.25,.23,.16,.02,.4,.13,CASE);m.add(m.place(new THREE.CylinderGeometry(.115,.115,.15,12),.02,.36,.13,Math.PI/2),CASE);m.box(.13,.07,.012,.02,.45,.216,{c:'#26292a',m:PLASTIC});
    m.bar([.1,.52,.13],[.2,.56,.13],.018,PIPE,6);m.bar([.2,.56,.13],[.2,.68,.13],.018,PIPE,6);m.bar([.2,.68,.14],[.2,.68,-.01],.018,PIPE,6);
  },
  // A ring of twigs and leaves on a door.
  wreath(m) {
    for (let k=0;k<9;k++) {const a=k/9*Math.PI*2;clump(m,Math.cos(a)*.17,Math.sin(a)*.17,.045,.072,k%3?LEAF:PALE,k+2,1);}
    blooms(m,[[.1,-.17,.1],[.16,-.1,.1],[.05,-.2,.1]],.034,{s:6,m:MATTE});
  },
  // Lantern on a post beside the front walk.
  lamp(m) {
    m.post(0,-.2,0,2.0,.042,DARK,8,.036);m.post(0,0,0,.09,.09,DARK,8,.05);m.box(.2,.02,.2,0,1.81,0,DARK);
    m.add(m.place(new THREE.CylinderGeometry(.105,.075,.26,6,1),0,1.95,0),{c:'#ffe3ae',m:LAMP});
    for (let k=0;k<6;k++) {const a=k/6*Math.PI*2+Math.PI/6;m.bar([Math.sin(a)*.077,1.82,Math.cos(a)*.077],[Math.sin(a)*.108,2.08,Math.cos(a)*.108],.007,DARK,4);}
    m.add(m.place(new THREE.ConeGeometry(.15,.12,6),0,2.14,0),DARK);m.ball(0,2.22,0,.022,DARK,6,4);
  },
};
// How far each is drawn, and whether its shadow is worth a pass of its own.
export const HOME_RANGE={flag:[200,true],rocker:[100,false],swing:[120,false],pot:[100,false],basket:[100,false],letters:[60,false],aircon:[120,false],dish:[140,false],hose:[60,false],bike:[80,false],trike:[80,false],lamp:[160,true],gas:[75,false],wreath:[70,false]};

export function createHomeFrontPrototypes(factories=pieceFactories()) {
  const out={};
  for (const [name,build] of Object.entries(HOME_PIECES)) {const m=new Model();build(m);out['home.'+name]=factories.make(m.build(),...HOME_RANGE[name]);}
  return out;
}

