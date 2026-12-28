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
export function campusKinds(make) {
  return {'lamp.walk':make(discLamp(),300),'lamp.acorn':make(acornLamp(),300),'rack.row':make(hoops(),130),'help.point':make(helpPoint(),220)};
}
