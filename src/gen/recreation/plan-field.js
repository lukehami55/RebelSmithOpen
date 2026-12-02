// Plan: soccer, football and lacrosse fields, running tracks, golf greens, rinks and skate spots.
import {hashPoint,rng} from '../../core/rng.js';
import {arc,areaOf,boxInside,boxesOverlap,centroid,cut,depthInside,makeFrame,rectFrame,yawX,yawZ} from './geometry.js';
import {runFence} from './fence.js';

const WEAR={grass:.3,turf:0};
const seg=(f,u0,v0,u1,v1,o)=>({points:[f.at(u0,v0),f.at(u1,v1)],...o});
const rect=(f,u0,v0,u1,v1,o)=>({points:[...f.rect(u0,v0,u1,v1),f.at(u0,v0)],...o});
const sweep=(f,u,v,r,a,b,o)=>{const base=Math.atan2(f.uz,f.ux),[x,z]=f.at(u,v);return {points:arc(x,z,r,a+base,b+base,1.1),...o};};

function soccer(f,paint,pieces,o) {
  const {hu:L,hv:W}=f,k=Math.min(1,L/50),w=Math.min(1,W/32);
  paint.push(rect(f,-L,-W,L,W,o),seg(f,0,-W,0,W,o),sweep(f,0,0,9.15*k,0,Math.PI*2,o));
  for (const s of [-1,1]) {
    const pen=16.5*k,penW=Math.min(W-3,20.16*w),box=5.5*k,boxW=9.16*w,turn=s>0?Math.PI:0;
    paint.push({points:[f.at(s*L,-penW),f.at(s*(L-pen),-penW),f.at(s*(L-pen),penW),f.at(s*L,penW)],...o},
      {points:[f.at(s*L,-boxW),f.at(s*(L-box),-boxW),f.at(s*(L-box),boxW),f.at(s*L,boxW)],...o});
    const spot=L-11*k,open=Math.acos(Math.min(1,5.5/9.15));
    paint.push(sweep(f,s*spot,0,9.15*k,turn-open,turn+open,o),sweep(f,s*spot,0,.18,0,Math.PI*2,o));
    for (const q of [-1,1]) paint.push(sweep(f,s*L,q*W,1,s>0?(q>0?Math.PI:Math.PI/2):(q>0?-Math.PI/2:0),s>0?(q>0?Math.PI*1.5:Math.PI):(q>0?0:Math.PI/2),o));
    const [x,z]=f.at(s*(L+.06),0),yaw=yawZ(-s*f.ux,-s*f.uz),size=L>44?1:L>33?.875:L>24?.75:.5;
    pieces.push({kind:'sport.soccerGoal',x,z,yaw,sx:size,sy:Math.max(.82,size),sz:size,h:2.4,open:true},{kind:'sport.soccerNet',x,z,yaw,sx:size,sy:Math.max(.82,size),sz:size,variant:2});
  }
}
function football(f,paint,pieces,o) {
  const k=f.hu/54.865,yard=.9144*k,W=f.hv;
  paint.push(rect(f,-f.hu,-W,f.hu,W,{...o,width:.12}));
  for (let y=-50;y<=50;y+=5) paint.push(seg(f,y*yard,-W,y*yard,W,{...o,width:.1}));
  // Hash marks a third of the way in, one a yard.
  for (let y=-49;y<=49;y++) if (y%5) for (const v of [-W/3,W/3,-W+.3,W-.3]) paint.push(seg(f,y*yard,v-.3,y*yard,v+.3,{...o,width:.1,fine:true}));
  for (const s of [-1,1]) {
    const [x,z]=f.at(s*(f.hu+.05),0);
    pieces.push({kind:'sport.footballGoal',x,z,yaw:yawZ(-s*f.ux,-s*f.uz),r:.3,h:3});
  }
  // Numerals every ten yards read as short strokes beside the sideline.
  for (let y=-40;y<=40;y+=10) for (const s of [-1,1]) numeral(f,y*yard,s*(W-8.2),(50-Math.abs(y)),s,o,paint);
  for (const s of [-1,1]) for (const u of [-9,0,9]) {
    const [x,z]=f.at(u,s*(W+3));
    pieces.push({kind:'sport.teamBench',x,z,yaw:yawZ(f.uz*s,-f.ux*s),box:[2.3,.4],h:.9,loose:true});
  }
}
// Seven-segment strokes, 1.8 m tall, read from the sideline.
const GLYPH={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd'};
function numeral(f,u,v,value,side,o,paint) {
  const digits=String(value).padStart(2,'0').split(''),w=.62,h=.9;
  digits.forEach((d,i)=>{
    const cx=u+(i?1:-1)*.75*side,at=(p,q)=>f.at(cx+p*side,v-q*side);
    const S={a:[[-w/2,h],[w/2,h]],b:[[w/2,h],[w/2,0]],c:[[w/2,0],[w/2,-h]],d:[[-w/2,-h],[w/2,-h]],e:[[-w/2,0],[-w/2,-h]],f:[[-w/2,h],[-w/2,0]],g:[[-w/2,0],[w/2,0]]};
    for (const k of GLYPH[d] ?? '') paint.push({points:S[k].map(([p,q])=>at(p,q)),...o,width:.24,fine:true});
  });
}
function lacrosse(f,paint,pieces,o) {
  const {hu:L,hv:W}=f;
  paint.push(rect(f,-L,-W,L,W,o),seg(f,0,-W,0,W,o));
  for (const s of [-1,1]) {
    paint.push(seg(f,s*L*.36,-W,s*L*.36,W,o),sweep(f,s*(L-13.7),0,2.75,0,Math.PI*2,o),sweep(f,s*(L-13.7),0,11,0,Math.PI*2,o));
    const [x,z]=f.at(s*(L-13.7),0),yaw=yawZ(-s*f.ux,-s*f.uz);
    pieces.push({kind:'sport.lacrosseGoal',x,z,yaw,h:1.8,open:true},{kind:'sport.lacrosseNet',x,z,yaw,variant:2});
  }
}

/** obs from readField. */
export function planField(obs,{inTrack=false}={}) {
  const {frame:f,sport,turf}=obs,paint=[],pieces=[],regions=[],random=rng(hashPoint(f.x,f.z,21));
  const o={width:.11,color:'chalk',wear:turf?WEAR.turf:WEAR.grass};
  if (sport==='soccer') soccer(f,paint,pieces,o);
  else if (sport==='football') football(f,paint,pieces,o);
  else lacrosse(f,paint,pieces,o);
  if (turf && !inTrack) regions.push({kind:'field',outer:f.rect(-f.hu-3,-f.hv-4,f.hu+3,f.hv+4),holes:[],finish:obs.dark?'turf-dark':'turf-green'});
  if (sport!=='football' && f.hu>30) {
    const s=random()<.5?-1:1;
    for (const u of [-7,7]) {
      const [x,z]=f.at(u,s*(f.hv+2.4));
      pieces.push({kind:'sport.teamBench',x,z,yaw:yawZ(f.uz*s,-f.ux*s),box:[2.3,.4],h:.9,loose:true});
    }
  }
  return {kind:'field',id:obs.id,sport,regions,paint,pieces,fences:[],seen:obs.seen,soft:!turf};
}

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

/** Golf polygons: greens, bunkers, tees, fairways. */
export function planGolf(p) {
  const finish={green:'green',bunker:'bunker',fairway:'fairway',tee:'tee'}[p.kind];
  if (!finish) return null;
  const kind=p.kind==='bunker'?'sandtrap':'green',pieces=[],random=rng(hashPoint(p.outer[0][0],p.outer[0][1],31)),shape={outer:p.outer,holes:p.holes ?? []};
  if (areaOf(shape)<8) return null;
  if (p.kind==='green') {
    const [cx,cz]=centroid(p.outer);
    for (let k=0;k<12;k++) {
      const a=random()*Math.PI*2,r=random()*5,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
      if (depthInside(x,z,shape)<2.5) continue;
      pieces.push({kind:'sport.flag',x,z,yaw:random()*6.28,variant:0});
      break;
    }
  }
  if (p.kind==='tee') {
    const f=rectFrame(p.outer);
    for (const s of [-1,1]) {const [x,z]=f.at(f.hu*.35,s*Math.min(2.4,f.hv*.6));if (depthInside(x,z,shape)>.3) pieces.push({kind:'sport.teeMarker',x,z,yaw:0,variant:[0,3,5][Math.floor(random()*3)]});}
  }
  return {kind:'golf',id:String(p.id),sport:'golf',regions:[{kind,outer:p.outer,holes:p.holes ?? [],finish}],paint:[],pieces,fences:[]};
}

/** Hockey and skating rinks: boards round a slab. */
export function planRink(p) {
  const ring=p.outer;
  return {kind:'rink',id:String(p.id),sport:'rink',level:true,regions:[{kind:'court',outer:ring,holes:[],finish:'rink'}],paint:[],pieces:[],
    fences:[runFence({points:[...ring,ring[0]],style:'vinyl',height:1.07,colour:'white',gate:{at:.12,width:2.4}})].filter(Boolean)};
}
export function planSkate(p) {
  const f=rectFrame(p.outer),shape={outer:p.outer,holes:[]},pieces=[],random=rng(hashPoint(f.x,f.z,41)),put=(kind,u,v,yaw,hu,hv,h)=>{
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
  return {kind:'skate',id:String(p.id),sport:'skateboard',level:true,regions:[{kind:'court',outer:p.outer,holes:[],finish:'concrete'}],paint:[],pieces,fences:[]};
}
