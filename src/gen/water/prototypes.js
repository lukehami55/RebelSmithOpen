// Main thread. Boats and waterside pieces, true size, for render/instancer.js.
// Hulls point along +z with the waterline at y=0.
import * as THREE from 'three';
import {Model,METAL,PLASTIC,WOOD,CLOTH,STONE,MATTE} from '../recreation/model.js';
import {buildMaterial,pieceMaterial} from '../recreation/materials.js';
import {withDissolve} from '../../render/instancer.js';
import {createWaterMaterial} from '../../render/water.js';

// Slot 7 takes the instance colour; everything else keeps its own.
const HULL={c:'#f1efe9',s:7,m:PLASTIC},TOP={c:'#e9e6dd',m:PLASTIC},DARK={c:'#1c1f22',m:PLASTIC},CHROME={c:'#c8ccd0',m:METAL},SEAT={c:'#d9cfba',m:CLOTH},GLASS={c:'#28343a',m:PLASTIC},TEAK={c:'#9a7148',m:WOOD},
  ALU={c:'#a9b0b4',m:METAL},CARPET={c:'#6d6a64',m:CLOTH},RED={c:'#a3271f',m:PLASTIC},MOTOR={c:'#15181a',m:PLASTIC},CANVAS={c:'#ffffff',s:7,m:CLOTH};

/** Hull lofted through stations [z, half beam at the rail, rail height, keel depth, half beam at the waterline]. */
export function hull(m,stations,paint,{deck=null,inner=null,floor=.12}={}) {
  // The stem rakes: below the rail each forward section stands a little further aft.
  const bow=stations.at(-1)[0],rake=(z,y,r)=>z-Math.max(0,z/bow-.55)*.75*Math.max(0,r-y)*Math.min(1,bow/3);
  const side=s=>stations.map(([z,b,r,k,c])=>[[0,-k,rake(z,-k,r)],[s*c*.82,-k*.45,rake(z,-k*.45,r)],[s*c,.05,rake(z,.05,r)],[s*b,r,z]]);
  for (const s of [1,-1]) {
    m.add(patch(side(s),s<0),paint);
    if (inner) m.add(patch(stations.map(([z,b,r,k,c])=>[[0,floor,z*.97],[s*c*.8,floor+.01,z*.97],[s*b*.93,r-.02,z*.97]]),s>0),inner);
    if (deck || inner) m.add(patch(stations.map(([z,b,r])=>[[s*b*.92,r,z*.985],[s*b,r,z]]),s<0),deck ?? paint);
  }
  const [z,b,r,k,c]=stations[0];
  const t=new THREE.BufferGeometry();
  t.setAttribute('position',new THREE.Float32BufferAttribute([0,-k,z, c*.82,-k*.45,z, c,.05,z, b,r,z, -b,r,z, -c,.05,z, -c*.82,-k*.45,z],3));
  t.setIndex([0,2,1,0,3,2,0,4,3,0,5,4,0,6,5]);
  t.computeVertexNormals();
  m.add(t,paint);
}
function patch(rows,flip) {
  const R=rows.length,C=rows[0].length,g=new THREE.BufferGeometry(),idx=[];
  for (let i=0;i+1<R;i++) for (let j=0;j+1<C;j++) {const a=i*C+j,b=a+1,c=a+C,d=c+1;idx.push(...(flip?[a,c,b,b,c,d]:[a,b,c,b,d,c]));}
  g.setAttribute('position',new THREE.Float32BufferAttribute(rows.flat(2),3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Every patch faces away from the hull's middle.
  return g;
}
const outboard=(m,x,z,y,k=1)=>{
  m.box(.3*k,.46*k,.5*k,x,y+.42*k,z-.16*k,MOTOR,{rx:-.08}).box(.16*k,.62*k,.22*k,x,y-.06*k,z-.12*k,MOTOR).box(.05*k,.05*k,.4*k,x,y-.36*k,z-.16*k,MOTOR);
  m.box(.31*k,.08*k,.51*k,x,y+.52*k,z-.16*k,{c:'#8d949a',m:PLASTIC},{rx:-.08});
};
const bench=(m,w,x,z,y,back=1,paint=SEAT)=>{m.box(w,.16,.5,x,y+.3,z,paint);m.box(w,.4,.12,x,y+.5,z-back*.28,paint,{rx:-back*.14});m.box(w-.06,.22,.44,x,y+.11,z,TOP);};
const wheel=(m,x,y,z)=>m.torus(x,y,z,.17,.018,DARK,{n:5,m:14,flat:false});

const models={
  runabout(m) {
    hull(m,[[-3.0,1.1,.72,.28,.98],[-1.6,1.17,.76,.32,1.04],[.2,1.15,.84,.32,.98],[1.6,.9,.94,.26,.7],[2.5,.5,1.02,.14,.32],[3.05,.06,1.08,-.06,.02]],HULL,{deck:TOP,inner:TOP,floor:.14});
    m.add(patch([[[-1.1,.83,.45],[0,.9,.45],[1.1,.83,.45]],[[-.86,.95,1.55],[0,1.02,1.55],[.86,.95,1.55]],[[-.46,1.02,2.4],[0,1.06,2.4],[.46,1.02,2.4]],[[-.03,1.08,2.98],[0,1.09,2.98],[.03,1.08,2.98]]],true),TOP);
    for (const s of [-1,1]) m.add(sheetOf([[s*1.02,.86,.2],[s*.5,.96,1.0],[s*.86,1.28,.02],[s*.46,1.36,.7]]),GLASS);
    m.add(sheetOf([[-.5,.96,1.0],[.5,.96,1.0],[-.46,1.36,.7],[.46,1.36,.7]]),GLASS);
    bench(m,.56,-.5,-.35,.16);bench(m,.56,.5,-.35,.16);bench(m,1.7,0,-2.0,.14);
    wheel(m,.5,.86,.12);
    m.box(1.5,.5,.6,0,.5,-2.75,HULL).box(1.9,.06,.5,0,.2,-3.22,TEAK);
    outboard(m,0,-3.1,.3,1.15);
    m.box(2.36,.06,.02,0,.62,-3.0,CHROME);
  },
  pontoon(m) {
    for (const x of [-.95,.95]) {m.add(tubeZ(.31,6.6,x,-.05,-.1),ALU);m.add(coneZ(.31,.6,x,-.05,3.5),ALU);}
    m.box(2.5,.14,6.9,0,.37,0,ALU).box(2.44,.02,6.8,0,.45,0,CARPET);
    const rail=(x0,z0,x1,z1)=>{const l=Math.hypot(x1-x0,z1-z0),ry=Math.atan2(x1-x0,z1-z0);m.box(.03,.5,l,(x0+x1)/2,.78,(z0+z1)/2,HULL,{ry});m.box(.045,.045,l,(x0+x1)/2,1.06,(z0+z1)/2,CHROME,{ry});};
    rail(-1.2,-2.9,-1.2,3.3);rail(1.2,-2.9,1.2,.2);rail(1.2,1.0,1.2,3.3);rail(-1.2,3.3,-.4,3.3);rail(.4,3.3,1.2,3.3);rail(-1.2,-2.9,.3,-2.9);
    bench(m,.6,-.85,2.3,.46,-1);bench(m,.6,.85,2.3,.46,-1);m.box(.55,.34,1.7,-.85,.63,1.6,SEAT).box(.55,.34,1.5,.85,.63,1.9,SEAT);m.box(.55,.34,1.9,-.85,.63,-1.8,SEAT).box(1.6,.34,.55,-.3,.63,-2.5,SEAT);
    m.box(.7,.75,.4,.7,.83,-.3,TOP);wheel(m,.7,1.26,-.45);bench(m,.55,.7,-1.05,.5);
    // Bimini top on four bows.
    for (const z of [-2.1,.1]) for (const x of [-1.16,1.16]) m.bar([x,1.06,-1],[x,2.3,z],.018,CHROME,5);
    m.sheet([[[-1.2,2.26,.25],[1.2,2.26,.25]],[[-1.2,2.42,-.5],[1.2,2.42,-.5]],[[-1.2,2.42,-1.5],[1.2,2.42,-1.5]],[[-1.2,2.26,-2.25],[1.2,2.26,-2.25]]],.03,CANVAS);
    outboard(m,0,-3.45,.5,1.1);
  },
  fishing(m) {
    hull(m,[[-2.5,.94,.5,.2,.84],[-1,.98,.52,.22,.88],[.8,.92,.58,.2,.78],[1.8,.6,.66,.13,.46],[2.6,.06,.74,0,.03]],HULL,{deck:HULL,inner:CARPET,floor:.14});
    m.box(1.5,.06,1.2,0,.44,1.15,CARPET).box(1.6,.06,.9,0,.42,-1.85,CARPET);
    for (const z of [.7,-.5,-1.75]) {m.post(0,.42,z,.22,.04,DARK,6);m.box(.46,.1,.44,0,.68,z,SEAT).box(.46,.34,.08,0,.86,z-.2,SEAT,{rx:-.12});}
    m.box(.5,.5,.4,.45,.6,.1,DARK);wheel(m,.45,.8,-.05);
    m.add(sheetOf([[.2,.84,.28],[.7,.84,.28],[.24,1.08,.16],[.66,1.08,.16]]),GLASS);
    outboard(m,0,-2.62,.32,1);m.box(.12,.12,.5,.35,.8,2.2,DARK).bar([.35,.8,1.9],[.35,.95,1.1],.02,DARK,5);
  },
  rowboat(m) {
    hull(m,[[-1.8,.55,.4,.12,.42],[-.6,.72,.4,.16,.58],[.6,.66,.43,.15,.5],[1.4,.36,.5,.1,.24],[1.85,.04,.56,0,.02]],HULL,{deck:TEAK,inner:HULL,floor:.04});
    for (const z of [-1.3,-.15,.85]) m.box(1.1-Math.abs(z)*.15,.035,.26,0,.3,z,TEAK);
    for (const s of [-1,1]) {m.bar([s*.2,.34,-1.2],[s*.5,.4,1.4],.022,TEAK,5);m.box(.1,.02,.5,s*.5,.4,1.4,TEAK,{ry:s*.12});}
  },
  jetski(m) {
    hull(m,[[-1.5,.5,.34,.16,.44],[-.5,.56,.4,.18,.48],[.5,.5,.46,.16,.4],[1.1,.28,.52,.1,.2],[1.5,.04,.58,0,.02]],HULL,{deck:DARK});
    m.box(.42,.36,1.5,0,.6,-.5,DARK).ball(0,.62,.5,.34,HULL,10,7,.8).box(.5,.2,.5,0,.84,.42,HULL,{rx:.5});
    m.bar([-.34,.98,.2],[.34,.98,.2],.022,DARK,5);m.add(sheetOf([[-.2,.95,.5],[.2,.95,.5],[-.16,1.12,.36],[.16,1.12,.36]]),GLASS);
    m.box(.9,.1,.5,0,.3,-1.4,DARK);
  },
  kayak(m) {
    hull(m,[[-1.65,.03,.2,-.08,.02],[-1.1,.2,.2,.04,.17],[0,.36,.22,.08,.31],[1.1,.2,.22,.04,.17],[1.65,.03,.27,-.12,.02]],HULL,{});
    m.add(patch([[[-.03,.2,-1.62],[0,.2,-1.62],[.03,.2,-1.62]],[[-.2,.2,-1.1],[0,.26,-1.1],[.2,.2,-1.1]],[[-.35,.21,-.5],[0,.27,-.5],[.35,.21,-.5]]],true),HULL);
    m.add(patch([[[-.34,.22,.5],[0,.29,.5],[.34,.22,.5]],[[-.2,.22,1.1],[0,.28,1.1],[.2,.22,1.1]],[[-.03,.27,1.62],[0,.27,1.62],[.03,.27,1.62]]],true),HULL);
    m.torus(0,.25,0,.36,.028,DARK,{n:4,m:16});m.box(.42,.06,.5,0,.07,-.1,DARK).box(.4,.3,.05,0,.2,-.36,DARK,{rx:-.2});
  },
  canoe(m) {
    hull(m,[[-2.42,.03,.52,-.2,.02],[-1.9,.22,.38,.02,.17],[-.8,.42,.31,.1,.36],[.8,.42,.31,.1,.36],[1.9,.22,.38,.02,.17],[2.42,.03,.52,-.2,.02]],HULL,{deck:TEAK,inner:{c:'#b99a6a',m:WOOD},floor:-.02});
    for (const z of [-1.5,1.25]) m.box(.6,.03,.24,0,.2,z,TEAK);
    m.box(.8,.03,.06,0,.28,0,TEAK);
  },
  paddleboard(m) {
    hull(m,[[-1.6,.16,.08,.02,.14],[-1.0,.36,.08,.04,.32],[0,.4,.08,.05,.36],[1.0,.34,.09,.04,.28],[1.6,.04,.15,-.06,.02]],HULL,{});
    m.add(patch([[[-.15,.08,-1.6],[.15,.08,-1.6]],[[-.35,.08,-1],[.35,.08,-1]],[[-.39,.085,0],[.39,.085,0]],[[-.33,.09,1],[.33,.09,1]],[[-.03,.15,1.6],[.03,.15,1.6]]],true),HULL);
    m.box(.56,.012,1.4,0,.092,-.3,{c:'#3a4a50',m:CLOTH});
  },
  sailboat(m) {
    hull(m,[[-3.9,.95,.78,.1,.7],[-2,1.28,.8,.4,1.0],[0,1.34,.86,.5,1.08],[2,.92,.96,.36,.66],[3.3,.36,1.06,.1,.2],[4.15,.04,1.14,-.2,.02]],HULL,{deck:TOP});
    m.add(patch([[[-.92,.8,-3.85],[.92,.8,-3.85]],[[-1.24,.82,-2],[1.24,.82,-2]],[[-1.3,.88,0],[1.3,.88,0]],[[-.88,.98,2],[.88,.98,2]],[[-.33,1.07,3.3],[.33,1.07,3.3]],[[-.02,1.14,4.1],[.02,1.14,4.1]]],true),TOP);
    m.box(1.5,.42,2.7,0,1.08,.35,TOP).box(1.3,.2,1,0,1.08,2,TOP);
    for (const s of [-1,1]) for (const z of [-.5,.3,1.1]) m.box(.02,.14,.42,s*.76,1.14,z,GLASS);
    m.box(1.3,.03,1.5,0,.84,-2.4,TEAK);m.bar([0,.8,-3],[0,1.5,-2.7],.02,CHROME,5).torus(0,1.45,-2.75,.34,.02,CHROME,{n:4,m:14,flat:false});
    m.bar([0,1.2,.7],[0,10.4,.7],.06,CHROME,8);m.bar([0,2.0,.7],[0,2.1,-2.7],.05,CHROME,6);
    // Sails furled and covered; stays.
    m.bar([0,2.16,.5],[0,2.22,-2.5],.13,CANVAS,7);
    for (const p of [[0,1.16,4.1],[0,.86,-3.9],[1.28,.9,.5],[-1.28,.9,.5]]) m.bar(p,[0,10.3,.7],.009,CHROME,3);
    m.bar([0,1.3,4.0],[0,9.8,.95],.055,CANVAS,5);m.bar([-.75,5.6,.7],[.75,5.6,.7],.02,CHROME,4);
    for (const s of [-1,1]) {m.bar([s*.9,1.5,-3.7],[s*1.25,1.5,0],.012,CHROME,4);m.bar([s*1.25,1.5,0],[s*.3,1.7,3.6],.012,CHROME,4);for (const [x,y,z] of [[.9,.8,-3.7],[1.26,.82,-1.9],[1.28,.88,0],[.86,.98,2.1]]) m.bar([s*x,y,z],[s*x,y+.66,z],.012,CHROME,4);}
  },
  cruiser(m) {
    hull(m,[[-5.0,1.5,1.05,.4,1.3],[-2.5,1.66,1.12,.5,1.42],[.5,1.66,1.3,.5,1.34],[3,1.2,1.55,.38,.8],[4.6,.5,1.75,.1,.26],[5.2,.05,1.82,-.1,.02]],HULL,{deck:TOP});
    m.add(patch([[[-1.45,1.06,-4.95],[1.45,1.06,-4.95]],[[-1.6,1.14,-2.5],[1.6,1.14,-2.5]],[[-1.6,1.32,.5],[1.6,1.32,.5]],[[-1.15,1.56,3],[1.15,1.56,3]],[[-.46,1.76,4.6],[.46,1.76,4.6]],[[-.02,1.82,5.15],[.02,1.82,5.15]]],true),TOP);
    m.box(2.5,.55,3.6,0,1.72,.6,TOP).box(2.3,.5,1.4,0,1.72,2.6,TOP,{rx:.2});
    m.add(sheetOf([[-1.2,2.0,1.6],[1.2,2.0,1.6],[-1.05,2.7,.8],[1.05,2.7,.8]]),GLASS);
    for (const s of [-1,1]) {m.add(sheetOf([[s*1.22,2.0,1.6],[s*1.22,2.0,-.9],[s*1.06,2.7,.8],[s*1.06,2.7,-.9]]),GLASS);m.bar([s*1.1,1.3,-2.2],[s*1.05,2.75,-1.4],.04,TOP,6);m.bar([s*.5,1.8,4.4],[s*1.5,2.0,.8],.018,CHROME,4);m.box(.02,.2,1.3,s*1.27,1.74,1.0,GLASS);}
    m.sheet([[[-1.2,2.76,1],[1.2,2.76,1]],[[-1.25,2.86,-.6],[1.25,2.86,-.6]],[[-1.2,2.78,-2.4],[1.2,2.78,-2.4]]],.06,TOP);
    bench(m,2.2,0,-4.2,1.08);bench(m,.7,.6,.1,1.5);m.box(2.6,.08,.8,0,.35,-5.35,TEAK);m.post(0,2.86,-1.4,1.2,.03,TOP,6);
  },
  // --- pieces -----------------------------------------------------------------
  pile(m) {m.post(0,0,0,1,.115,{c:'#5f5142',m:WOOD},8,.105);},
  lift(m) {
    for (const s of [-1,1]) for (const z of [-2.2,2.2]) {m.box(.1,3.2,.1,s*1.45,.1,z,ALU);m.box(.5,.04,.5,s*1.45,-1.45,z,ALU);}
    for (const z of [-2.2,2.2]) m.box(3,.14,.1,0,-.02,z,ALU);
    for (const s of [-1,1]) {m.box(.08,.12,4.4,s*1.45,.2,0,ALU);m.box(.16,.1,4.2,s*.62,.14,0,CARPET);m.box(.08,.08,4.4,s*1.45,1.66,0,ALU);}
    m.torus(1.6,1.3,2.2,.42,.02,ALU,{n:4,m:16,flat:false});
  },
  canopy(m) {
    for (const s of [-1,1]) for (const z of [-2.9,0,2.9]) m.bar([s*1.45,1.4,z*.76],[s*1.5,2.75,z],.03,ALU,5);
    m.sheet([[[-1.62,2.5,3.3],[1.62,2.5,3.3]],[[-1.62,2.5,-3.3],[1.62,2.5,-3.3]]],.02,CANVAS);
    m.sheet([[[1.62,2.5,3.3],[1.62,2.5,-3.3]],[[1.4,2.86,3.3],[1.4,2.86,-3.3]],[[.7,3.1,3.3],[.7,3.1,-3.3]],[[0,3.18,3.3],[0,3.18,-3.3]],[[-.7,3.1,3.3],[-.7,3.1,-3.3]],[[-1.4,2.86,3.3],[-1.4,2.86,-3.3]],[[-1.62,2.5,3.3],[-1.62,2.5,-3.3]]],.02,CANVAS);
    for (const s of [-1,1]) m.box(.02,.42,6.6,s*1.63,2.34,0,CANVAS);
  },
  raft(m) {
    for (let k=-4;k<=4;k++) m.box(.24,.04,2.4,k*.265,.42,0,TEAK);
    m.box(2.4,.14,2.4,0,.32,0,{c:'#7b6a56',m:WOOD});for (const x of [-.85,.85]) for (const z of [-.85,.85]) m.post(x,-.18,z,.42,.28,{c:'#2c4f7a',m:PLASTIC},10);
    for (const s of [-.2,.2]) m.bar([s,-.6,1.26],[s,1.0,1.26],.022,CHROME,5);for (let k=0;k<3;k++) m.bar([-.2,-.45+k*.3,1.26],[.2,-.45+k*.3,1.26],.02,CHROME,5);
  },
  buoy(m) {m.ball(0,.08,0,.28,HULL,9,6);m.torus(0,.06,0,.285,.018,{c:'#23507e',m:PLASTIC},{n:3,m:9});},
  stone(m) {
    const g=new THREE.IcosahedronGeometry(.75,1),p=g.attributes.position;
    for (let i=0;i<p.count;i++) {const h=Math.sin(p.getX(i)*9.1+p.getY(i)*13.7+p.getZ(i)*5.3),k=.86+.2*h;p.setXYZ(i,p.getX(i)*k*1.1,p.getY(i)*k*.8,p.getZ(i)*k);}
    g.computeVertexNormals();
    m.add(g,{c:'#8b867c',s:7,m:STONE});
  },
  reeds(m) {blades(m,34,.62,1.5,.02,'#46561f','#76803a',3);for (let k=0;k<7;k++) {const a=k*2.4,r=.12+.35*((k*37%10)/10),x=Math.cos(a)*r,z=Math.sin(a)*r;m.post(x,1.25,z,.24,.017,{c:'#573b22',m:MATTE},5);m.bar([x*.9,0,z*.9],[x,1.5,z],.006,{c:'#7d8446',m:MATTE},3);}},
  cordgrass(m) {blades(m,42,.8,.95,.018,'#566326','#8e8a4a',3);},
  lily(m) {
    for (let k=0;k<9;k++) {
      const a=k*2.39996,r=.16+.2*Math.sqrt(k)*.95,R=.15+.07*((k*53%10)/10),g=new THREE.CircleGeometry(R,10,.3,Math.PI*2-.5);
      g.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI/2).premultiply(new THREE.Matrix4().makeRotationY(a*1.7)).premultiply(new THREE.Matrix4().makeTranslation(Math.cos(a)*r,.004*k%.015,Math.sin(a)*r)));
      m.add(g,{c:k%3?'#4d7a35':'#5f8a3e',m:MATTE});
    }
    for (let k=0;k<5;k++) m.ball(.2+Math.cos(k*1.257)*.05,.07,.1+Math.sin(k*1.257)*.05,.045,{c:'#efe6ea',m:MATTE},4,2,1.4);
    m.ball(.2,.08,.1,.035,{c:'#e7bd4c',m:MATTE},5,4);
  },
};
// Upright bent blades scattered in a clump.
function blades(m,n,R,h,w,low,tip,segments) {
  const p=[],c=[],idx=[],a0=new THREE.Color(low),a1=new THREE.Color(tip);
  for (let k=0;k<n;k++) {
    const a=k*2.39996,r=R*Math.sqrt((k+.5)/n),x=Math.cos(a)*r,z=Math.sin(a)*r,H=h*(.62+.38*((k*71%17)/17)),lean=.18+.3*((k*29%11)/11),t=a+k,o=p.length/3;
    for (let i=0;i<=segments;i++) {
      const u=i/segments,b=lean*u*u*H*.6,q=w*(1-u*.92),px=x+Math.cos(t)*b,pz=z+Math.sin(t)*b,col=a0.clone().lerp(a1,u);
      p.push(px-Math.sin(t)*q,H*u,pz+Math.cos(t)*q,px+Math.sin(t)*q,H*u,pz-Math.cos(t)*q);
      c.push(col.r,col.g,col.b,col.r,col.g,col.b);
      if (i<segments) {const b0=o+i*2;idx.push(b0,b0+1,b0+2,b0+1,b0+3,b0+2);}
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  // Lit as a tuft, not as slivers.
  g.setAttribute('normal',new THREE.Float32BufferAttribute(p.flatMap((v,i)=>i%3===0?[v*.5,.86,p[i+2]*.5]:[]),3));
  g.setIndex(idx);
  m.add(g,{c:'#ffffff',m:MATTE});
  m.parts.at(-1).setAttribute('color',new THREE.Float32BufferAttribute(c,3));
}
const sheetOf=q=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(q.flat(),3));g.setIndex([0,1,2,1,3,2,0,2,1,1,2,3]);g.setAttribute('normal',new THREE.Float32BufferAttribute(Array(4).fill([0,.5,.86]).flat(),3));return g;};
const tubeZ=(r,l,x,y,z)=>new THREE.CylinderGeometry(r,r,l,12).applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI/2).setPosition(x,y,z));
const coneZ=(r,l,x,y,z)=>new THREE.CylinderGeometry(.04,r,l,12).applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI/2).setPosition(x,y,z));

const RANGE={runabout:420,pontoon:460,fishing:380,rowboat:280,jetski:240,kayak:220,canoe:260,paddleboard:220,sailboat:560,cruiser:560,pile:340,lift:300,canopy:460,raft:300,buoy:200,stone:150,reeds:150,cordgrass:150,lily:110};
const BOAT=new Set(['runabout','pontoon','fishing','rowboat','jetski','kayak','canoe','paddleboard','sailboat','cruiser']);

/** Geometry of one boat or piece, for modules that move their own. */
export function boatGeometry(name) {const m=new Model();models[name](m);return m.build();}

/** Piece finish whose slot 7 takes the instance colour; floats gently when aVariant.y > 0. */
export function floatMaterial(time) {
  const material=pieceMaterial(),base=material.onBeforeCompile;
  material.side=THREE.DoubleSide;
  material.onBeforeCompile=(p,r)=>{
    base(p,r);
    p.uniforms.uFloat=time;
    p.vertexShader=p.vertexShader.replace('attribute vec2 aVariant;','attribute vec2 aVariant;uniform float uFloat;')
      .replace('vTone*=instanceColor;','vTone=uv.x>6.5?color*instanceColor:color;')
      .replace('if (uv.x>.5) vTone=','if (uv.x>.5 && uv.x<6.5) vTone=')
      .replace('#include <project_vertex>',`
        #ifdef USE_INSTANCING
        if (aVariant.y>0.) {
          float seed=instanceMatrix[3].x*.37+instanceMatrix[3].z*.53,k=aVariant.y;
          float roll=sin(uFloat*1.13+seed)*.028*k,pitch=sin(uFloat*.83+seed*1.7)*.016*k;
          transformed.y+=sin(uFloat*.95+seed*.6)*.035*k+transformed.x*roll+transformed.z*pitch;
          transformed.x-=transformed.y*roll;
        }
        #endif
        #include <project_vertex>`);
  };
  material.customProgramCacheKey=()=>'water-float';
  return material;
}

/** Prototypes for the instancer: boat.* and water.* */
export function createWaterPrototypes(time) {
  const shared=new Map(),out={};
  for (const name of Object.keys(models)) {
    const range=RANGE[name];
    if (!shared.has(range)) shared.set(range,withDissolve(floatMaterial(time),range));
    out[`${BOAT.has(name)?'boat':'water'}.${name}`]={geometry:boatGeometry(name),material:shared.get(range),range,castShadow:/runabout|pontoon|fishing|cruiser|sailboat|canopy/.test(name)};
  }
  return out;
}

/** Mesh materials of the kit, besides the surface itself. */
export function createWaterMaterials(time,{mirror=false}={}) {
  return {waterDock:buildMaterial(),waterDeep:createWaterMaterial(time,{deep:true,mirror}),bedDeep:new THREE.MeshBasicMaterial({visible:false}),poolShell:new THREE.MeshLambertMaterial({color:'#8fb9c2'})};
}
