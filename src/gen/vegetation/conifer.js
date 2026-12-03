// Spruce, fir/redwood and cypress: boughs in whorls on a straight stem.
import {rng} from '../../core/rng.js';
import {Shape,add,clamp,cross,jitter,len,norm,smooth} from './shape.js';
import {LAYER} from './layers.js';
import {surfaceRoots} from './broadleaf.js';

export function growConifer(spec) {
  const {H,R,base,whorls,perWhorl,seed,taper=1,slope=-.25,tipLift=.35}=spec,random=rng(seed),boughs=[];
  for (let w=0;w<whorls;w++) {
    const t=(w+.35*random())/whorls,y=H*(base+(1-base)*t**.94)*.985;
    // Full skirt low down, then a near-straight taper; the lowest boughs are a little shorter.
    const reach=R*((1-t)**taper*(.82+.18*smooth(0,.16,t))*.98+.07),n=Math.max(3,Math.round(perWhorl*(.6+.4*(1-t))));
    const spin=w*2.39996+random()*.6;
    for (let k=0;k<n;k++) {
      const a=spin+k/n*Math.PI*2+(random()-.5)*.5,l=reach*(.82+.3*random());
      const dip=slope+.75*t*t+(random()-.5)*.14;
      boughs.push({y:y+(random()-.5)*H*(1-base)/whorls*1.5,a,l,dip,t,lift:tipLift});
    }
  }
  const shade=q=>{
    const t=clamp((q[1]/H-base)/(1-base),0,1),rim=Math.max(.05*R,R*(1-t)**taper),r=Math.hypot(q[0],q[2])/rim;
    const out=norm([q[0]/(rim+.2),.42+.25*t,q[2]/(rim+.2)]);
    return {normal:out,ao:(.3+.7*smooth(.1,1,r))*(.88+.12*t)};
  };
  return {spec,boughs,shade};
}

function stem(shape,{spec},sides,rows) {
  const {H,trunkRadius:r}=spec,pts=[],radii=[],near=sides>=7;
  for (const [y,k] of near?[[-.4,1.75],[0,1.45],[r*1.1,1.16],[r*3,1.02]]:[[-.4,1.4],[r*1.6,1.05]]) {pts.push([0,y,0]);radii.push(r*k);}
  const foot=pts.length-1;
  for (let i=1;i<=rows;i++) {const t=i/rows;if (H*.97*t>pts.at(-1)[1]+.05) {pts.push([0,H*.97*t,0]);radii.push(Math.max(.012,r*(1-t)**.85));}}
  shape.tube(pts,radii,near?10:sides,LAYER[spec.bark],{tile:spec.barkTile ?? 1.1,ao:t=>t<.06?.6:t<spec.base+.1?.85:.6,flex:t=>t*t*.12,
    lobes:near?k=>k<foot?[5,.16*(1-k/foot),spec.seed]:null:null});
  if (near && spec.base>.1) surfaceRoots(shape,r*1.45,LAYER[spec.bark],spec.barkTile ?? 1.1,rng(spec.seed+7),4);
}

function boughCard(shape,plant,b,{layer,width,segments,roll=0,reach=1,start=.04,flex=.5,hang=0}) {
  const {shade}=plant,dir=norm([Math.cos(b.a),b.dip,Math.sin(b.a)]),flat=norm([-Math.sin(b.a),0,Math.cos(b.a)]),up=norm(cross(flat,dir));
  const right=norm(add([flat[0]*Math.cos(roll),flat[1]*Math.cos(roll),flat[2]*Math.cos(roll)],up,Math.sin(roll)));
  const from=[Math.cos(b.a)*b.l*start,b.y-hang*b.l,Math.sin(b.a)*b.l*start];
  shape.card(from,dir,right,b.l*reach,width,layer,shade,{segments,bend:-b.lift*.5+.12,flex,anchor:0,strip:true});
}

export function coniferNear(plant) {
  const {spec,boughs}=plant,shape=new Shape(),random=rng(spec.seed+1),layer=LAYER[spec.twig];
  stem(shape,plant,7,8);
  for (const b of boughs) {
    const w=b.l*spec.boughWide;
    // Two shallow leaves of a roof plus a hanging skirt: full from above, side and below.
    boughCard(shape,plant,b,{layer,width:w,segments:3,roll:.5,flex:.35});
    boughCard(shape,plant,b,{layer,width:w,segments:3,roll:-.5,flex:.35});
    if (b.l>spec.R*.2) boughCard(shape,plant,{...b,a:b.a+.22*(random()-.5),l:b.l*.8},{layer,width:w*.72,segments:2,roll:1.35,hang:.06,flex:.4});
    if (b.l>spec.R*.42) for (const s of [-1,1]) boughCard(shape,plant,{...b,a:b.a+s*.3,l:b.l*.72,dip:b.dip-.12},{layer,width:w*.62,segments:2,roll:s*.25,start:.12,flex:.4});
  }
  leader(shape,plant,layer,4);
  return shape.arrays();
}

function leader(shape,{spec,shade},layer,n) {
  for (let k=0;k<n;k++) {
    const a=k/n*Math.PI;
    shape.card([0,spec.H*.88,0],[0,1,0],[Math.cos(a),0,Math.sin(a)],spec.H*.125,spec.R*.3,layer,shade,{flex:.3});
  }
}

/** Keep every `step`-th bough, widened so the crown stays as full. */
function thinned(plant,step,{layer,wide,skirt,segments}) {
  const {spec,boughs}=plant,shape=new Shape();
  stem(shape,plant,segments>1?5:3,segments>1?4:2);
  boughs.forEach((b,i)=>{
    if (i%step) return;
    const w=Math.max(b.l*spec.boughWide*wide,spec.R*.2);
    boughCard(shape,plant,b,{layer,width:w,segments,roll:i%2?.42:-.42,reach:1.03});
    if (skirt && (i/step)%skirt===0) boughCard(shape,plant,{...b,l:b.l*.92},{layer,width:w*.85,segments:1,roll:1.3,hang:.03});
  });
  leader(shape,plant,layer,2);
  return shape.arrays();
}
export const coniferMid=plant=>thinned(plant,plant.spec.midStep ?? 1,{layer:LAYER[plant.spec.clump],wide:1.15*plant.spec.midScale,skirt:plant.spec.midSkirt ?? 1,segments:2});

/** Far: overlapping petals per level plus crossing upright sprays that close the silhouette. */
export function coniferFar(plant) {
  const {spec,shade}=plant,{H,R,base,taper,slope}=spec,shape=new Shape(),layer=LAYER[spec.clump],levels=spec.farLevels ?? 10;
  stem(shape,plant,3,2);
  for (let w=0;w<levels;w++) {
    const t=w/levels,y=H*(base+(1-base)*t),reach=R*Math.max(.1,(1-t)**taper)*1.02,n=t>.75?3:5,spin=w*2.39996;
    for (let k=0;k<n;k++) boughCard(shape,plant,{a:spin+k/n*Math.PI*2,y:y+H*.02*(k%2),l:reach,dip:slope+.75*t*t,lift:.3},{layer,width:reach*1.25*spec.farScale,segments:1,roll:k%2?.4:-.4});
    for (let k=0;k<2;k++) {
      const a=spin+k*Math.PI/2+.4,h=H*(1-base)/levels*2.5;
      shape.card([0,y-h*.36,0],[0,1,0],[Math.cos(a),0,Math.sin(a)],Math.min(h,H*1.02-y+h*.36),reach*1.95*spec.farScale,layer,shade,{v0:0,v1:1,flex:.3});
    }
  }
  leader(shape,plant,layer,2);
  return shape.arrays();
}

/** Columnar cypress, arborvitae, juniper: overlapping upright sprays around a spindle. */
export function columnar(spec,cards,scale,layerName) {
  const {H,R,seed}=spec,shape=new Shape(),random=rng(seed),layer=LAYER[layerName];
  const rim=t=>R*Math.sin(Math.PI*clamp(.14+.82*t**.85,0,1))**.62;
  const shade=q=>{
    const t=clamp(q[1]/H,0,1),r=Math.hypot(q[0],q[2])/(rim(t)+.05);
    return {normal:norm([q[0]/R,.3,q[2]/R]),ao:(.4+.6*smooth(.35,1.05,r))*(.82+.18*t)};
  };
  shape.tube([[0,-.25,0],[0,H*.3,0],[0,H*.8,0]],[.11*R,.08*R,.02*R],cards>60?6:3,LAYER[spec.bark],{tile:.8,ao:()=>.6});
  for (let k=0;k<cards;k++) {
    const t=(k+.5)/cards,a=k*2.39996,y=H*(.03+.82*t),r=rim(t)*(.5+.22*random()),out=[Math.cos(a),0,Math.sin(a)];
    const dir=norm(add([out[0]*.3,1,out[2]*.3],jitter(random,.14))),right=norm(add([-out[2],0,out[0]],jitter(random,.5)));
    const l=H*scale*(.8+.4*random())*(1-.35*t);
    shape.card([out[0]*r,y-l*.3,out[2]*r],dir,right,l,R*(1.1+.3*random())*(1-.2*t)*Math.min(1.5,scale/.19),layer,shade,{flex:.25,segments:cards>60?2:1,bend:-.1,strip:true});
  }
  return shape.arrays();
}
