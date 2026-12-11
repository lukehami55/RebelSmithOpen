// Rows the map's lot outlines do not hold: paving no map outlines (laid along its mapped aisles and drives), and the stalls
// under parking canopies. Everything here is read whole from the map and from the photograph over whole bands, so every tile
// that lays a row plans it alike.
import {hashString} from '../../../core/rng.js';
import {orientedBox} from '../../buildings/poly.js';
import {bestPitch,lineEvidence,occupied,parkedAt,project,wrap,turn,DEG} from './read-lot.js';
import {slotOf} from './lay-grid.js';
import {AISLE,DEPTH,PITCH,aisleFor,depthFor,fromAisles,readRun,runGrid,straightRuns} from './grid.js';

export const PIECE=32;
// The world's tiles (world/tiles): a piece across one of their edges is read by two tiles.
const TILE=256;

const A=AISLE/2;
const boxOf=pts=>pts.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
const near=(b,box,m)=>b[0]<box[2]+m && b[2]>box[0]-m && b[1]<box[3]+m && b[3]>box[1]-m;
const segGap=(p,q)=>{
  const d=(x,z,a)=>{const dx=a.bx-a.ax,dz=a.bz-a.az,l=dx*dx+dz*dz || 1,t=Math.max(0,Math.min(1,((x-a.ax)*dx+(z-a.az)*dz)/l));return Math.hypot(a.ax+dx*t-x,a.az+dz*t-z);};
  return Math.min(d(p.ax,p.az,q),d(p.bx,p.bz,q),d(q.ax,q.az,p),d(q.bx,q.bz,p));
};
/** Bands of halves as polygons, for reading the photograph over them. */
function bandPolys(theta,u0,u1,halves) {
  const c=Math.cos(theta),s=Math.sin(theta),at=(u,v)=>[u*c-v*s,u*s+v*c];
  return halves.map(h=>{const outer=[at(u0,h.v0),at(u1,h.v0),at(u1,h.v1),at(u0,h.v1)];return {outer,holes:[],box:boxOf(outer)};});
}

/**
 * Does the photograph show striped stalls along half h of a grid between u0 and u1? The lines test of seenPieces over one run,
 * read over the same world-fixed window by every tile.
 */
export function stripedRun(grid,h,u0,u1,imagery) {
  if (!imagery || u1-u0<8) return false;
  const ev=lineEvidence(bandPolys(grid.theta,u0,u1,[h]),imagery);
  if (!ev) return false;
  const {c,s,alpha,pitch}=grid,sin=Math.sin(alpha);
  const here=project(ev.pixels.filter(p=>{const v=-p.x*s+p.z*c;return v>=h.v0-.3 && v<=h.v1+.3;}),grid.theta,alpha).filter(q=>q.lean!==2 && q.u>=u0 && q.u<u1);
  const found=here.length>=(u1-u0)*.9?bestPitch(here,2.3/sin,3.35/sin):null;
  return Boolean(found && found.strength>=2.2 && Math.abs(found.pitch-pitch)<.2);
}

/**
 * Mapped parking aisles on paving no lot outline holds: aisles that run side by side are one lot, with one axis (their length-weighted
 * way) and rows each side of every aisle, halves meeting nose to nose between two. The map calls them parking aisles: their rows
 * stand wherever the paving and the slots allow; the photograph gives slant, pitch and phase where it reads them.
 * inLot(x,z): inside a mapped lot. -> [{key, grid, u0, u1}]
 */
export function aisleGroups(roads,padded,inLot,imagery,vehicles=null,own=null) {
  const runs=[];
  for (const r of roads) {
    if (r.cls!=='service' || r.service!=='parking_aisle' || r.bridge || r.tunnel) continue;
    for (const q of straightRuns(r.points,10)) {
      if (inLot((q.ax+q.bx)/2,(q.az+q.bz)/2)) continue;
      runs.push({...q,a:wrap(Math.atan2(q.bz-q.az,q.bx-q.ax)),id:`${r.id ?? r.points[0].join(',')}`,box:boxOf([[q.ax,q.az],[q.bx,q.bz]])});
    }
  }
  // Groups: from every run that reaches the window, the runs side by side with it, and theirs in turn.
  const seen=new Set(),out=[];
  runs.sort((p,q)=>p.ax-q.ax || p.az-q.az);
  for (const seed of runs) {
    if (seen.has(seed) || !near(seed.box,padded,10)) continue;
    const group=[seed];seen.add(seed);
    for (let i=0;i<group.length;i++) for (const q of runs) if (!seen.has(q) && turn(q.a,group[i].a)<6*DEG && near(q.box,group[i].box,24) && segGap(q,group[i])<24) {seen.add(q);group.push(q);}
    let sx=0,sz=0,l=0;
    for (const q of group) {sx+=Math.cos(2*q.a)*q.l;sz+=Math.sin(2*q.a)*q.l;l+=q.l;}
    if (l<24) continue;
    const theta=wrap(Math.atan2(sz,sx)/2),c=Math.cos(theta),s=Math.sin(theta);
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
    for (const q of group) for (const [x,z] of [[q.ax,q.az],[q.bx,q.bz]]) {const u=x*c+z*s,v=-x*s+z*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
    // Every row of the group, its outermost ones too: the paving says where they stop.
    const span={polys:[{outer:[[u0*c-(v0-30)*s,u0*s+(v0-30)*c],[u1*c-(v0-30)*s,u1*s+(v0-30)*c],[u1*c-(v1+30)*s,u1*s+(v1+30)*c],[u0*c-(v1+30)*s,u0*s+(v1+30)*c]],holes:[]}]};
    let halves=fromAisles(group,theta,span,DEPTH);
    if (!halves?.length) continue;
    const key=`g:${group.map(q=>q.id).sort()[0]}:${Math.round(u0)}`;
    // The photograph over all the group's rows: one slant, pitch and phase for them all; a slant sets the module's depth and aisle.
    let ev=imagery?lineEvidence(bandPolys(theta,u0-3,u1+3,halves),imagery):null,read=readRun(ev,theta,u0-3,u1+3,halves);
    if (read.halves.length && read.alpha<85*DEG) {
      const slanted=fromAisles(group,theta,span,depthFor(read.alpha),aisleFor(read.alpha));
      if (slanted?.length) {halves=slanted;ev=lineEvidence(bandPolys(theta,u0-3,u1+3,halves),imagery);read=readRun(ev,theta,u0-3,u1+3,halves,{alphas:[read.alpha]});}
    }
    const lines=read.halves.some(h=>h.by==='lines');
    const grid=runGrid(key,theta,lines?read:{alpha:Math.PI/2,pitch:PITCH,phase:0},halves.map(h=>({...h,lean:lines?read.halves.find(q=>q.module===h.module && q.v0===h.v0)?.lean ?? 0:0})),hashString(key)%100<20?'hairpin':'single','aisles-unmapped');
    if (grid.alpha<Math.PI/2-1e-3 && grid.halves.some(h=>!h.lean)) {const lean=grid.halves.find(h=>h.lean)?.lean ?? 1;for (const h of grid.halves) if (!h.lean) h.lean=lean;}
    // A row beyond the outermost aisle stands only where the photograph shows it: past it is often a shop front or a lane.
    const pieces=new Map();
    grid.halves.forEach((h,i)=>pieces.set(i,seenPieces(ev,grid,h,u0-A,u1+A,vehicles,!h.outer,own,imagery)));
    // A row ends with the aisles it faces: past their ends is a cross lane, a shop front or the lot's edge.
    const ranges=new Map();
    grid.halves.forEach((h,i)=>{
      const front=h.head>0?h.v0:h.v1,reach=aisleFor(grid.alpha)/2+1.5;
      let a=Infinity,b=-Infinity;
      for (const q of group) {const qv=(-q.ax*s+q.az*c-q.bx*s+q.bz*c)/2;if (Math.abs(qv-front)<=reach) for (const [x,z] of [[q.ax,q.az],[q.bx,q.bz]]) {const u=x*c+z*s;a=Math.min(a,u);b=Math.max(b,u);}}
      if (a<b) ranges.set(i,[a-A,b+A]);
    });
    out.push({key,grid,u0:u0-A,u1:u1+A,length:l,pieces,ranges});
  }
  return out.sort((a,b)=>b.length-a.length || (a.key<b.key?-1:1));
}

/**
 * Pieces (world-fixed, PIECE metres along the row) of a half-row that show a row: painted lines at the row's pitch in the photograph,
 * or cars standing in its stalls in the LiDAR survey (car-height returns a sixth or more of all over its stalls' middles). A piece
 * whose stalls hold trailer-height returns (three in ten) is trailer parking: no car row. inner: a row that stands unless trailers say otherwise.
 * A piece across a tile's edge cannot ask the survey (each tile reads it to its own depth): there the photograph's cars stand in for
 * it (read-lot.js occupied: the world-aligned photo blocks every tile shares), so a curved row whose chord blurs its lines still
 * stands where it is full of cars. -> Set of pieces.
 */
export function seenPieces(ev,grid,h,u0,u1,vehicles=null,inner=false,own=null,imagery=null) {
  const out=new Set(),byCars=new Set(),{c,s,alpha,pitch,phase}=grid,sin=Math.sin(alpha),hi=grid.halves.indexOf(h);
  const mine=ev?project(ev.pixels.filter(p=>{const v=-p.x*s+p.z*c;return v>=h.v0-.3 && v<=h.v1+.3;}),grid.theta,alpha):[];
  for (let i=Math.floor(u0/PIECE);i*PIECE<u1;i++) {
    const a=Math.max(u0,i*PIECE),b=Math.min(u1,(i+1)*PIECE);
    if (b-a<8) continue;
    // Parked vehicles in the survey, stall by stall: cars say a row stands here, trailers that it is trailer parking.
    // Pooled over the piece: one share of returns at a car's height, one at a trailer's (steadier than counting stalls).
    // Only for a piece wholly on this tile's own ground: tiles read the survey to different depths, so what it says may decide only
    // stalls a single tile draws. A piece across a tile's edge is decided by its lines alone, alike in both.
    let car=0,tall=0,all=0,read=0,ours=Boolean(vehicles && own);
    if (ours) for (let k=Math.ceil((a-phase)/pitch-.5);phase+(k+.5)*pitch<b;k++) {
      const p=slotOf(grid,h,k);
      if (!(p.x>own[0]+.5 && p.x<own[2]-.5 && p.z>own[1]+.5 && p.z<own[3]-.5)) {ours=false;break;}
      const q=parkedAt(vehicles,p.x,p.z,p.fx,p.fz,p.ux,p.uz);
      if (q) {read++;car+=q.c;tall+=q.t;all+=q.all;}
    }
    if (ours && read>=3 && tall>=all*.3) continue;
    if (inner) {out.add(i);continue;}
    const here=mine.filter(q=>q.lean!==2 && q.u>=a && q.u<b),found=here.length>=(b-a)*.9?bestPitch(here,2.3/sin,3.35/sin):null;
    if (found && found.strength>=2.2 && Math.abs(found.pitch-pitch)<.2) out.add(i);
    else if (ours && read>=3 && car>=all*.15) {out.add(i);byCars.add(i);}
    else if (imagery) {
      // Across a tile's edge (world-fixed: the slots lie on two tiles): three cars or more in the photograph, in three slots in ten.
      let cell=null,across=false,seen=0,cars=0;
      for (let k=Math.ceil((a-phase)/pitch-.5);phase+(k+.5)*pitch<b;k++) {
        const p=slotOf(grid,h,k),at=`${Math.floor(p.x/TILE)},${Math.floor(p.z/TILE)}`;
        if (cell!==null && at!==cell) across=true;
        cell=at;
        const o=occupied({...p,depth:grid.depth},true,imagery);
        if (o!==null) {seen++;cars+=o;}
      }
      if (across && cars>=3 && cars>=seen*.3) out.add(i);
    }
  }
  return Object.assign(out,{byCars});
}

/**
 * Plain service drives through paving no lot outline holds: a row each side where the photograph shows its painted lines, piece by
 * piece along the run, at the distance from the drive and with the slant, pitch and phase it shows.
 * -> [{key, grid, u0, u1, pieces: Map(half -> Set of pieces)}]
 */
export function driveRows(roads,padded,inLot,imagery,vehicles=null,own=null) {
  const out=[];
  if (!imagery) return out;
  for (const r of roads) {
    if (r.bridge || r.tunnel || r.cls!=='service' || /^(driveway|drive-through|parking_aisle)$/.test(r.service ?? '')) continue;
    if (!near(r.box,padded,40)) continue;
    const half=r.width?Math.max(2.8,Math.min(4.5,r.width/2)):A;
    // Curved drives in chords: rows fan along a curve as real ones do.
    straightRuns(r.points,8,.5).forEach((q,index)=>{
      if (!near(boxOf([[q.ax,q.az],[q.bx,q.bz]]),padded,8)) return;
      const theta=wrap(Math.atan2(q.bz-q.az,q.bx-q.ax)),c=Math.cos(theta),s=Math.sin(theta),v=(-q.ax*s+q.az*c-q.bx*s+q.bz*c)/2;
      const ua=q.ax*c+q.az*s,ub=q.bx*c+q.bz*s,u0=Math.min(ua,ub),u1=Math.max(ua,ub);
      const ev=lineEvidence(bandPolys(theta,u0,u1,[{v0:v-half-DEPTH-4,v1:v+half+DEPTH+4}]),imagery);
      // Each side: how far out its row stands, from what the photograph shows best there.
      const sides=[];
      for (const k of [-1,1]) {
        let best=null;
        for (const d of [-1,0,1,2,3,4]) {
          const h=k<0?{v0:v-half-d-DEPTH,v1:v-half-d,head:-1,lean:0,module:sides.length}:{v0:v+half+d,v1:v+half+d+DEPTH,head:1,lean:0,module:sides.length};
          const [x,z]=[(u0+u1)/2*c-(h.v0+h.v1)/2*s,(u0+u1)/2*s+(h.v0+h.v1)/2*c];
          if (inLot(x,z)) continue;
          const read=readRun(ev,theta,u0,u1,[h]);
          // Where a row stands is read from its lines alone; without lines it stands at the usual distance, its pieces read from the
          // cars the survey saw (seenPieces): a count of cars must never move a plan, the survey's density differs from tile to tile.
          let score=read.halves.length?1e6+read.power:0;
          if (!score && vehicles && d===0) {score=1;read.halves=[{...h}];}
          if (score>(best?.score ?? 0)) best={h,score,read};
        }
        if (best) sides.push(best);
      }
      if (!sides.length) return;
      const lead=sides.reduce((a,b)=>b.score>a.score?b:a).read,key=`d:${r.id ?? r.points[0].join(',')}:${index}`;
      // A run admitted by parked cars alone has no observed paint. Use
      // the same plain dividers as the fitted banks along the drive.
      const grid=runGrid(key,theta,lead,sides.map(q=>({...q.h,lean:q.read.halves[0]?.lean || lead.halves[0]?.lean || 0})),lead.source?undefined:'single','drive');
      const pieces=new Map(grid.halves.map((h,i)=>[i,seenPieces(ev,grid,h,u0,u1,vehicles,false,own,imagery)]));
      if ([...pieces.values()].every(p=>!p.size)) return;
      out.push({key,grid,u0,u1,length:q.l,pieces});
    });
  }
  return out.sort((a,b)=>b.length-a.length || (a.key<b.key?-1:1));
}

/**
 * Parking canopies (carports, solar roofs over a lot): a double row beneath one wide enough for two, a single row beneath a
 * narrow one, along its long axis. Its panels hide the paint; the roof itself says the stalls are there.
 * covers: tile.buildingPlan.covers. -> [{key, grid, outer}]
 */
export function canopyRows(covers) {
  const out=[];
  for (const c of covers ?? []) {
    if (c.kind==='fuel' || !c.outer || c.outer.length<3) continue;
    const o=orientedBox(c.outer),long=Math.max(o.w,o.d),short=Math.min(o.w,o.d);
    if (long<8 || short<4.4 || short>15 || long<short*1.6) continue;
    const theta=wrap(o.w>=o.d?o.angle:o.angle+Math.PI/2),cs=Math.cos(theta),sn=Math.sin(theta),vc=-o.cx*sn+o.cz*cs,uc=o.cx*cs+o.cz*sn;
    const dv=Math.min(6,short>=9?short/2:short),halves=short>=9?[{v0:vc-dv,v1:vc,head:1,lean:0,module:0},{v0:vc,v1:vc+dv,head:-1,lean:0,module:0}]:
      [{v0:vc-dv/2,v1:vc+dv/2,head:1,lean:0,module:0},{v0:vc-dv/2,v1:vc+dv/2,head:-1,lean:0,module:1}];
    // Stalls fill the roof's length evenly.
    const n=Math.floor(long/PITCH),u0=uc-long/2,phase=((u0+(long-n*PITCH)/2)%PITCH+PITCH)%PITCH,key=`c:${c.id}`;
    out.push({key,outer:c.outer,single:short<9,u0,u1:u0+long,grid:{key,theta,c:cs,s:sn,alpha:Math.PI/2,pitch:PITCH,phase,depth:dv,dv,halves,source:'canopy',strength:0,style:'single'}});
  }
  return out;
}
