// Spruce, fir/redwood and cypress: boughs in whorls on a straight stem.
import {rng} from '../../core/rng.js';
import {Shape,add,clamp,cross,jitter,len,norm,smooth,stratum,woodRank} from './shape.js';
import {LAYER} from './layers.js';
import {surfaceRoots} from './broadleaf.js';

export function growConifer(spec) {
  const {H,R,base,whorls,perWhorl,seed,taper=1,slope=-.25,tipLift=.35}=spec,random=rng(seed),boughs=[];
  // Unequal growth between whorls, shared by the model and its impostor.
  const gaps=Array.from({length:whorls},()=>.52+random()*.96),total=gaps.reduce((a,b)=>a+b,0);
  let run=0;
  for (let w=0;w<whorls;w++) {
    const t=(run+.25*gaps[w])/total,y=H*(base+(1-base)*t**.94)*.985;
    run+=gaps[w];
    // Full skirt low down, then a near-straight taper; the lowest boughs are a little shorter.
    const reach=R*((1-t)**taper*(.82+.18*smooth(0,.16,t))*.98+.07),n=Math.max(3,Math.round(perWhorl*(.6+.4*(1-t))));
    const spin=w*2.39996+random()*.95,skirt=.86+.22*random();
    for (let k=0;k<n;k++) {
      const a=spin+k/n*Math.PI*2+(random()-.5)*.54;
      // Short, broken boughs on the shaded side interrupt the outer cone.
      const shelter=Math.cos(a+seed+t*3),broken=t<.72 && random()<.09-.06*shelter;
      const l=reach*skirt*(broken?.45+.22*random():.82+.28*random()+.075*shelter);
      const dip=slope+.77*t*t+(random()-.5)*.32;
      boughs.push({y:y+(random()-.5)*H*(1-base)/whorls*1.25,a,l,dip,t,lift:tipLift*(.72+.72*random())});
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
  shape.at=0;
  for (const [y,k] of near?[[-.4,1.75],[0,1.45],[r*1.1,1.16],[r*3,1.02]]:[[-.4,1.4],[r*1.6,1.05]]) {pts.push([0,y,0]);radii.push(r*k);}
  const foot=pts.length-1;
  for (let i=1;i<=rows;i++) {const t=i/rows;if (H*.97*t>pts.at(-1)[1]+.05) {pts.push([0,H*.97*t,0]);radii.push(Math.max(.012,r*(1-t)**.85));}}
  shape.tube(pts,radii,near?10:sides,LAYER[spec.bark],{tile:spec.barkTile ?? 1.1,ao:t=>t<.06?.6:t<spec.base+.1?.85:.6,flex:t=>t*t*.12,
    lobes:near?k=>k<foot?[5,.16*(1-k/foot),spec.seed]:null:null});
  if (near && spec.base>.1) surfaceRoots(shape,r*1.45,LAYER[spec.bark],spec.barkTile ?? 1.1,rng(spec.seed+7),4);
  shape.at=0;
}

function boughCard(shape,plant,b,{layer,width,segments,roll=0,reach=1,start=.04,flex=.5,hang=0}) {
  const {shade}=plant,dir=norm([Math.cos(b.a),b.dip,Math.sin(b.a)]),flat=norm([-Math.sin(b.a),0,Math.cos(b.a)]),up=norm(cross(flat,dir));
  const right=norm(add([flat[0]*Math.cos(roll),flat[1]*Math.cos(roll),flat[2]*Math.cos(roll)],up,Math.sin(roll)));
  const from=[Math.cos(b.a)*b.l*start,b.y-hang*b.l,Math.sin(b.a)*b.l*start];
  // Its lowest point: over a walk the boughs below headroom go (glsl.js vegGrown), the stem stays.
  const low=from[1]+Math.min(0,dir[1])*b.l*reach-Math.abs(Math.sin(roll))*width*.5;
  // Folds to and widens about its own midline: its length, and so the crown's outline, never changes with distance.
  shape.card(from,dir,right,b.l*reach,width,layer,shade,{segments,bend:-b.lift*.5+.12,flex,anchor:0,strip:true,widen:true,hold:2+Math.max(0,low)});
}

/** The one model: two roof leaves and a skirt per bough. With distance the extra leaves go first, then whole boughs, evenly up the stem. */
export function coniferNear(plant) {
  const {spec,boughs}=plant,shape=new Shape(),random=rng(spec.seed+1),layer=LAYER[spec.twig];
  stem(shape,plant,7,8);
  boughs.forEach((b,i)=>{
    const w=b.l*spec.boughWide,u=stratum(i,.37);
    // Two shallow leaves of a roof plus a hanging skirt: full from above, side and below.
    shape.at=u*.5;
    const fold=.34+random()*.42;
    boughCard(shape,plant,b,{layer,width:w,segments:3,roll:fold,flex:.35});
    boughCard(shape,plant,b,{layer,width:w,segments:3,roll:-fold,flex:.35});
    shape.at=.5+u*.25;
    if (b.l>spec.R*.2) boughCard(shape,plant,{...b,a:b.a+.22*(random()-.5),l:b.l*.8},{layer,width:w*.72,segments:2,roll:1.35,hang:.06,flex:.4});
    shape.at=.75+u*.25;
    if (b.l>spec.R*.42) for (const s of [-1,1]) boughCard(shape,plant,{...b,a:b.a+s*.3,l:b.l*.72,dip:b.dip-.12},{layer,width:w*.62,segments:2,roll:s*.25,start:.12,flex:.4});
  });
  shape.at=0;
  leader(shape,plant,layer,4);
  return shape.arrays();
}

function leader(shape,{spec,shade},layer,n) {
  for (let k=0;k<n;k++) {
    const a=k/n*Math.PI;
    shape.card([0,spec.H*.88,0],[0,1,0],[Math.cos(a),0,Math.sin(a)],spec.H*.125,spec.R*.3,layer,shade,{flex:.3});
  }
}

/** Columnar cypress, arborvitae, juniper: overlapping upright sprays around a spindle. */
export function columnar(spec,cards,scale,layerName) {
  const {H,R,seed}=spec,shape=new Shape(),random=rng(seed),layer=LAYER[layerName];
  const rim=t=>R*Math.sin(Math.PI*clamp(.14+.82*t**.85,0,1))**.62;
  const shade=q=>{
    const t=clamp(q[1]/H,0,1),r=Math.hypot(q[0],q[2])/(rim(t)+.05);
    return {normal:norm([q[0]/R,.3,q[2]/R]),ao:(.4+.6*smooth(.35,1.05,r))*(.82+.18*t)};
  };
  shape.at=0;
  shape.tube([[0,-.25,0],[0,H*.3,0],[0,H*.8,0]],[.11*R,.08*R,.02*R],cards>60?6:3,LAYER[spec.bark],{tile:.8,ao:()=>.6});
  for (let k=0;k<cards;k++) {
    shape.at=stratum(k,.21);
    const t=(k+.5)/cards,a=k*2.39996,y=H*(.03+.82*t),r=rim(t)*(.5+.22*random()),out=[Math.cos(a),0,Math.sin(a)];
    const dir=norm(add([out[0]*.3,1,out[2]*.3],jitter(random,.14))),right=norm(add([-out[2],0,out[0]],jitter(random,.5)));
    const l=H*scale*(.8+.4*random())*(1-.35*t);
    shape.card([out[0]*r,y-l*.3,out[2]*r],dir,right,l,R*(1.1+.3*random())*(1-.2*t)*Math.min(1.5,scale/.19),layer,shade,{flex:.25,segments:cards>60?2:1,bend:-.1,strip:true,widen:true});
  }
  return shape.arrays();
}
