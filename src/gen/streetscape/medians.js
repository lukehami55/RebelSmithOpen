// What lies between the two carriageways of a divided street: one body from nose to nose, bounded by the kerbs of the
// carriageways themselves, so its outline is as smooth as theirs. Its finish is chosen once per median from the
// photograph of all of it; where it is too narrow to mow it is concrete. Map lines and pictures inside it are evidence
// for that choice, never surfaces of their own.
import {overlaps} from '../../data/geography.js';
import {project,samples} from '../../core/line.js';
import {FINE_SPAN,decide,evidenceOf,hueOf} from '../../world/feature-evidence.js';
import * as clip from '../ground/clip.js';
import {colourClass,lightness} from '../recreation/palette.js';
import {kerbAt} from './sides.js';
import {bedNose,railPocket,splitRefuge} from './separators.js';
import {accessPocket} from './access-pockets.js';
import {medianShoulders} from './median-shoulders.js';
import {railFlare} from './rail-flare.js';

const STEP=2,MOW=.8,REACH=36,WHOLE=600,JOIN=4.5,OPEN={open:true};

// The two carriageways can both stop sampling just short of a survey
// split. Connect only matching concrete faces looking across that gap.
export function medianJoint(a,b) {
  const p=a.tip,q=b.tip,dx=q.mx-p.mx,dz=q.mz-p.mz,d=Math.hypot(dx,dz);
  if (d<.1 || d>JOIN || !a.name || a.name!==b.name || Math.abs(p.gap-q.gap)>1.25) return;
  const dot=p.nx*q.nx+p.nz*q.nz;
  if (Math.abs(dot)<.97 || Math.abs(dx*p.nx+dz*p.nz)>.65 || Math.abs(dx*q.nx+dz*q.nz)>.65) return;
  const faces=(e,s)=>{
    const x=e.tip.mx-e.back.mx,z=e.tip.mz-e.back.mz;
    return s*(x*dx+z*dz)>.92*d*Math.hypot(x,z);
  };
  if (!faces(a,1) || !faces(b,-1)) return;
  const left=[q.x,q.z],right=[q.ox,q.oz];
  return {outer:[[p.x,p.z],...(dot>0?[left,right]:[right,left]),[p.ox,p.oz]]};
}
// A left-turn bay ahead of a median opening where a survey says the carriageway turns left from a lane of its own: storage and taper,
// about 60 m (US practice for arterials); its width eases in over the taper.
export const BAY=60,BAY_LANE=3.4,TAPER=15,NOSE=1.2;

/**
 * The left-turn bays of one median run: at each end that is an opening, the carriageway that travels toward it turns left from a lane
 * cut into the median (US practice: a lane's width, BAY long with a TAPER, leaving a NOSE of median). Rings of pavement, or [].
 * A sample: {s, x,z (the run's own side, under its kerb), ox,oz (the twin's side), nx,nz (toward the twin), gap}.
 */
export function bayStrips(run,open,dir,told=null) {
  const out=[],a=run[0].s,b=run.at(-1).s,lo=Math.min(a,b),hi=Math.max(a,b),up=b>=a?1:-1;
  for (const [k,end] of [[0,a],[1,b]]) {
    if (!open[k]) continue;
    // The carriageway that drives toward this end: the run's own if its traffic runs toward it, else its twin.
    const toward=(k===1?up:-up)*dir>0,inner=[],outer=[];
    // Only where a survey says that carriageway turns left from a lane of its own (told(toward) false: no bay is assumed).
    if (told && !told(toward,k)) continue;
    for (const q of run) {
      const d=Math.abs(q.s-end);
      if (d>BAY || q.s<lo || q.s>hi) continue;
      const w=Math.min(BAY_LANE+.4,Math.max(0,q.gap-NOSE+.4))*Math.min(1,(BAY-d)/TAPER);
      if (q.gap<BAY_LANE+NOSE) {if (inner.length) break;continue;}
      const [x,z,sx]=toward?[q.x,q.z,1]:[q.ox,q.oz,-1];
      inner.push([x,z]);outer.push([x+sx*q.nx*w,z+sx*q.nz*w]);
    }
    if (inner.length>=3) out.push([...inner,...outer.reverse()]);
  }
  return out;
}
const twinOf=(p,others)=>{
  let best=null;
  for (const o of others) {
    if (p.x<o.box[0]-REACH || p.x>o.box[2]+REACH || p.z<o.box[1]-REACH || p.z>o.box[3]+REACH) continue;
    const q=project(o.points,p.x,p.z),left=(q.x-p.x)*p.dz-(q.z-p.z)*p.dx,ahead=(q.x-p.x)*p.dx+(q.z-p.z)*p.dz;
    if (left<=2 || left>REACH || Math.abs(ahead)>Math.max(1.5,left*.2) || q.dx*p.dx+q.dz*p.dz>-.86 || q.s<.5 || q.s>o.length-.5) continue;
    if (!best || q.distance<best.reach) best={edge:o,q,reach:q.distance};
  }
  return best;
};
/** Does a carriageway turn left from a lane of its own: the survey's turn lanes (a lane that only turns left), or the inventory's exclusive
 *  left-turn lanes (HPMS TURN_LANES_L 1 multiple, 2 single). Silent: no. */
export function leftBay(e) {
  if (!e) return false;
  // Routing can infer a left arrow in an existing through lane. That
  // does not report a separate pocket in the median (often a tram stop).
  const t=(!e.turns?.inferred?e.turns?.forward:null) ?? e.facts?.turns?.forward;
  if (t?.some(l=>l.length && l.every(v=>/left|reverse/.test(v)))) return true;
  const h=e.facts?.hpms?.turnL;
  return h===1 || h===2;
}
const divided=e=>e.oneway && !e.link && !e.roundabout && !e.roundApproach && !e.freeway && !e.bridge && e.rank>=4 && e.cls!=='service';

// A service connector shows the turn path through a divided road. Its
// own width is a poor estimate of the opening. Require two opposing
// carriageways, a turn bay and a visible return of the median at both ends.
export function accessOpening(e,image) {
  if (e.cls!=='service' || e.bridge || e.tunnel || e.length<11 || e.length>32 || !image?.color) return null;
  const main=n=>n?.edges?.find(q=>!q.out && divided(q.edge))?.edge;
  const a=main(e.a),b=main(e.b);
  if (!a?.name || a.name!==b?.name || !leftBay(a) && !leftBay(b)) return null;
  const axis=r=>{
    const p=r.points.at(-1),q=r.points[0],x=p[0]-q[0],z=p[1]-q[1],d=Math.hypot(x,z)||1;
    return [x/d,z/d];
  };
  const [dx,dz]=axis(a),[tx,tz]=axis(b);
  if (tx*dx+tz*dz>-.96) return null;
  const x=(e.a.x+e.b.x)/2,z=(e.a.z+e.b.z)/2;
  const span=Math.abs((e.b.x-e.a.x)*dz-(e.b.z-e.a.z)*dx);
  if (span<13 || span>26 || span<e.length*.8) return null;
  const at=(s,t)=>[x+dx*s-dz*t,z+dz*s+dx*t],rgb=[];
  const level=(s,t)=>{
    const p=at(s,t),c=image.color(p[0],p[1],rgb);
    return c?(c[0]+c[1]+c[2])/3:NaN;
  };
  const samples=[-6,-3,0,3,6].flatMap(s=>[-2,0,2].map(t=>level(s,t))).sort((a,b)=>a-b);
  const base=samples[7];
  if (!(base>50 && base<200 && samples[12]-samples[2]<32)) return null;
  const end=side=>{
    let hit=0;
    for (let s=8;s<=29;s++) {
      let bright=0;
      for (let t=-3;t<=3;t++) if (level(s*side,t)>base+23) bright++;
      hit=bright>=2?hit+1:0;
      if (hit===4) return s-3;
    }
    return null;
  };
  const l=end(-1),r=end(1);
  if (!l || !r || l+r<22) return null;
  // A short rounded tip, flaring away from the path of turning cars.
  const w=span*.38;
  // Opposite turn bays displace the two noses to different sides of
  // the median. Require both offsets, measured over the first few metres
  // of each return. Ignore outliers such as a single bright vehicle.
  const axisOf=s=>{
    const mid=[];
    for (let i=0;i<6;i++) {
      const hits=[];
      for (let j=-6;j<=6;j++) if (level(s+Math.sign(s)*i,j/2)>base+23) hits.push(j/2);
      if (hits.length>=3) mid.push(hits[hits.length>>1]);
    }
    return mid.length>=4?mid.sort((a,b)=>a-b)[mid.length>>1]:0;
  };
  const left=axisOf(-l),right=axisOf(r);
  if (left*right<0 && Math.abs(left-right)>=2) {
    const nose=(s,t)=>{
      const piece=[];
      for (let i=-8;i<=8;i++) {
        const u=i/8,side=u<0?-1:1;
        // A tight rounded end followed by the longer flare on the bay side.
        const d=side*t<0?13:6;
        piece.push(at(s+Math.sign(s)*d*u*u,t+(side*w-t)*Math.abs(u)));
      }
      return piece;
    };
    return {staggered:true,tips:[at(-l,left),at(r,right)],outer:[...nose(r,right),...nose(-l,left).reverse()]};
  }
  return {tips:[at(-l,0),at(r,0)],outer:[at(-l-3,-w),at(r+3,-w),at(r+.35,-1),at(r,0),at(r+.35,1),at(r+3,w),
    at(-l-3,w),at(-l-.35,1),at(-l,0),at(-l-.35,-1)]};
}

/** One finish for a whole median, from the photograph over all of it (feature-evidence: the same read in every tile that holds it). */
function finishOf(tile,id,rings,gap,bay=true) {
  const box=extent(rings.flat()),long=Math.max(box[2]-box[0],box[3]-box[1]),fine=long<=FINE_SPAN,step=fine?.75:1.5;
  // A narrow strip is read finely, close to its kerbs; a wide one away from a turn bay across its middle only (the mapped carriageways may
  // stand off the real kerbs, so its edges can be lane).
  const thin=gap<1.8,inset=!bay && gap>=6?Math.max(step,gap*.3):step;
  const list=gap<.9?[]:evidenceOf(tile).samples({id,kind:'median',parts:rings.map(outer=>({outer,holes:[]})),box},thin?{inset:.3,step:.5}:{inset,step});
  const t={grass:0,pavers:0,concrete:0,gravel:0,bright:0,warm:0,n:0};
  for (const p of list) {
    const c=[p.r,p.g,p.b],hue=colourClass(c),l=lightness(c);
    t.n++;
    if (p.v!=null?p.v>.16 || p.v>.07 && p.g>=p.r*.98:/green|olive/.test(hueOf(p.r,p.g,p.b))) t.grass++;
    else if (/red|brown|orange/.test(hue)) t.pavers++;
    else if (l>140) {t.concrete++;t.bright++;if (hue==='tan') t.warm++;}
    else if (/tan/.test(hue)) t.gravel++;
    else t.concrete+=.5;
  }
  // A raised median wide enough to plant (1.8 m) is planted unless the photograph plainly shows a hard top over most of it: shade,
  // crowns and cars read as anything, so the hard finish needs the stronger evidence. Narrow separators and noses are concrete.
  // Narrow ones are planted only where the photograph plainly shows green down most of them (a planted strip), else poured.
  if (thin) return t.n>=6 && list.known>=.6 && t.grass>t.n*.45?'grass':'concrete';
  if (t.n<9 || list.known<.6) return 'grass';
  if (t.grass>t.n*(bay?.25:.15)) return 'grass';
  // Away from a turn bay a median wide enough to plant is planted: a light read of its middle is shade, the mapped line standing off the real
  // kerb, or turn lanes (flushOf); only decorative hardscape plainly seen (pavers, gravel) is kept.
  // A median the photograph shows bright and not green over most of its middle is poured, not planted (roads-y3 islands; int3 audit:
  // Northwest Boulevard's pale divider drew as long planted beds): planted, its cover reads the concrete as bare soil and it draws as a bed.
  // Planting goes where the photograph shows green (above) or a dark middle (shade over a bed).
  if (!bay) return ['pavers','gravel'].find(key=>t[key]>t.n*.6) ?? (t.bright>t.n*.5?tile.region?.arid && t.warm>t.bright*.5?'gravel':'concrete':'grass');
  return ['pavers','gravel'].find(key=>t[key]>t.n*.55) ?? (t.concrete>t.n*.7?'concrete':'grass');
}

const RAISED=/kerb|curb|barrier|guard_rail|jersey|grass|hedge|wall|island/;
/** A survey or inventory that calls the middle between twin carriageways painted: the survey's divider a line (divider=line|dashed...)
 *  or the inventory's unprotected median (HPMS MEDIAN_TYPE 2). Silent sources say nothing: the median keeps its mapped, raised body
 *  (as deployed), since a pale poured median and a painted one read alike in a summer photograph. */
/** Rail separators (the road kit's rule, lead r7): a median that holds a mapped track (rail, light rail, tram) or has one running beside it
 *  (10 m or more of track within 3 m of its outline) is the track's own way: 'track'. One with a level crossing within 60 m, or up to APPROACH
 *  on along its line (ground/index.js tile.railPlan), is on the rail approach: 'near'. Else false. */
const APPROACH=150;
export function railOn(tile,ring) {
  const tracks=(tile.vectors?.rails ?? []).filter(t=>!t.bridge && !t.tunnel && t.points?.length>1),xs=(tile.railPlan?.crossings ?? []).flatMap(c=>c.at);
  if (!tracks.length && !xs.length) return false;
  const [x0,z0,x1,z1]=extent(ring);
  const inR=(x,z)=>{let c=false;for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const a=ring[i],b=ring[j];if ((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) c=!c;}return c;};
  const dSeg=(x,z,a,b)=>{const ex=b[0]-a[0],ez=b[1]-a[1],L=ex*ex+ez*ez,t=L>0?Math.max(0,Math.min(1,((x-a[0])*ex+(z-a[1])*ez)/L)):0;return Math.hypot(x-a[0]-t*ex,z-a[1]-t*ez);};
  const dRing=(x,z)=>{let d=Infinity;for (let i=0,j=ring.length-1;i<ring.length;j=i++) d=Math.min(d,dSeg(x,z,ring[j],ring[i]));return d;};
  let near=false;
  for (const c of xs) if (c.x>x0-60 && c.x<x1+60 && c.z>z0-60 && c.z<z1+60 && (inR(c.x,c.z) || dRing(c.x,c.z)<=60)) near=true;
  // the rail approach (MUTCD 8B.27: its warning paint and painted separator): a crossing up to APPROACH m on along the median's own
  // line (within 15 m of it), the street running on to the track
  let cx=0,cz=0;for (const [x,z] of ring) {cx+=x/ring.length;cz+=z/ring.length;}
  let sxx=0,szz=0,sxz=0;for (const [x,z] of ring) {sxx+=(x-cx)**2;szz+=(z-cz)**2;sxz+=(x-cx)*(z-cz);}
  const th=.5*Math.atan2(2*sxz,sxx-szz),ux=Math.cos(th),uz=Math.sin(th);
  let half=0;for (const [x,z] of ring) half=Math.max(half,Math.abs((x-cx)*ux+(z-cz)*uz));
  for (const c of xs) {const along=Math.abs((c.x-cx)*ux+(c.z-cz)*uz),lat=Math.abs(-(c.x-cx)*uz+(c.z-cz)*ux);if (lat<=15 && along<=half+APPROACH) near=true;}
  for (const t of tracks) {
    let beside=0;
    for (let i=1;i<t.points.length;i++) {
      const a=t.points[i-1],b=t.points[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L));
      if (Math.max(a[0],b[0])<x0-3 || Math.min(a[0],b[0])>x1+3 || Math.max(a[1],b[1])<z0-3 || Math.min(a[1],b[1])>z1+3) continue;
      for (let j=0;j<n;j++) {
        const x=a[0]+(b[0]-a[0])*(j+.5)/n,z=a[1]+(b[1]-a[1])*(j+.5)/n;
        if (x<x0-3 || x>x1+3 || z<z0-3 || z>z1+3) continue;
        if (inR(x,z)) return 'track';
        if (dRing(x,z)<=3 && (beside+=L/n)>=10) return 'track';
      }
    }
  }
  return near?'near':false;
}
export function paintedOn(ways) {
  return ways.some(e=>e?.facts?.hpms?.median===2 || /line|dashed/.test(String(e?.facts?.tags?.divider ?? '')));
}
/** Evidence that a median strip between twin carriageways stands raised (see medianBodies). */
export function raisedOn(tile,id,ring,gap,r,piece) {
  if (gap>=8) return true;
  const ways=[r.edge,piece[0]?.twin,piece.at(-1)?.twin].filter(Boolean);
  if (ways.some(e=>e.facts?.hpms?.median>=3 || RAISED.test(String(e.facts?.tags?.divider ?? '')))) return true;
  if (ways.some(e=>/line|dashed/.test(String(e.facts?.tags?.divider ?? '')))) return false;
  const box=extent(ring),islands=[...(tile.vectors.sites ?? []).filter(s=>s.kind==='street' && s.outer && /island/.test([s.cls,s.raw?.traffic_calming,s.raw?.highway].join(' '))),...(tile.vectors.surveyed?.islands ?? []).filter(i=>i.outer.length>=4 && i.tags?.['area:highway']==='traffic_island')];
  if (islands.some(i=>{const b=i.box ?? extent(i.outer);return b[0]<box[2] && b[2]>box[0] && b[1]<box[3] && b[3]>box[1];})) return true;
  if (gap<.9) return false;
  // Trees the LiDAR finds standing in it.
  const inRing=(x,z)=>{let c=false;for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const [xi,zi]=ring[i],[xj,zj]=ring[j];if ((zi>z)!==(zj>z) && x<(xj-xi)*(z-zi)/(zj-zi)+xi) c=!c;}return c;};
  if ((tile.lidar?.canopies ?? []).some(c=>c.x>box[0] && c.x<box[2] && c.z>box[1] && c.z<box[3] && inRing(c.x,c.z))) return true;
  // The photograph: planted (green), or dormant grass, mulch or gravel (darker tan, brown) over most of it. Paint and poured concrete read
  // as pavement: grey or light.
  const list=evidenceOf(tile).samples({id,kind:'median',parts:[{outer:ring,holes:[]}],box},gap<1.8?{inset:.3,step:.5}:{inset:Math.min(1,gap*.25),step:.75});
  let n=0,soft=0;
  for (const p of list) {
    n++;
    if (p.v!=null?p.v>.16 || p.v>.07 && p.g>=p.r*.98:/green|olive/.test(hueOf(p.r,p.g,p.b))) soft++;
    // Dormant grass, mulch and gravel are darker than poured concrete, which reads light and warm too.
    else if (/tan|brown|orange|red/.test(colourClass([p.r,p.g,p.b])) && lightness([p.r,p.g,p.b])<160) soft++;
  }
  return n>=6 && list.known>=.6 && soft>n*.45;
}
/** Mean colour of the photograph over a ring, or null where too little of it is known. */
function meanOf(tile,id,ring,opts) {
  const list=evidenceOf(tile).samples({id,kind:'median',parts:[{outer:ring,holes:[]}],box:extent(ring)},opts);
  let r=0,g=0,b=0,n=0;
  for (const p of list) {r+=p.r;g+=p.g;b+=p.b;n++;}
  return n>=6 && list.known>=.6?[r/n,g/n,b/n]:null;
}
/**
 * A wide median away from turn bays whose middle the photograph shows as the same pavement as its carriageway beside it is that street's
 * own pavement (turn lanes and a painted median the lane count does not hold), laid flush: 'street'. Else the finish read.
 */
function flushOf(tile,id,piece,ring,gap,fill) {
  if (gap<6) return fill;
  const road=[...piece.map(q=>[q.x-q.nx*1,q.z-q.nz*1]),...piece.map(q=>[q.x-q.nx*4,q.z-q.nz*4]).reverse()];
  const a=meanOf(tile,id,ring,{inset:Math.max(1.5,gap*.3),step:1.5}),b=meanOf(tile,`${id}:road`,road,{inset:.5,step:1});
  return a && b && Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<24?'street':fill;
}

/**
 * pavement: every street's pavement (region). -> [{outer,holes,box,fill,edge}] the bodies, less pavement, and
 * `whole`: their union, which nothing else may lay a surface in.
 * A median runs from nose to nose whichever carriageway the map lets build each stretch of it: its strips are chained end
 * to end over the divided streets within WHOLE of the tile, so every tile it reaches sees all of it and decides its finish alike.
 */
export function medianBodies(tile,network,pavement) {
  const ways=network.edges.filter(e=>divided(e) && overlaps(e.box,tile.padded,WHOLE)),byFill=new Map(),out=[],runs=[];
  for (const e of ways) {
    const others=ways.filter(o=>o!==e && overlaps(o.box,e.box,REACH));
    if (!others.length) continue;
    // Streets across it end a median: its noses stand either side of them.
    const across=network.edges.filter(o=>o!==e && !o.bridge && !o.tunnel && overlaps(o.box,e.box,REACH));
    const list=[];
    for (const p of samples(e.points,STEP)) {
      const t=twinOf(p,others);
      // One side builds each stretch: the carriageway that sorts first.
      if (!t || t.edge.id<e.id) {list.push(null);continue;}
      const nx=p.dz,nz=-p.dx,mine=kerbAt(e,p.s,-1),theirs=kerbAt(t.edge,t.q.s,-1),a=mine-.4,b=t.reach-theirs+.4,gap=t.reach-mine-theirs;
      const mx=p.x+nx*(mine+gap/2),mz=p.z+nz*(mine+gap/2);
      if (across.some(o=>{if (o===t.edge || mx<o.box[0]-12 || mx>o.box[2]+12 || mz<o.box[1]-12 || mz>o.box[3]+12) return false;const c=project(o.points,mx,mz);return c.distance<(o.half ?? 3)+.5 && Math.abs(c.dx*p.dx+c.dz*p.dz)<.6;})) {list.push(OPEN);continue;}
      list.push({s:p.s,x:p.x+nx*a,z:p.z+nz*a,ox:p.x+nx*b,oz:p.z+nz*b,gap,mx,mz,nx,nz,twin:t.edge});
    }
    // Runs of samples with a twin: one strip each, out to beneath both kerbs.
    // Each run knows whether a street crosses the median at either end (an opening: traffic turns left there).
    let run=[],from=0;
    const opening=(i,d)=>{for (let k=1;k<=6;k++) {const q=list[i+d*k];if (q===OPEN) return true;if (q && q.gap>.3) return false;}return false;};
    const flush=end=>{if (run.length>=3) runs.push({edge:e,run,open:[opening(from,-1),opening(end,1)],near:overlaps(extent(run.flatMap(q=>[[q.x,q.z],[q.ox,q.oz]])),tile.padded,REACH+8)});run=[];};
    list.forEach((q,i)=>{
      if (q && q.gap>.3 && (!run.length || Math.abs(q.gap-run.at(-1).gap)<4)) {if (!run.length) from=i;run.push(q);return;}
      flush(i-1);
      if (q && q.gap>.3) {from=i;run.push(q);}
    });
    flush(list.length-1);
  }
  // Runs whose ends meet are one median.
  const root=runs.map((_,i)=>i),find=i=>root[i]===i?i:root[i]=find(root[i]);
  const ends=r=>[r.run[0],r.run.at(-1)];
  for (let i=0;i<runs.length;i++) for (let j=i+1;j<runs.length;j++) {
    if (ends(runs[i]).some(a=>ends(runs[j]).some(b=>Math.hypot(a.mx-b.mx,a.mz-b.mz)<JOIN))) root[find(i)]=find(j);
  }
  const medians=new Map(),bays=[],refuges=[],fitted=[];
  for (const e of ways) {
    delete e.medianOwnsYellow;
    delete e.medianPocket;
    delete e.medianPocketStart;
    delete e.flareGuide;
    delete e.flareThrough;
  }
  for (const e of network.edges) if (e.cls==='service' && overlaps(e.box,tile.padded,100)) {
    const opening=accessOpening(e,tile.imagery);
    if (opening) {
      bays.push(opening);
      e.a.medianAccess=e.b.medianAccess=opening.tips;
      if (!opening.staggered) continue;
      for (const [i,node] of [e.a,e.b].entries()) {
        const edge=node.edges.find(q=>!q.out && divided(q.edge)).edge;
        const other=(i?e.a:e.b).edges.find(q=>q.out && divided(q.edge) && q.edge.name===edge.name)?.edge;
        const pocket=accessPocket(edge,other,opening.tips[i],tile.imagery);
        if (!pocket || railOn(tile,pocket.outer) || paintedOn([edge,other])) continue;
        edge.medianPocket=pocket.paint;
        other.medianPocketStart=pocket.start;
        fitted.push(pocket);
        bays.push(pocket.pavement);
        // Bridge the last sample to the next run under the existing
        // kerbs. The normal pavement subtraction still cuts any crossing.
        const key=pocket.fill+'|0';
        if (!byFill.has(key)) byFill.set(key,[]);
        byFill.get(key).push(pocket.seam);
      }
    }
  }
  runs.forEach((r,i)=>{const k=find(i);if (!medians.has(k)) medians.set(k,[]);medians.get(k).push(r);});
  for (const list of medians.values()) {
    if (!list.some(r=>r.near)) continue;
    list.sort((a,b)=>a.edge.id<b.edge.id?-1:a.edge.id>b.edge.id?1:a.run[0].s-b.run[0].s);
    // A rail separator lies flush nose to nose: when any piece of the median qualifies, so do its end pieces, whose short rings say little
    // about the rail's line (int2 audit: two raised noses left at the ends of Phoenix Central's flush strip).
    const ringOf=piece=>[...piece.map(q=>[q.x,q.z]),...piece.map(q=>[q.ox,q.oz]).reverse()];
    const rail=list.some(r=>widthPieces(r.run).some(piece=>railOn(tile,ringOf(piece))));
    const pockets=new Set(rail?railPocket(list,tile.railPlan?.crossings ?? []):[]),flushEnds=[],concreteEnds=[],poured=[];
    if (!rail) {
      const refuge=splitRefuge(list,tile.imagery);
      if (refuge && !clip.intersect(clip.polygonRegion([refuge]),pavement).length &&
          !list.some(r=>widthPieces(r.run).some(piece=>raisedOn(tile,r.edge.id+'@refuge',ringOf(piece),piece[0].gap,r,piece)))) {
        for (const e of refuge.ways) e.medianOwnsYellow=true;
        for (const r of list) {
          decide(tile,'median',r.edge.id+'@'+Math.round(r.run[0].s),'split-refuge');
          bays.push({outer:ringOf(r.run),painted:true});
        }
        refuges.push(refuge);
        continue;
      }
    }
    // Where the median's width changes (a turn pocket's taper, a narrower stretch) its pieces are finished each on its own, so a planted
    // stretch survives beside a paved turn transition. Pieces meet with a sample's overlap.
    for (const r of list) {
      const typical=[...r.run.map(q=>q.gap)].sort((a,b)=>a-b)[r.run.length>>1];
      const pieces=widthPieces(r.run).map(piece=>{
        const ring=ringOf(piece),gap=piece.reduce((n,q)=>n+q.gap,0)/piece.length;
        const id=`${r.edge.id}@${Math.round(piece[0].s)}`,bay=turnBay(r,piece,gap,typical),f=finishOf(tile,id,[ring],gap,bay);
        // A flush, painted median only where a survey or the inventory calls it painted, and nothing says it stands raised (planted, a
        // curbed or barrier median, a mapped island, too wide to be paint). Where the sources are silent the median keeps its raised body.
        // A rail separator lies flush: the road kit's rule (round 7). The track's own way always; on the approach, every piece but one that
        // stands raised on physical evidence (planted, trees, a mapped island, too wide to be paint), as Central's planted median between
        // its side street and the track does (int3 registered aerial).
        if (rail && (railOn(tile,ring)==='track' || !raisedOn(tile,id,ring,gap,r,piece))) return {piece,ring,gap,fill:'street'};
        if (paintedOn([r.edge,piece[0]?.twin,piece.at(-1)?.twin]) && !raisedOn(tile,id,ring,gap,r,piece)) return {piece,ring,gap,fill:'street'};
        return {piece,ring,gap,fill:bay?f:flushOf(tile,id,piece,ring,gap,f)};
      });
      // A lone piece that differs from both its neighbours (which agree) is read noise: it takes theirs.
      const read=pieces.map(p=>p.fill);
      pieces.forEach((p,i)=>{if (i && i<pieces.length-1 && read[i-1]===read[i+1] && read[i]!==read[i-1] && p.gap>=1.8===pieces[i-1].gap>=1.8) p.fill=read[i-1];});
      if (rail) {
        for (const [i,q] of ends(r).entries()) {
          if (!r.open[i] && (i?pieces.at(-1):pieces[0]).fill==='street') flushEnds.push(q);
        }
        for (const {piece,fill} of pieces) if (fill!=='street') {
          pockets.delete(r.edge);
          for (const q of piece) pockets.delete(q.twin);
        }
        // A short widening beyond a flush lead-in is one tapered entry.
        const forward=pieces[0].fill==='street',order=forward?pieces:pieces.toReversed();
        const first=order.findIndex(p=>p.fill!=='street');
        if (first>0 && order.slice(first).every(p=>p.fill!=='street')) {
          const seam=forward?order[first].piece[0]:order[first].piece.at(-1);
          const rows=forward?r.run.slice(r.run.indexOf(seam)):r.run.slice(0,r.run.indexOf(seam)+1).reverse();
          const cap=bedNose(rows);
          if (cap) {
            const tips=clip.subtract(clip.polygonRegion([{outer:ringOf(rows)}]),clip.polygonRegion([cap]));
            for (const p of clip.toPolygons(tips)) bays.push({outer:clip.fromRing(p.outer),holes:p.holes.map(clip.fromRing)});
          }
        }
      }
      const told=(own,k)=>leftBay(own?r.edge:(k?r.run.at(-1):r.run[0]).twin);
      for (const ring of bayStrips(r.run,r.open,r.edge.oneway<0?-1:1,told)) bays.push({outer:ring});
      const concrete=new Set();
      for (const {piece,ring,gap,fill:f} of pieces) {
        if (!r.near && !overlaps(extent(piece.flatMap(q=>[[q.x,q.z],[q.ox,q.oz]])),tile.padded,REACH+8)) continue;
        const fill=decide(tile,'median',`${r.edge.id}@${Math.round(piece[0].s)}`,f),key=`${fill}|${gap<1.8?1:0}`;
        if (fill==='street') {bays.push({outer:ring,painted:true});continue;}
        if (!byFill.has(key)) byFill.set(key,[]);
        byFill.get(key).push({outer:ring});
        if (!rail && fill==='concrete') for (const q of piece) concrete.add(q);
        if (!rail && fill==='concrete') for (const [i,tip] of ends(r).entries()) {
          if (r.open[i] || tip!==(i?piece.at(-1):piece[0])) continue;
          concreteEnds.push({name:r.edge.name,tip,back:r.run.at(i?-2:1),key});
        }
      }
      if (concrete.size) poured.push({edge:r.edge,run:[...concrete],open:ends(r).map((q,k)=>r.open[k] && concrete.has(q))});
    }
    bays.push(...medianShoulders(poured,tile.imagery));
    for (const [i,a] of concreteEnds.entries()) for (const b of concreteEnds.slice(i+1)) {
      const joint=medianJoint(a,b);
      // Final pavement and bay subtraction still owns actual openings.
      if (joint) byFill.get(a.key).push(joint);
    }
    for (const e of pockets) e.medianOwnsYellow=true;
    // The twin search skips exact map endpoints. Close the resulting
    // short gap only between two matching flush ends, never an opening.
    for (const [i,a] of flushEnds.entries()) for (const b of flushEnds.slice(i+1)) {
      const d=Math.hypot(a.mx-b.mx,a.mz-b.mz),dot=a.nx*b.nx+a.nz*b.nz;
      if (d<1.8 || d>JOIN || Math.abs(dot)<.96 || Math.abs(a.gap-b.gap)>1.5) continue;
      bays.push({outer:ringOf([a,dot>0?b:{x:b.ox,z:b.oz,ox:b.x,oz:b.z}]),painted:true});
    }
  }
  for (const edge of ways) if (edge.pocketTwin && edge.medianOwnsYellow) {
    const flare=railFlare(edge,tile.railPlan?.crossings ?? [],tile.imagery);
    if (!flare) continue;
    edge.flareGuide=flare.feed.flareGuide=true;
    flare.before.flareThrough=true;
    fitted.push(flare);bays.push(flare.pavement);
  }
  // Turn bays are street: the median's body stands beside them. A painted median is one pour with its carriageways: its strips (one per
  // piece) are grown a metre so no sliver of ground is left where two pieces' strips meet.
  const painted=bays.filter(b=>b.painted);
  let infill=painted.length?clip.offset(clip.polygonRegion(painted),1,{round:true}):[];
  // A tram reservation can only reclaim synthetic infill. Keep the
  // actual pavement, turn pockets, tapers and crossings intact.
  if (infill.length && tile.railPlan?.reserved?.length) infill=clip.subtract(infill,tile.railPlan.reserved);
  const paved=bays.length?clip.dropSmall(clip.union(clip.polygonRegion(bays.filter(b=>!b.painted)),infill),1):[];
  // At a staggered opening the carriageway taper can cross the nose.
  // Replace that short stretch of pavement and median together.
  const restored=clip.polygonRegion(fitted);
  let taken=refuges.length?clip.union(clip.polygonRegion(refuges),restored):restored;
  const bay=taken.length?clip.subtract(paved,taken):paved;
  for (const {outer} of refuges) out.push({outer,holes:[],box:extent(outer),fill:'concrete'});
  for (const {outer,fill} of fitted) out.push({outer,holes:[],box:extent(outer),fill});
  for (const [key,rings] of [...byFill].sort(([a],[b])=>a<b?-1:1)) {
    const [fill,thin]=key.split('|');
    let body=clip.subtract(clip.polygonRegion(rings),pavement,taken,bay);
    body=clip.dropSmall(clip.clean(body,.02),1.5);
    if (!body.length) continue;
    taken=clip.union(taken,body);
    // What a mower cannot reach is poured (a narrow strip the photograph shows planted is planted across).
    const wide=fill==='grass' && thin!=='1'?clip.offset(clip.offset(body,-MOW,{round:true}),MOW+.02,{round:true}):body,narrow=clip.dropSmall(clip.subtract(body,wide),.4);
    for (const [region,finish] of [[clip.intersect(body,wide),fill],[narrow,'concrete']]) for (const p of clip.toPolygons(region)) {
      const outer=clip.fromRing(p.outer);
      out.push({outer,holes:p.holes.map(clip.fromRing),box:extent(outer),fill:finish,inferredCover:true});
    }
  }
  const approaches=refuges.map(({lines,bars})=>({lines,bars})).concat(fitted.map(p=>p.paint));
  return {bodies:out,whole:taken,bays:bay,restored,approaches};
}
/** Whether a piece of a median run is where a turn bay physically lies: within BAY of an opening the run ends at, or where the median
 *  narrows toward its end (the carriageway's taper into a bay). Elsewhere a wide median is planted unless its middle reads plainly hard. */
export function turnBay(r,piece,gap,typical) {
  const s0=piece[0].s,s1=piece.at(-1).s,a=r.run[0].s,b=r.run.at(-1).s,lo=Math.min(a,b),hi=Math.max(a,b);
  const near=(open,end)=>open && Math.min(Math.abs(s0-end),Math.abs(s1-end))<BAY;
  if (near(r.open[0],a) || near(r.open[1],b)) return true;
  return gap<typical*.75 && Math.min(s0,s1)-lo<BAY+24 || gap<typical*.75 && hi-Math.max(s0,s1)<BAY+24;
}
/** A strip's samples cut where its width moves more than a metre from where the piece began, and every LONG samples (24 m) so planted
 *  stretches and paved turn bays are read apart (each piece at least 3 samples, 6 m). */
const LONG=12;
export function widthPieces(run) {
  const out=[];
  let piece=[run[0]],ref=run[0].gap;
  for (let i=1;i<run.length;i++) {
    const q=run[i];
    if ((Math.abs(q.gap-ref)>1 && piece.length>=3 || piece.length>LONG) && run.length-i>=3) {out.push(piece);piece=[run[i-1],q];ref=q.gap;}
    else piece.push(q);
  }
  out.push(piece);
  return out;
}
const extent=ring=>ring.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
