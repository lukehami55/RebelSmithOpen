// Railways: where each track lies, the even grade it keeps, and where streets cross it.
// Every answer is local to a stretch of line, so adjoining tiles lay one track.
import {dist,project,roundCorners,samples,slice,tidy} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {crossings as meet} from '../roads/structures.js';
import * as clip from '../ground/clip.js';
import {overWater,wetTest} from './water.js';
import {transitReservations} from './stops.js';

export const GAUGE={standard:1.435,narrow:1.067},HEAD=.17,BED=.42,TOE=2.7;
const STEP=3,KERNEL=26,SIGMA=10,MARGIN=110;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

/** Pieces that continue one another through a joint nothing else uses, as single lines. */
function chain(pieces) {
  const ends=new Map(),key=(r,i)=>r.joints?.find(j=>j.i===i)?.key ?? `${Math.round(r.points[i][0])},${Math.round(r.points[i][1])}`;
  const list=pieces.map(r=>({kind:r.kind,points:r.points.slice(),bridge:r.points.slice(1).map(()=>Boolean(r.bridge)),from:key(r,0),to:key(r,r.points.length-1),
    inactive:!!(r.disused || r.construction || r.tunnel || /yard|siding|spur/.test(r.service || r.raw?.service || r.streetTags?.service || ''))}));
  for (const c of list) for (const k of [c.from,c.to]) {if (!ends.has(k)) ends.set(k,[]);ends.get(k).push(c);}
  for (const k of [...ends.keys()].sort()) {
    const at=ends.get(k);
    if (at.length!==2 || at[0]===at[1] || at[0].kind!==at[1].kind) continue;
    let [a,b]=at;
    const flip=c=>{c.points.reverse();c.bridge.reverse();[c.from,c.to]=[c.to,c.from];};
    if (a.to!==k && b.to===k) [a,b]=[b,a];
    if (a.to!==k) flip(a);
    if (b.from!==k) flip(b);
    if (dist(a.points.at(-1),b.points[0])>2) continue;
    a.points.push(...b.points.slice(1));a.bridge.push(...b.bridge);a.to=b.to;a.inactive||=b.inactive;
    const far=ends.get(b.to);
    for (let i=0;i<far.length;i++) if (far[i]===b) far[i]=a;
    b.dead=true;
  }
  const uses=new Map();
  for (const c of list) if (!c.dead) for (const k of [c.from,c.to]) uses.set(k,(uses.get(k) ?? 0)+1);
  // An end nothing else joins is where the track stops.
  for (const c of list) c.loose=[uses.get(c.from)===1,uses.get(c.to)===1];
  return list.filter(c=>!c.dead && c.points.length>1);
}

/** The pieces over a box, and every piece of a bridge that reaches it out to both banks (with the piece that meets it there): a bridge is
 *  the same whole from every tile and from the distant country, wherever its pieces were cut. */
export function piecesOver(rails,box) {
  const all=rails.filter(r=>!/subway|monorail|funicular/.test(r.kind ?? '')),out=new Set(all.filter(r=>overlaps(r.box,box)));
  const ends=r=>[r.points[0],r.points.at(-1)],meets=(a,b)=>ends(a).some(p=>ends(b).some(q=>dist(p,q)<2));
  const queue=[...out].filter(r=>r.bridge);
  while (queue.length) {
    const b=queue.pop();
    for (const r of all) if (!out.has(r) && r.kind===b.kind && overlaps(r.box,b.box,2) && meets(r,b)) {out.add(r);if (r.bridge) queue.push(r);}
  }
  return [...out];
}

/** Runs of a line near a box, kept at its own vertices so neighbours agree about them. */
function nearRuns(points,box) {
  const out=[];
  let run=null;
  for (let i=1;i<points.length;i++) {
    const [a,b]=[points[i-1],points[i]],hit=Math.min(a[0],b[0])<box[2] && Math.max(a[0],b[0])>box[0] && Math.min(a[1],b[1])<box[3] && Math.max(a[1],b[1])>box[1];
    if (hit) {run??=[i-1];run[1]=i;}
    else if (run) {out.push(run);run=null;}
  }
  if (run) out.push(run);
  return out;
}

/** far(x,z) survey height. Returns {tracks, crossings, region, grade(out,lattice)} or null. */
export function planRails(tile,network) {
  const {padded}=tile,box=padded.map((v,i)=>i<2?v-MARGIN:v+MARGIN),far=tile.far ?? tile.rawHeight;
  const pieces=piecesOver(tile.vectors.rails ?? [],box);
  if (!pieces.length) return null;
  const streets=network.edges.filter(e=>!e.bridge && e.service!=='driveway' && overlaps(e.box,box,e.half)),tracks=[],crossings=[],bridges=[];
  const wet=wetTest(tile.evidence?.around?.water ?? tile.vectors.water);
  for (const mapped of chain(pieces)) {
    const c=overWater(mapped,wet,([x,z])=>x>box[0] && x<box[2] && z>box[1] && z<box[3]);
    if (!c) continue;
    const marks=c.points.map((p,i)=>({p,bridge:c.bridge[Math.min(i,c.bridge.length-1)] && (i===0 || c.bridge[i-1])}));
    const keep=new Set(marks.filter((m,i)=>i && i<marks.length-1 && c.bridge[i-1]!==c.bridge[i]).map(m=>m.p));
    const line=roundCorners(tidy(c.points,.45,p=>keep.has(p)),260,5);
    // Bridge stretches as distances along the raw line, found again on the smoothed one.
    const spans=[];
    c.bridge.forEach((b,i)=>{if (b) {const last=spans.at(-1);if (last && last.to===i) last.to=i+1;else spans.push({from:i,to:i+1});}});
    // Each bridge whole, from bank to bank, whatever part of it lies here.
    const whole=spans.map(({from,to})=>spanPath(line,c.points[from],c.points[to],far,c.kind,wet,streets)).filter(Boolean);
    for (const path of whole) if (overlaps(path.box,box) && !bridges.some(b=>b.id===path.id)) bridges.push(path);
    for (const [a,b] of nearRuns(line,box)) {
      const run=line.slice(a,b+1),list=[];
      let s=0;
      for (let i=1;i<run.length;i++) {
        const [p,q]=[run[i-1],run[i]],l=dist(p,q),n=Math.max(1,Math.ceil(l/STEP));
        for (let k=i===1?0:1;k<=n;k++) list.push({x:p[0]+(q[0]-p[0])*k/n,z:p[1]+(q[1]-p[1])*k/n,s:s+l*k/n});
        s+=l;
      }
      if (list.length<3) continue;
      list.forEach((p,i)=>{
        const u=list[Math.max(0,i-1)],v=list[Math.min(list.length-1,i+1)],l=Math.hypot(v.x-u.x,v.z-u.z) || 1;
        p.dx=(v.x-u.x)/l;p.dz=(v.z-u.z)/l;p.bridge=false;p.cross=0;
      });
      // Bridge ends are found on the whole line (a long bridge reaches past this run) and measured from the run's start.
      let at0=0;
      for (let i=1;i<=a;i++) at0+=dist(line[i-1],line[i]);
      for (const {from,to} of spans) {
        const u=project(line,...c.points[from]),v=project(line,...c.points[to]);
        if (u.distance>6 || v.distance>6) continue;
        const [lo,hi]=u.s<v.s?[u.s-at0,v.s-at0]:[v.s-at0,u.s-at0];
        if (hi<0 || lo>s) continue;
        for (const p of list) if (p.s>=lo && p.s<=hi) p.bridge=true;
        const path=whole.find(q=>project(q.line,list.find(p=>p.bridge && p.s>=lo)?.x ?? NaN,list.find(p=>p.bridge && p.s>=lo)?.z ?? NaN)?.distance<2);
        if (path) for (const p of list) if (p.s>=lo && p.s<=hi) {const q=project(path.line,p.x,p.z);p.path=path;p.fix=deckAt(path,q.s);}
      }
      const track={kind:c.kind,points:run,list,loose:[a===0 && c.loose?.[0],b===line.length-1 && c.loose?.[1]],gauge:/narrow/.test(c.kind ?? '')?GAUGE.narrow:GAUGE.standard,box:run.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity])};
      track.freight=!c.inactive && /^(rail|standard_gauge|railway)$/.test(c.kind);
      if (c.inactive) track.inactive=true;
      profile(track,far);
      // A mapped bridge that hardly leaves the ground, with no street beneath, is a filled trestle.
      for (const span of stretches(list,p=>p.bridge)) {
        const high=Math.max(...span.map(p=>p.y-(far(p.x,p.z) ?? p.y)));
        if (high<2.2 && !(wet && span.some(p=>wet(p.x,p.z))) && !streets.some(e=>span.some(p=>p.x>e.box[0]-e.half && p.x<e.box[2]+e.half && p.z>e.box[1]-e.half && p.z<e.box[3]+e.half && project(e.points,p.x,p.z).distance<e.half+1))) for (const p of span) p.bridge=false;
      }
      for (const edge of streets) {
        const transit=/^(tram|light_rail)$/.test(track.kind ?? ''),margin=edge.half+(transit?14:0);
        if (!overlaps(edge.box,track.box,margin)) continue;
        for (const m of meet(edge.points,run)) {
          const at=nearest(list,m.t);
          if (list[at].bridge || m.sin<.25) continue;
          // A railway never crosses a freeway or its ramps on the level: one passes over the other, whatever the map failed to say.
          if (separated(edge)) {
            if (over(list,at,edge,m,far)) {lift(list,m.t,(edge.half+7)/Math.max(.4,m.sin),far(m.x,m.z));track.lifted=true;}
            continue;
          }
          crossings.push({edge,s:m.s,t:m.t,x:m.x,z:m.z,sin:m.sin,dx:list[at].dx,dz:list[at].dz,track});
          const reach=(edge.half+1.2)/Math.max(.4,m.sin);
          for (const p of list) p.cross=Math.max(p.cross,1-smooth(reach,reach+6,Math.abs(p.s-m.t)));
        }
        // Tram lines run in the street itself: light rail anywhere over a street's pavement, a streetcar also where the map draws it in the kerb lane
        // a little outside the pavement this street is given (its trackway is paved: streetBeds).
        const reach=track.kind==='tram'?edge.half+2.5:transit?edge.half+.5:edge.half-.6,square=transit?.7:.85;
        for (const p of list) if ((!p.street || transit) && p.x>edge.box[0]-margin && p.x<edge.box[2]+margin && p.z>edge.box[1]-margin && p.z<edge.box[3]+margin) {
          const q=project(edge.points,p.x,p.z);
          const dot=Math.abs(q.dx*p.dx+q.dz*p.dz);
          if (transit && q.distance<edge.half+1.6) p.onRoad=true;
          if (transit && dot>.93 && q.distance<margin && q.s>0 && q.s<edge.length) {
            const gap=q.distance-edge.half;
            if (gap<9) p.parallel=true;
            if (gap>1.6 && edge.oneway && !edge.link && edge.rank>=4) {
              const left=(q.z-p.z)*p.dx-(q.x-p.x)*p.dz<0;
              const flow=q.dx*p.dx+q.dz*p.dz>0?1:-1;
              if (left && !(p.leftGap<=gap)) {p.leftGap=gap;p.leftFlow=flow;}
              if (!left && !(p.rightGap<=gap)) {p.rightGap=gap;p.rightFlow=flow;}
            }
          }
          if (q.distance<reach && dot>square) p.street=true;
        }
      }
      if (track.lifted) profile(track,far);
      tracks.push(track);
    }
  }
  if (!tracks.length) return null;
  alignStreetLaid(tracks);
  // A grass reservation behaves like embedded rail: no full ballast
  // mound or sleepers. Demand a continuous green transect outside every
  // road, clear of crossings. No vegetation is inferred on shared track.
  const transit=tracks.filter(t=>/^(tram|light_rail)$/.test(t.kind ?? ''));
  if (tile.imagery?.ndvi) for (const t of transit) {
    const runs=stretches(t.list,p=>p.parallel && !p.onRoad && !p.bridge && !p.cross &&
      [-1,0,1].every(o=>tile.imagery.ndvi(p.x-p.dz*o,p.z+p.dx*o)>.2));
    for (const r of runs) if (r.at(-1).s-r[0].s>=15) for (const p of r) p.green=p.street=true;
  }
  // Street-laid trams on a concrete trackway: where the street as drawn does not reach them, the flats fill in (streets keep theirs).
  const {boarding:beds=[],...reservation}=transitReservations(tile,transit);
  for (const t of transit) for (const r of stretches(t.list,p=>p.street && !p.bridge)) {
    for (let i=0,j;i<r.length-1;i=j) {
      const green=k=>r[k].green && r[k+1].green;
      const finish=green(i)?'turf-green':'concrete';
      for (j=i+1;j<r.length-1 && green(j)===green(i);j++);
      for (const p of clip.toPolygons(clip.corridor(r.slice(i,j+1).map(p=>[p.x,p.z]),1.6))) {
        const outer=clip.fromRing(p.outer);
        beds.push({outer,holes:p.holes.map(clip.fromRing),kind:'flat',finish,
          box:outer.reduce((m,[x,z])=>[Math.min(m[0],x),Math.min(m[1],z),Math.max(m[2],x),Math.max(m[3],z)],[Infinity,Infinity,-Infinity,-Infinity])});
      }
    }
  }
  return {tracks,bridges,beds,crossings:groupCrossings(crossings),...reservation,...formation(tile,tracks),
    grade(out,lattice) {gradeTracks(out,lattice,tracks,streets);}};
}

// A maintenance strip shows as a sustained band of bare material beside the toe.
// Vote along the line so a driveway, a tree shadow or one pale pixel cannot set its width.
function bareShoulder(photo,p,side,rgb) {
  let hits=0,red=0,green=0,blue=0;
  for (const d of [3.8,4.7,5.6]) {
    const x=p.x-p.dz*d*side,z=p.z+p.dx*d*side,c=photo.color(x,z,rgb);
    if (!c) continue;
    const [r,g,b]=c;
    if (r>78 && r<228 && g-r<6 && Math.abs(r-b)<47 && (photo.ndvi?.(x,z) ?? 0)<.24) {
      hits++;red+=r;green+=g;blue+=b;
    }
  }
  if (hits<2) return 0;
  // A broad yard or bare desert on both transects is not a linear strip.
  const x=p.x-p.dz*side*7.5,z=p.z+p.dx*side*7.5,beyond=photo.color(x,z,rgb);
  if (!beyond || !(Math.abs(red/hits-beyond[0])+Math.abs(green/hits-beyond[1])+Math.abs(blue/hits-beyond[2])>42 ||
    photo.ndvi?.(x,z)>.3)) return 0;
  // Pick up the outer ragged edge rather than extruding a constant-width strip.
  for (const d of [6.8,6.2,5.6]) {
    const u=p.x-p.dz*d*side,v=p.z+p.dx*d*side,c=photo.color(u,v,rgb);
    if (c && (photo.ndvi?.(u,v) ?? 0)<.24 && Math.abs(red/hits-c[0])+Math.abs(green/hits-c[1])+Math.abs(blue/hits-c[2])<42) return d+.2;
  }
  return 5.3;
}

// The load-bearing ballast profile stays fixed. Its level shoulders belong to the
// ground mesh, which already cuts around water, yards, buildings and paved crossings.
function formation(tile,tracks) {
  const core=[],shoulders=[],access=[],photo=tile.imagery,rgb=[];
  for (const t of tracks) for (const run of stretches(t.list,p=>!p.bridge && !p.street)) {
    const points=run.map(p=>[p.x,p.z]);
    core.push(clip.corridor(points,TOE+.35));
    if (/tram|light_rail|narrow/.test(t.kind)) continue;
    shoulders.push(clip.corridor(points,TOE+.95));
    if (!photo?.color || run.length<7) continue;
    for (const side of [-1,1]) {
      const widths=run.map(p=>p.cross<.5?bareShoulder(photo,p,side,rgb):0),seen=widths.map(w=>w?1:0);
      let start=null,votes=seen[0]+seen[1]+seen[2];
      for (let i=0;i<=run.length;i++) {
        votes+=(seen[i+3] ?? 0)-(seen[i-4] ?? 0);
        if (i<run.length && votes>=5) {start??=i;continue;}
        if (start===null) continue;
        const strip=run.slice(start,i);
        if (strip.at(-1).s-strip[0].s>=9) {
          const at=(p,d)=>[p.x-p.dz*side*d,p.z+p.dx*side*d];
          const outer=strip.map((p,k)=>at(p,widths[start+k] || 5));
          shoulders.push(clip.polygonRegion([{outer:[...outer,...strip.toReversed().map(p=>at(p,TOE))]}]));
          access.push(clip.corridor(strip.map((p,k)=>at(p,3.1+(widths[start+k] || 5)*.23)),1.02,{cap:'round'}));
        }
        start=null;
      }
    }
  }
  const close=r=>clip.offset(clip.offset(r,1.1),-1.1),base=close(clip.union(...core));
  if (!shoulders.length) return {region:base};
  const paths=(tile.vectors.paths ?? []).filter(p=>!p.bridge && p.points?.length>1 && tracks.some(t=>!p.box || overlaps(p.box,t.box,12)))
    .map(p=>clip.corridor(p.points,Math.max(1.8,(p.width || 0)/2+.3),{cap:'round'}));
  return {region:clip.union(base,clip.subtract(close(clip.union(...shoulders)),...paths)),base,access:clip.union(...access)};
}

// Partition only the part the ground planner left to rail. Paths, lots, water and
// buildings keep their original boundaries, with no overlay or second walk surface.
export function railLayers(region,rails) {
  if (!region?.length || !rails?.base) return [[region ?? [],'ballast',4,false]];
  const bare=clip.subtract(region,rails.base),drive=clip.intersect(bare,rails.access);
  return [[clip.intersect(region,rails.base),'ballast',4,false],
    [clip.subtract(bare,drive),'dirtYard',4,false],[drive,'gravelYard',4,false]];
}

/** The rail bridges over a window, for the distant country. water: mapped bodies. */
export function railSpans(rails,bounds,far,water,roads=[]) {
  const box=bounds.map((v,i)=>i<2?v-MARGIN:v+MARGIN),pieces=piecesOver(rails,box),wet=wetTest(water),out=new Map();
  for (const mapped of pieces.length?chain(pieces):[]) {
    const c=overWater(mapped,wet,([x,z])=>x>box[0] && x<box[2] && z>box[1] && z<box[3]);
    if (!c?.bridge.some(Boolean)) continue;
    const spans=[],line=roundCorners(tidy(c.points,.45),260,5);
    c.bridge.forEach((b,i)=>{if (b) {const last=spans.at(-1);if (last && last.to===i) last.to=i+1;else spans.push({from:i,to:i+1});}});
    for (const {from,to} of spans) {const path=spanPath(line,c.points[from],c.points[to],far,c.kind,wet,roads);if (path && overlaps(path.box,box)) out.set(path.id,path);}
  }
  return [...out.values()];
}

/** One rail bridge from end to end, level between its banks: what gen/roads/spans.js plans for. */
function spanPath(line,a,b,far,kind,wet=null,roads=[]) {
  const u=project(line,...a),v=project(line,...b);
  if (!u || !v || Math.abs(u.s-v.s)<8) return null;
  const [lo,hi]=u.s<v.s?[u.s,v.s]:[v.s,u.s],part=slice(line,lo,hi);
  if (part.length<2) return null;
  // The ground at each bank, straight on from the bridge's own end (not along the approach: not every tile holds that piece).
  const at=(e,o)=>{
    const l=dist(e,o) || 1,ux=(e[0]-o[0])/l,uz=(e[1]-o[1])/l;
    let sum=0,n=0;
    for (const d of [4,7,10]) {const h=far(e[0]+ux*d,e[1]+uz*d);if (h!=null) {sum+=h;n++;}}
    return n?sum/n:null;
  };
  const inward=(e,list)=>list.find(q=>dist(q,e)>=5) ?? list[1];
  let y0=at(part[0],inward(part[0],part)),y1=at(part.at(-1),inward(part.at(-1),part.toReversed()));
  y0??=y1;y1??=y0;
  if (y0==null) return null;
  const list=samples(part,3),length=list.at(-1).s,key=p=>`${Math.round(p[0])},${Math.round(p[1])}`;
  // What it crosses: the longest stretch of open water, and whether a street passes beneath.
  let water=null,from=null;
  if (wet) for (const p of list) {if (!wet(p.x,p.z)) {from=null;continue;}from??=p.s;if (!water || p.s-from>water[1]-water[0]) water=[from,p.s];}
  const box=part.reduce((q,[x,z])=>[Math.min(q[0],x),Math.min(q[1],z),Math.max(q[2],x),Math.max(q[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
  const over=roads.some(e=>overlaps(e.box,box,e.half) && meet(e.points,part).length>0);
  const pts=list.map(p=>({...p,y:y0+.04+(y1-y0)*p.s/(length || 1),ground:far(p.x,p.z)}));
  return {id:[key(a),key(b)].sort().join('>'),line:part,y0:y0+.04,y1:y1+.04,length,kind,rail:true,foot:false,left:2.85,right:2.85,water,over,pts,
    lifted:liftViaduct(pts,length,kind,water),box:part.reduce((q,[x,z])=>[Math.min(q[0],x),Math.min(q[1],z),Math.max(q[2],x),Math.max(q[3],z)],[Infinity,Infinity,-Infinity,-Infinity])};
}

// Street headroom, the girders under the deck and the survey's own error under it.
export const VIADUCT=120,LIFT=8;
/**
 * A long viaduct the map draws from ground to ground (its approach fills are not in the survey) would, level from end to end, lie on or cut
 * into the ground for a stretch (a tenth of it or more). It rises from each end at the line's ruling grade to a clearance a street could pass
 * beneath, as such viaducts are built; over water, or where it already clears the ground, it keeps its ends' line (it is only ever raised).
 * Near and far plan it alike from the survey heights. Returns true if lifted.
 */
export function liftViaduct(pts,L,kind,water) {
  if (L<VIADUCT || water && water[1]-water[0]>L*.25) return false;
  const inner=pts.filter(p=>p.ground!=null && p.s>60 && p.s<L-60);
  if (inner.filter(p=>p.y-p.ground<1).length<inner.length*.1) return false;
  const G=/light_rail|tram|subway/.test(kind ?? '')?.05:.02,y0=pts[0].y,y1=pts.at(-1).y,want=pts.map(p=>p.ground==null?-Infinity:p.ground+LIFT);
  const ys=pts.map(p=>{
    let top=-Infinity;
    for (let j=0;j<pts.length;j++) top=Math.max(top,want[j]-G*Math.abs(pts[j].s-p.s));
    return Math.max(p.y,Math.min(top,y0+G*p.s,y1+G*(L-p.s)));
  });
  pts.forEach((p,i)=>{p.y=ys[i];});
  return true;
}
/** The deck of a bridge path at s along it. */
export function deckAt(path,s) {
  const pts=path.pts;
  let i=1;
  while (i<pts.length-1 && pts[i].s<s) i++;
  const a=pts[i-1],b=pts[i],t=Math.max(0,Math.min(1,(s-a.s)/(b.s-a.s || 1)));
  return a.y+(b.y-a.y)*t;
}

const separated=e=>e.freeway || e.cls==='motorway' || e.link && e.rank>=8;
/** Does the track ride over the street? The survey keeps the fills that carry the one above. */
function over(list,at,edge,m,far) {
  const around=(pts,s,reach)=>{const h=[-1,1].map(d=>{const p=pts.find(q=>Math.abs(q.s-(s+d*reach))<STEP) ?? null;return p?far(p.x,p.z):null;}).filter(v=>v!=null);return h.length?h.reduce((a,b)=>a+b,0)/h.length:null;};
  const rail=around(list,list[at].s,(edge.half+10)/Math.max(.4,m.sin)),road=around(samples(edge.points,STEP),m.s,14);
  return rail!=null && road!=null && rail>road+2.5;
}
/** A span from fill to fill over a street the map did not say it crosses: level between its ends, clear of the street. */
function lift(list,s,reach,ground) {
  const span=list.filter(p=>Math.abs(p.s-s)<=reach);
  if (span.length<2) return;
  const a=span[0],b=span.at(-1),floor=(ground ?? -Infinity)+CLEAR;
  for (const p of span) {p.bridge=true;p.fix=Math.max(floor,a.y+(b.y-a.y)*(p.s-a.s)/(b.s-a.s || 1));}
}
const CLEAR=5.3+1.5;
const nearest=(list,s)=>{let best=0;for (let i=1;i<list.length;i++) if (Math.abs(list[i].s-s)<Math.abs(list[best].s-s)) best=i;return best;};

/** Consecutive samples that pass a test. */
export function stretches(list,test) {
  const out=[];
  let run=[];
  for (const p of list) {
    if (test(p)) {run.push(p);continue;}
    if (run.length>1) out.push(run);
    run=[];
  }
  if (run.length>1) out.push(run);
  return out;
}

/** Smooth grade from the survey, carried level-headed across bridges. y = top of the ties' bed. */
export function profile({list},far) {
  const raw=list.map(p=>{
    let sum=0,n=0;
    for (const o of [-1.1,0,1.1]) {const h=far(p.x-p.dz*o,p.z+p.dx*o);if (h!=null) {sum+=h;n++;}}
    return n?sum/n:null;
  });
  for (let i=0;i<list.length;i++) if (list[i].bridge) {
    let j=i;
    while (j+1<list.length && list[j+1].bridge) j++;
    const before=Math.max(0,i-2),after=Math.min(list.length-1,j+2),a=raw[before] ?? raw[after],b=raw[after] ?? raw[before];
    for (let k=before;k<=after;k++) raw[k]=list[k].fix ?? a+(b-a)*(list[k].s-list[before].s)/(list[after].s-list[before].s || 1);
    i=j;
  }
  let last=raw.find(v=>v!=null) ?? 0;
  for (let i=0;i<raw.length;i++) raw[i]=last=raw[i] ?? last;
  list.forEach((p,i)=>{
    let sum=0,total=0;
    for (let d=-1;d<=1;d+=2) for (let k=d<0?i:i+1;k>=0 && k<list.length && Math.abs(list[k].s-p.s)<=KERNEL;k+=d) {
      const gap=(list[Math.min(list.length-1,k+1)].s-list[Math.max(0,k-1)].s)/2,w=Math.exp(-((list[k].s-p.s)**2)/(2*SIGMA*SIGMA))*gap;
      sum+=raw[k]*w;total+=w;
    }
    p.y=total?sum/total+.04:raw[i];
  });
}

/** Cuts and fills the ground to the bed, and brings streets up flush where they cross. */
function gradeTracks(out,{bounds:[w,n],side,step},tracks,streets) {
  const reach=10,best=new Map();
  for (const {list} of tracks) for (let i=1;i<list.length;i++) {
    const a=list[i-1],b=list[i];
    if (a.bridge || b.bridge || a.street && b.street) continue;
    const dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz || 1;
    const i0=Math.max(0,Math.ceil((Math.min(a.x,b.x)-reach-w)/step)),i1=Math.min(side-1,Math.floor((Math.max(a.x,b.x)+reach-w)/step));
    const j0=Math.max(0,Math.ceil((Math.min(a.z,b.z)-reach-n)/step)),j1=Math.min(side-1,Math.floor((Math.max(a.z,b.z)+reach-n)/step));
    for (let j=j0;j<=j1;j++) for (let k=i0;k<=i1;k++) {
      const x=w+k*step,z=n+j*step,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/l2)),d=Math.hypot(x-a.x-dx*t,z-a.z-dz*t);
      if (d>reach) continue;
      const cross=a.cross+(b.cross-a.cross)*t,y=a.y+(b.y-a.y)*t-BED+cross*(BED+HEAD-.015),o=j*side+k,held=best.get(o);
      // Beds side by side share one formation; nearest wins.
      if (!held || d<held[0]) best.set(o,[d,y,cross,x,z]);
    }
  }
  for (const [o,[d,y,cross,x,z]] of best) {
    let k=1-smooth(3.6,reach,d);
    if (d>3.2 && cross<.2 && streets.some(e=>x>e.box[0]-e.half-2 && x<e.box[2]+e.half+2 && z>e.box[1]-e.half-2 && z<e.box[3]+e.half+2 && project(e.points,x,z).distance<e.half+1.5)) k*=.15;
    out[o]+=(y-out[o])*k;
  }
}

/** Tracks a street crosses together make one crossing: {edge, from, to, at:[...]}, distances along the street. */
function groupCrossings(list) {
  const out=[];
  for (const c of list.toSorted((a,b)=>a.edge.id<b.edge.id?-1:a.edge.id>b.edge.id?1:a.s-b.s)) {
    const last=out.at(-1);
    if (last && last.edge===c.edge && c.s-last.to<26) {last.to=c.s;last.at.push(c);}
    else out.push({edge:c.edge,from:c.s,to:c.s,at:[c]});
  }
  return out;
}

/** Tracks laid side by side change from paving to ballast on one line across them: a point is street-laid where the track beside it
 *  (parallel, within 10 m: a centre platform spreads them) is, so neither track runs on in the street while its partner already stands on sleepers. */
export function alignStreetLaid(tracks) {
  const trams=tracks.filter(t=>/^(tram|light_rail)$/.test(t.kind ?? ''));
  for (const t of trams) for (const o of trams) {
    if (o===t || !overlaps(o.box,t.box,10)) continue;
    for (const p of t.list) {
      if (p.street || p.bridge) continue;
      // Its partner straight across (not ahead along the track, or the street would creep along both).
      for (const q of o.list) if (q.street && Math.abs(q.x-p.x)<10 && Math.abs(q.z-p.z)<10 && Math.hypot(q.x-p.x,q.z-p.z)<10 && Math.abs((q.x-p.x)*p.dx+(q.z-p.z)*p.dz)<1.6 && Math.abs((q.dx ?? 0)*(p.dx ?? 0)+(q.dz ?? 0)*(p.dz ?? 0))>.9) {p.street=true;break;}
    }
  }
}
