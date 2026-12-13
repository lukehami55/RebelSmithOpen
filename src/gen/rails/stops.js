// Some maps classify a boarding point by its public_transport tag even
// when railway=tram_stop is present. The point is on the track, not the
// location where a sign or platform can safely stand.
import {extent,overlaps} from '../../data/geography.js';
import {project} from '../../core/line.js';
import * as clip from '../ground/clip.js';
import {piece} from '../industry/recipe.js';

function mappedStops(tile) {
  return (tile.vectors.sites ?? []).filter(s=>s.point && s.kind==='platform' &&
    (s.cls==='tram_stop' || s.raw?.railway==='tram_stop' ||
      s.cls==='stop_position' && (s.raw?.tram==='yes' || s.raw?.light_rail==='yes')) &&
    s.raw?.location!=='underground' && s.raw?.subway!=='yes');
}

// Keep the space between two embedded tracks on the same reservation.
// Only their common parallel run counts, never a gap along either line,
// an intervening lane, a turnout or the far side of a junction.
function betweenTracks(a,b) {
  if (a.t===b.t || !overlaps(a.box,b.box,9)) return [];
  const strips=[];
  let outer=[],inner=[];
  for (let i=0;i<=a.run.length;i++) {
    const p=a.run[i],q=p && project(b.line,p.x,p.z);
    if (q && q.distance>2.8 && q.distance<9 && Math.abs(q.dx*p.dx+q.dz*p.dz)>.98 &&
        Math.abs((q.x-p.x)*p.dx+(q.z-p.z)*p.dz)<1.2 &&
        q.distance+1.6<=((q.z-p.z)*p.dx-(q.x-p.x)*p.dz<0?p.leftGap:p.rightGap)) {
      outer.push([p.x,p.z]);inner.push([q.x,q.z]);continue;
    }
    if (outer.length>3) strips.push(outer.concat(inner.reverse()));
    outer=[];inner=[];
  }
  return strips;
}

const inMedian=p=>p.leftFlow*p.rightFlow===-1 && !p.onRoad && !p.bridge && !p.cross;

// Map cuts at switches can leave a short length between two joints
// without its own stop. A connected branch may borrow the treatment
// across the same median, never along the track or across another road.
function atSwitch(p,near) {
  if (!inMedian(p)) return false;
  for (const b of near) {
    if (!overlaps(b.box,[p.x,p.z,p.x,p.z],9)) continue;
    const q=project(b.line,p.x,p.z),x=q.x-p.x,z=q.z-p.z;
    if (q.distance<9 && Math.abs(q.dx*p.dx+q.dz*p.dz)>.9 && Math.abs(x*p.dx+z*p.dz)<3.2 &&
        Math.abs(z*p.dx-x*p.dz)+1.6<=(z*p.dx-x*p.dz<0?p.leftGap:p.rightGap)) return true;
  }
  return false;
}

function runs(t,here,test,min) {
  const out=[];
  let start=-1;
  for (let i=0;i<=t.list.length;i++) {
    if (i<t.list.length && test(t.list[i])) {if (start<0) start=i;continue;}
    if (start<0) continue;
    const run=t.list.slice(start,i);start=-1;
    if (run.at(-1).s-run[0].s<min) continue;
    const line=run.map(q=>[q.x,q.z]);
    out.push({t,here,run,line,box:extent(line)});
  }
  return out;
}

// A row of mapped trees can identify a paved verge that the road kit
// would otherwise fill with asphalt. Widen only an existing reservation.
// The final surface and standing obstacles are checked again at planting.
function plantedMargins(tile,tracks,segment,reserved,boarding,pits) {
  const {run,line,box}=segment;
  if (!tile.vectors.trees?.length) return;
  const sides=[[],[]];
  function candidate(x,z,tree) {
    if (!overlaps(box,[x,z,x,z],6)) return;
    const q=project(line,x,z);
    if (!q || q.distance<3 || q.distance>5.8 || q.s<1 || q.s>run.at(-1).s-run[0].s-1) return;
    const side=q.side,sign=side<0?'leftGap':'rightGap';
    const p=run.reduce((a,b)=>Math.abs(b.s-run[0].s-q.s)<Math.abs(a.s-run[0].s-q.s)?b:a);
    if (q.distance>p[sign]+.45 || p[sign]<4) return;
    const offset=Math.min(q.distance,p[sign]-.85);
    const px=q.x-side*q.dz*offset,pz=q.z+side*q.dx*offset;
    if (tracks.some(t=>t!==segment.t && overlaps(t.box,[px,pz,px,pz],3.1) &&
        project(t.points,px,pz)?.distance<3.1)) return;
    const group=sides[side<0?0:1];
    if (!tree && group.some(a=>Math.abs(a.s-q.s)<3)) return;
    group.push({tree,key:tree ?? (x+','+z),s:q.s,x:px,z:pz,ux:-side*q.dz,uz:side*q.dx});
  }
  for (const tree of tile.vectors.trees) candidate(tree[0],tree[1],tree);
  // Fill gaps in a surveyed row only with high, compact crowns. The
  // vegetation pass still has to accept the LiDAR return as a tree.
  if (sides.some(group=>group.length)) for (const c of tile.lidar?.canopies ?? [])
    if (c.height>=6 && c.height<20 && c.radius>=1.4 && c.radius<5 &&
        c.density>=.5 && c.crownBase>c.height*.45) candidate(c.x,c.z,null);
  for (const [i,group] of sides.entries()) {
    const side=i?1:-1,gap=i?'rightGap':'leftGap';
    const pins=group.filter(a=>a.tree);
    if (!pins.length) continue;
    const hits=group.filter(a=>group.some(b=>Math.abs(a.s-b.s)>3 && Math.abs(a.s-b.s)<25) &&
      (a.tree || pins.some(b=>Math.abs(a.s-b.s)<40)));
    if (!hits.length) continue;
    const strips=runs({...segment.t,list:run},[],p=>p[gap]>=3.8 &&
      hits.some(h=>Math.abs(p.s-run[0].s-h.s)<13),5);
    for (const strip of strips) {
      const at=(p,d)=>[p.x-side*p.dz*d,p.z+side*p.dx*d];
      const outer=[...strip.run.map(p=>at(p,1.6)),...strip.run.toReversed().map(p=>at(p,Math.min(6.9,p[gap])))];
      const bed={outer,box:extent(outer),holes:[],kind:'flat',finish:'concrete'};
      boarding.push(bed);
      reserved.push(clip.polygonRegion([bed]));
      for (const {key,tree,s,...pit} of hits) if (s>=strip.run[0].s-run[0].s && s<=strip.run.at(-1).s-run[0].s) {
        const taxon=pins[0].tree[2]?.taxon;
        if (!tree && taxon && pins.every(p=>p.tree[2]?.taxon===taxon)) pit.taxon=taxon;
        pits.set(key,pit);
      }
    }
  }
}

// Only between two separate carriageways, with a parallel track clear
// of both, can inferred median asphalt give way to a transit reservation.
// A stop on another line, a grade crossing or shared running never does it.
export function transitReservations(tile,tracks) {
  if (!tracks.length) return {};
  const stops=mappedStops(tile),reserved=[],openings=[],boarding=[],signs=[],paired=[],segments=[],treePits=new Map();
  for (const t of tracks) {
    if (t.inactive) continue;
    const here=stops.filter(s=>overlaps(t.box,s.box,2) && project(t.points,...s.point).distance<1.6);
    segments.push(...runs(t,here,p=>inMedian(p) && (p.green || (p.parallel || p.leftGap+p.rightGap<=22) &&
      here.some(q=>Math.hypot(q.point[0]-p.x,q.point[1]-p.z)<65)),12));
  }
  const anchors=segments.filter(b=>!b.run.some(p=>p.green));
  for (const b of anchors) for (const p of b.run) p.reserved=true;
  if (anchors.length) for (const t of tracks) {
    if (t.inactive || !t.list.some(inMedian)) continue;
    const near=anchors.filter(b=>b.t!==t && b.t.kind===t.kind && overlaps(t.box,b.box,9));
    if (!near.length) continue;
    if (t.loose?.every(Boolean) && ![t.points[0],t.points.at(-1)].every(([x,z])=>
      near.some(b=>project(b.t.points,x,z).distance<1))) continue;
    segments.push(...runs(t,[],p=>!p.reserved && !p.green && atSwitch(p,near),5));
  }
  for (const segment of segments) {
    const {t,run,line,here}=segment;
    for (const q of run) q.reserved=q.street=true;
    reserved.push(clip.corridor(line,1.6));
    if (!run.some(q=>q.green)) {
      plantedMargins(tile,tracks,segment,reserved,boarding,treePits);
      for (const other of paired) for (const outer of betweenTracks(segment,other)) {
        reserved.push(clip.polygonRegion([{outer}]));
        boarding.push({outer,box:extent(outer),holes:[],kind:'flat',finish:'concrete'});
      }
      paired.push(segment);
    }
    // Lower the kerb only where a rail actually leaves the median.
    for (const q of [run[0],run.at(-1)]) openings.push(clip.corridor(
      [[q.x-q.dx*1.8,q.z-q.dz*1.8],[q.x+q.dx*1.8,q.z+q.dz*1.8]],1.35));
    for (const stop of here) {
      const hit=project(line,...stop.point);
      if (hit.distance>7 || signs.some(q=>q.stop===stop)) continue;
      // A compact boarding strip, facing the track. Use only the
      // roadward side with room beyond the rail vehicle envelope.
      const pad=run.filter(q=>Math.hypot(q.x-hit.x,q.z-hit.z)<14);
      if (pad.length<3 || pad.at(-1).s-pad[0].s<10 || pad.some(q=>q.green || q.dx*hit.dx+q.dz*hit.dz<.985)) continue;
      const mid=pad[pad.length>>1],side=mid.leftGap<mid.rightGap?-1:1;
      const width=Math.min(4.6,...pad.map(q=>side<0?q.leftGap:q.rightGap));
      if (width<3.75) continue;
      const at=(q,r)=>[q.x-side*q.dz*r,q.z+side*q.dx*r];
      const outer=[...pad.map(q=>at(q,1.6)),...pad.toReversed().map(q=>at(q,width))];
      const box=extent(outer);
      if (tracks.some(other=>other!==t && overlaps(other.box,box,2) &&
        pad.some(q=>project(other.points,...at(q,width/2+.8)).distance<width/2+1))) continue;
      boarding.push({outer,box,holes:[],kind:'flat',finish:'concrete'});
      reserved.push(clip.polygonRegion([{outer}]));
      const [x,z]=at(mid,width-.62);
      signs.push({x,z,yaw:Math.atan2(mid.dx,mid.dz),stop,side,width,outer,box});
    }
  }
  if (!reserved.length) return {};
  return {reserved:clip.union(...reserved),railOpenings:clip.union(...openings),boarding,signs,treePits};
}

// Check the finished cut. A painted bay, service driveway or footpath
// may still take precedence over a candidate position.
export function stopSigns(tile,plan) {
  const signs=[];
  for (const {x,z,yaw,stop,side,width} of tile.railPlan?.signs ?? []) {
    if (plan.parts.some(p=>p.station && Math.hypot(x-p.x,z-p.z)<16) ||
        signs.some(p=>Math.hypot(x-p.x,z-p.z)<4)) continue;
    const dx=Math.sin(yaw),dz=Math.cos(yaw);
    // A tapered bay can clip the outside edge of a platform. Try the
    // remaining width, always leaving 1.4 m behind the platform edge.
    for (let r=0;r<=width-3.62;r+=.4) {
      const a=x+side*dz*r,b=z-side*dx*r;
      if ([-1.4,0,1.4].some(d=>tile.surfaceAt(a+d*dx,b+d*dz)!=='court')) continue;
      if (tile.vectors.paths?.some(p=>!p.bridge && overlaps(p.box,[a,b,a,b],3) &&
          project(p.points,a,b).distance<2)) continue;
      signs.push(piece('stationSign',a,b,yaw,{name:stop.name,station:true}));
      break;
    }
  }
  return signs;
}
