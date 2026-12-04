// Plan: running tracks, rinks, skate spots and the small games: cages, arenas, ranges, lawns.
import {fixedOf} from '../../core/fixed.js';
import {hashPoint,rng} from '../../core/rng.js';
import {arc,areaOf,boxInside,boxesOverlap,cut,depthInside,grow,makeFrame,rectFrame,yawX,yawZ} from './geometry.js';
import {courtFinish} from './palette.js';
import {planRink as rink} from './rink.js';
import {rinkSolids} from './rink-build.js';

const stadium=(t,r,step=3)=>{
  const f=makeFrame(t.x,t.z,t.ux,t.uz),base=Math.atan2(t.uz,t.ux),a=f.at(t.straight,0),b=f.at(-t.straight,0);
  return [...arc(a[0],a[1],r,base-Math.PI/2,base+Math.PI/2,step),...arc(b[0],b[1],r,base+Math.PI/2,base+Math.PI*1.5,step)];
};
export function planTrack(t,field) {
  const outer=stadium(t,t.outer,2),inner=stadium(t,t.inner,2),paint=[],regions=[];
  const dark=t.tone && t.tone.l<98;
  const finish=t.tone?({red:'track-red',brown:'track-red',orange:'track-red',blue:dark?'track-black':'track-blue',purple:dark?'track-black':'track-blue',teal:dark?'track-black':'track-blue',tan:t.tone.ndvi<.1 && t.tone.l<140?'track-red':'track-cinder'}[t.tone.cls] ?? (t.tone.l>150?'track-cinder':'track-black')):'track-red';
  regions.push({kind:'track',outer,holes:[inner],finish});
  if (finish!=='track-cinder') for (let k=0;k<=t.lanes;k++) {const ring=stadium(t,t.inner+k*1.22,3);paint.push({points:[...ring,ring[0]],width:.05,color:'white',wear:0,coarse:true});}
  if (field?.turf) {
    // Carpet fills the oval from kerb to kerb alongside the field.
    const f=field.frame,hv=Math.min(t.inner-.4,f.hv+6),hu=Math.min(t.straight+Math.sqrt(Math.max(0,t.inner**2-hv**2))-.5,f.hu+4);
    const box={outer:f.rect(-Math.max(hu,f.hu+1),-Math.max(hv,f.hv+.6),Math.max(hu,f.hu+1),Math.max(hv,f.hv+.6)),holes:[]};
    for (const q of cut(box,...regions.map(r=>({outer:r.outer,holes:r.holes})))) regions.push({kind:'field',...q,finish:field.dark?'turf-dark':'turf-green'});
  }
  return {kind:'track',id:t.id,sport:'running',regions,paint,pieces:[],fences:[]};
}

/** A rink from a bare outline, without a picture (catalogue, tests). */
export const planRink=p=>{const f=rectFrame(p.outer),obs={id:String(p.id),p,frame:f,r:Math.min(8.53,f.hv*.66),boards:f.hu>13,soft:false,finish:'rink',hockey:!/skat/.test(p.sport ?? ''),lit:false,dry:false};const r=rink(obs);r.solids=rinkSolids(r.rink);return r;};
export function planSkate(p,tone=null) {
  const f=rectFrame(p.outer),shape={outer:p.outer,holes:[]},pieces=[],random=rng(hashPoint(...fixedOf(f.x,f.z,p.origin),41)),put=(kind,u,v,yaw,hu,hv,h)=>{
    const [x,z]=f.at(u,v),c=Math.cos(yaw),s=Math.sin(yaw);
    if (boxInside({x,z,ux:c,uz:-s,hu,hv},shape,.2)) pieces.push({kind,x,z,yaw,box:[hu,hv],h});
  };
  // Ramps back onto the long edges and ride inward; the middle takes a box and a rail.
  const edges=p.outer.map((a,i)=>[a,p.outer[(i+1)%p.outer.length]]).map(([a,b])=>({a,b,l:Math.hypot(b[0]-a[0],b[1]-a[1])})).filter(e=>e.l>6).sort((x,y)=>y.l-x.l).slice(0,3);
  for (const {a,b,l} of edges) {
    const dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,s=depthInside(mx-dz,mz+dx,shape)>0?1:-1,n=Math.min(4,Math.floor((l-3)/3.6));
    for (let k=0;k<n;k++) {
      const t=(k-(n-1)/2)*3.6,x=mx+dx*t-dz*s*1.5,z=mz+dz*t+dx*s*1.5,yaw=yawZ(-dz*s,dx*s),c=Math.cos(yaw),q=Math.sin(yaw),body={x,z,ux:c,uz:-q,hu:1.8,hv:1.2};
      if (!boxInside(body,shape,.05) || pieces.some(o=>o.body && boxesOverlap(o.body,body,-.02))) continue;
      pieces.push({kind:'sport.skateQuarter',x,z,yaw,box:[1.8,1.3],h:1.2,body});
    }
  }
  put('sport.skateBox',0,f.hv*.35,yawX(f.ux,f.uz),1.6,.6,.45);
  put('sport.skateRail',f.hu*.2,-f.hv*.4,yawX(f.ux,f.uz),1.6,.1,.45);
  if (random()<.6) put('sport.skateBox',-f.hu*.3,-f.hv*.3,yawX(-f.uz,f.ux),1.6,.6,.45);
  return {kind:'skate',id:String(p.id),sport:'skateboard',level:true,regions:[{kind:'court',outer:p.outer,holes:[],finish:tone && tone.ndvi<.12 && /blue|red|green|purple|teal/.test(tone.cls)?courtFinish(tone.cls,tone.l):tone && tone.l<105?'asphalt':'concrete'}],paint:[],pieces,fences:[]};
}
