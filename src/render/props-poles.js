import * as THREE from 'three';
import {C,at,box,cyl,disc,inset,rod,tube,turned,slab,clipped,tint,section} from './props-shapes.js';
import {panel} from './props-signs.js';

function base(radius,color,compact=false) {
  if (!compact) {
    // Rolled skirt over the anchor plate. The inset service door and its latch
    // take the place of buried caps and the backs of the anchor nuts.
    const foot=turned([[radius*1.2,-.29],[radius*1.14,.08]],C.concrete,8,0,'top');
    const skirt=turned([[radius*.79,.126],[radius*.79,.174,C.iron],[radius*.68,.21],[radius*.66,.47],[radius*.49,.56]],color,8,0,'top');
    const nuts=[];
    for(const i of [-1,1]) for (const j of [-1,1]) nuts.push(turned([[.021,.128],[.021,.157]],C.iron,5,0,'top').translate(i*radius*.68,0,j*radius*.68));
    return [foot,skirt,...nuts,box(radius*1.72,.05,radius*1.72,color,0,.103,0),
      box(radius*.57,.19,.021,C.iron,0,.333,radius*.642),inset(radius*.49,.168,color,0,.333,radius*.642+.012),
      inset(.025,.015,C.black,0,.393,radius*.642+.014)];
  }
  return [turned([[radius*1.2,-.29],[radius*1.14,.08]],C.concrete,8,0,'top'),
    box(radius*1.72,.05,radius*1.72,color,0,.103,0),
    ...[-1,1].flatMap(i=>[-1,1].map(j=>
      disc(.023,C.iron,0,0,0,6).rotateX(-Math.PI/2).translate(i*radius*.68,.13,j*radius*.68))),
    turned([[radius*.72,.126],[radius*.69,.48],[radius*.49,.56]],color,8,0,'open'),
    box(radius*.64,.19,.022,C.steel,0,.31,radius*.66)];
}
function serviceHead(y,z,scale) {
  const hood=turned([[.13,0],[.18,.046],[.12,.12]],C.steel,6,0,'top').scale(1,1,1.85);
  const lens=turned([[.075,-.065],[.14,0]],C.lens,6,0,'both').scale(1,1,1.55);
  return [hood,lens].map(g=>g.scale(scale,scale,scale).translate(0,y,z));
}
function cobra(y,z,scale=1,lit=true) {
  const shell=turned([[.16,0],[.215,.045,C.dark],[.21,.105],[.145,.17,C.galv],[.05,.185]],C.steel,10).scale(.94,1,1.82);
  // The lens sits inside the shell's rim: wider, its edge glowed through the top of the head.
  const lens=turned([[.065,-.075],[.135,-.048],[.152,.004,'#bfbbab']],C.lens,10,lit?5:0).scale(.94,1,1.46);
  return [shell,lens].map(g=>g.scale(scale,scale,scale).translate(0,y+.035,z));
}
function armLamp(y,z,led=false) {
  const h=y-.55;
  const pieces=[...base(.235,C.galv),cyl(.114,.069,h-.43,C.galv,0,.48,0,10,0,true),
    tube([[0,h-.03,0],[0,h+.19,.14],[0,y+.08,z*.61],[0,y+.09,z-.12]],.054,C.galv,5,7)];
  if (!led) return [...pieces,...cobra(y,z)];
  return [...pieces,slab(clipped(.38,.12,.034),.82,C.steel,0,y+.075,z),
    box(.31,.035,.62,C.lens,0,y+.002,z,0,5),...[-.19,0,.19].map(d=>box(.38,.021,.035,C.dark,0,y+.135,z+d))];
}
function lantern() {
  const y=5.15;
  return [...base(.16,C.dark),cyl(.073,.046,4.42,C.dark,0,.49,0,8,0,true),
    turned([[.05,4.86],[.13,4.94],[.15,4.98]],C.dark,6),
    cyl(.123,.19,.36,C.lens,0,y-.18,0,6,5,true),
    ...Array.from({length:6},(_,i)=>{const a=i*Math.PI/3,s=Math.sin(a),c=Math.cos(a);
      return rod([s*.124,4.97,c*.124],[s*.19,5.33,c*.19],.014,C.dark,4);}),
    turned([[.219,5.328],[.228,5.356,'#786649'],[.083,5.495],[.035,5.51],[.016,5.56,'#98805a']],C.dark,6)];
}
function lotLamp() {
  const pieces=[cyl(.31,.295,1.12,C.concrete,0,-.36,0,12),box(.28,.045,.28,C.steel,0,.783,0),
    box(.16,7.13,.16,C.dark,0,4.356,0),box(.077,.24,.013,C.steel,0,1.08,.081),box(1.63,.095,.093,C.dark,0,7.916,0)];
  for(const x of [-.78,.78]) pieces.push(slab(clipped(.44,.15,.03),.55,C.dark,x,7.89,0),box(.36,.035,.45,C.lens,x,7.81,0,0,5),
    ...[-.13,0,.13].map(z=>box(.39,.023,.025,C.steel,x,7.974,z)));
  return pieces;
}
function flood() {
  const pieces=[...base(.32,C.galv),cyl(.19,.116,15.25,C.galv,0,.47,0,10,0,true),box(3.14,.13,.16,C.steel,0,15.64,0)];
  for(const x of [-1.21,-.61,0,.61,1.21]) {
    pieces.push(rod([x,15.64,0],[x,15.81,.045],.046,C.iron,5),
      // The outer heads splay a little, so the bank covers the field's width.
      at(box(.52,.41,.18,C.dark),x,15.838,.114,.41,x*.1),
      at(box(.445,.325,.015,C.lens,0,0,.094,0,5),x,15.838,.114,.41,x*.1));
  }
  return pieces;
}
function signalMast() {
  // Only the arm has unit length. The instance reach stretches its x coordinates; head hangers span the rise.
  // Extrude perpendicular sections with a fixed radius in metres even at a 24 m reach.
  const sections=[[0,5.73,.101],[.13,5.944,.09],[.34,5.97,.078],[.68,6.01,.06],[1,5.98,.047]];
  const sweep=new THREE.CylinderGeometry(1,1,1,7,sections.length-1,true).rotateZ(Math.PI/2);
  const pos=sweep.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const [t,h,r]=sections[Math.round((.5-pos.getX(i))*(sections.length-1))];
    pos.setXYZ(i,-t,h+pos.getY(i)*r,pos.getZ(i)*r);
  }
  sweep.computeVertexNormals();
  const shaped=tint(sweep,C.galv,9);
  // A high swept neck with a broad shoe and a thinner tip. Scale each
  // cross-section about the centreline without adding rings or a draw.
  const neck=tube([[0,5.99,0],[0,6.55,.14],[0,6.91,.76],[0,6.91,1.59]],.066,C.galv,4,5);
  const {position,normal}=neck.attributes;
  for (let i=0;i<position.count;i++) {
    const taper=.029*Math.min(1,Math.max(0,position.getZ(i)/1.59));
    position.setXYZ(i,position.getX(i)-normal.getX(i)*taper,position.getY(i)-normal.getY(i)*taper,position.getZ(i)-normal.getZ(i)*taper);
  }
  // Lower protective sleeve, bare tapered shaft and a cast arm socket.
  // The plate now hangs in the available gap between the actual heads.
  return [...base(.29,C.dark,true),turned([[.153,.47],[.143,1.26,C.dark],[.095,6.13]],C.galv,8,0,'open'),shaped,
    cyl(.13,.128,.25,C.dark,0,5.61,0,8),
    neck,...serviceHead(6.82,1.68,1.1),
    box(.43,.45,.26,C.dark,.20,2.94,.13),panel(.355,.365,21,.20,2.94,.265),
    box(.43,.045,.18,C.black,.2,3.167,.31),box(.12,.23,.065,C.yellow,0,1.06,.15),
    disc(.036,C.edge,0,1.045,.185),box(.40,.83,.27,C.steel,-.12,1.8,-.16),
    section(.35,.74,.02,C.galv,-.12,1.8,-.306,'rludb')];
}
function signalHead() {
  const pieces=[slab(clipped(.635,1.345,.082),.026,'#353c3b',0,0,-.11),
    slab(clipped(.372,1.108,.053),.245,'#ad7727'),rod([0,.50,0],[0,.72,0],.047,C.steel,6),
    box(.15,.07,.14,C.galv,0,.696,0)];
  for(const [y,code] of [[.35,1],[0,2],[-.35,3]]) {
    pieces.push(disc(.162,C.black,0,y,.125,12),disc(.14,'#252b2b',0,y,.135,14,code));
    // Open-bottom visor. Its angle spans the crown and both cheeks in the xy plane.
    const hood=new THREE.CylinderGeometry(.159,.164,1,7,1,true,Math.PI*.37,Math.PI*1.26).rotateX(Math.PI/2);
    const p=hood.attributes.position;
    for(let i=0;i<p.count;i++) p.setZ(i,p.getZ(i)>0?.115+.18*(p.getY(i)/.164+1)*.5:0);
    hood.computeVertexNormals();
    const outer=tint(hood,C.black),inner=outer.clone().scale(-1,1,1);
    pieces.push(outer.translate(0,y,.131),inner.translate(0,y,.131));
  }
  return pieces;
}
function walkSignal() {
  return [...base(.16,C.dark,true),cyl(.074,.062,3.17,C.galv,0,0,0,7),
    box(.49,.5,.24,C.dark,0,2.71,.15),panel(.405,.415,21,0,2.71,.277),
    box(.48,.04,.22,C.black,0,2.97,.32),box(.12,.22,.07,C.yellow,0,1.07,.09),
    disc(.038,C.edge,0,1.07,.13)];
}
function spanPole() {
  return [...base(.28,C.dark,true),cyl(.154,.092,6.95,C.galv,0,0,0,8),
    cyl(.13,.13,.16,C.dark,0,6.42,0,8),cyl(.12,.12,.08,C.steel,0,6.94,0,8)];
}
/** A distribution pole: `arms` a crossarm for three phases, else one phase on a pin at the top; `can` a transformer hung on it.
 *  Every pole carries the house supply on a spool and, a man's height lower, the telephone and cable clamps (gen/props/spans.js).
 *  The wood is weathered grey, as poles are after a few years. */
function utility({arms=true,can=false}={}) {
  const pieces=[cyl(.174,.103,10.62,'#82786c',0,-.52,0,9),
    box(.09,.12,.27,C.steel,0,7.62,0),box(.07,.09,.28,C.iron,0,6.60,0),box(.07,.11,.30,C.iron,0,6.26,0),
    rod([-.13,-.2,0],[-.13,7.52,0],.02,C.steel,4)];
  const glass=(x,y)=>pieces.push(turned([[.044,y-.135],[.067,y-.09],[.041,y-.063],[.051,y-.039],[.037,y-.002]],'#8a9c90',4,0,'top').translate(x,0,0));
  if (arms) {
    pieces.push(box(2.52,.14,.145,'#7b7063',0,9.105,0),...[-1,1].map(s=>rod([0,8.53,.04],[s*.83,9.10,.045],.022,C.steel,4)));
    for (const x of [-1.1,-.45,.45,1.1]) glass(x,9.305);
  } else {pieces.push(cyl(.03,.03,.18,C.iron,0,10.08,0,5));glass(0,10.36);}
  if (can) pieces.push(turned([[.194,8.02],[.222,8.05],[.216,8.72],[.237,8.75],[.225,8.79]],'#9fa69d',7,0,'top').translate(.34,0,0),
    box(.18,.55,.1,C.steel,.15,8.42,0),cyl(.04,.032,.16,C.iron,.34,8.78,0,6),
    rod([.34,8.95,0],[.05,arms?9.1:10.1,0],.011,C.black,3),rod([.42,8.5,.1],[.04,7.62,.1],.013,C.black,3));
  return pieces;
}
/** A street lamp on a distribution pole: the arm runs along +z, over the road. */
function poleArm() {
  return [tube([[0,7.14,.1],[0,7.46,.5],[0,7.72,1.2],[0,7.74,1.86]],.032,C.galv,5,5),box(.1,.3,.05,C.steel,0,7.14,.13),...cobra(7.62,2.02,.72)];
}
/** The guy of a pole that is pulled one way: wire and yellow guard, the anchor out along +z. */
function poleGuy() {
  return [rod([0,8.85,.08],[0,-.15,3.9],.012,C.steel,4),rod([0,2.3,2.84],[0,.1,3.79],.028,'#c6a854',5)];
}
function pylon() {
  const pieces=[];
  for(const x of [-1,1]) for(const z of [-1,1]) pieces.push(box(.42,.56,.42,C.concrete,x*2.4,-.14,z*2.4),rod([x*2.4,.08,z*2.4],[x*.34,27,z*.34],.11,C.galv,5));
  for(const [y,top] of [[.1,5],[5,10],[10,15],[15,20],[20,25]]) {
    const a=2.4-2.06*y/27,b=2.4-2.06*top/27;
    for(const [x,z,u,v] of [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]]) pieces.push(rod([x*a,y,z*a],[u*b,top,v*b],.068,C.galv,4));
  }
  for(const [y,half] of [[21,5.5],[25,4]]) {
    pieces.push(box(half*2,.16,.20,C.galv,0,y,0));
    for(const s of [-1,1]) pieces.push(rod([s*.64,y-1.56,0],[s*half,y,0],.084,C.galv,4),cyl(.094,.08,.63,C.iron,s*(half-.12),y-.64,0,6));
  }
  return pieces;
}
export function poleKinds(make) {
  return {'lamp.street':make(armLamp(8.75,2.2),420),'lamp.highway':make(armLamp(11.9,3,true),520),
    'lamp.residential':make(lantern(),260),'lamp.lot':make(lotLamp(),380),'lamp.flood':make(flood(),600),
    'signal.mast':make(signalMast(),420),'signal.head':make(signalHead(),420),
    'signal.span':make(spanPole(),420),'signal.walk':make(walkSignal(),320),
    'pole.line':make(utility(),430),'pole.utility':make(utility({can:true}),430),
    'pole.single':make(utility({arms:false}),430),'pole.tap':make(utility({arms:false,can:true}),430),
    'pole.arm':make(poleArm(),430),'pole.guy':make(poleGuy(),160,false),pylon:make(pylon(),1200)};
}
