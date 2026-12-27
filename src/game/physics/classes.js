// Driving physics for each class of vehicle, derived from its body. Pure.
import {SPECS} from '../vehicles/bodies.js';
import {ENGINE} from './engine.js';

const G=9.81,REF=1480;
// kW; grip; brake (g of full pedal); steering lock; centre of mass above the ground; front share of drive; engine sound.
const CLASS={
  sedan:{kw:150,grip:1.04,brake:1.02,lock:.6,cg:.54,front:1,top:58,voice:'four'},
  hatch:{kw:118,grip:1.02,brake:1.02,lock:.62,cg:.53,front:1,top:54,voice:'four'},
  suv:{kw:190,grip:.97,brake:.98,lock:.58,cg:.66,front:.55,top:54,voice:'six'},
  cuvs:{kw:115,grip:1,brake:1,lock:.61,cg:.6,front:1,top:52,voice:'four'},
  cuvm:{kw:142,grip:.99,brake:.99,lock:.6,cg:.63,front:.75,top:54,voice:'four'},
  cuvl:{kw:215,grip:.96,brake:.97,lock:.58,cg:.68,front:.55,top:54,voice:'six'},
  boxy:{kw:210,grip:.9,brake:.93,lock:.6,cg:.75,front:.35,top:47,voice:'six'},
  sedann:{kw:150,grip:1.05,brake:1.03,lock:.6,cg:.53,front:1,top:58,voice:'four'},
  pickupn:{kw:260,grip:.92,brake:.95,lock:.55,cg:.76,front:.3,top:50,voice:'eight'},
  pickup:{kw:205,grip:.92,brake:.94,lock:.55,cg:.74,front:.3,top:50,voice:'eight'},
  van:{kw:180,grip:.9,brake:.92,lock:.6,cg:.82,front:0,top:44,voice:'six'},
  truck:{kw:200,grip:.84,brake:.8,lock:.62,cg:1.08,front:0,top:34,voice:'diesel'},
  bus:{kw:230,grip:.82,brake:.78,lock:.68,cg:1.12,front:0,top:30,voice:'diesel'},
  schoolbus:{kw:180,grip:.8,brake:.76,lock:.7,cg:1.1,front:0,top:29,voice:'diesel'},
  garbage:{kw:250,grip:.8,brake:.76,lock:.66,cg:1.15,front:0,top:29,voice:'diesel'},
  minivan:{kw:210,grip:.98,brake:.98,lock:.6,cg:.62,front:1,top:52,voice:'six'},
  coupe:{kw:195,grip:1.1,brake:1.06,lock:.58,cg:.5,front:0,top:68,voice:'eight'},
  police:{kw:240,grip:1.0,brake:1.0,lock:.58,cg:.64,front:.3,top:62,voice:'six'},
  ambulance:{kw:220,grip:.86,brake:.82,lock:.6,cg:1.05,front:0,top:40,voice:'diesel'},
  semi:{kw:340,grip:.82,brake:.72,lock:.62,cg:1.15,front:0,top:33,voice:'diesel'},
  rig:{kw:375,grip:.82,brake:.72,lock:.6,cg:1.2,front:0,top:33,voice:'diesel'},
};

/** Discs [x,z,r] that cover a body of half width hw and half length hl about z0. */
export function discsFor(hw,hl,z0=0) {
  const r=hw*.957,out=[],n=Math.max(2,Math.ceil((hl*2-r*2)/1.25)+1),span=hl-r;
  for (let k=0;k<n;k++) out.push([0,z0-span+span*2*k/(n-1),r]);
  const c=hw*.255,x=hw-c,z=hl-c;
  for (const sx of [1,-1]) for (const sz of [1,-1]) out.push([x*sx,z0+z*sz,c]);
  out.push([0,z0+z,c*1.08],[0,z0-z,c*1.08]);
  return out;
}

function engineFor(kw,mass,top,radius) {
  // Same shape of torque curve, scaled to the power; gears spread to the top speed.
  const k=kw/330,heavy=mass>3500,redline=heavy?2900:mass>2000?5600:6200,ratio=redline/ENGINE.redline;
  const final=redline*2*Math.PI/60*radius/(top*1.04*.79);
  return {...ENGINE,idle:heavy?600:720,redline,final,reverse:heavy?4:3.3,curve:ENGINE.curve.map(([rpm,nm])=>[rpm*ratio,nm*k/ratio]),lively:heavy?.55:.85};
}

export function specOf(type,body=SPECS[type]) {
  const c=CLASS[type] ?? CLASS.sedan,[a0,a1]=body.axles,mid=(a0+a1)/2,mass=body.mass,k=mass/REF;
  const rear=body.end,length=body.front-rear,hw=body.width/2,z0=(body.front+rear)/2-mid,wheelbase=a0-a1;
  const tall=body.tall;
  return {
    type,mass,k,cg:c.cg,cgz:mid,radius:body.radius,wheelbase,
    inertia:[mass*(length*length+tall*tall)/12*.86,mass*(length*length+body.width*body.width)/12*.92,mass*(body.width*body.width+tall*tall)/12*.9],
    wheels:[[1,a0,true],[-1,a0,true],[1,a1,false],[-1,a1,false]].map(([s,z,front])=>({x:s*body.track/2,z:z-mid,front})),
    half:[hw,(tall-body.clear)/2*.86,length/2],bottom:body.clear-c.cg+.05,top:tall-c.cg-.08,zc:z0,
    spring:mass*G/4/.115,bump:2900*k,rebound:3900*k,antiRoll:3500*k*(c.cg>.7?1.6:1.15),droop:.115,travel:.1,stop:260000*k,maxLoad:32000*k,
    grip:c.grip,drag:.5*1.2*.34*body.width*tall*.85,downforce:0,nitro:0,brake:c.brake,maxSteer:c.lock,frontDrive:c.front,
    discs:discsFor(hw*.98,length/2,z0),low:body.clear-c.cg+.02,high:Math.min(1.9,tall-c.cg-.1),
    engine:engineFor(c.kw,mass,c.top,body.radius),voice:c.voice,length,width:body.width,height:tall,
    eye:[hw*.4,Math.min(tall,body.height)-c.cg-.36,body.glass[1]-mid-.18],hood:[0,Math.min(tall,body.height)-c.cg-.3,Math.min(body.front-mid-.6,body.glass[0]-mid+.25)],
  };
}
