import * as THREE from 'three';
import {hull,hullPaint,gel,rubber,alloy,steel,teak,sole,vinyl,glass,blue,canvas,welt,
  mould,rod,path,cleat,loft} from './pieces-hull.js';

const treadFinish={c:'#626363',m:6},saddleFinish={c:'#252c31',m:4};
const pad={c:'#444b4d',m:4},cord={c:'#c2b29a',m:4},cedar={c:'#a97048',m:3};

export function jetski(m) {
  // One skin from keel to crown. The two reverse bends form sunken foot trays
  // alongside the seat pedestal; both disappear into the shoulders of the hood.
  const stations=[
    // z, beam, keel, rail, foot sole, pedestal half-width, crown
    [-1.52,.38,-.13,.14,.145,.12,.17],
    [-1.21,.55,-.29,.19,.16,.23,.646],[-.99,.575,-.31,.22,.17,.255,.91],[-.71,.59,-.33,.23,.18,.23,1.0],
    [-.44,.592,-.34,.25,.18,.205,.975],
    [-.13,.585,-.33,.26,.19,.18,.92],[.15,.574,-.31,.28,.25,.21,.94],
    [.42,.56,-.28,.31,.49,.27,1.03],[.68,.526,-.23,.34,.60,.28,.91],
    [.92,.477,-.16,.37,.59,.24,.735],[1.16,.398,-.09,.39,.54,.20,.61],
    [1.492,.163,-.057,.331,.36,.076,.399],
    [1.55,.003,.037,.321,.325,.001,.331]];
  const rings=stations.map(([z,w,k,rail,sole,spine,top])=>{
    const belt=rail-.065,boot=Math.max(-.032,k+.04),nose=THREE.MathUtils.smoothstep(z,.39,1.54);
    const p=(x,y)=>[x,y,z-.19*nose*((rail-y)/(rail-k))**2*(y<rail?1:0)];
    // A horizontal tread beneath each shoe, dropping to the reboarding step aft.
    const tread=sole+(.745-sole)*THREE.MathUtils.smoothstep(z,-.98,-.11)*(1-THREE.MathUtils.smoothstep(z,.15,.87));
    const hood=THREE.MathUtils.smoothstep(z,.19,.87);
    const rim=THREE.MathUtils.lerp(tread+(.105-.095*nose)*THREE.MathUtils.smoothstep(z,-1.38,-.23),belt+.046,hood);
    const outer=THREE.MathUtils.lerp(tread,rail+.105*(1-nose),hood);
    const inner=THREE.MathUtils.lerp(tread,top-.038*(1-nose),hood);
    const side=[p(.77*w,k+(boot-k)*.49),p(.89*w,boot),p(.90*w,boot+.027),
      p(w,belt-.025),p(w*.995,belt),p(w*.94,rim),p(w*.81,outer),
      p(Math.min(spine+.022,w*.74),inner),p(spine,Math.max(top-.060*(1-nose),tread+.012)),p(spine*.80,top)];
    return [p(0,k),...side,...side.slice().reverse().map(([x,y,z])=>[-x,y,z])];
  });
  const skin=[gel,gel,blue,gel,rubber,hullPaint,hullPaint,treadFinish,rubber,hullPaint];
  const first=m.parts.length;
  loft(m,rings,[...skin,hullPaint,...skin.slice().reverse()],gel,.78);
  // The tread and saddle-side trim merge into the painted forward cowling.
  const paint=new THREE.Color(hullPaint.c);
  for (const band of [7,8,12,13]) {
    const {uv,color}=m.parts[first+band].attributes;
    for (let i=0;i<stations.length;i++) if (stations[i][0]>=.68) {
      for (const j of [2*i,2*i+1]) {uv.setX(j,7);color.setXYZ(j,paint.r,paint.g,paint.b);}
    }
  }
  mould(m,[[-1.17,.09,.63,.71],[-1.02,.205,.85,.995],[-.84,.247,.94,1.135],
    [-.44,.204,.96,1.15],[-.18,.165,.92,1.11],[.07,.13,.92,1.08],
    [.22,.065,.956,1.045]],saddleFinish,{bevel:.32,soften:1});
  mould(m,[[.04,.105,.94,1.23],[.16,.195,.94,1.32],[.33,.18,.955,1.29],[.58,.095,.90,1.025]],hullPaint,{side:rubber});
  m.box(.17,.077,.018,0,1.239,.056,glass,{rx:-.15});
  for (const s of [-1,1]) {
    m.bar([s*.10,1.29,.12],[s*.215,1.49,.07],.022,alloy,5);
    rod(m,[s*.21,1.49,.07],[s*.31,1.48,-.005],.03,rubber,6);
    m.bar([s*.25,1.00,.43],[s*.415,1.065,.38],.023,rubber,5);
    m.add(new THREE.SphereGeometry(1,7,3).scale(.1,.057,.067).translate(s*.414,1.087,.383),rubber);
    m.beam([s*.359,1.085,.321],[s*.47,1.092,.321],.01,.051,glass);
  }
}

function lacing(m,z,w,y,step) {
  for (const s of [-1,1]) path(m,[[s*w,y,z],[-s*w*.82,y+.016,z+step],[s*w*.62,y+.012,z+2*step]],.009,rubber,4);
}
export function kayak(m) {
  hull(m,[[-1.64,.016,.19,-.08,.009,.40,.19],[-1.25,.19,.16,.045,.14,.6,.19],
    [-.75,.30,.16,.10,.24,.64,.215],[-.53,.345,.17,.12,.28,.58,.24],[-.39,.356,.175,.12,.29,.72,.056],
    [-.13,.36,.18,.125,.29,.84,.032],[.26,.35,.19,.12,.28,.79,.035],[.50,.355,.20,.158,.336,.53,.068],
    [.70,.352,.257,.164,.331,.85,.289],[.95,.322,.255,.122,.305,.80,.28],[1.17,.255,.192,.074,.22,.55,.24],[1.64,.014,.245,-.096,.007,.38,.25]],
    hullPaint,{deck:hullPaint,inner:hullPaint,liner:hullPaint,rail:hullPaint,stripe:rubber,boot:hullPaint});
  const rim=[[.20,.189,-.53],[.26,.197,-.39],[.306,.203,-.13],[.282,.213,.26],[.177,.222,.5],[.113,.226,.59]];
  for (const s of [-1,1]) path(m,rim.map(([x,y,z])=>[x*s,y,z]),.021,rubber,5);
  for (const [z,w,y] of [[-.53,.2,.189],[.59,.113,.226]]) rod(m,[-w,y,z],[w,y,z],.021,rubber,5);
  mould(m,[[-.33,.17,.041,.065],[-.18,.21,.034,.063],[.03,.18,.036,.059]],pad);
  m.box(.36,.15,.052,0,.14,-.34,pad,{rx:-.25});
  for (const s of [-1,1]) m.beam([s*.185,.192,.30],[s*.14,.206,.47],.061,.035,pad);
  for (const s of [-1,1]) path(m,[[s*.175,.293,.73],[-s*.155,.294,.87],[s*.13,.276,1.015]],.009,rubber,4);
  const hatch=new THREE.CylinderGeometry(.146,.155,.025,12).scale(1,1,1.45).translate(0,.223,-.83);
  m.add(hatch,rubber);
}
export function paddleboard(m) {
  hull(m,[[-1.62,.17,.071,.045,.16,.68,.076],[-1.46,.31,.077,.069,.285,.74,.081],
    [-1.03,.38,.084,.077,.35,.74,.092],[-.25,.4,.085,.078,.37,.74,.094],[.48,.38,.087,.07,.35,.74,.097],
    [.98,.31,.096,.04,.27,.74,.106],[1.37,.18,.13,-.013,.14,.7,.146],[1.62,.025,.18,-.087,.012,.6,.185]],
    hullPaint,{deck:gel,rail:hullPaint,stripe:hullPaint,boot:hullPaint});
  mould(m,[[-1.36,.2,.078,.10],[-1.17,.31,.083,.104],[-.35,.34,.09,.108],[.38,.30,.091,.108],[.56,.22,.094,.104]],pad);
  for (const s of [-1,1]) for (let i=0;i<6;i++)
    m.beam([s*.048,.11,-1.06+i*.23],[s*.275,.11,-.98+i*.23],.012,.008,sole);
  lacing(m,.66,.204,.112,.19);
  m.box(.055,.014,.14,0,.109,-.005,rubber);
  mould(m,[[-1.38,.012,-.24,-.055],[-1.28,.018,-.29,-.06],[-1.05,.012,-.07,-.058]],rubber);
}
export function canoe(m) {
  hull(m,[[-2.44,.018,.50,-.065,.009,.44,.48],[-2.12,.151,.40,.042,.084,.68,.24],
    [-1.55,.33,.33,.112,.22,.88,.048],[-.8,.434,.30,.155,.33,.91,.035],
    [0,.46,.29,.17,.36,.91,.033],[.78,.437,.30,.15,.33,.91,.035],[1.53,.373,.34,.235,.352,.88,.046],[1.79,.332,.365,.228,.315,.84,.064],
    [2.12,.15,.42,.034,.084,.68,.26],[2.44,.016,.53,-.08,.008,.44,.51]],
    hullPaint,{deck:teak,inner:cedar,rail:teak,liner:cedar,stripe:hullPaint,boot:hullPaint});
  for (const [z,w] of [[-1.5,.29],[1.2,.35]]) {
    for (const dz of [-.13,.13]) m.box(w*2,.04,.045,0,.357,z+dz,teak);
    for (let k=-2;k<=2;k++) m.box(w*.29,.025,.24,k*w*.34,.365,z,sole);
  }
  for (const [z,w] of [[-.89,.377],[-.37,.392],[.36,.392],[.9,.377]]) {
    const half=[[0,.044,z],[w*.65,.053,z],[w*.84,.107,z],[w,.277,z]];
    for (const s of [-1,1]) path(m,half.map(([x,y,z])=>[s*x,y,z]),.012,welt,4);
  }
  for (const [z,w] of [[-1.5,.30],[1.2,.35]]) for (const s of [-1,1]) m.box(.036,.09,.22,s*(w-.038),.321,z,teak);
  m.beam([-.422,.274,0],[.422,.274,0],.079,.033,teak);
}
/** shipped:false leaves the oars out, for a boat somebody rows. */
export function rowboat(m,shipped=true) {
  hull(m,[[-1.83,.45,.39,.09,.34,.78,.32],[-1.57,.57,.36,.15,.46,.81,.074],[-.95,.68,.335,.19,.54,.87,.063],
    [-.22,.72,.34,.2,.58,.87,.06],[.5,.69,.36,.18,.54,.85,.062],[1.09,.56,.405,.135,.42,.82,.072],
    [1.51,.34,.452,.063,.22,.76,.17],[1.84,.023,.52,-.06,.011,.3,.5]],
    hullPaint,{deck:teak,inner:cedar,rail:teak,liner:teak,stripe:gel});
  for (const [z,w,y] of [[-1.24,.57,.30],[-.15,.665,.36],[.92,.545,.32]]) {
    m.box(w*2,.046,.245,0,y-.023,z,teak);
    for (const s of [-1,1]) m.beam([s*w*.7,.107,z],[s*w*.85,y-.048,z],.055,.084,teak);
  }
  m.box(.92,.048,.15,0,.258,-.62,teak);
  // A cushion on the middle thwart; the locks stand an arm's length astern of it.
  mould(m,[[-.31,.18,.355,.39],[-.24,.215,.355,.405],[-.06,.21,.355,.405],[.01,.18,.355,.39]],vinyl,{side:welt});
  for (const s of [-1,1]) {
    m.post(s*.69,.335,-.52,.061,.029,alloy,6);
    m.torus(s*.69,.43,-.52,.037,.01,alloy,{n:4,m:8,flat:false});
    if (!shipped) continue;
    rod(m,[s*.33,.34,-1.41],[s*.32,.38,.63],.021,teak,7);
    mould(m,[[.62,.021,.36,.4],[.77,.063,.36,.40],[1.17,.071,.36,.387],[1.26,.05,.36,.38]],teak,{x:s*.32});
  }
}

export function sailboat(m) {
  hull(m,[[-3.98,.73,.68,.13,.47,.7,.69],[-3.49,1.04,.70,.35,.72,.68,.72],[-3.21,1.13,.72,.44,.82,.64,.39],
    [-2.36,1.28,.74,.55,.98,.61,.39],[-1.53,1.34,.77,.66,1.02,.55,.42],[-.94,1.35,.80,.72,1.03,.46,.81],
    [.25,1.31,.83,.73,.98,.5,.86],[1.55,1.12,.88,.61,.81,.54,.92],[2.72,.76,.94,.38,.50,.46,.97],
    [3.55,.37,1.00,.14,.22,.46,1.02],[4.1,.023,1.06,-.13,.011,.36,1.06]],hullPaint,{inner:teak,stripe:blue});
  // A ballast fin and spade rudder remain visible on a lift or when heeled.
  mould(m,[[-.94,.037,-1.01,-.38],[-.62,.107,-1.04,-.46],[.45,.08,-.85,-.48],[.78,.032,-.57,-.46]],rubber);
  mould(m,[[-3.53,.024,-.77,-.08],[-3.22,.036,-.66,-.11]],rubber);
  mould(m,[[-1.40,.83,.73,1.25],[-1.14,.94,.73,1.36],[.13,.91,.79,1.38],[1.12,.75,.85,1.29],[1.91,.49,.89,1.09],[2.2,.3,.92,.98]],gel);
  for (const s of [-1,1]) {
    m.beam([s*.929,1.18,-1.03],[s*.906,1.19,.05],.025,.105,glass);
    m.beam([s*.882,1.19,.19],[s*.773,1.13,.94],.024,.10,glass);
    mould(m,[[-3.23,.145,.71,1.36],[-2.84,.22,.68,1.43],[-1.64,.22,.72,1.43]],teak,{x:s*.70,side:gel});
    const rail=[[.87,.76,-3.69],[1.22,.74,-2.36],[1.31,.8,-.48],[1.08,.91,1.58],[.62,.99,2.99],[.12,1.06,3.92]];
    path(m,rail.map(([x,y,z])=>[s*x,y+.44,z]),.012,steel,4);
    for (const [x,y,z] of rail) rod(m,[s*x,y,z],[s*x,y+.44,z],.014,alloy,4);
    cleat(m,s*.79,.72,-3.62,.8);
    m.post(s*.99,.777,-1.32,.08,.086,alloy,8,.052);
    m.post(s*.99,.857,-1.32,.045,.052,steel,8,.084);
    for (const dx of [-.107,0,.107]) m.box(.012,.011,1.24,s*.70+dx,1.435,-2.29,cedar);
  }
  m.box(.71,.032,.47,0,1.39,-.93,teak);
  m.box(.67,.30,.045,0,1.09,-1.412,teak);
  rod(m,[0,.56,-3.6],[.10,1.16,-2.92],.039,teak,6);
  rod(m,[.10,1.16,-2.92],[.42,1.49,-2.50],.018,alloy,6);
  rod(m,[0,1.34,.42],[0,9.46,.32],.052,alloy,8);
  rod(m,[0,2.12,.42],[0,2.21,-2.64],.049,alloy);
  const cover=[[-2.7,.045],[-2.42,.11],[-2.04,.10],[-2.00,.10],[-1.54,.155],[-1.12,.125],
    [-1.08,.125],[-.65,.169],[-.25,.15],[-.21,.15],[.31,.178]];
  const rings=cover.map(([z,r])=>Array.from({length:8},(_,i)=>{
    const a=i*Math.PI/4;
    return [r*Math.cos(a),2.20+r*(1+Math.sin(a))*(1+(z+2.7)*.071),z];
  }));
  for (const [i,ring] of rings.slice(0,-1).entries()) {
    const paint=[2,5,8].includes(i)?cord:canvas;
    // The ties use the same skin as the cover at each station.
    loft(m,[ring,rings[i+1]],Array(8).fill(paint),paint,.8);
  }
  for (const p of [[0,.72,-3.82],[0,1.06,4.01]]) rod(m,p,[0,9.43,.32],.011,steel,4);
  rod(m,[0,1.21,3.94],[0,8.86,.58],.042,vinyl,6);
  for (const s of [-1,1]) {
    const spread=[s*.73,5.09,.37];
    rod(m,[0,5.14,.37],spread,.025,alloy,5);
    path(m,[[s*1.26,.85,.24],spread,[0,9.36,.32]],.011,steel,4);
  }
}
