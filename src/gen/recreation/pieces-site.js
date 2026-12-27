// Park and poolside furniture prototypes. Benches and loungers look along +z.
import * as THREE from 'three';
import {Model,METAL,PLASTIC,WOOD,CLOTH,STONE,MATTE} from './model.js';

const FRAME={s:1,m:METAL},WOODEN={c:'#8a6a49',m:WOOD},GALV={c:'#a5abae',m:METAL},DARK={c:'#222528',m:METAL},CONC={c:'#a8a298',m:STONE},CHROME={c:'#c9cfd2',m:METAL},WHITE={c:'#eceae4',m:PLASTIC},STONY={c:'#8a8378',m:STONE};

const pieces={
  bench(m) {
    for (const z of [-.16,-.02,.12]) m.box(1.8,.04,.12,0,.45,z,WOODEN);
    for (const [y,z] of [[.62,-.27],[.76,-.3],[.9,-.33]]) m.box(1.8,.11,.035,0,y,z,WOODEN,{rx:-.2});
    for (const x of [-.72,.72]) {m.bar([x,0,.16],[x,.44,.14],.026,FRAME,6);m.bar([x,0,-.24],[x,.96,-.35],.026,FRAME,6);m.bar([x,.42,-.26],[x,.42,.16],.022,FRAME,6);
      m.tube([[x,.44,.14],[x,.66,.17],[x,.68,-.05],[x,.66,-.29]],.018,FRAME,{n:5,steps:8});}
  },
  picnicTable(m) {
    for (let k=-2;k<=2;k++) m.box(1.85,.04,.14,0,.75,k*.15,WOODEN);
    for (const s of [-1,1]) for (const o of [-.07,.08]) m.box(1.85,.04,.13,0,.45,s*.72+o,WOODEN);
    for (const x of [-.62,.62]) {for (const s of [-1,1]) m.beam([x,.73,s*.18],[x,.02,s*.62],.04,.09,FRAME);m.box(.05,.07,1.62,x,.41,0,FRAME);}
    m.beam([-.62,.4,0],[0,.72,0],.04,.05,FRAME);m.beam([.62,.4,0],[0,.72,0],.04,.05,FRAME);
  },
  grill(m) {
    const steel={c:'#554b43',m:METAL};
    m.post(0,0,0,.82,.05,steel,8);
    m.box(.5,.04,.4,0,.84,0,steel);m.box(.5,.2,.03,0,.94,-.19,steel);m.box(.03,.2,.4,.25,.94,0,steel);m.box(.03,.2,.4,-.25,.94,0,steel);
    m.box(.42,.025,.31,0,.87,.015,{c:'#756e66',m:MATTE});
    for (let k=-4;k<=4;k++) m.bar([k*.052,1.0,-.18],[k*.052,1.0,.2],.007,GALV,4);
    m.bar([.25,1,.2],[.36,1,.26],.012,GALV,5);
  },
  bin(m) {
    m.lathe([[.25,.05],[.29,.12],[.3,.82],[.27,.88]],FRAME,14);
    for (let k=0;k<14;k++) {const a=k/14*Math.PI*2;m.box(.03,.72,.012,Math.cos(a)*.302,.48,Math.sin(a)*.302,FRAME,{ry:-a+Math.PI/2});}
    m.lathe([[.31,.86],[.31,.94],[.2,1.04],[.12,1.04]],DARK,14);
    m.disc(0,.9,0,.14,{c:'#0c0d0e',m:MATTE},12);
  },
  // Open picnic shelter, 8 x 6 m, gabled along x.
  shelter(m) {
    m.box(8.2,.14,6.2,0,0,0,CONC);
    for (const x of [-3.6,0,3.6]) for (const z of [-2.6,2.6]) {m.box(.24,2.6,.24,x,1.3,z,WOODEN);m.box(.5,.6,.5,x,.3,z,STONY);}
    for (const z of [-2.6,2.6]) m.box(8.2,.26,.2,0,2.7,z,WOODEN);
    const y=2.78,r=4.35,e=3.5;
    for (const s of [-1,1]) m.sheet([[[s*4.5,y-.15,s*e],[-s*4.5,y-.15,s*e]],[[s*4.5,r,0],[-s*4.5,r,0]]].reverse(),.09,{s:4,m:METAL},{inner:{s:4,m:METAL}});
    for (const x of [-3.6,0,3.6]) {for (const s of [-1,1]) m.beam([x,y-.12,s*2.75],[x,r-.14,0],.12,.2,WOODEN);m.box(.12,.2,5.2,x,2.72,0,WOODEN);m.beam([x,2.8,0],[x,r-.2,.001],.12,.12,WOODEN);}
    for (const s of [-1,1]) m.plate([[-2.9,2.86],[2.9,2.86],[0,4.18]],.04,s*4.2,0,0,WOODEN,{ry:Math.PI/2});
  },
  // Square cloth canopy, 4.4 m a side, on four posts: a pyramid of cloth, as over play and stands.
  canopy(m) {
    for (const [x,z] of [[-2.1,-2.1],[2.1,-2.1],[2.1,2.1],[-2.1,2.1]]) {m.post(x,0,z,3.05,.06,{c:'#cfd2d3',m:METAL},8);m.box(.3,.02,.3,x,.01,z,{c:'#9aa0a2',m:METAL});}
    for (const [a,b] of [[[-2.1,3,-2.1],[2.1,3,-2.1]],[[2.1,3,-2.1],[2.1,3,2.1]],[[2.1,3,2.1],[-2.1,3,2.1]],[[-2.1,3,2.1],[-2.1,3,-2.1]]]) m.bar(a,b,.04,{c:'#cfd2d3',m:METAL},6);
    const apex=[0,4.05,0],c=[[-2.3,2.98,-2.3],[2.3,2.98,-2.3],[2.3,2.98,2.3],[-2.3,2.98,2.3]];
    for (let k=0;k<4;k++) m.sheet([[c[k],c[(k+1)%4]],[apex,apex]],.012,{s:4,m:CLOTH});
    m.box(.5,.25,.5,0,4.05,0,{s:4,m:CLOTH});
  },
  parkSign(m) {
    for (const s of [-1,1]) {m.box(.42,1.35,.42,s*1.25,.67,0,STONY);m.box(.5,.08,.5,s*1.25,1.38,0,CONC);}
    m.box(2.2,.85,.12,0,.86,0,{c:'#6b4d33',m:WOOD});
    m.box(2.0,.66,.14,0,.86,0,{s:1,m:MATTE});
    for (const [w,y] of [[1.4,.99],[1.0,.83]]) m.box(w,.09,.15,0,y,0,{c:'#e6dcc0',m:MATTE});
    m.box(.5,.05,.15,0,.68,0,{c:'#e6dcc0',m:MATTE});
  },
  bikeRack(m) {for (let k=-2;k<=2;k++) m.tube([[k*.62,0,-.02],[k*.62,.72,0],[k*.62+.14,.84,0],[k*.62+.28,.72,0],[k*.62+.28,0,.02]],.025,FRAME,{n:5,steps:10});},
  fountain(m) {m.box(.3,.86,.3,0,.43,0,FRAME);m.lathe([[.06,.86],[.2,.88],[.22,.95],[.18,.94],[.02,.9]],CHROME,12);m.bar([0,.92,-.1],[0,.99,-.02],.012,CHROME,5);},
  lounger(m) {
    for (const s of [-1,1]) {m.bar([s*.28,.3,-.95],[s*.28,.3,.95],.02,FRAME,6);for (const z of [-.75,.8]) m.bar([s*.28,0,z],[s*.28,.3,z],.02,FRAME,6);}
    // Sling straps sag a little between the rails. The back rests on two angled props.
    const straps=[];
    for (let k=0;k<15;k++) {
      const reclined=k>=9,y=reclined?.36+(k-9)*.085:.315,z=reclined?-.42-(k-9)*.09:-.28+k*.14;
      const at=(x,s)=>[x,y+(reclined?.036*s:0)-(x===0?.018:0),z-(reclined?.04:.059)*s];
      for (const x of [-.28,0]) {
        const q=[at(x,-1),at(x+.28,-1),at(x+.28,1),at(x,1)];
        straps.push(q,q.slice().reverse());
      }
    }
    m.faces(straps,{s:5,m:CLOTH});
    for (const x of [-.28,.28]) {
      m.bar([x,.31,-.36],[x,.86,-.95],.018,FRAME,5);
      m.bar([x,.3,-.9],[x,.635,-.71],.014,FRAME,5);
    }
    m.bar([-.28,.86,-.95],[.28,.86,-.95],.018,FRAME,5);
  },
  umbrella(m) {
    m.lathe([[.0,.1],[.26,.08],[.28,0]].reverse(),CONC,12);
    m.bar([0,.05,0],[0,2.64,0],.024,WHITE,7);
    const n=8,R=1.45;
    for (let k=0;k<n;k++) {
      const a=k/n*Math.PI*2,b=(k+1)/n*Math.PI*2,c=(a+b)/2,q=R*.955;
      const cloth={s:k%2?4:6,m:CLOTH},edge=[[Math.cos(b)*R,2.12,Math.sin(b)*R],[Math.cos(c)*q,2.1,Math.sin(c)*q],[Math.cos(a)*R,2.12,Math.sin(a)*R]];
      m.sheet([[[0,2.62,0],[0,2.62,0],[0,2.62,0]],[[Math.cos(b)*R*.5,2.46,Math.sin(b)*R*.5],[Math.cos(c)*q*.5,2.43,Math.sin(c)*q*.5],[Math.cos(a)*R*.5,2.46,Math.sin(a)*R*.5]],edge],.008,cloth);
      const hem=edge.map(([x,y,z],j)=>[x,y-(j===1?.13:.085),z]);
      m.faces([[edge[0],hem[0],hem[1],edge[1]],[edge[1],hem[1],hem[2],edge[2]]],cloth);
    }
    m.lathe([[.065,2.61],[0,2.71]],WHITE,8);
  },
  table(m) {m.lathe([[.5,.7],[.52,.72],[.5,.74],[0,.74]],{s:5,m:PLASTIC},16);m.post(0,0,0,.7,.03,FRAME,6);m.lathe([[.3,0],[.28,.03],[0,.05]],FRAME,12);
    for (let k=0;k<4;k++) {const a=k/4*Math.PI*2+.4,x=Math.cos(a)*.85,z=Math.sin(a)*.85;m.box(.42,.03,.42,x,.43,z,{s:5,m:CLOTH},{ry:-a});
      m.box(.04,.42,.42,x+Math.cos(a)*.21,.66,z+Math.sin(a)*.21,{s:5,m:CLOTH},{ry:-a});for (const [p,q] of [[-1,-1],[1,-1],[1,1],[-1,1]]) m.bar([x+p*.17,0,z+q*.17],[x+p*.17,.42,z+q*.17],.015,FRAME,4);}},
  poolLadder(m) {
    for (const s of [-1,1]) m.tube([[s*.24,0,-.35],[s*.24,.55,-.3],[s*.24,.82,0],[s*.24,.6,.3],[s*.24,-.5,.32]],.022,CHROME,{n:7,steps:16});
    for (const y of [-.15,-.4]) m.box(.46,.03,.08,0,y,.32,CHROME);
  },
  handRail(m) {for (const s of [0]) m.tube([[s,0,-.4],[s,.8,-.35],[s,.86,-.2],[s,.3,.8],[s,-.3,.9]],.022,CHROME,{n:7,steps:16});},
  diveBoard(m) {m.box(.5,.05,3.2,0,.62,.2,WHITE);m.box(.46,.56,.5,0,.3,-1.0,CONC);for (const s of [-1,1]) {m.bar([s*.22,0,-.2],[s*.22,.6,-.2],.03,CHROME,6);m.tube([[s*.28,.6,-1.3],[s*.28,1.3,-1.2],[s*.28,1.3,-.1],[s*.28,.6,0]],.02,CHROME,{n:6,steps:10});}},
  poolSlide(m) {
    const rows=[[0,1.7,-1.1],[0,1.66,-.8],[.12,1.3,-.2],[.2,.8,.5],[.1,.48,1.0],[0,.42,1.4]].map(([x,y,z])=>[[x+.3,y+.22,z],[x+.26,y+.02,z],[x,y-.05,z],[x-.26,y+.02,z],[x-.3,y+.22,z]]);
    m.sheet(rows,.02,{c:'#4f93c0',m:PLASTIC});
    for (const s of [-1,1]) {m.bar([s*.28,0,-1.7],[s*.28,1.7,-1.15],.025,CHROME,6);m.bar([s*.28,0,-.7],[s*.28,1.6,-.8],.025,CHROME,6);m.tube([[s*.28,1.7,-1.15],[s*.28,2.25,-1.25],[s*.28,2.2,-.75],[s*.28,1.75,-.7]],.02,CHROME,{n:6,steps:10});}
    for (let k=1;k<6;k++) m.box(.56,.03,.1,0,k*.28,-1.7+k*.092,CHROME);
  },
  guardChair(m) {
    for (const x of [-.45,.45]) for (const z of [-.6,.6]) m.bar([x*1.3,0,z],[x*.75,1.9,z*.5],.035,WHITE,6);
    m.box(.75,.06,.6,0,1.9,-.02,WHITE);m.box(.75,.6,.05,0,2.22,-.3,WHITE);for (const y of [.45,.9,1.35]) m.box(1.0-y*.2,.05,.1,0,y,.6-y*.15,WHITE);
  },
  // Timber pile, one metre tall (scaled), and a cleat.
  pile(m) {m.post(0,0,0,1,.13,{c:'#5c4a3a',m:WOOD},9,.12);},
  dockBox(m) {m.box(.9,.5,.5,0,.25,0,WHITE);m.box(.96,.06,.56,0,.52,0,WHITE);},
};

const RANGE={canopy:420,bench:160,picnicTable:170,grill:120,bin:130,shelter:420,parkSign:200,bikeRack:120,fountain:100,lounger:120,umbrella:200,table:140,poolLadder:110,handRail:90,diveBoard:150,
  poolSlide:170,guardChair:160,pile:220,dockBox:120};
const NOSHADOW=new Set(['poolLadder','handRail']);

export function sitePieces(make) {
  const out={};
  for (const [name,build] of Object.entries(pieces)) {
    const m=new Model();
    build(m);
    out['site.'+name]=make(m.build(),RANGE[name],!NOSHADOW.has(name));
  }
  return out;
}
export {THREE};
