// Walks and paths as planned, not as traced. A mapped footway or cycleway beside a street is evidence for which piece its walk is: one
// offset from the kerb along each stretch (attached to the kerb, or behind a verge of a standard width), changing only through a designed
// shift; a cycleway drawn inside the kerbs is a bike lane of the street, not a surface of its own. Paths that meet a placed walk are brought
// to it, and a bus stop beside one gets its boarding and shelter pads. Away from streets a line is smoothed: corners get radii, the
// surveyor's jitter goes, and it never strays far from what was drawn.
import {lengthOf,pointAt,project,roundCorners,samples,tidy} from '../../core/line.js';
import {insidePolygon,overlaps} from '../../data/geography.js';
import {isMinor} from '../roads/network.js';
import {kerbAt} from './sides.js';
import {Outline} from '../ground/drives/apron.js';
import {polygonRegion} from '../ground/clip.js';
import {lightness} from '../recreation/palette.js';
import {branchHalf,walkRoute} from './walk-links.js';
import {wayAcross} from './crossings.js';
import {layWidths} from './walk-widths.js';
import {groundsOf} from '../ground/tended.js';
import {besidePath,byBusiness,pavedStations} from './kerb-strip.js';

const STEP=2,FAR=10,THIN=.7,EASE=8,HOLD=12;
export const PATH_HALF={footway:.8,cycleway:1.4,path:1.1,pedestrian:2.2,steps:1,bridleway:1.1};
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

// A walk beside a street is a piece, not a trace (ROAD-KIT.md): along each stretch it keeps one offset from the kerb, attached to the
// kerb or behind a verge of a standard width, and it moves from one offset to another only through a designed shift (a reverse curve no
// tighter than SHIFT_R). The evidence (the walks mapped beside the street, and the pale band behind the kerb the photograph shows) only
// chooses the offset. It is read on the street's own stations, pooled over every walk mapped beside that side, in fixed stretches of the street. A shift fits wholly
// between adjacent stretch centres, so a short bright patch cannot stack opposing shifts on top of one another.
const G=2,Q=.25,BAND=2,STRETCH=40,SHIFT_MIN=20,SHIFT_MAX=32,SHIFT_R={walk:15,path:25,track:25};
const FROM=-2,DS=.25,N=Math.round((FAR+3-FROM)/DS)+1;
/** What the photograph shows at a station behind one kerb, every DS metres out from it: 2 pale and bare (concrete), 1 bare and dull, 0 not a walk. */
function rowAt(im,rec,k) {
  if (rec.rows.has(k)) return rec.rows.get(k);
  const e=rec.edge,s=k*G;
  let row=null;
  if (im && s>.5 && s<e.length-.5) {
    const q=pointAt(e.points,s),kerb=kerbAt(e,s,rec.side),at=d=>{const r=d*rec.side;return [q.x-q.dz*r,q.z+q.dx*r];};
    const road=im.color(...at(Math.max(.5,kerb-1.5))),ref=road?lightness(road):null;
    row=new Uint8Array(N).fill(9);
    // A roof is as pale and bare as a walk: what lies inside a mapped building is not one, nor anything beyond its face.
    let roof=false;
    for (let j=0;j<N;j++) {
      const [x,z]=at(kerb+FROM+j*DS);
      if (roof || j*DS+FROM>0 && rec.roofs.some(f=>x>f.box[0] && x<f.box[2] && z>f.box[1] && z<f.box[3] && insidePolygon(x,z,{outer:f.outer,holes:[]}))) {roof=true;row[j]=0;continue;}
      const v=im.ndvi(x,z),c=v==null?null:im.color(x,z);
      if (!c) continue;
      const mean=(c[0]+c[1]+c[2])/3,chroma=(Math.max(c[0],c[1],c[2])-Math.min(c[0],c[1],c[2]))/(mean+1);
      // Desert dirt is as bare as a walk but tan; a walk's concrete is grey and paler than the street's asphalt.
      row[j]=v<.1 && chroma<.16?(ref==null || lightness(c)>ref+10?2:1):0;
    }
  }
  rec.rows.set(k,row);
  return row;
}
const sideRecord=(sides,edge,side)=>{
  let m=sides.get(edge);
  if (!m) sides.set(edge,m=new Map());
  let r=m.get(side);
  if (!r) m.set(side,r={edge,side,obs:new Map(),rows:new Map(),plans:new Map(),roofs:sides.roofs.filter(f=>overlaps(f.box,edge.box,edge.half+FAR+5))});
  return r;
};
// Raised cosine with a horizontal tangent at both ends. The radius bound sets the minimum length.
function shiftAt(s,d,kind) {
  const L=Math.max(SHIFT_MIN,Math.PI*Math.sqrt(Math.abs(d)*SHIFT_R[kind]/2));
  const t=s/L+.5;
  return t<=0?0:t>=1?1:(1-Math.cos(Math.PI*t))/2;
}
/** The offset piece chosen along one side of a street for a walk of half-width h, mapped about ref from the kerb: (s) -> metres from the kerb to its middle. */
function planOf(rec,im,h,kind,ref) {
  ref=Math.round(ref/Q)*Q;
  const key=`${h}|${kind}|${ref}`;
  if (rec.plans.has(key)) return rec.plans.get(key);
  const count=Math.max(1,Math.round(rec.edge.length/STRETCH)),span=rec.edge.length/count;
  const pale=kind==='walk'?2:1,w=Math.max(1,Math.round((h-.2)/DS)),g=Math.round((h+.8)/DS);
  const lo=Math.max(h,ref-BAND),centres=[h];
  for (let c=Math.ceil(lo/DS)*DS;c<=ref+BAND;c+=DS) if (c>h+DS/2) centres.push(c);
  const level=new Map();
  // How plainly a walk centred at each candidate stands out at station k.
  const scoreAt=k=>{
    const row=rowAt(im,rec,k);
    let out=null;
    if (row) {
      out=centres.map(c=>{
        const j=Math.round((c-FROM)/DS);
        if (j-g<0 || j+g>=N) return null;
        let a=0,m=0;
        for (let t=-w;t<=w;t++) if (row[j+t]!==9) {a+=row[j+t]>=pale?1:0;m++;}
        const s1=row[j-g],s2=row[j+g];
        if (m<w || s1===9 || s2===9) return null;
        // Against what lies either side; one pale side (a kerb's gutter beside an attached walk) counts for a quarter.
        const v1=s1>=pale?1:0,v2=s2>=pale?1:0;
        return a/m-(.75*Math.min(v1,v2)+.25*Math.max(v1,v2));
      });
    }
    return out;
  };
  // Each stretch votes once. Require 30 m of independent observations, and a clear advantage over
  // the mapped alignment. An attached dense frontage is already paved from the kerb to the wall.
  const dense=rec.edge.curbed && !rec.edge.rural && (rec.edge.density ?? 0)>=9;
  const levelAt=i=>{
    if (level.has(i)) return level.get(i);
    const sum=new Float32Array(centres.length),cnt=new Uint16Array(centres.length),obs=[];
    for (let k=Math.ceil(i*span/G);k*G<(i+1)*span;k++) {
      for (const o of rec.obs.get(k) ?? []) if (Math.abs(o-ref)<=BAND) obs.push(o);
      if (!dense && im) scoreAt(k)?.forEach((v,j)=>{if (v!=null) {sum[j]+=v;cnt[j]++;}});
    }
    const mapped=obs.length>=8?median(obs):ref;
    let best=Math.abs(mapped-ref)<1?ref:mapped,top=.55;
    for (const [j,c] of centres.entries()) {
      if (cnt[j]<15 || Math.abs(c-ref)>BAND) continue;
      const score=sum[j]/cnt[j]-.08*Math.abs(c-ref);
      if (score>top) {top=score;best=c;}
    }
    const v=best-h<THIN?h:h+Math.round((best-h)/Q)*Q;
    level.set(i,v);
    return v;
  };
  const at=s=>{
    const i=Math.max(0,Math.min(count,Math.round(s/span)));
    if (!i || i===count) return levelAt(i?count-1:0);
    const a=levelAt(i-1),d=levelAt(i)-a;
    return a+d*shiftAt(s-i*span,d,kind);
  };
  rec.plans.set(key,at);
  return at;
}
// Prefer one tangent through a shallow jog over a pair of reverse bends. Each candidate must fit
// inside the survey corridor and leave room for the full walk behind the kerb at every station.
function fitTangents(points,at,half,stops) {
  const fits=(i,j)=>{
    let detached=half<=1 && stops.length>0,wide=false;
    const a=points[i],b=points[j],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
    if (l<(j-i)*STEP*.9) return false;
    const nx=-dz/l,nz=dx/l;
    for (let k=i+1;k<j;k++) {
      const p=points[k],d=(p[0]-a[0])*nx+(p[1]-a[1])*nz,r=at[k];
      if (Math.abs(d)>2.4) return false;
      if (Math.abs(d)>.45) wide=true;
      if (wide && !detached) return false;
      if (!r) continue;
      const q=r.q,room=((p[1]-nz*d-q.z)*q.dx-(p[0]-nx*d-q.x)*q.dz)*r.side-r.kerb;
      if (room<half+.7) detached=false;
      if (room<half-.08 && d*(nz*q.dx-nx*q.dz)*r.side>0) return false;
    }
    // At a boarding area, the slab itself accommodates the local widening. Keep
    // the through walk on the long tangent if a full planting strip still fits.
    return !wide || detached && j-i>=15 && stops.some(s=>project([a,b],s.x,s.z)?.distance<7);
  };
  const out=[points[0]];
  for (let i=0;i<points.length-1;) {
    let j=Math.min(points.length-1,i+24);
    while (j>i+1 && !fits(i,j)) j--;
    out.push(points[j]);
    i=j;
  }
  return out;
}
// The tiled road can be wider than the survey network used for classification.
// Test the actual parallel kerb. A bulb or a crossing street cannot move a walk.
function kitWidth(outline,q,side,kerb) {
  if (!outline) return kerb;
  const at=d=>[q.x-q.dz*d*side,q.z+q.dx*d*side];
  const h=outline.enter(at(kerb+FAR+2),at(Math.max(0,kerb-2)));
  if (!h || Math.abs(h.tx*q.dx+h.tz*q.dz)<.96) return kerb;
  return Math.hypot(h.x-q.x,h.z-q.z);
}

// Fit the smallest half-metre shift clearing a sustained encroachment. Each
// constraint has a 12 m plateau and cosine transitions outside it. Neighbouring
// constraints share the larger shift, never the sum of their displacements.
function fitKitWidth(outline,item) {
  const {list,at,shift,kind,half}=item;
  const need=list.map((p,i)=>{
    const r=at[i];
    if (!r) return null;
    const {q,side,kerb}=r,width=kitWidth(outline,q,side,kerb);
    if (width<=kerb+.15) return null;
    // The final tangent fit must respect the same clearance as the displacement.
    r.kerb=width;
    const x=p.x+(shift[i]?.[0] ?? 0),z=p.z+(shift[i]?.[1] ?? 0);
    const gap=width+half-((z-q.z)*q.dx-(x-q.x)*q.dz)*side;
    if (gap<.1 || gap>4) return null;
    return {dx:-q.dz*side,dz:q.dx*side,d:Math.ceil(gap*2)/2};
  });
  const support=need.map((r,i)=>r && need.slice(Math.max(0,i-4),i+5).filter(Boolean).length>=5?r:null);
  for (let i=0;i<list.length;i++) {
    let best=0,axis=null;
    for (let j=Math.max(0,i-16);j<=Math.min(list.length-1,i+16);j++) {
      const r=support[j];
      if (!r) continue;
      const d=r.d*shiftAt(18-Math.abs(list[i].s-list[j].s),r.d,kind);
      if (d>best) {best=d;axis=r;}
    }
    if (axis) shift[i]=[(shift[i]?.[0] ?? 0)+axis.dx*best,(shift[i]?.[1] ?? 0)+axis.dz*best];
  }
}

// Homes that stand by themselves, and what stands in their yards.
const ALONE=new Set(['house','mobilehome','tripledecker','garage','shed']);

/**
 * -> {lines:[{path,points,half,kind:'walk'|'path'|'track',beside:boolean}], bands:[{edge,side,width,s0,s1}] (cycleways inside the kerbs)}
 * Each line depends on its own path, the walks mapped beside the same streets and what the photograph shows within a bounded reach,
 * so every tile draws one the same.
 */
export function planWalks(tile,network) {
  if (tile.walkPlan) return tile.walkPlan;
  const edges=network.edges.filter(e=>!e.bridge && !e.freeway && !e.link && (!isMinor(e) || e.service==='alley') && e.cls!=='track' && overlaps(e.box,tile.padded,80));
  const outline=tile.roadKit?.length?new Outline(polygonRegion(tile.roadKit.flatMap(k=>k.pave))):null;
  const lines=[],bands=[],verges=[],pavedVerges=[],sides=new Map(),items=[];
  sides.roofs=(tile.vectors.built ?? []).filter(f=>f.solid!==false && f.outer && overlaps(f.box,tile.padded,80));
  // First every walk's runs beside its streets, and what each says of where the walk lies on that side.
  const paths=(tile.vectors.paths ?? []).filter(p=>!p.bridge && p.points.length>=2 && overlaps(p.box,tile.padded,30));
  const drives=network.edges.filter(e=>e.privateRun && !e.bridge);
  for (const source of paths) {
    const neighbours=tile.imagery && !source.crosswalk && !source.width && /^(footway|cycleway)$/.test(source.cls)?
      paths.filter(w=>w!==source && overlaps(w.box,source.box,5)):[];
    const points=walkRoute(source,neighbours,tile);
    if (!points) continue;
    const path=points===source.points?source:{...source,points};
    const half=path.crosswalk?halfOf(path):branchHalf(path,neighbours,tile.imagery,halfOf(path)),kind=path.cls==='cycleway' && path.oneway?'track':concreteOf(path)?'walk':'path';
    if (path.crosswalk) {items.push({path,half,kind:'walk',crossing:true});continue;}
    if (/wood|boards|metal_grid|composite/.test(path.surface) && !path.sidewalk || path.cls==='steps') {
      // Steps far from any roof are laid of the hill's own stone and earth, not poured.
      const wild=path.cls==='steps' && !path.surface && !sides.roofs.some(f=>overlaps(f.box,path.box,70));
      items.push({path,half,kind:wild?'path':kind,fixed:true});
      continue;
    }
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
    const held=[],inside=[];
    for (const r of runs) {
      if ((r.to-r.from)*STEP<HOLD) continue;
      // Drawn within the kerbs: a cycleway is the street's own bike lane.
      if (median(r.o)+half<.4 && path.cls==='cycleway') {inside.push(r);continue;}
      r.ref=median(r.o);
      held.push(r);
      const rec=sideRecord(sides,r.edge,r.side);
      for (let i=r.from;i<=r.to;i++) {const k=Math.round(at[i].s/G);if (!rec.obs.has(k)) rec.obs.set(k,[]);rec.obs.get(k).push(at[i].o);}
    }
    items.push({path,half,kind,list,at,held,inside});
  }
  // Then each line: on its streets' pieces where it runs beside them, its own drawn line elsewhere, eased between.
  for (const item of items) {
    const {path,half,kind,list,at,held,inside}=item;
    if (item.crossing || item.fixed) continue;
    const offset=new Array(list.length).fill(null);
    for (const r of held) {
      const plan=planOf(sideRecord(sides,r.edge,r.side),tile.imagery,half,kind,r.ref);
      for (let i=r.from;i<=r.to;i++) offset[i]={...r,o:plan(at[i].s)};
    }
    // Where the walk passes from one piece of its street to the next (a node between two edges), the two offsets meet through a shift of
    // the same design, centred on the joint, instead of a step.
    for (let j=1;j<held.length;j++) {
      const a=held[j-1],b=held[j];
      if (b.from!==a.to+1) continue;
      const d=offset[b.from].o-offset[a.to].o;
      if (Math.abs(d)<.02) continue;
      const n=Math.ceil(SHIFT_MAX/2/STEP);
      for (let i=Math.max(a.from,a.to-n);i<=Math.min(b.to,b.from+n);i++) {
        const S=shiftAt((i-a.to-.5)*STEP,d,kind);
        offset[i]={...offset[i],o:offset[i].o+(i<=a.to?d*S:-d*(1-S))};
      }
    }
    for (const r of inside) {
      const s=[at[r.from].s,at[r.to].s];
      bands.push({edge:r.edge,side:r.side,width:Math.min(2.4,Math.max(1.2,half*2-.4)),s0:Math.min(...s),s1:Math.max(...s),o:median(r.o)});
    }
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
    // buildings within a few metres behind it on a dense street. Elsewhere it is turf, before every home that stands by itself too: of the
    // old streets in the photographs whose porches come to within a few steps of the walk not one had a paved verge.
    // A row of shops has paving from its doors to the kerb however wide that is, and in a small town as well. At its corners and gaps, and by
    // other businesses, the photograph says whether it goes on.
    const fronts=(tile.vectors.built ?? []).filter(f=>f.solid!==false && f.outer && overlaps(f.box,path.box,FAR+10) && !ALONE.has(tile.buildingPlan?.byId?.get(f.id)?.kind));
    const shops=fronts.filter(f=>tile.buildingPlan?.byId?.get(f.id)?.kind==='mainstreet'),NEAR=[.6,2,3.5],SHOPS=[.6,2,3.5,5,6.5];
    const frontage=(q,side,d,list=fronts,reach=NEAR)=>list.some(f=>reach.some(k=>{const x=q.x-q.dz*side*(d+k),z=q.z+q.dx*side*(d+k);return x>f.box[0] && x<f.box[2] && z>f.box[1] && z<f.box[3] && insidePolygon(x,z,{outer:f.outer,holes:[]});}));
    const close=()=>{if (inner.length>2) (paved?pavedVerges:verges).push([...inner,...outer.reverse()]);inner=[];outer=[];};
    const beside=besidePath(tile,path.box);
    let strip=[];
    const under=[];
    const lay=()=>{
      if (!strip.length) return;
      const hard=beside.length?pavedStations(tile.imagery,strip):strip.map(t=>t.dense);
      strip.forEach((t,i)=>{
        // The next piece begins where the last one ends.
        if (inner.length && hard[i]!==paved) {const last=strip[i-1];close();inner.push(last.a);outer.push(hard[i]?last.c:last.b);}
        paved=hard[i];
        inner.push(t.a);outer.push(paved?t.c:t.b);
      });
      close();strip=[];
    };
    list.forEach((p,i)=>{
      const b=offset[i];
      if (!b || b.o-half<.3) {lay();return;}
      const q=pointAt(b.edge.points,at[i].s),d0=(at[i].kerb+.1)*b.side,d1=(at[i].kerb+b.o-half-.05)*b.side,lined=b.edge.curbed && !b.edge.rural;
      const back=at[i].kerb+b.o+half,dense=lined && ((b.edge.density ?? 0)>=9 && frontage(q,b.side,back) || frontage(q,b.side,back,shops,SHOPS));
      // Paving is poured in one with the walk: it reaches in under the walk, so that no seam is left where the walk is fitted afterwards.
      const d2=d1+Math.min(half,.6)*b.side,c=[q.x-q.dz*d2,q.z+q.dx*d2];
      under.push({i,c,nx:-q.dz*b.side,nz:q.dx*b.side});
      const t={a:[q.x-q.dz*d0,q.z+q.dx*d0],b:[q.x-q.dz*d1,q.z+q.dx*d1],c,dense,asked:false};
      t.asked=Boolean(lined && !dense && beside.length && byBusiness(t.b[0],t.b[1],beside));
      strip.push(t);
    });
    lay();
    // Where the line leaves its street (a corner, a path turning away) it eases back to where it was drawn. Its ends do not: a walk that
    // meets the next one at a node meets it on the same piece; a path that meets it from elsewhere is brought to it (below).
    const weight=list.map((p,i)=>{
      if (!placed[i]) return 0;
      let gap=Infinity;
      for (let j=Math.max(0,i-EASE);j<=Math.min(list.length-1,i+EASE);j++) if (!placed[j]) gap=Math.min(gap,Math.abs(j-i));
      const t=Math.min(1,(gap-.5)/(EASE*.75));
      return t<=0?0:t*t*(3-2*t);
    });
    item.shift=list.map((p,i)=>weight[i]?[(placed[i][0]-p.x)*weight[i],(placed[i][1]-p.z)*weight[i]]:null);
    if (outline && held.length) {
      const first=item.shift.slice();
      fitKitWidth(outline,item);
      // A walk moved out from a wider kerb takes the paving beside it along.
      for (const {i,c,nx,nz} of under) {
        const d=((item.shift[i]?.[0] ?? 0)-(first[i]?.[0] ?? 0))*nx+((item.shift[i]?.[1] ?? 0)-(first[i]?.[1] ?? 0))*nz;
        if (d>0) {c[0]+=nx*d;c[1]+=nz*d;}
      }
    }
    if (inside.length && path.cls==='cycleway' && inside.reduce((n,r)=>n+r.to-r.from,0)>list.length*.6) item.skip=true;
  }
  // Where a path meets a placed walk at a node of its own (an end, or a walk's vertex), the path's end is brought to the walk's place:
  // a connector piece, so approach walks, trails and crossings land on the walk rather than beside it. Two placed walks that meet at a
  // node both come to the middle of where each placed it.
  const moved=new Map(),keyOf=p=>`${p[0].toFixed(2)},${p[1].toFixed(2)}`;
  for (const item of items) {
    if (!item.shift) continue;
    const {path,list,shift}=item,cum=[0];
    for (let i=1;i<path.points.length;i++) cum.push(cum[i-1]+Math.hypot(path.points[i][0]-path.points[i-1][0],path.points[i][1]-path.points[i-1][1]));
    const total=cum.at(-1) || 1;
    path.points.forEach((p,v)=>{
      const i=Math.round(cum[v]/total*(list.length-1)),d=shift[i];
      if (!d || Math.hypot(...d)<.05) return;
      const k=keyOf(p);
      if (!moved.has(k)) moved.set(k,[]);
      moved.get(k).push({d,id:path.id});
    });
  }
  const stops=stopSites(tile),groundAt=groundsOf(tile.vectors);
  for (const item of items) {
    if (item.skip) continue;
    const {path,half,kind}=item;
    if (item.fixed) {lines.push({path,points:path.points,half,kind,beside:false});continue;}
    const list=item.list ?? samples(path.points,STEP),shift=item.shift ?? list.map(()=>null),length=lengthOf(path.points);
    const reach=Math.min(EASE*STEP,length/2);
    const pull=[0,1].map(end=>{
      const p=end?path.points.at(-1):path.points[0],own=end?shift.at(-1):shift[0],list=moved.get(keyOf(p)) ?? [];
      if (!list.some(m=>m.id!==path.id)) return null;
      const n=list.length,d=[list.reduce((v,m)=>v+m.d[0],0)/n-(own?.[0] ?? 0),list.reduce((v,m)=>v+m.d[1],0)/n-(own?.[1] ?? 0)];
      return Math.hypot(...d)>.02?d:null;
    });
    const mixed=list.map((p,i)=>{
      let x=p.x+(shift[i]?.[0] ?? 0),z=p.z+(shift[i]?.[1] ?? 0);
      const s=length*i/Math.max(1,list.length-1);
      for (const [end,d] of pull.entries()) {
        if (!d) continue;
        const t=1-Math.min(1,(end?length-s:s)/reach),w=t*t*(3-2*t);
        x+=d[0]*w;z+=d[1]*w;
      }
      return [x,z];
    });
    if (item.crossing) {
      // A mapped crossing way: what lies off the pavement is walk (its landings), brought to the walks it meets.
      lines.push({path,points:tidy(mixed,.12),half:Math.max(half,.9),kind:'walk',beside:false,crossing:true});
      continue;
    }
    const beside=shift.some(Boolean),aligned=beside?fitTangents(mixed,item.at,half,stops):mixed;
    const smooth=beside?roundCorners(tidy(aligned,.12),kind==='walk'?10:18,1.2):roundCorners(tidy(mixed,.25),kind==='walk'?3.5:9,1.2);
    // A winding access can pass a trail before it reaches its service
    // street. Carry the through trail across this private mouth even if
    // the service street itself was too short to determine a walk offset.
    const access=!beside && (path.sidewalk || path.cls==='cycleway') && drives.some(e=>{
      if (!overlaps(e.box,path.box,2)) return false;
      const hit=wayAcross({edge:e,out:true},[smooth],e.length);
      if (!hit || Math.min(hit.s,e.length-hit.s)>18) return false;
      const q=pointAt(e.points,hit.s);
      return Math.abs(q.dx*hit.w[1]-q.dz*hit.w[0])>.7;
    });
    if (!beside && !access && kind==='walk' && !path.width && path.cls!=='pedestrian') for (const part of layWidths(smooth,groundAt,tile.imagery,half)) lines.push({path,...part,kind,beside:false,whole:smooth});
    else lines.push({path,points:smooth,half,kind,beside:beside || access});
  }
  return tile.walkPlan={lines,bands,verges,pavedVerges,pads:busPads(stops,items,lines,outline)};
}

// A bus stop's pads (PROWAG R309.2.1, AASHTO 4.19): the boarding area, kerb to the back of the walk, at least 2.44 m deep and one bus
// door-pair long (9.1 m); and where a shelter stands, a shelter pad behind the walk, of a standard size that holds it, joined to the walk.
// Sizes come from these sets only; the stop's mapped point, or its shelter's footprint, says where along the kerb.
const BOARD=[9.1,12.2],BOARD_DEEP=2.44,SHELTER_DEEP=[2.4,3,3.6,4.6],SHELTER_LONG=[6.1,9.1];
function stopSites(tile) {
  return [...(tile.vectors.busStops ?? []).map(f=>({x:f.point[0],z:f.point[1],kind:f.kind,shelter:f.kind==='bus_shelter' || /yes/.test(f.tags?.shelter ?? '')})),
    ...(tile.vectors.nearBuildings ?? []).filter(b=>b.kind==='shelter' && b.outer).map(b=>{
      const n=b.outer.length;
      return {x:b.outer.reduce((v,q)=>v+q[0],0)/n,z:b.outer.reduce((v,q)=>v+q[1],0)/n,kind:'shelter',shelter:true,outer:b.outer,coverId:b.id};
    })].filter(s=>overlaps([s.x,s.z,s.x,s.z],tile.padded,20));
}
function busPads(stops,items,lines,outline) {
  const byPath=new Map(lines.map(l=>[l.path,l.points]));
  const pads=[];
  // Combine a shelter and stop point within one boarding length on the same side.
  for (const stop of stops.sort((a,b)=>(b.outer?1:0)-(a.outer?1:0) || Number(b.shelter)-Number(a.shelter) || a.x-b.x || a.z-b.z)) {
    let best=null;
    for (const item of items) for (const r of item.held ?? []) {
      if (item.kind!=='walk') continue;
      const e=r.edge,q=project(e.points,stop.x,stop.z);
      if (!q || q.side!==r.side || q.s<2 || q.s>e.length-2) continue;
      const s0=Math.min(item.at[r.from].s,item.at[r.to].s)-6,s1=Math.max(item.at[r.from].s,item.at[r.to].s)+6,kerb=kerbAt(e,q.s,r.side),out=q.distance-kerb;
      if (q.s<s0 || q.s>s1 || out<-1 || out>14) continue;
      if (!best || out<best.out) best={e,side:r.side,s:q.s,out,points:byPath.get(item.path),half:item.half};
    }
    if (!best) continue;
    const {e,side,s,points,half}=best;
    const prior=pads.find(p=>p.edge===e.id && p.side===side && Math.abs(p.s-s)<BOARD[0]);
    if (prior) {prior.stops.push(stop);continue;}
    // Use the finished walk. A tangent across a kerb taper can be further back than
    // the nominal verge, and the boarding slab still has to reach it.
    const axis=pointAt(e.points,s),walk=project(points,axis.x,axis.z);
    if (!walk || Math.abs(walk.dx*axis.dx+walk.dz*axis.dz)<.8) continue;
    const curb=st=>kitWidth(outline,pointAt(e.points,st),side,kerbAt(e,st,side));
    const back=Math.max(half*2,walk.distance-curb(s)+half),depth=Math.max(BOARD_DEEP,back);
    // Along the kerb, following it: from the kerb out to d metres, between stations a and b.
    const band=(a,b,d0,d1)=>{
      const inner=[],outer=[];
      for (let n=Math.max(2,Math.ceil((b-a)/1.5)),k=0;k<=n;k++) {
        const st=Math.max(0,Math.min(e.length,a+(b-a)*k/n)),p=pointAt(e.points,st),kb=curb(st);
        inner.push([p.x-p.dz*(kb+d0)*side,p.z+p.dx*(kb+d0)*side]);outer.push([p.x-p.dz*(kb+d1)*side,p.z+p.dx*(kb+d1)*side]);
      }
      return [...inner,...outer.reverse()];
    };
    const pad={edge:e.id,side,s,stops:[stop],rings:[]};
    let long=BOARD[0];
    if (stop.shelter) {
      // The shelter's reach behind the walk and along the kerb (its footprint, else a standard 1.5 x 4.6 m shelter at the point).
      const pts=stop.outer ?? [[stop.x,stop.z]],proj=pts.map(p=>project(e.points,p[0],p[1])).filter(Boolean);
      const far=Math.max(...proj.map(q=>q.distance-curb(q.s)))+(stop.outer?.35:1.5),along=stop.outer?Math.max(...proj.map(q=>q.s))-Math.min(...proj.map(q=>q.s))+1.2:4.6+1.2;
      // Decline structures that cannot fit the catalogue, such as a park pavilion.
      const deep=SHELTER_DEEP.find(d=>back+d>=far),len=SHELTER_LONG.find(l=>l>=along);
      if (stop.outer && (!deep || !len)) continue;
      if (deep) {
        const mid=proj.reduce((v,q)=>v+q.s,0)/proj.length;
        pad.rings.push(band(mid-len/2,mid+len/2,back-.2,back+deep));
        pad.shelter={s:mid,o:back+deep/2};
        pad.coverId=stop.coverId;
        if (len===SHELTER_LONG[1]) long=BOARD[1];
      }
    }
    if (s<long/2 || s>e.length-long/2) continue;
    pad.rings.push(band(s-long/2,s+long/2,-.05,depth));
    // The stop sign at the head of the boarding area (where the bus's front door stops: upstream for traffic on this side), .6 m in.
    const hs=Math.max(0,Math.min(e.length,s-side*(long/2-.6))),head=pointAt(e.points,hs),hd=(curb(hs)+.6)*side;
    pad.sign={x:head.x-head.dz*hd,z:head.z+head.dx*hd};
    if (pad.shelter) {
      const p=pointAt(e.points,pad.shelter.s),d=(curb(pad.shelter.s)+pad.shelter.o)*side;
      // Facing the street: its open side to the kerb.
      Object.assign(pad.shelter,{x:p.x-p.dz*d,z:p.z+p.dx*d,yaw:Math.atan2(p.dz*side,-p.dx*side)});
    }
    pads.push(pad);
  }
  return pads;
}
export {lengthOf};
