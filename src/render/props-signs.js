import * as THREE from 'three';
import {C,at,box,clipped,disc,merge,rod,slab,tint} from './props-shapes.js';
import {cols,rows} from './props-atlas.js';

const rectangle=(w,h)=>[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]];
const octagon=clipped(.762,.762,.762/(2+Math.sqrt(2)));
const diamond=[[0,-.539],[.539,0],[0,.539],[-.539,0]];
const yieldShape=[[-.4572,.264],[.4572,.264],[0,-.528]];

export function sheet(outline,cell,x,y,z) {
  const shape=new THREE.Shape(outline.map(([u,v])=>new THREE.Vector2(u,v)));
  const g=tint(new THREE.ShapeGeometry(shape),'#ffffff'),p=g.attributes.position,uv=g.attributes.uv;
  g.computeBoundingBox();const {min,max}=g.boundingBox;
  for(let i=0;i<p.count;i++){
    const u=(p.getX(i)-min.x)/(max.x-min.x),v=(max.y-p.getY(i))/(max.y-min.y);
    uv.setXY(i,(cell%cols+.009+.982*u)/cols,(Math.floor(cell/cols)+.009+.982*v)/rows);
  }
  return g.translate(x,y,z);
}
/** The same face turned over left to right. */
const turned=g=>{const uv=g.attributes.uv,mid=[...uv.array].filter((v,i)=>i%2===0),lo=Math.min(...mid),hi=Math.max(...mid);for (let i=0;i<uv.count;i++) uv.setX(i,lo+hi-uv.getX(i));return g;};
export const panel=(w,h,cell,x,y,z)=>sheet(rectangle(w,h),cell,x,y,z);
// The negative UV band describes the holes in metres, shared by all punched steel posts.
export function post(h,square=false) {
  const web=box(.05,h+.28,square?.05:.008,C.galv,0,(h-.28)/2,-.03);
  const p=web.attributes.position,uv=web.attributes.uv;
  for(let i=0;i<p.count;i++) uv.setXY(i,-3+p.getX(i),p.getY(i));
  const lips=square?[]:[-.022,.022].map(x=>box(.008,h+.28,.026,C.steel,x,(h-.28)/2,-.042));
  return merge([web,...lips,box(.065,.28,.065,C.steel,0,-.095,-.03)]).translate(0,0,square?.003:.025);
}
export function blade(w,h,y,angle=0) {
  const shape=clipped(w,h,.018);
  return at(merge([slab(shape,.021,C.edge),sheet(shape,8,0,0,.011),
    sheet(shape,8,0,0,.011).rotateY(Math.PI)]),0,y,0,0,angle);
}
export function signKinds(make) {
  const sign=(shape,cell,y,h,range,square=false)=>make([post(h,square),slab(shape,.012,C.galv,0,y,.005),sheet(shape,cell,0,y,.012)],range);
  return {
    'sign.stop':sign(octagon,0,2.2,2.46,150),
    // The existing post carries an eye-level case within the sign's footprint.
    'sign.bus':make([post(2.43,true),slab(clipped(.40,.55,.026),.012,C.galv,0,2.25,.005),panel(.398,.548,9,0,2.25,.012),
      box(.29,.49,.045,C.dark,0,1.44,.03),panel(.266,.463,20,0,1.44,.054)],130),
    'sign.speed':sign(clipped(.61,.762,.035),2,2.15,2.42,140),
    'sign.street':make([post(2.60,true),blade(1.02,.18,2.70,Math.PI/2),blade(1.02,.18,2.90),box(.03,.05,.03,C.steel,0,2.80,0)],130),
    'sign.yield':sign(yieldShape,16,2.29,2.47,150),'sign.crossing':sign(diamond,17,2.26,2.56,150),
    ...Object.fromEntries([['',g=>g],['.left',turned]].flatMap(([k,face])=>[
      ['sign.curve'+k,make([post(2.56),slab(diamond,.012,C.galv,0,2.26,.005),face(sheet(diamond,32,0,2.26,.012))],150)],
      ['sign.chevron'+k,make([post(2.0),slab(clipped(.457,.61,.02),.012,C.galv,0,1.62,.005),face(sheet(clipped(.457,.61,.02),33,0,1.62,.012))],140)]])),
    // A post with a button of glass on it, white on the right-hand side of the road.
    'sign.delineator':make([box(.055,1.42,.03,C.galv,0,.5,0),slab(clipped(.085,.2,.02),.012,'#d9dedb',0,1.1,.018)],110),
    // Corrugated steel, fifteen inches across, out of the bank and into the ditch: rolled rings, a rolled rim, dark within.
    'road.culvert':make([rod([0,.19,-1],[0,.19,.2],.186,C.steel,16),...Array.from({length:6},(_,i)=>rod([0,.19,.13-.12*i],[0,.19,.17-.12*i],.196,C.steel,16)),
      rod([0,.19,.19],[0,.19,.222],.2,C.galv,16,.194),disc(.2,C.steel,0,.19,.221,16),disc(.174,'#0b0d0d',0,.19,.224,16)],90),
    'sign.arrows':make([post(1.9).translate(-.4,0,0),post(1.9).translate(.4,0,0),slab(clipped(1.2192,.6096,.03),.012,C.galv,0,1.55,.005),sheet(clipped(1.2192,.6096,.03),34,0,1.55,.012)],150),
    'sign.oneway':sign(clipped(.9144,.3048,.024),18,2.3,2.38,140,true),
    'sign.parking':sign(clipped(.305,.457,.02),19,2.15,2.3,120,true)
  };
}
