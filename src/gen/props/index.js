// Street furniture: signals, signs, lamps, hydrants, mailboxes, utility lines.
// Mapped objects win; the rest follow ordinary local practice.
import {samples,project,pointAt} from '../../core/line.js';
import {hashPoint,hashString,rng} from '../../core/rng.js';
import {overlaps} from '../../data/geography.js';
import {isMinor} from '../roads/network.js';
import {laneOffsets} from '../roads/lanes.js';
import {Sink} from '../buildings/mesh.js';
import {lettering} from '../buildings/signs.js';

class Rows {
  constructor() {this.kinds=new Map();}
  add(kind,x,y,z,yaw,{sx=1,sy=1,sz=1,variant=0,tint=[1,1,1],extra=0}={}) {
    if (!this.kinds.has(kind)) this.kinds.set(kind,[]);
    this.kinds.get(kind).push(x,y,z,yaw,sx,sy,sz,variant,...tint,extra);
  }
  packets() {return [...this.kinds].map(([kind,d])=>({kind,count:d.length/12,data:new Float32Array(d)}));}
}

const SHORT={North:'N',South:'S',East:'E',West:'W',Northeast:'NE',Northwest:'NW',Southeast:'SE',Southwest:'SW',Avenue:'Ave',Street:'St',Boulevard:'Blvd',Road:'Rd',Drive:'Dr',Lane:'Ln',Court:'Ct',Circle:'Cir',Place:'Pl',Parkway:'Pkwy',Trail:'Trl',Terrace:'Ter',Highway:'Hwy',County:'Co'};
const bladeText=name=>(name ?? '').split(' ').map((w,i)=>i?SHORT[w] ?? w:w).join(' ').toUpperCase().slice(0,22);

export function generateProps(tile) {
  const {bounds:[w,n,e,s],network,controls,vectors,region}=tile,rows=new Rows(),colliders=[];
  const own=(x,z)=>x>=w && x<e && z>=n && z<s;
  const taken=[],names=new Sink();
  // The upper blade runs along the sign's x axis and names the crossing street, the lower along z.
  const letter=(spot,yaw,across,along)=>{
    const y=tile.height(spot[0],spot[1]),c=Math.cos(yaw),s=Math.sin(yaw);
    for (const [text,h,nx,nz] of [[across,2.9,s,c],[across,2.9,-s,-c],[along,2.7,c,-s],[along,2.7,-c,s]]) {
      lettering(names,(u,v,o=0)=>[spot[0]+nz*u+nx*o,y+v,spot[1]-nx*u+nz*o],0,h-.06,.12,bladeText(text),[.86,.88,.86],.86,.0165,.045);
    }
  };
  const clear=(x,z,r)=>!taken.some(p=>Math.hypot(p[0]-x,p[1]-z)<r);
  const pole=(x,z,r,h,kind='pole')=>colliders.push({type:'cylinder',kind,x,z,r,y0:tile.height(x,z)-.3,y1:tile.height(x,z)+h,instance:{kind}});
  // Nudge a wish outward until it stands on open ground.
  const settle=(x,z,ox,oz,min=.45,max=3.2)=>{
    for (let d=0;d<=max;d+=.2) {
      const px=x+ox*d,pz=z+oz*d;
      if (tile.surfaceAt(px,pz)==='ground' && tile.clearance(px,pz)>=min) return [px,pz];
    }
    return null;
  };
  const place=(kind,at,yaw,options,r=.09,h=3)=>{
    if (!at || !own(at[0],at[1])) return false;
    rows.add(kind,at[0],tile.height(at[0],at[1]),at[1],yaw,options);
    taken.push(at);
    if (r) pole(at[0],at[1],r,h,kind);
    return true;
  };

  // Mast arm on the far right corner of the whole junction, one head per lane.
  const centres=new Map(),cabinets=new Set();
  for (const plan of controls.values()) {
    const c=centres.get(plan.cluster) ?? {x:0,z:0,n:0};
    c.x+=plan.node.x;c.z+=plan.node.z;c.n++;
    centres.set(plan.cluster,c);
  }
  function signal(plan,arm,at) {
    const {edge}=arm;
    if (edge.link) return;
    const c=centres.get(plan.cluster),p=at(arm.trim+2),ex=-p.dx,ez=-p.dz,rx=p.dz,rz=-p.dx;
    const depth=Math.max(6,2*((c.x/c.n-p.x)*ex+(c.z/c.n-p.z)*ez)-1),far=[p.x+ex*depth,p.z+ez*depth];
    const {forward,backward}=laneOffsets(edge),lanes=edge.oneway?forward:arm.out?backward:forward;
    let corner=null;
    for (let out=edge.half+.7;out<edge.half+16 && !corner;out+=.4) for (const back of [0,2,4,-2]) {
      const x=far[0]+rx*out-ex*back,z=far[1]+rz*out-ez*back;
      if (tile.surfaceAt(x,z)==='ground' && tile.clearance(x,z)>=.6) {corner=[x,z,out];break;}
    }
    if (!corner || !own(corner[0],corner[1]) || !lanes.length) return;
    const yaw=Math.atan2(p.dx,p.dz),inner=Math.min(...lanes),reach=corner[2]-inner+.4;
    if (reach>24) return;
    place('signal.mast',corner.slice(0,2),yaw,{variant:reach,extra:arm.phase},.16,6);
    // One controller cabinet for the junction, behind its first mast.
    if (!cabinets.has(plan.cluster)) {
      const spot=settle(corner[0]+rx*1.6+ex*1.2,corner[1]+rz*1.6+ez*1.2,rx,rz,.5,4);
      if (spot && clear(spot[0],spot[1],1.1) && place('utility.cabinet',spot,yaw,{},.45,1.5)) cabinets.add(plan.cluster);
    }
    const offset=hashString(plan.cluster)%1000/1000*42.4,y=tile.height(corner[0],corner[1])+5.35;
    for (const lane of lanes.slice(0,4)) {
      const d=corner[2]-lane;
      rows.add('signal.head',corner[0]-rx*d,y,corner[1]-rz*d,yaw,{variant:arm.phase,extra:offset});
    }
  }

  for (const plan of controls.values()) {
    const {node,arms,type}=plan;
    if (Math.abs(node.x-(w+e)/2)>190 || Math.abs(node.z-(n+s)/2)>190) continue;
    for (const arm of arms) {
      if (arm.inner || !arm.enters) continue;
      const points=arm.out?arm.edge.points:arm.edge.points.toReversed(),edge=arm.edge;
      const at=d=>pointAt(points,Math.min(edge.length,d));
      // Entering traffic keeps to its right, which is the left side walking away.
      const p=at(arm.trim+(arm.crosswalk?4.5:1.6)),side=-1;
      const rx=-p.dz*side,rz=p.dx*side;
      const curb=settle(p.x+rx*(edge.half+.6),p.z+rz*(edge.half+.6),rx,rz);
      const facing=Math.atan2(p.dx,p.dz);
      if (arm.control==='stop' && !(edge.rank<=1)) {
        place('sign.stop',curb,facing,{},.05,2.3);
      }
      if (arm.control==='signal') signal(plan,arm,at);
    }
    // One-way signs where a one-way street leaves a crossing.
    for (const arm of arms) {
      const {edge}=arm;
      if (arm.inner || !edge.oneway || edge.link || edge.freeway || edge.rank<2 || edge.density<.6) continue;
      const points=arm.out?edge.points:edge.points.toReversed(),p=pointAt(points,Math.min(edge.length,arm.trim+2.5));
      const down=arm.enters?-1:1,side=arm.enters?-1:1,rx=-p.dz*side,rz=p.dx*side;
      const spot=settle(p.x+rx*(edge.half+.7),p.z+rz*(edge.half+.7),rx,rz,.4,2.4);
      // The plate faces the cross street; its arrow runs to the reader's right.
      if (spot && clear(spot[0],spot[1],1.2)) place('sign.oneway',spot,Math.atan2(-p.dz*down,p.dx*down),{},.04,2.4);
    }
    if (type==='stop' || type==='signal') {
      const named=[...new Set(arms.map(a=>a.edge.name).filter(Boolean))];
      const a=arms[0],points=a.out?a.edge.points:a.edge.points.toReversed(),p=pointAt(points,a.trim+1);
      const spot=settle(p.x-p.dz*(a.edge.half+1.2),p.z+p.dx*(a.edge.half+1.2),-p.dz,p.dx);
      if (named.length && spot && type==='stop' && place('sign.street',spot,Math.atan2(p.dx,p.dz),{},.04,2.8)) {
        const along=a.edge.name || named[0];
        letter(spot,Math.atan2(p.dx,p.dz),named.find(q=>q!==along) ?? along,along);
      }
    }
  }

  // Mapped fixtures.
  const nearestRoad=(x,z,r)=>{
    let best=null;
    for (const edge of network.edges) {
      if (edge.service==='driveway' || !overlaps(edge.box,[x-r,z-r,x+r,z+r])) continue;
      const hit=project(edge.points,x,z);
      if (hit.distance<r && (!best || hit.distance<best.distance)) best={...hit,edge};
    }
    return best;
  };
  // Give-way points, and crossings of busy streets that no signal guards.
  for (const s of vectors.stops) if (s.kind==='give_way') {
    const [x,z]=s.point,road=nearestRoad(x,z,9);
    if (!road || !own(x,z)) continue;
    const c=[...controls.values()].map(q=>({q,d:Math.hypot(q.node.x-x,q.node.z-z)})).sort((a,b)=>a.d-b.d)[0];
    if (!c || c.d>40) continue;
    const dx=(c.q.node.x-x)/(c.d || 1),dz=(c.q.node.z-z)/(c.d || 1),rx=-dz,rz=dx,spot=settle(x+rx*(road.edge.half+.6),z+rz*(road.edge.half+.6),rx,rz,.4,3);
    if (spot && clear(spot[0],spot[1],2)) place('sign.yield',spot,Math.atan2(-dx,-dz),{},.05,2.3);
  }
  for (const q of vectors.paths) {
    if (!q.crosswalk || q.points.length<2) continue;
    const a=q.points[0],b=q.points.at(-1),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,road=nearestRoad(mx,mz,8);
    if (!road || road.edge.rank<4 || road.edge.freeway || isMinor(road.edge)) continue;
    if ([...controls.values()].some(c=>c.type!=='none' && Math.hypot(c.node.x-mx,c.node.z-mz)<32)) continue;
    const p=road.edge.points,hit=project(p,mx,mz),l=samples(p,4).reduce((best,s)=>Math.hypot(s.x-hit.x,s.z-hit.z)<Math.hypot(best.x-hit.x,best.z-hit.z)?s:best);
    for (const side of road.edge.oneway?[1]:[1,-1]) {
      const rx=-l.dz*side,rz=l.dx*side,spot=settle(mx-l.dx*side*2.6+rx*(road.edge.half+.8),mz-l.dz*side*2.6+rz*(road.edge.half+.8),rx,rz,.4,2.6);
      if (spot && clear(spot[0],spot[1],2)) place('sign.crossing',spot,Math.atan2(-l.dx*side,-l.dz*side),{},.05,2.4);
    }
  }
  let mappedLamps=0;
  for (const f of vectors.landmarks) {
    if (!f.point) continue;
    const [x,z]=f.point,kind={street_lamp:'lamp.street',bench:'bench',fire_hydrant:'hydrant',waste_basket:'bin',bus_shelter:'shelter',bus_stop:'sign.bus',
      floodlight:'lamp.flood',power_pole:'pole.utility',bicycle_parking:'bikerack',power_tower:'pylon'}[f.kind];
    if (!kind) continue;
    const road=nearestRoad(x,z,26);
    const ox=road?(x-road.x)/(road.distance || 1):0,oz=road?(z-road.z)/(road.distance || 1):1;
    const yaw=road?Math.atan2(-ox,-oz):hashPoint(x,z)%628/100;
    if (kind==='lamp.street') mappedLamps++;
    const spot=['bench','bikerack','shelter','bin'].includes(kind)?[x,z]:settle(x,z,ox,oz,.3,4) ?? [x,z];
    if (tile.surfaceAt(...spot)==='road') continue;
    place(kind,spot,yaw,{},{bench:.4,shelter:0,pylon:1.5}[kind] ?? .1,kind.startsWith('lamp')?8:1.2);
  }

  for (const edge of network.edges) {
    if (isMinor(edge) || edge.bridge || edge.link || !overlaps(edge.box,tile.bounds,20)) continue;
    const urban=edge.density>=.6,major=edge.rank>=5;
    const list=samples(edge.points,2);
    const seed=hashPoint(edge.a.x,edge.a.z,5);
    const along=(every,phase,f)=>{for (let d=every*phase;d<edge.length-6;d+=every) if (d>edge.trimA+7 && d<edge.length-edge.trimB-7) f(pointAt(edge.points,d),d);};
    // Lamps: staggered on arterials, sparse on residential streets. Skip where the map already has them.
    if (urban && !edge.freeway && !mappedLamps) {
      const gap=major?44:edge.density>2.5?52:78;
      let k=0;
      along(gap,.5,p=>{
        const side=major && !edge.oneway?(k%2?1:-1):seed%2?1:-1;
        k++;
        const rx=-p.dz*side,rz=p.dx*side;
        const spot=settle(p.x+rx*(edge.half+.75),p.z+rz*(edge.half+.75),rx,rz,.45,2.6);
        if (spot && clear(spot[0],spot[1],1.5)) place(major?'lamp.street':'lamp.residential',spot,Math.atan2(-rx,-rz),{},.1,8);
      });
    }
    if (edge.freeway) along(70,.4,p=>{
      const rx=-p.dz,rz=p.dx,spot=settle(p.x+rx*(edge.half+2),p.z+rz*(edge.half+2),rx,rz,.8,5);
      if (spot && urban) place('lamp.highway',spot,Math.atan2(-rx,-rz),{},.14,10);
    });
    // Hydrants.
    if (urban && edge.curbed) along(118,(seed%70)/100+.15,p=>{
      const side=seed%3===0?1:-1,rx=-p.dz*side,rz=p.dx*side;
      const spot=settle(p.x+rx*(edge.half+.7),p.z+rz*(edge.half+.7),rx,rz,.4,2);
      if (spot && clear(spot[0],spot[1],2.5)) place('hydrant',spot,Math.atan2(-rx,-rz),{},.16,.8);
    });
    // Covers in the roadway, and what stands on a downtown sidewalk.
    if (urban && !edge.freeway) along(74,(seed%53)/100+.2,p=>{
      const o=edge.half*(seed%2?.3:-.3),x=p.x-p.dz*o,z=p.z+p.dx*o;
      if (own(x,z) && tile.surfaceAt(x,z)==='road') rows.add('utility.cover',x,tile.height(x,z)+.004,z,0);
    });
    if (edge.density>3 && edge.curbed && !edge.freeway) {
      let k=0;
      along(23,.37,p=>{
        const side=k%2?1:-1,kind=['bin','planter','bikerack','planter','bin','bikerack','planter','newspaper'][(seed+k)%8];
        k++;
        const rx=-p.dz*side,rz=p.dx*side,x=p.x+rx*(edge.half+.85),z=p.z+rz*(edge.half+.85);
        if (tile.surfaceAt(x,z)!=='sidewalk' || !clear(x,z,2.4)) return;
        place(kind,[x,z],Math.atan2(-rx,-rz),{},kind==='bikerack'?.2:.3,1);
      });
    }
    // Utility poles along one side, away from newer buried-service streets.
    const overhead=['northeast','south','southeast','texas','plains'].includes(region.biome)?.75:['midwest','california','northwest'].includes(region.biome)?.3:.15;
    if (!edge.freeway && (seed%1000)/1000<overhead && edge.length>70 && !edge.oneway) {
      const side=seed%2?1:-1,poles=[];
      along(38,.3,p=>{
        const rx=-p.dz*side,rz=p.dx*side,spot=settle(p.x+rx*(edge.half+1.6),p.z+rz*(edge.half+1.6),rx,rz,.5,3);
        if (spot && clear(spot[0],spot[1],2)) poles.push({spot,p});
      });
      for (const {spot,p} of poles) place('pole.utility',spot,Math.atan2(p.dx,p.dz),{},.15,10);
      for (let i=1;i<poles.length;i++) {
        const [a,b]=[poles[i-1].spot,poles[i].spot],d=Math.hypot(a[0]-b[0],a[1]-b[1]);
        if (d>60 || !own(a[0],a[1])) continue;
        const ya=tile.height(...a)+9.3,yb=tile.height(...b)+9.3,ux=(b[0]-a[0])/d,uz=(b[1]-a[1])/d;
        rows.add('wire',a[0],ya,a[1],Math.atan2(ux,uz),{sx:1,sy:yb-ya,sz:d});
      }
    }
    if (major && urban && edge.length>160) {
      const d=edge.length*.42;
      for (const side of edge.oneway?[1]:[1,-1]) {
        const p=pointAt(edge.points,d),rx=-p.dz*side,rz=p.dx*side,spot=settle(p.x+rx*(edge.half+1),p.z+rz*(edge.half+1),rx,rz,.5,2);
        if (spot) place('sign.speed',spot,Math.atan2(-p.dx*side,-p.dz*side),{variant:Math.round(edge.speed*2.237/5)*5},.04,2.3);
      }
    }
  }

  // Mailboxes at the mouth of residential drives.
  const posted=new Set();
  for (const d of tile.drivePlan?.drives ?? []) {
    if (!d.home || posted.has(d.id) || d.edge?.cls!=='residential') continue;
    posted.add(d.id);
    const m=d.mouth,random=rng(hashPoint(m.x,m.z,9)),side=random()<.5?1:-1,shift=(m.width/2+.9)*side;
    // Just behind the curb: the mouth looks down the drive to the street.
    for (const k of [side,-side]) {
      const s=Math.abs(shift)*k,spot=settle(m.x+m.dirX*.2-m.dirZ*s,m.z+m.dirZ*.2+m.dirX*s,-m.dirX,-m.dirZ,.3,1.4);
      if (spot && clear(spot[0],spot[1],.8)) {place('mailbox',spot,Math.atan2(m.dirX,m.dirZ),{variant:Math.floor(random()*3)},.08,1.2);break;}
    }
  }
  // Apartments collect their mail in one place.
  for (const f of tile.buildingPlan?.frontage ?? []) {
    if (f.kind!=='apartment' || !f.door || hashString(String(f.id))%3) continue;
    const {x,z,dirX,dirZ}=f.door,spot=settle(x+dirX*3-dirZ*2.6,z+dirZ*3+dirX*2.6,-dirZ,dirX,.5,4);
    if (spot && clear(spot[0],spot[1],1.5)) place('mailbox.cluster',spot,Math.atan2(dirX,dirZ),{},.35,1.4);
  }
  for (const lamp of tile.parking.lamps) if (own(lamp.x,lamp.z)) {
    rows.add('lamp.lot',lamp.x,tile.height(lamp.x,lamp.z),lamp.z,lamp.yaw);
    pole(lamp.x,lamp.z,.25,8,'lamp');
  }
  // Furniture of lots, drive-throughs and forecourts.
  for (const f of tile.parking.furniture ?? []) {
    if (!own(f.x,f.z)) continue;
    rows.add(f.kind,f.x,tile.height(f.x,f.z),f.z,f.yaw,{variant:f.variant ?? 0});
    if (!f.solid) continue;
    if (f.kind==='lot.corral') {
      const c=Math.cos(f.yaw),s=Math.sin(f.yaw),y=tile.height(f.x,f.z);
      colliders.push({type:'prism',kind:f.kind,y0:y-.2,y1:y+1.1,ring:[[-1.25,-2.4],[1.25,-2.4],[1.25,2.45],[-1.25,2.45]].map(([a,b])=>[f.x+a*c+b*s,f.z-a*s+b*c]),instance:{kind:f.kind}});
    } else pole(f.x,f.z,f.radius ?? .08,f.height ?? 2,f.kind);
  }
  // A stop sign where a busy lot leaves onto a street.
  for (const q of tile.parking.signs ?? []) {
    const spot=settle(q.x,q.z,q.ox,q.oz,.35,2.2);
    if (spot && clear(spot[0],spot[1],3)) place('sign.stop',spot,q.yaw,{},.05,2.3);
  }
  return {meshes:names.output().meshes,instances:rows.packets(),colliders,meta:{}};
}
