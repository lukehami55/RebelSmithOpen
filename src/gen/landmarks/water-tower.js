// Assemble: water towers. Every part comes from the recipe's height, radius and bow.
import {lathe,strut,dome} from './shapes.js';
import {box,polygon,post} from '../buildings/mesh.js';
import {layoutText} from '../buildings/glyphs.js';
import {FINISH,scale,luminance,mix} from '../buildings/style.js';

const PAINT=[FINISH.paint,0],METAL=[FINISH.metal,0],CONCRETE=[FINISH.concrete,0];

export function buildWaterTower(sink,r,x,z,ground,heightAt) {
  const b=sink.buf('bldgTrim'),thin=sink.buf('bldgTrim','all',false),{radius:R,height:H,colour:c}=r,top=ground+H,n=R>9?36:26,low=ground-.8;
  const rim=top-r.bow,shade=scale(c,.93);
  let bowl=rim-r.belly;
  if (r.type==='standpipe') {
    const shoulder=top-Math.min(r.bow,R*.35);
    lathe(b,x,z,[[R,low],[R,shoulder],...dome(R,shoulder,top-shoulder,5).slice(1)],n,c,PAINT);
    for (let y=ground+7;y<shoulder-1;y+=7) post(thin,x,z,y,y+.12,R+.04,R+.04,n,shade,PAINT,false);
    ladder(thin,x,z,R,ground,shoulder,shade,r.seed);
    sink.colliders.push({type:'cylinder',x,z,r:R,y0:low,y1:top,kind:'building',material:'metal'});
  } else if (r.type==='legs') {
    // A straight band between dome and bottom where the tank is deeper than its domes.
    const band=R<6?R*.5:R*.12;
    bowl=rim-band-r.belly;
    const under=[];
    for (let k=0;k<=6;k++) {const t=k/6*Math.PI/2;under.push([R*Math.sin(t),rim-band-r.belly*Math.cos(t)]);}
    lathe(b,x,z,[...under,[R,rim],...dome(R,rim,r.bow,7).slice(1)],n,c,PAINT);
    legs(sink,b,thin,r,x,z,ground,rim-band,bowl,heightAt);
    catwalk(thin,x,z,R,rim-band-.1,n,shade);
    sink.colliders.push({type:'cylinder',x,z,r:R,y0:bowl+r.belly*.3,y1:top-r.bow*.2,kind:'building',material:'metal'});
  } else {
    const s=r.shaft,pedestal=r.type==='pedestal',bell=pedestal?s*1.9:s*1.06,neck=pedestal?Math.max(s*.95,.8):s;
    // Spheroid on a flared stem, or a wide tank on a fluted or plain column.
    const profile=pedestal?[[bell,low],[bell,ground+.6],[s*1.25,ground+H*.09],[neck,ground+H*.16],[neck,bowl+r.belly*.04],...curve(neck*1.15,R,bowl+r.belly*.05,rim,7)]:
      [[s,low],[s,bowl-.3],[s*1.03,bowl],...curve(s*1.1,R,bowl,rim-R*.05,4)];
    if (!pedestal) {
      const flutes=R>8?Math.round(s*2.6):0;
      lathe(b,x,z,[[s,low],[s,bowl]],flutes?flutes*6:n,mix(c,[.5,.5,.48],.08),flutes?PAINT:CONCRETE,{flutes,depth:flutes?.035:0});
      lathe(b,x,z,[[s*.98,bowl-.05],[s*1.05,bowl+.1],...curve(s*1.1,R,bowl+.2,rim-R*.12,5),[R,rim],...dome(R,rim,r.bow,7).slice(1)],n,c,PAINT);
      if (R>8) door(thin,x,z,s*1.03,ground,r.seed,[.12,.13,.14],3.6,4.2);
    } else lathe(b,x,z,[...profile,...dome(R,rim,r.bow,8).slice(1)],n,c,PAINT);
    if (pedestal) door(thin,x,z,bell*1.005,ground,r.seed,[.12,.13,.14],1,2.1);
    sink.colliders.push({type:'cylinder',x,z,r:s*1.05,y0:low,y1:bowl,kind:'building',material:pedestal?'metal':'concrete'},{type:'cylinder',x,z,r:R,y0:bowl+(rim-bowl)*.35,y1:top-r.bow*.2,kind:'building',material:'metal'});
  }
  // Vent, hatch, rail and the red lamp.
  post(b,x,z,top-.1,top+.9,.5,.35,10,shade,METAL);
  const P=(a,o,y)=>[x+Math.cos(a)*o,y,z+Math.sin(a)*o],rr=Math.min(R*.3,2.4),crown=top-r.bow*(1-Math.sqrt(1-(rr/R)**2));
  for (let k=0;k<12;k++) {const a=k/12*Math.PI*2,e=(k+1)/12*Math.PI*2;strut(thin,P(a,rr,crown-.1),P(a,rr,crown+1.05),.025,shade,METAL);strut(thin,P(a,rr,crown+1.05),P(e,rr,crown+1.05),.025,shade,METAL);}
  post(b,x+.8,z,top-.2,top+1.5,.04,.04,6,[.3,.3,.3],METAL);
  post(thin,x+.8,z,top+1.5,top+1.85,.16,.13,8,[.75,.02,.015],[FINISH.lamp,0]);
  if (r.text) lettering(sink,r,x,z,rim-(r.type==='legs'?0:r.belly*.06),R);
}
/** Bulging underside from a neck out to the rim. */
function curve(r0,R,y0,y1,n) {
  const out=[];
  for (let k=0;k<=n;k++) {const t=k/n*Math.PI/2;out.push([r0+(R-r0)*Math.sin(t),y0+(y1-y0)*(1-Math.cos(t))]);}
  return out;
}
function legs(sink,b,thin,r,x,z,ground,join,bowl,heightAt) {
  const R=r.radius*.985,count=r.legs,t=Math.max(.16,Math.min(.75,r.radius*.045)),P=(k,y,o=R)=>{const a=(k+.5)/count*Math.PI*2+r.seed%7;return [x+Math.cos(a)*o,y,z+Math.sin(a)*o];},c=r.colour,s=scale(c,.95);
  const bays=Math.max(1,Math.round((join-ground)/11));
  for (let k=0;k<count;k++) {
    const [px,,pz]=P(k,0),g=heightAt(px,pz);
    post(b,px,pz,g-.5,join,t,t,10,c,PAINT,false);
    post(b,px,pz,g-.5,g+.35,t*2,t*1.8,8,[.45,.44,.41],CONCRETE);
    sink.colliders.push({type:'cylinder',x:px,z:pz,r:t*1.3,y0:g-.6,y1:join,kind:'post',material:'metal'});
    for (let j=0;j<bays;j++) {
      const y0=ground+(join-ground)*j/bays+.3,y1=ground+(join-ground)*(j+1)/bays;
      if (j) strut(b,P(k,y0),P(k+1,y0),t*.45,s,PAINT);
      const rod=Math.max(.03,t*.12);
      strut(thin,P(k,y0),P(k+1,y1),rod,s,METAL);strut(thin,P(k+1,y0),P(k,y1),rod,s,METAL);
    }
  }
  if (r.riser) {
    const w=Math.max(.45,r.radius*.11);
    lathe(b,x,z,[[w,ground-.6],[w,bowl+.2]],14,c,PAINT);
    sink.colliders.push({type:'cylinder',x,z,r:w,y0:ground-.6,y1:bowl,kind:'post',material:'metal'});
  }
  ladderAt(thin,P(0,ground+2.2,R-t-.1),P(0,join,R-t-.1),s);
}
function catwalk(b,x,z,R,y,n,c) {
  const P=(i,o,h)=>{const a=i/n*Math.PI*2;return [x+Math.cos(a)*o,y+h,z+Math.sin(a)*o];},w=R+.75;
  for (let i=0;i<n;i++) {
    polygon(b,[P(i+1,R,0),P(i,R,0),P(i,w,0),P(i+1,w,0)].reverse(),c,null,METAL);
    polygon(b,[P(i+1,R,-.08),P(i,R,-.08),P(i,w,-.08),P(i+1,w,-.08)],scale(c,.8),null,METAL);
    for (const h of [.55,1.05]) strut(b,P(i,w,h),P(i+1,w,h),.022,c,METAL);
    if (i%2===0) strut(b,P(i,w,0),P(i,w,1.05),.025,c,METAL);
  }
}
function ladderAt(b,p,q,c) {
  const d=[q[0]-p[0],0,q[2]-p[2]],w=.22,n=Math.floor((q[1]-p[1])/1.2);
  for (const s of [-w,w]) strut(b,[p[0]+s,p[1],p[2]],[q[0]+s,q[1],q[2]],.025,c,METAL);
  for (let k=0;k<n;k++) {const t=k/n,y=p[1]+(q[1]-p[1])*t;strut(b,[p[0]-w+d[0]*t,y,p[2]+d[2]*t],[p[0]+w+d[0]*t,y,p[2]+d[2]*t],.018,c,METAL);}
}
function ladder(b,x,z,R,y0,y1,c,seed) {
  const a=seed%6,o=R+.14,p=[x+Math.cos(a)*o,y0+2.4,z+Math.sin(a)*o],q=[p[0],y1,p[2]];
  for (const s of [-.22,.22]) strut(b,[p[0]-Math.sin(a)*s,p[1],p[2]+Math.cos(a)*s],[q[0]-Math.sin(a)*s,q[1],q[2]+Math.cos(a)*s],.03,c,METAL);
}
function door(b,x,z,R,ground,seed,c,w,h) {
  const a=seed%6,nx=Math.cos(a),nz=Math.sin(a),F=(s,y,o)=>[x+nx*(R+o)+nz*s,y,z+nz*(R+o)-nx*s];
  box(b,F,-w/2,w/2,ground-.2,ground+h,-.5,.12,c,METAL,'b');
}
/** Plain capitals wrapped round the tank, twice, facing opposite ways. */
function lettering(sink,r,x,z,y,R) {
  const b=sink.buf('bldgSign','all',false),t=layoutText(r.text),h=Math.min(R*.42,R*2.1/Math.max(1,t.width)),ink=luminance(r.colour)>.25?[.03,.05,.12]:[.85,.85,.82],o=R*1.004+.03;
  for (const face of [0,Math.PI]) {
    const at=(u,v)=>{
      // Right-hand reading from outside: x grows against the angle.
      const a=face+(r.seed%7)*.4-(u-t.width/2)*h/o,bend=Math.sqrt(Math.max(.2,1-((v*h)/Math.max(R*.8,r.bow*1.6))**2));
      return [x+Math.cos(a)*o*bend,y+(v-.5)*h,z+Math.sin(a)*o*bend];
    };
    for (const q of t.quads) polygon(b,[at(q.x0,q.y0),at(q.x1,q.y0),at(q.x1,q.y1),at(q.x0,q.y1)],ink,(_,i)=>[[q.u0,q.v0],[q.u1,q.v0],[q.u1,q.v1],[q.u0,q.v1]][i]);
  }
}
