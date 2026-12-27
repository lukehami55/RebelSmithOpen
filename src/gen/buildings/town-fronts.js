import {box,polygon} from './mesh.js';
import {FINISH,rgb,mix} from './style.js';

// Estimate rows below the eaves. A high ceiling over a reading room,
// nave or postal counter can occupy the height of two office floors.
export function publicRows(p,h,fallback) {
  if (fallback===1 || p.b.levels>0 || p.f.levels>0 || p.parts) return fallback;
  // Ignore parapet and coping, or the upper deck of a stepped hall.
  if (p.obs?.good && p.obs.flat) h=Math.min(h-.7,Math.max(p.obs.eave,h-2));
  if (p.kind==='church' && h<=8.5) return 1;
  // A large complex can have several office levels beside the hall.
  if ((p.kind==='civic' || p.kind==='school') && !(p.f.area>1800)) {
    if ((p.branch==='library' || p.b.kind==='library') && h<=8.4) return 1;
    if ((p.b.kind==='post_office' || p.biz?.anchor?.place?.category==='post_office') && h<=7.5) return 1;
    if (p.clinic && h<=5.5) return 1;
  }
  return fallback;
}

const median=a=>a.sort((a,b)=>a-b)[a.length>>1];

// Compare the centre with BOTH shoulders at the same setback. An
// isolated peak (often a tree), a hip or a high back wing won't do.
// Read the samples before the planner drops them from the packet.
export function raisedEntry(r,frame,e) {
  if (!r?.good || r.flat || !r.dots || r.tree>.2 || !e || e.len<12) return;
  const [u,v]=frame.local(...e.at(e.len/2)),[x,z]=frame.localDir(e.rx,e.rz);
  const [nx,nz]=frame.localDir(e.nx,e.nz),extent=Math.min(e.len*.46,6.5);
  const left=[],centre=[],right=[],a=r.dots;
  for (const [px,pz,h] of a) {
    const du=px-u,dv=pz-v,d=-du*nx-dv*nz;
    if (d<-.45 || d>2.4) continue;
    const s=du*x+dv*z;
    if (Math.abs(s)<extent) (Math.abs(s)<2.4?centre:s<0?left:right).push(h);
  }
  if (centre.length<5 || left.length<2 || right.length<2) return;
  const high=median(centre),shoulder=Math.max(median(left),median(right));
  if (high<Math.max(shoulder+1.9,r.eave+2,r.ridge-.65) ||
      centre.filter(y=>y>shoulder+1.35).length<5) return;
  const crest=centre[Math.floor(centre.length*.9)];
  const peak=Math.min(high+2.4,Math.max(high+.85,crest,r.ridge));
  // The returns straddle the sloping cap. Its fascia lies below
  // their median. Keep the measured crest as the upper bound.
  return {edge:e.i,cap:r.ground+Math.min(high,peak-1.55),peak:r.ground+peak};
}

const limestone=rgb('#d6c6ad'),stone=[FINISH.concrete,0];

// A square lantern over the existing opening. The lower piers return to
// the wall on either side, leaving the threshold and any steps exposed.
export function entryTower(sink,e,{cap,peak},base,lintel,colour,far=false) {
  const T=far?sink.buf('bldgFar','far',false):sink.buf('bldgTrim');
  const s=e.len/2,F=(u,y,d)=>e.F(s+u,y,d),w=2.32,d=.9,back=d-2*w;
  const trim=mix(colour,limestone,.78),head=lintel+.58;
  const x=far?[0,0,0,0]:stone;
  box(T,F,-w,w,far?base:lintel,cap,back,d,colour,x,'ud');
  if (!far) {
    for (const k of [-1,1]) {
      const c=k*(w-.34);
      box(T,F,c-.34,c+.34,base,cap-.2,0,d+.09,trim,stone,'bud');
    }
    box(T,F,-w,w,lintel,head,.01,d+.16,limestone,stone,'b');
    box(T,F,-w-.12,w+.12,cap-.23,cap,back-.12,d+.21,trim,stone,'u');
    const y=(head+cap)/2;
    if (cap-head>1.9) {
      const r=Math.min(.68,(cap-head)*.23);
      for (let i=0;i<10;i++) {
        const a=i*Math.PI/5,b=(i+1)*Math.PI/5;
        polygon(T,[F(0,y,d+.1),F(r*Math.cos(a),y+r*Math.sin(a),d+.05),F(r*Math.cos(b),y+r*Math.sin(b),d+.05)],limestone,null,stone);
      }
    }
  }
  const roof=rgb('#535359'),apex=F(0,peak,d-w),h=w+.12;
  const corners=[F(-h,cap,d+.12),F(h,cap,d+.12),F(h,cap,back-.12),F(-h,cap,back-.12)];
  for (let i=0;i<4;i++) polygon(T,[corners[i],corners[(i+1)%4],apex],roof,null,far?[0,0,0,2]:[FINISH.metal,0]);
  return {s,hw:w,frame:limestone,fascia:.58,top:head,depth:d+.16,tower:true};
}
