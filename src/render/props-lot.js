import {C,at,box,cyl,disc,rod,tube,slab,turned,clipped} from './props-shapes.js';
import {post,panel,sheet} from './props-signs.js';
import {boatTrailer} from '../gen/ground/lots/trailer.js';
import {LOT_CELLS} from './props-atlas.js';
export {LOT_CELLS,drawLotCells} from './props-atlas.js';

export function lotKinds(make) {
  const board=(w,h,cell,x,y,z)=>[box(w+.055,h+.066,.115,C.dark,x,y,z-.059),panel(w,h,cell,x,y,z)];
  const corral=[];
  for(const x of [-1.22,1.22]) {
    corral.push(rod([x,-.51,-2.39],[x,2.46,-2.39],.037,C.galv,4),
      at(slab([[-2.39,.951],[2.24,.951],[2.365,.826],[2.365,-.51],[2.435,-.51],[2.435,.85],[2.27,1.021],[-2.39,1.021]],.055,C.galv),x,0,0,0,-Math.PI/2),
      rod([x,.47,-2.39],[x,.47,2.40],.027,C.galv,4));
  }
  corral.push(rod([-1.22,.98,2.38],[1.22,.98,2.38],.035,C.galv,4),
    rod([-1.22,2.46,-2.39],[1.22,2.46,-2.39],.035,C.galv,4),
    ...board(1.5,.42,LOT_CELLS.corral,0,2.23,-2.32),panel(1.5,.42,LOT_CELLS.corral,0,0,0).rotateY(Math.PI).translate(0,2.23,-2.442));
  // Wire basket walls share the cutout cell. A flared rear rests on the two caster frames.
  const cartX=-.4,w=.49,side=[[-.41,.94],[.38,.855],[.30,.58],[-.32,.58]];
  for(const sideSign of [-1,1]) {
    const x=cartX+sideSign*w/2;
    const wall=sheet(side,31,0,0,0);
    corral.push(at(wall,x,0,0,0,-Math.PI/2),
      at(sheet(side.map(([z,y])=>[-z,y]),31,0,0,0),x,0,0,0,Math.PI/2));
    const frame=[[-.42,.085],[.34,.085],[.34,.13],[-.33,.13],[-.175,.603],[-.228,.603]];
    corral.push(at(slab(frame,.033,C.steel),x,0,0,0,-Math.PI/2));
    for(const z of [-.39,.32]) corral.push(at(turned([[.078,0],[.078,.041]],C.rubber,5,0,'top'),
      x,.075,z,0,0,-sideSign*Math.PI/2));
  }
  for(const [z,h,bottom] of [[-.41,.94,-.32],[.38,.855,.30]]) {
    const wall=panel(w,h-.58,31,0,0,0);
    const pos=wall.attributes.position;
    for(let i=0;i<pos.count;i++) if(pos.getY(i)<0) pos.setZ(i,bottom-z);
    wall.computeVertexNormals();
    corral.push(wall.clone().scale(-1,1,1).translate(cartX,(h+.58)/2,z),
      wall.translate(cartX,(h+.58)/2,z));
  }
  corral.push(rod([cartX-.28,.94,-.41],[cartX+.28,.94,-.41],.028,C.red,4,.028,true));
  // The dumpster in its pen: three sides of boards on posts, two gates, one ajar.
  const pen=[];
  const fence=(x0,z0,x1,z1)=>{const l=Math.hypot(x1-x0,z1-z0),a=-Math.atan2(z1-z0,x1-x0);
    pen.push(at(box(l,1.62,.05,'#8a7358'),(x0+x1)/2,.95,(z0+z1)/2,0,a),at(box(l,.07,.09,'#6d5a45'),(x0+x1)/2,1.78,(z0+z1)/2,0,a),at(box(.12,1.95,.12,'#6d5a45'),x0,.9,z0,0,a));};
  fence(-1.95,1.6,-1.95,-1.6);fence(-1.95,-1.6,1.95,-1.6);fence(1.95,-1.6,1.95,1.6);fence(-1.95,1.6,-.1,1.62);fence(1.95,1.6,1.15,3.2);
  pen.push(box(3.9,.62,3.3,C.concrete,0,-.26,0),
    at(slab([[-.72,.18],[.62,.18],[.72,1.05],[-.72,1.38]],1.82,'#2f5a45'),0,0,-.45,0,-Math.PI/2),box(1.94,.09,.09,'#264a39',0,1.05,.27),
    ...[-.47,.47].map(x=>at(box(.88,.035,1.42,C.black),x,1.27,-.46,.225)),...[-.99,.99].map(x=>box(.14,.17,.9,'#264a39',x,.86,-.45)));
  // One stall's length of a roof on a single row of posts, sheet over two purlins.
  const cover=[box(2.7,.06,5.5,'#cfcdc4',0,2.42,-.1),box(2.7,.2,.05,'#8f8b80',0,2.36,-2.86),box(2.7,.2,.05,'#8f8b80',0,2.36,2.66),
    ...[-1.7,1.5].map(z=>box(2.7,.14,.07,C.steel,0,2.32,z)),box(.13,2.6,.13,'#8f8b80',1.35,1.1,2),box(.09,.18,4.6,'#8f8b80',1.35,2.22,0)];
  const leasing=[box(2.5,.3,.62,C.concrete,0,0,0),box(2.36,1.05,.4,'#8a5b49',0,.62,0),box(2.56,.1,.56,'#b8ad98',0,1.2,0),...[-1.06,1.06].map(x=>box(.34,1.5,.5,'#8a5b49',x,.72,0)),
    panel(1.6,.86,LOT_CELLS.leasing,0,.66,.206),panel(1.6,.86,LOT_CELLS.leasing,0,0,0).rotateY(Math.PI).translate(0,.66,-.206)];
  const stop=at(slab([[-.115,-.23],[.115,-.23],[.115,.055],[.073,.145],[-.073,.145],[-.115,.055]],1.83,'#b5b2a6'),0,0,0,0,Math.PI/2);
  return {
    'flats.pen':make(pen,190),'flats.carport':make(cover,420),'flats.sign':make(leasing,210),
    'lot.accessible':make([post(1.92,true),box(.31,.46,.017,C.galv,0,1.75,.006),panel(.31,.46,LOT_CELLS.accessible,0,1.75,.016),
      turned([[.094,-.22],[.094,.82],[.088,.866],[.051,.89]],C.yellow,8).translate(0,0,-.03)],120),
    'lot.stop':make([stop,...[-.68,.68].map(x=>cyl(.019,.019,.009,C.iron,x,.145,0,6)),...[-.46,.46].map(x=>at(box(.24,.009,.057,'#d5ba71'),x,.103,.094,1.13))],95,false),
    'lot.trailer':make(boatTrailer(),190,false),
    'lot.corral':make(corral,170),
    'lot.menu':make([box(2.62,.42,.58,C.concrete,0,-.12,-.1),...[-.95,.95].map(x=>box(.13,1.05,.14,C.dark,x,.58,-.10)),
      ...[-.88,0,.88].flatMap((x,i)=>board(.79,1.33,i===2?LOT_CELLS.special:LOT_CELLS.menu,x,1.66,.02)),
      box(2.76,.075,.46,C.dark,0,2.385,-.025),box(2.61,.091,.12,C.steel,0,1.18,-.164)],190),
    'lot.speaker':make([box(.49,.27,.43,C.concrete,0,-.075,0),box(.3,1.30,.23,C.dark,0,.71,0),
      at(box(.352,.052,.30,C.black),0,1.39,0,-.09),box(.24,.32,.018,'#606a6c',0,1.12,.122),
      ...[0,1,2,3,4].map(k=>box(.177,.014,.013,C.black,0,1.03+k*.042,.137)),disc(.03,C.edge,.072,.854,.118,8),
      box(.151,.08,.016,'#6f8a89',0,.723,.122)],120),
    'lot.clearance':make([cyl(.135,.13,.42,C.concrete,0,-.30,0),cyl(.082,.07,3.00,C.yellow,0,.095,0),
      rod([0,3.02,0],[2.9,3.02,0],.055,C.yellow,8,.048,false),rod([0,2.64,0],[.57,3.02,0],.03,C.yellow,5),
      ...[.7,2.2].map(x=>rod([x,3,0],[x,2.82,0],.011,C.iron,4)),...board(2,.18,LOT_CELLS.clearance,1.45,2.735,.042)],170),
    'lot.air':make([box(1.08,.39,.71,C.concrete,0,-.113,0),box(.60,1.32,.41,'#a3aba9',0,.756,0),box(.65,.106,.46,C.red,0,1.468,0),
      panel(.445,.40,LOT_CELLS.air,0,1.19,.208),disc(.082,C.edge,0,.802,.207,10),disc(.062,'#344545',0,.802,.209,10),
      tube([[.29,.96,.08],[.48,.76,.17],[.47,.31,.20],[.34,.29,.20],[.31,.76,.16]],.024,C.black,7,5),
      tube([[-.29,1.0,.08],[-.47,.72,.18],[-.48,.27,.20],[-.35,.28,.20],[-.31,.72,.15]],.031,C.rubber,7,5)],130),
    'lot.bollard':make([cyl(.134,.127,.26,C.concrete,0,-.22,0,10),turned([[.086,.037],[.086,.98],[.077,1.026],[.04,1.049]],C.yellow,10),
      cyl(.087,.087,.055,'#eee2ac',0,.84,0,10,0,true)],130),
  };
}
