// Instanced parts (main thread). Origin at the mounting point; +z is outward from the wall.
import * as THREE from 'three';
import {MARK_RANGE} from '../brands/emblems.js';

class Kit {
  constructor() {this.p=[];this.n=[];this.c=[];this.i=[];}
  quad(a,b,c,d,col) {
    const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n) || 1,k=this.p.length/3;
    for (const q of [a,b,c,d]) {this.p.push(...q);this.n.push(n[0]/l,n[1]/l,n[2]/l);this.c.push(...col.map(x=>Math.sqrt(x)));}
    this.i.push(k,k+1,k+2,k,k+2,k+3);
  }
  box(x0,x1,y0,y1,z0,z1,col,skip='') {
    if (!skip.includes('f')) this.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],col);
    if (!skip.includes('b')) this.quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],col);
    if (!skip.includes('l')) this.quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],col);
    if (!skip.includes('r')) this.quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],col);
    if (!skip.includes('u')) this.quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],col);
    if (!skip.includes('d')) this.quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],col);
    return this;
  }
  tube(x,z,y0,y1,r0,r1,n,col,cap=true) {
    for (let i=0;i<n;i++) {
      const a=-i/n*Math.PI*2,b=-(i+1)/n*Math.PI*2,A=[Math.cos(a),Math.sin(a)],B=[Math.cos(b),Math.sin(b)];
      this.quad([x+A[0]*r0,y0,z+A[1]*r0],[x+B[0]*r0,y0,z+B[1]*r0],[x+B[0]*r1,y1,z+B[1]*r1],[x+A[0]*r1,y1,z+A[1]*r1],col);
    }
    if (cap) this.disc(x,z,y1,r1,n,col);
    return this;
  }
  disc(x,z,y,r,n,col) {
    for (let i=0;i<n;i+=2) {
      const P=k=>[x+Math.cos(-k/n*Math.PI*2)*r,y,z+Math.sin(-k/n*Math.PI*2)*r];
      this.quad([x,y,z],P(i),P(i+1),P(i+2),col);
    }
  }
  build() {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
}
const grey=v=>[v,v,v];

// The guard sits just above the fan opening. Both pieces look up, even
// on the far side of a roof where the grille lines are less than a pixel.
function grille(k,x,y,r,bars) {
  k.disc(x,0,y,r,16,grey(.032));
  k.disc(x,0,y+.004,r*.24,6,grey(.18));
  for (let i=0;i<bars;i++) {
    const angle=i*Math.PI/bars,c=Math.cos(angle)*r,s=Math.sin(angle)*r;
    const p=(u,v)=>[x+c*u-s*v,y+.009,s*u+c*v];
    k.quad(p(1,.037),p(1,-.037),p(-1,-.037),p(-1,.037),grey(.31));
  }
}
const condenser=()=>{
  const k=new Kit();
  k.box(-.45,.45,-.25,.06,-.45,.45,[.36,.35,.33]);
  const b=[.42,.42,.4],d=grey(.07);
  k.box(-.36,.36,.06,.82,-.36,.36,d,'ud');
  for (const [x,z] of [[-.36,-.36],[.36,-.36],[.36,.36],[-.36,.36]]) k.box(x-.03,x+.03,.06,.84,z-.03,z+.03,b,'d');
  for (let i=0;i<9;i++) {
    const y=.1+i*.08;
    k.box(-.375,.375,y,y+.03,-.375,.375,b,'ud');
  }
  k.box(-.39,.39,.8,.86,-.39,.39,b,'d');
  grille(k,0,.865,.3,5);
  return k.build();
};
// Packaged rooftop unit, 1 m cube footprint scaled per instance (x length, y height, z width).
const rtu=()=>{
  const k=new Kit(),c=[.46,.46,.43],d=[.3,.3,.29];
  k.box(-.5,.5,0,.14,-.5,.5,grey(.16),'d');
  k.box(-.48,.48,.14,.92,-.48,.48,c,'du');
  k.box(-.5,.5,.9,1,-.5,.5,d,'d');
  k.box(-.45,-.12,.24,.8,-.486,.486,grey(.055),'udlr');
  for (let i=0;i<5;i++) {
    const y=.284+i*.108;
    k.box(-.441,-.129,y,y+.042,-.492,.492,grey(.205),'udlr');
  }
  k.box(.06,.07,.2,.86,-.486,.486,grey(.14),'udlr');
  k.box(.46,.62,.3,.7,-.28,.28,d,'l');
  for (const x of [-.255,.2]) grille(k,x,1.006,.198,3);
  return k.build();
};
const fan=()=>{
  const k=new Kit();
  k.box(-.42,.42,0,.22,-.42,.42,grey(.3),'d');
  k.tube(0,0,.22,.5,.26,.26,12,[.5,.5,.49],false).tube(0,0,.5,.78,.26,.46,12,[.52,.52,.5],false).tube(0,0,.78,.9,.46,.2,12,[.52,.52,.5]);
  return k.build();
};
const pipe=()=>{const k=new Kit();k.tube(0,0,-.3,.36,.045,.045,8,grey(.12));k.tube(0,0,-.06,.1,.15,.05,8,grey(.05),false);return k.build();};
const boxVent=()=>{
  const k=new Kit();
  k.box(-.2,.2,-.1,.14,-.2,.2,[1,1,1],'d');
  k.box(-.24,.24,.12,.19,-.24,.24,[1,1,1],'');
  return k.build();
};
const lamp=()=>{
  const k=new Kit(),m=grey(.03);
  k.box(-.06,.06,-.08,.12,0,.02,m,'b');
  k.box(-.02,.02,.1,.13,.02,.13,m,'');
  k.box(-.065,.065,-.12,.08,.045,.17,[.95,.8,.5],'ud');
  for (const [x,z] of [[-.065,.045],[.065,.045],[-.065,.17],[.065,.17]]) k.box(x-.008,x+.008,-.13,.1,z-.008,z+.008,m,'ud');
  k.box(-.085,.085,.08,.1,.025,.19,m,'');k.box(-.05,.05,.1,.14,.06,.155,m,'d');k.box(-.07,.07,-.14,-.12,.04,.175,m,'');
  return k.build();
};
const meter=()=>{
  const k=new Kit(),c=grey(.34);
  k.box(-.16,.16,-.3,.24,0,.12,c,'b');
  k.box(-.11,.11,-.03,.19,.12,.18,grey(.095),'b');
  k.box(-.094,.094,-.014,.174,.18,.186,[.58,.61,.56],'budlr');
  k.box(-.059,.059,.071,.121,.186,.191,grey(.042),'budlr');
  k.box(-.074,.074,-.202,-.172,.12,.126,[.57,.21,.055],'budlr');
  k.box(-.03,.03,.24,1.1,.02,.08,c,'bud');k.box(-.02,.02,-1.5,-.3,.02,.06,c,'bud');
  // The telephone and the cable company's boxes beside it, each with its own pipe into the ground.
  const tan=[.43,.42,.38];
  k.box(.27,.47,-.52,-.2,0,.09,tan,'b');k.box(.35,.38,-1.5,-.52,.015,.045,tan,'bud');
  k.box(-.4,-.26,-.4,-.21,0,.07,grey(.2),'b');k.box(-.34,-.32,-1.5,-.4,.01,.035,grey(.06),'bud');
  return k.build();
};
const wallPack=()=>{
  const k=new Kit(),m=grey(.05);
  k.box(-.18,.18,-.06,.12,0,.16,m,'bd');
  k.quad([-.15,-.06,.02],[.15,-.06,.02],[.15,-.02,.165],[-.15,-.02,.165],[.95,.82,.55]);
  return k.build();
};
const dockGear=()=>{
  // Bumpers and seal around one 2.7 x 3 m dock door, origin at sill centre.
  const k=new Kit(),r=grey(.02);
  for (const x of [-1.62,1.35]) k.box(x,x+.27,0,3.1,.02,.42,r,'b');
  k.box(-1.62,1.62,3.1,3.5,.02,.42,r,'b');
  for (const x of [-.95,.7]) k.box(x,x+.25,-.42,-.05,.02,.17,r,'b');
  return k.build();
};
const ladder=()=>{
  const k=new Kit(),c=grey(.2);
  for (const x of [-.22,.2]) k.box(x,x+.02,0,1,.1,.12,c,'ud');
  return k.build();
};

// One conductor over a unit span along +z; `sag` metres at mid span.
const wire=sag=>{
  const k=new Kit(),r=.022,c=grey(.035),n=12;
  for (let i=0;i<n;i++) {
    const a=i/n,b=(i+1)/n,y=t=>-sag*4*t*(1-t);
    k.quad([-r,y(a),a],[r,y(a),a],[r,y(b),b],[-r,y(b),b],c);k.quad([r,y(a),a],[-r,y(a),a],[-r,y(b),b],[r,y(b),b],c);
    k.quad([0,y(a)-r,a],[0,y(b)-r,b],[0,y(b)+r,b],[0,y(a)+r,a],c);k.quad([0,y(a)-r,a],[0,y(a)+r,a],[0,y(b)+r,b],[0,y(b)-r,b],c);
  }
  return k.build();
};

/** {[kind]: {lods:[{distance, parts:[{geometry, material, castShadow}]}]}}. Parts dither away before `distance`. */
export function createBuildingPrototypes() {
  const one=(geometry,material,distance,castShadow)=>({lods:[{distance,parts:[{geometry,material,castShadow}]}]});
  return {
    bldgEmblem:one(new THREE.PlaneGeometry(1,1),'bldgEmblem',MARK_RANGE,false),
    bldgCondenser:one(condenser(),'bldgPropFine',120,true),
    bldgPipe:one(pipe(),'bldgPropFine',120,false),
    bldgBoxVent:one(boxVent(),'bldgPropFine',120,false),
    bldgLamp:one(lamp(),'bldgPropFine',120,false),
    bldgMeter:one(meter(),'bldgPropFine',120,false),
    bldgWallPack:one(wallPack(),'bldgPropFine',120,false),
    bldgDockGear:one(dockGear(),'bldgPropLarge',520,false),
    bldgLadder:one(ladder(),'bldgPropFine',120,false),
    bldgRTU:one(rtu(),'bldgPropLarge',520,true),
    bldgFan:one(fan(),'bldgPropLarge',520,true),
    bldgWireA:{...one(wire(2.2),'bldgPropLarge',520,false),wire:true},bldgWireB:{...one(wire(4.6),'bldgPropLarge',520,false),wire:true},bldgWireC:{...one(wire(8.5),'bldgPropLarge',520,false),wire:true},
  };
}
export const createBuildingsPrototypes=createBuildingPrototypes;

/** The same parts in the shape render/instancer.js takes: {[kind]: {geometry, material, range, castShadow}}. */
export function createBuildingKinds(materials) {
  return Object.fromEntries(Object.entries(createBuildingPrototypes()).map(([kind,{lods:[{distance,parts:[p]}],wire}])=>
    [kind,{geometry:p.geometry,material:materials[p.material],range:distance,castShadow:p.castShadow,...(wire?{wire}:{})}]));
}
