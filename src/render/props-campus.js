// What stands along the walks of a campus, a hospital or a town park: post-top lamps, a row of cycle hoops, a help point. Metres, fronts face +z.
import {C,at,box,cyl,rod,tube,turned} from './props-shapes.js';

const BRONZE='#33302c';
const footing=(r,colour)=>[turned([[r*1.5,-.3],[r*1.45,.05]],C.concrete,10,0,'top'),turned([[r*1.25,.05],[r*1.2,.2],[r*.62,.27]],colour,8,0,'open')];
/** The plain modern one: a straight post and a flat round head that throws its light down. */
function discLamp() {
  const y=4.1;
  return [...footing(.13,BRONZE),cyl(.062,.05,y-.2,BRONZE,0,.2,0,8,0,true),
    ...[-1,1].map(s=>tube([[0,y-.32,0],[s*.13,y-.2,0],[s*.2,y+.06,0]],.018,BRONZE,3,4)),
    turned([[.3,y+.04],[.34,y+.075],[.31,y+.13],[.06,y+.18]],BRONZE,14,0,'top'),
    turned([[.27,y+.035],[.3,y+.045]],C.lens,14,5)];
}
/** The old-fashioned one: a fluted iron post and a glass acorn under a small cap. */
function acornLamp() {
  const y=3.35,iron='#1f2a26';
  return [...footing(.17,iron),turned([[.16,.2],[.15,.55],[.085,.68],[.072,.78]],iron,8,0,'open'),cyl(.07,.045,y-.78,iron,0,.78,0,8,0,true),
    turned([[.05,y-.03],[.12,y+.02],[.13,y+.09]],iron,10),
    turned([[.12,y+.09],[.2,y+.24],[.205,y+.36],[.13,y+.56]],C.lens,10,5,'open'),
    turned([[.145,y+.55],[.12,y+.62],[.03,y+.68],[.012,y+.77]],iron,10,0,'both')];
}
/** Five hoops on a slab of their own; the finish tints the steel of the hoops more than the pale slab. */
function hoops() {
  const parts=[box(4.5,.2,1.9,'#b9b5a9',0,-.06,0)];
  for (let i=-2;i<=2;i++) parts.push(tube([[i*.86,.02,-.36],[i*.86,.62,-.36],[i*.86,.83,-.2],[i*.86,.83,.2],[i*.86,.62,.36],[i*.86,.02,.36]],.027,C.steel,9,5));
  return parts;
}
function helpPoint() {
  const blue='#173f86';
  return [turned([[.27,-.3],[.26,.05]],C.concrete,10,0,'top'),box(.3,2.45,.26,blue,0,1.27,0),box(.2,.34,.03,C.steel,0,1.3,.135),
    cyl(.035,.035,.02,C.red,0,1.18,.15).rotateX(0),box(.22,.09,.02,C.edge,0,1.62,.135),
    turned([[.1,2.5],[.12,2.55],[.115,2.72],[.04,2.79]],'#5f8fe6',8,0,'top')];
}
const GRANITE='#8d8a84',VERDIGRIS='#4a4a3c';
const block=(w,h,d,y)=>box(w,h,d,GRANITE,0,y+h/2,0);
/** Someone in a long coat, a book under the arm, on a stepped plinth: nobody in particular. */
function figure() {
  const y=1.5,m=VERDIGRIS,limb=(pts,r)=>tube(pts.map(([a,b,c])=>[a,y+b,c]),r,m,5,6);
  return [block(1.7,.42,1.7,-.2),block(1.16,.14,1.16,.22),block(.92,1,.92,.36),block(1.1,.14,1.1,1.36),
    box(.72,.07,.6,m,0,y+.03,0),box(.17,.12,.36,m,-.14,y+.1,.08),box(.17,.12,.36,m,.15,y+.1,.02),
    limb([[-.14,.1,0],[-.15,.5,.03],[-.12,.95,0]],.1),limb([[.15,.1,-.05],[.15,.5,0],[.12,.95,0]],.1),
    turned([[.31,y+.52],[.27,y+.8],[.235,y+1.12],[.27,y+1.4],[.26,y+1.55],[.1,y+1.68]],m,12,0,'both').scale(1,1,.72),
    limb([[-.27,1.56,0],[-.37,1.28,.02],[-.3,1.06,.2]],.075),limb([[.27,1.56,0],[.36,1.26,-.04],[.35,.98,.06]],.075),box(.09,.3,.22,m,-.3,y+1.12,.2),
    turned([[.075,y+1.62],[.07,y+1.76]],m,8,0,'open'),turned([[.02,y+1.73],[.1,y+1.79],[.125,y+1.89],[.105,y+1.99],[.03,y+2.05]],m,10,0,'both')];
}
/** Bent plates and a ring of metal on a low slab: the sculpture of a campus or a bank's forecourt. */
function plates() {
  const m='#8f979b',parts=[box(2.3,.4,2.3,C.concrete,0,.02,0)],arc=(r,a0,a1,rx,ry,cx,cy)=>{
    const pts=[];for (let k=0;k<=8;k++) {const a=a0+(a1-a0)*k/8;pts.push([r*Math.cos(a),r*Math.sin(a),0]);}
    return at(tube(pts,.11,m,14,6),cx,cy,0,rx,ry,0);
  };
  parts.push(arc(.95,-.5,4.4,.15,.5,0,1.35),arc(.62,1,5.6,-.3,1.9,.12,2.25),rod([-.75,.2,-.2],[.35,3.5,.1],.09,m,6,.05,false));
  return parts;
}
/** A boulder set on end on a pad. */
function stone() {
  return [box(1.7,.3,1.4,C.concrete,0,-.04,0),turned([[.62,.08],[.74,.4],[.66,.9],[.46,1.35],[.16,1.62]],'#77716a',7,0,'both').scale(1,1,.68)];
}
/** A round basin with a coping to sit on, a bowl on a stem, and the water that falls from it. */
function fountain() {
  const water='#5f7f84',spray='#dbe6e6',parts=[turned([[2.62,-.3],[2.6,.42]],GRANITE,28,0,'open'),turned([[2.68,.42],[2.68,.52],[2.14,.52],[2.14,.3]],'#a9a59c',28,0,'open'),
    turned([[2.2,.36],[2.19,.37]],water,28,0,'top'),turned([[.42,.3],[.3,.6],[.16,.9],[.2,1.2],[.86,1.46],[.95,1.55]],GRANITE,16,0,'open'),turned([[.94,1.52],[.93,1.53]],water,16,0,'top')];
  for (let k=0;k<10;k++) {const a=k*Math.PI/5,c=Math.cos(a),s=Math.sin(a);parts.push(tube([[.92*c,1.54,.92*s],[1.05*c,1.42,1.05*s],[1.13*c,1,1.13*s],[1.17*c,.36,1.17*s]],.012,spray,5,3));}
  for (let k=0;k<5;k++) {const a=k*Math.PI*.4,c=Math.cos(a),s=Math.sin(a);parts.push(tube([[0,1.5,0],[.05*c,2.05,.05*s],[.16*c,2.12,.16*s],[.3*c,1.55,.3*s]],.013,spray,6,3));}
  return parts;
}
/** Two cloths on arms, hung from a lamp post: white, the place dyes them. */
function bannerPair() {
  const out=[];
  for (const s of [-1,1]) out.push(box(.5,1.15,.012,'#ffffff',s*.34,2.72,0),box(.6,.026,.026,BRONZE,s*.32,3.32,0),box(.6,.026,.026,BRONZE,s*.32,2.12,0),box(.5,.2,.014,'#dcdcdc',s*.34,2.24,0));
  return out;
}
export function campusKinds(make) {
  return {'banner.pair':make(bannerPair(),190),'lamp.walk':make(discLamp(),300),'lamp.acorn':make(acornLamp(),300),'rack.row':make(hoops(),130),'help.point':make(helpPoint(),220),
    'art.figure':make(figure(),260),'art.plates':make(plates(),260),'art.stone':make(stone(),200),'fountain.round':make(fountain(),300)};
}
