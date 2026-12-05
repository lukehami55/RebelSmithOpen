// Walks and paths as planned, not as traced. A mapped footway or cycleway beside a street is evidence for where the street's
// walk lies: it keeps one offset from the kerb along a run (easing where that changes), joins the kerb as an attached walk where
// the verge would be too thin to grow, and a cycleway drawn inside the kerbs is a bike lane of the street, not a surface of its own.
// Away from streets a line is smoothed: corners get radii, the surveyor's jitter goes, and it never strays far from what was drawn.
import {lengthOf,pointAt,project,roundCorners,samples,tidy} from '../../core/line.js';
import {insidePolygon,overlaps} from '../../data/geography.js';
import {isMinor} from '../roads/network.js';
import {kerbAt} from './sides.js';

const STEP=2,FAR=10,THIN=.7,EASE=8,HOLD=12;
export const PATH_HALF={footway:.8,cycleway:1.4,path:1.1,pedestrian:2.2,steps:1,bridleway:1.1};
const quiet=/^(residential|living_street|unclassified)$/;
export const halfOf=p=>p.width?Math.min(3,p.width/2):PATH_HALF[p.cls] ?? 1;
export const concreteOf=p=>p.sidewalk || /concrete|paving/.test(p.surface) || p.cls==='pedestrian' || p.cls==='steps' ||
  p.cls==='footway' && !/asphalt|gravel|dirt|unpaved|ground/.test(p.surface);

/** The street a point of a path runs beside: {edge,s,side,o (metres from the kerb to the path's middle),q}. */
function besideOf(p,half,edges) {
  let best=null;
  for (const e of edges) {
    if (p.x<e.box[0]-e.half-FAR || p.x>e.box[2]+e.half+FAR || p.z<e.box[1]-e.half-FAR || p.z>e.box[3]+e.half+FAR) continue;
    const q=project(e.points,p.x,p.z);
    if (!q || q.s<.5 || q.s>e.length-.5 || Math.abs(q.dx*p.dx+q.dz*p.dz)<.93) continue;
    const kerb=kerbAt(e,q.s,q.side),o=q.distance-kerb;
    if (o<-kerb*.8 || o>FAR+half) continue;
    if (!best || o<best.o) best={edge:e,s:q.s,side:q.side,o,q,kerb};
  }
  return best;
}
const median=list=>{const s=list.toSorted((a,b)=>a-b);return s[s.length>>1];};
/** (i,run) -> kerb offset of the walk's middle that the photograph shows about sample i, or null. Read within 24 m of it. */
function seenOffsets(im,list,at,half) {
  if (!im) return ()=>null;
  const O=[],from=-.5,step=.25,n=Math.round((FAR+half-from)/step)+1,profile=list.map((p,i)=>{
    const b=at[i];
    if (!b) return null;
    const row=new Float32Array(n).fill(NaN),q=b.q,d0=b.kerb;
    for (let k=0;k<n;k++) {
      const d=(d0+from+k*step)*b.side,v=im.ndvi(q.x-q.dz*d,q.z+q.dx*d);
      if (v!=null) row[k]=v<.1?1:0;
    }
    return row;
  });
  const w=Math.max(1,Math.round((half-.2)/step)),g=Math.round((half+.8)/step);
  // Per sample, how much a walk centred at each offset stands out from what lies either side; then summed along the line.
  const sum=new Float32Array((list.length+1)*n),cnt=new Float32Array((list.length+1)*n);
  list.forEach((p,j)=>{
    const row=profile[j],o=(j+1)*n;
    for (let k=0;k<n;k++) {sum[o+k]=sum[o-n+k];cnt[o+k]=cnt[o-n+k];}
    if (!row) return;
    for (let k=g;k<n-g;k++) {
      let a=0,m=0;
      for (let t=-w;t<=w;t++) if (row[k+t]===row[k+t]) {a+=row[k+t];m++;}
      const s1=row[k-g],s2=row[k+g];
      if (m<w || s1!==s1 || s2!==s2) continue;
      sum[o+k]+=a/m-(s1+s2)/2;cnt[o+k]++;
    }
  });
  return (i,r)=>{
    const lo=Math.max(r.from,i-12)*n,hi=(Math.min(r.to,i+12)+1)*n;
    let best=-1,score=.45;
    for (let k=0;k<n;k++) {const c=cnt[hi+k]-cnt[lo+k];if (c>=8 && (sum[hi+k]-sum[lo+k])/c>score) {score=(sum[hi+k]-sum[lo+k])/c;best=k;}}
    return best<0?null:from+best*step;
  };
}
/**
 * -> {lines:[{path,points,half,kind:'walk'|'path'|'track',beside:boolean}], bands:[{edge,side,width,s0,s1}] (cycleways inside the kerbs)}
 * Each line depends on its own path and the streets within reach, so every tile draws one the same.
 */
export function planWalks(tile,network) {
  if (tile.walkPlan) return tile.walkPlan;
  const edges=network.edges.filter(e=>!e.bridge && !e.freeway && !e.link && (!isMinor(e) || e.service==='alley') && e.cls!=='track' && overlaps(e.box,tile.padded,80));
  const lines=[],bands=[],verges=[],pavedVerges=[];
  for (const path of tile.vectors.paths ?? []) {
    if (path.bridge || path.crosswalk || path.points.length<2 || !overlaps(path.box,tile.padded,30)) continue;
    const half=halfOf(path),kind=path.cls==='cycleway' && path.oneway?'track':concreteOf(path)?'walk':'path';
    if (/wood|boards|metal_grid|composite/.test(path.surface) && !path.sidewalk || path.cls==='steps') {lines.push({path,points:path.points,half,kind,beside:false});continue;}
    const list=samples(path.points,STEP),near=edges.filter(e=>overlaps(e.box,path.box,e.half+FAR+half));
    const at=list.map(p=>near.length?besideOf(p,half,near):null);
    // Runs along one street, on one side.
    const runs=[];
    for (let i=0;i<list.length;i++) {
      const b=at[i],last=runs.at(-1);
      if (!b) continue;
      if (last && last.edge===b.edge && last.side===b.side && last.to===i-1) {last.to=i;last.o.push(b.o);}
      else runs.push({edge:b.edge,side:b.side,from:i,to:i,o:[b.o]});
    }
    const offset=new Array(list.length).fill(null),inside=[],seen=seenOffsets(tile.imagery,list,at,half);
    for (const r of runs) {
      if ((r.to-r.from)*STEP<HOLD) continue;
      const typical=median(r.o);
      // Drawn within the kerbs: a cycleway is the street's own bike lane; a walk is pushed out to the kerb.
      if (typical+half<.4) {
        if (path.cls==='cycleway') {inside.push(r);continue;}
      }
      // One offset for the run, unless a stretch of it plainly stands elsewhere: one surveyor's wobble is not a bend in the walk.
      const whole=median(r.o),k=Math.round(20/STEP),raw=[];
      for (let i=r.from;i<=r.to;i++) {
        const local=median(r.o.slice(Math.max(0,i-r.from-k),i-r.from+k+1));
        let o=Math.abs(local-whole)<.9?whole:local;
        // The photograph, where it plainly shows the walk a little off the drawn line, says where it is.
        const want=seen(i,r);
        if (want!==null && Math.abs(want-o)<4.5) o=want;
        raw.push(o-half<THIN?half:o); // too thin to grow: the walk runs on to the kerb
      }
      // Changes ease over some metres.
      raw.forEach((o,j)=>{
        let sum=0,n=0;
        for (let t=Math.max(0,j-4);t<=Math.min(raw.length-1,j+4);t++) {sum+=raw[t];n++;}
        offset[r.from+j]={...r,o:sum/n};
      });
    }
    for (const r of inside) {
      const s=r.from>0 && r.to<list.length-1?[at[r.from].s,at[r.to].s]:[at[r.from].s,at[r.to].s];
      bands.push({edge:r.edge,side:r.side,width:Math.min(2.4,Math.max(1.2,half*2-.4)),s0:Math.min(...s),s1:Math.max(...s),o:median(r.o)});
    }
    // Where a run holds, the line is the street's own line moved out; elsewhere the drawn line. Eased between.
    const placed=list.map((p,i)=>{
      const b=offset[i];
      if (!b) return null;
      const q=pointAt(b.edge.points,at[i].s),d=(at[i].kerb+b.o)*b.side;
      return [q.x-q.dz*d,q.z+q.dx*d];
    });
    // The verge between kerb and walk: turf, whatever else the picture may suggest.
    let inner=[],outer=[];
    let paved=false;
    // The verge is paved to the kerb (tree pits, furniture zone) only where the frontage stands at the walk: shopfronts and other
    // buildings within a few metres behind it on a dense street. Elsewhere, homes set back behind lawns included, it is turf.
    const fronts=(tile.vectors.built ?? []).filter(f=>f.solid!==false && f.outer && overlaps(f.box,path.box,FAR+10));
    const frontage=(q,side,d)=>fronts.some(f=>[.6,2,3.5].some(k=>{const x=q.x-q.dz*side*(d+k),z=q.z+q.dx*side*(d+k);return x>f.box[0] && x<f.box[2] && z>f.box[1] && z<f.box[3] && insidePolygon(x,z,{outer:f.outer,holes:[]});}));
    const close=()=>{if (inner.length>2) (paved?pavedVerges:verges).push([...inner,...outer.reverse()]);inner=[];outer=[];};
    list.forEach((p,i)=>{
      const b=offset[i];
      if (!b || b.o-half<.3) {close();return;}
      const q=pointAt(b.edge.points,at[i].s),d0=(at[i].kerb+.1)*b.side,d1=(at[i].kerb+b.o-half-.05)*b.side;
      const dense=b.edge.curbed && !b.edge.rural && (b.edge.density ?? 0)>=9 && frontage(q,b.side,at[i].kerb+b.o+half);
      if (inner.length && dense!==paved) close();
      paved=dense;
      inner.push([q.x-q.dz*d0,q.z+q.dx*d0]);outer.push([q.x-q.dz*d1,q.z+q.dx*d1]);
    });
    close();
    const weight=list.map((p,i)=>{
      if (!placed[i]) return 0;
      let gap=Infinity;
      for (let j=Math.max(0,i-EASE);j<=Math.min(list.length-1,i+EASE);j++) if (!placed[j]) gap=Math.min(gap,Math.abs(j-i));
      // The ends of a path come back to where they were drawn: they meet other paths there.
      gap=Math.min(gap,i+1,list.length-i);
      const t=Math.min(1,(gap-.5)/(EASE*.75));
      return t<=0?0:t*t*(3-2*t);
    });
    const mixed=list.map((p,i)=>weight[i]?[p.x+(placed[i][0]-p.x)*weight[i],p.z+(placed[i][1]-p.z)*weight[i]]:[p.x,p.z]);
    if (inside.length && path.cls==='cycleway' && inside.reduce((n,r)=>n+r.to-r.from,0)>list.length*.6) continue;
    const kept=[path.points[0],...tidy(mixed,.12).slice(1,-1),path.points.at(-1)];
    const smooth=roundCorners(tidy(kept,.25),kind==='walk'?3.5:9,1.2);
    lines.push({path,points:smooth,half,kind,beside:offset.some(Boolean)});
  }
  return tile.walkPlan={lines,bands,verges,pavedVerges};
}
export {lengthOf};
