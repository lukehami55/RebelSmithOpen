// Lays driveways. What imagery shows comes first (hints.js); the planned garage is joined to it.
// Where nothing can be seen a house gets the drive its garage and its street imply.
import {project,samples} from '../../../core/line.js';
import {overlaps} from '../../../data/geography.js';
import {hashPoint} from '../../../core/rng.js';
import {fixedOf} from '../../../core/fixed.js';
import {isMinor} from '../../roads/network.js';
import {driveHints,addressStreets,nameKey,fieldOf,readDrive} from './hints.js';
import {snapWidth} from './strip.js';
import {apronAt} from './apron.js';
import * as clip from '../clip.js';
import {isHome} from '../../streetscape/door-ways.js';

const {union,corridor,fillet,circle}=clip;
// Reject a side street, a skew crossing or a path through any other
// structure or water. Test the whole run, including both outside doors.
export function engineAccess(a,hit,field) {
  if (hit.facing<.94 || hit.distance<hit.edge.half+.6 || hit.edge.service==='driveway' ||
      hit.edge.service==='alley' || hit.edge.cls==='service') return false;
  const side=a.width/2,points=[];
  for (let j=0,n=Math.ceil(a.width);j<=n;j++) {
    const offset=side-a.width*j/n,x=a.x-offset*a.dirZ,z=a.z+offset*a.dirX;
    if (!j || j===n) points.push([x,z],[hit.x-offset*a.dirZ,hit.z+offset*a.dirX]);
    for (let d=1.4;d<hit.distance-hit.edge.half;d+=1) {
      const i=field.cell(x+d*(hit.x-a.x)/hit.distance,z+d*(hit.z-a.z)/hit.distance);
      if (i<0 || field.blocked[i]) return false;
    }
  }
  return seenByAll(points);
}
export const HOME=/^(house|mobilehome)$/;
const TILE=256,HALO=64;

/** A strip that crosses a tile edge is only laid if every tile it touches can see all of it. */
export function seenByAll(points) {
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
  for (const [x,z] of points) {x0=Math.min(x0,x-6);z0=Math.min(z0,z-6);x1=Math.max(x1,x+6);z1=Math.max(z1,z+6);}
  const fits=(a,b)=>{
    const i=Math.floor(a/TILE),j=Math.floor(b/TILE);
    return i===j || b-(i+1)*TILE<HALO-6 && j*TILE-a<HALO-6 && j-i===1;
  };
  return fits(x0,x1) && fits(z0,z1);
}

/**
 * tile.drivePlan = {drives:[{id,kind,source,points,house,street,region,x,z,dirX,dirZ,mouth,edge}]}.
 * points run from the house to the street's centreline.
 */
export function planDrives(tile,edges,outline=null) {
  if (tile.drivePlan) return tile.drivePlan;
  const hints=driveHints(tile),named=addressStreets(tile),field=fieldOf(tile),drives=[],frontage=tile.buildingPlan?.frontage ?? [],byId=new Map((tile.vectors.nearBuildings ?? []).map(b=>[b.id,b]));
  const ways=edges.filter(e=>!e.bridge && !e.freeway && !e.link && e.cls!=='track' && e.service!=='parking_aisle' && overlaps(e.box,tile.padded));
  const homes=frontage.filter(f=>HOME.test(f.kind)),seen=homes.filter(f=>hints.get(f.id)?.strong).length;
  // Where few homes show a drive there may be none: old blocks, or pictures that cannot tell.
  const usual=homes.length<4 || seen/homes.length>.34;
  for (const f of frontage) {
    const hint=hints.get(f.id),b=byId.get(f.id),kind=f.kind ?? 'house';
    if (!b && !f.garage) continue;
    const doors=(f.garages?.length?f.garages:f.garage?[f.garage]:[]).filter(Boolean);
    if (f.engineApron && tile.buildingPlan.byId?.get(f.id)?.station) {
      // At most one full-width crossing, only for a retained station.
      const a=f.engineApron,hit=street(a.x,a.z,34,a);
      if (hit && engineAccess(a,hit,field)) {
        const points=[[a.x,a.z],[hit.x,hit.z]];
        if (push(f,'fire','bays',points,a.width,a.width,{hit})) {
          const right=hit.dx*(a.z-hit.z)-hit.dz*(a.x-hit.x)>0;
          if (hit.edge.survey?.parking?.[right?1:0]==='no') drives.at(-1).keepClear=true;
        }
      }
    } else if (HOME.test(kind)) {
      if (hint?.strong && hint.length<120) lay(f,hint,doors[0]);
      else if (doors[0]) {
        const own=fromDoor(f,doors[0]);
        if (own?.strong) lay(f,own,doors[0]);
        else plain(f,doors[0]);
        if (!laid(f)) reach(f,doors[0]);
      } else if (usual && b?.area>75) beside(f,b,hint);
    } else if (kind==='garage') {
      const own=doors[0] && fromDoor(f,doors[0]),pick=own && (own.share>=(hint?.share ?? 0)-.12)?own:hint;
      if (pick && (pick.strong || pick.share>.4 && pick.length<22)) lay(f,pick,pick===own?doors[0]:null);
      else if (doors[0] && pick && pick.length<30 && pick.share>.25) plain(f,doors[0]);
      if (doors[0] && !laid(f)) reach(f,doors[0]);
    } else if (/^(rowhouse|townhouse|tripledecker)$/.test(kind)) {
      for (const g of doors) {
        const own=fromDoor(f,g);
        if (own && (own.share>.4 || own.length<16)) lay(f,own,g);
      }
      if (!doors.length && kind!=='townhouse' && hint?.strong && hint.length>7 && hint.length<34 && hint.edge>.35) lay(f,hint,null);
    }
  }
  for (const d of drives.slice()) if (d.home && d.source==='seen' && d.at) loop(d);
  shareMouths(drives);
  for (const d of drives) {d.region=fillet(union(...d.parts,...(d.apron?[d.apron]:[])),1.3);delete d.parts;}
  return tile.drivePlan={drives,hints};

  function laid(f) {return drives.at(-1)?.id===f.id;}
  /**
   * A garage no strip was read to: out of its door, along the lot if need be, and square to a street or alley, wherever that is clear.
   * Of the clear ways the one with the most paving under it; a long one needs some, or the picture says there is a lawn.
   */
  function reach(f,g) {
    const w=Math.max(2.7,Math.min(3.4,g.width+.5)),a=[g.x+g.dirX*4.4,g.z+g.dirZ*4.4],from=[g.x-g.dirX*.4,g.z-g.dirZ*.4],own=named.get(f.id),R=44;
    let best=null;
    for (const e of ways) {
      if (isMinor(e) && !/^(alley|driveway)$/.test(e.service ?? '') && e.cls!=='unknown' && e.cls!=='service') continue;
      if (!overlaps(e.box,[a[0]-R,a[1]-R,a[0]+R,a[1]+R])) continue;
      const h=project(e.points,a[0],a[1]);
      if (h.distance>R || h.distance<e.half) continue;
      for (let o=-12;o<=12;o+=1.5) {
        const turn=[a[0]+h.dx*o,a[1]+h.dz*o],end=project(e.points,turn[0],turn[1]),route=[from,a,...(o?[turn]:[]),[end.x,end.z]],length=Math.abs(o)+end.distance-e.half;
        let n=0,on=0,clear=true;
        for (const p of samples(route,1)) {
          if (p.s<1.6) continue;
          if (Math.hypot(p.x-end.x,p.z-end.z)<e.half) break;
          for (const q of [-1.2,0,1.2]) {const i=field.cell(p.x-p.dz*q,p.z+p.dx*q);if (i<0 || field.blocked[i]) {clear=false;break;}on+=field.raw[i];n++;}
          if (!clear) break;
        }
        if (!clear) continue;
        const share=n?on/n:1,score=share-length*.012-Math.abs(o)*.01+(own && e.name && nameKey(e.name)===own?.1:0);
        if ((length<9 || share>.22) && (!best || score>best.score+1e-6)) best={score,route,hit:{...end,edge:e}};
      }
    }
    return best?push(f,'garage','implied',best.route,w,snapWidth(w),{hit:best.hit,pad:[corridor([from,a],Math.max(2.7,g.width+.5)/2)]}):false;
  }
  function fromDoor(f,g) {
    const cells=[];
    for (const out of [1.4,2.6,3.8]) for (let s=-g.width/2+.6;s<=g.width/2-.6+1e-6;s+=.8) {
      const x=g.x+g.dirX*out-g.dirZ*s,z=g.z+g.dirZ*out+g.dirX*s,i=field.cell(x,z);
      if (i>=0 && !field.blocked[i]) cells.push({i,x,z,nx:g.dirX,nz:g.dirZ});
    }
    return cells.length?readDrive(tile,field,null,named.get(f.id),cells):null;
  }
  /** Nearest way to a point, weighing the street the house answers to. */
  function street(x,z,reach,{dirX=0,dirZ=0,name=null,alley=true}={}) {
    let best=null;
    for (const e of ways) {
      if (isMinor(e) && !(e.service==='alley' && alley) && e.service!=='driveway' && e.cls!=='unknown' && e.cls!=='service') continue;
      if (!overlaps(e.box,[x-reach,z-reach,x+reach,z+reach])) continue;
      const h=project(e.points,x,z);
      if (h.distance>reach) continue;
      const facing=((h.x-x)*dirX+(h.z-z)*dirZ)/(h.distance || 1);
      let score=h.distance-facing*9+(/residential|living_street|unclassified/.test(e.cls)?0:isMinor(e)?3:6);
      if (name && e.name) score+=nameKey(e.name)===name?-14:8;
      if (!best || score<best.score) best={...h,edge:e,score,facing};
    }
    return best;
  }
  /** Carries the last point of a line straight on to the centre of the way it meets. */
  function meet(points,road) {
    const end=points.at(-1),before=points.at(-2);
    let hit=null;
    for (const e of ways) {
      if (!overlaps(e.box,[end[0]-14,end[1]-14,end[0]+14,end[1]+14])) continue;
      if (isMinor(e) && e.service!=='driveway' && e.service!=='alley' && e.cls!=='unknown' && e.cls!=='service') continue;
      const h=project(e.points,end[0],end[1]),score=h.distance-(road && e.name===road.name && e.cls===road.cls?4:0);
      if (h.distance<13 && (!hit || score<hit.score)) hit={...h,edge:e,score};
    }
    if (!hit) return null;
    const l=Math.hypot(end[0]-before[0],end[1]-before[1]) || 1,ux=(end[0]-before[0])/l,uz=(end[1]-before[1])/l,cross=Math.abs(ux*hit.dz-uz*hit.dx);
    let tip=[hit.x,hit.z];
    // Straight on, if that meets the street at a fair angle.
    if (cross>.5) {
      const t=((hit.x-end[0])*hit.dz-(hit.z-end[1])*hit.dx)/(ux*hit.dz-uz*hit.dx);
      if (t>-6 && t<16) tip=[end[0]+ux*t,end[1]+uz*t];
    }
    return {points:[...points.slice(0,-1),...(cross>.5?[]:[end]),tip],hit};
  }
  function push(f,kind,source,points,house,throat,{pad=null,hit}) {
    if (!seenByAll(points) || points.length<2) return false;
    const a=points[0],b=points[1],l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1,end=points.at(-1),prev=points.at(-2),m=Math.hypot(end[0]-prev[0],end[1]-prev[1]) || 1;
    const ux=(end[0]-prev[0])/m,uz=(end[1]-prev[1])/m,half=hit.edge.half;
    // Full width by the house, its own width at the street, easing between.
    const parts=[corridor(points,Math.min(house,throat)/2)];
    if (Math.abs(house-throat)>.25) parts.push(taper(points,house,throat));
    for (let i=1;i<points.length-1;i++) parts.push(circle(points[i][0],points[i][1],Math.min(house,throat)/2,16));
    if (pad) parts.push(...pad);
    // The kerb line it comes to: the pavement's own outline, wherever that runs.
    let at=null;
    for (let i=1;outline && !at && i<points.length;i++) {
      const [p,q]=[points[i-1],points[i]],l=Math.hypot(q[0]-p[0],q[1]-p[1]) || 1;
      at=outline.enter(p,q);
      if (at) Object.assign(at,{run:at.t*l,ux:(q[0]-p[0])/l,uz:(q[1]-p[1])/l});
    }
    // A mapped private driveway is laid with the other drives, outside
    // the street/lot outline. A short connection to it needs no new curb
    // opening. Keep it only where the whole approach is clear.
    if (outline && !at && !privateJoin(kind,points,hit.edge,field)) return false;
    let opening=null,apronRegion=null,mouth={x:end[0]-ux*(half+.6),z:end[1]-uz*(half+.6),dirX:ux,dirZ:uz,width:throat+1.2};
    if (at) {
      const [tx,tz]=outline.along(at.x,at.z,at.tx,at.tz),wing=hit.edge.service==='driveway' || isMinor(hit.edge)?.6:1.15;
      const apron=apronAt({x:at.x,z:at.z,ux:at.ux,uz:at.uz,tx,tz,width:throat,wing,depth:Math.min(1.9,Math.max(.6,at.run*.6))});
      Object.assign(at,{tx,tz,depth:apron.depth});
      apronRegion=clip.polygonRegion([{outer:apron.ring}]);
      opening=clip.polygonRegion([{outer:apron.opening}]);
      mouth={x:at.x-at.ux*.6,z:at.z-at.uz*.6,dirX:at.ux,dirZ:at.uz,width:throat+1.2};
    }
    drives.push({id:f.id,kind,source,points,house,street:throat,width:throat,parts,apron:apronRegion,opening,x:a[0],z:a[1],dirX:(b[0]-a[0])/l,dirZ:(b[1]-a[1])/l,mouth,at,edge:hit.edge,garage:f.garage ?? null,home:HOME.test(f.kind)});
    return true;
  }
  /** A drive that was read, joined to the garage if its door is near. */
  function lay(f,hint,g) {
    const joined=meet(hint.points,hint.road);
    if (!joined) return g?plain(f,g):false;
    let points=joined.points,house=hint.house,pad=null;
    const start=points[0];
    if (g) {
      const gw=Math.max(2.7,g.width+.5),dx=start[0]-g.x,dz=start[1]-g.z,ahead=dx*g.dirX+dz*g.dirZ,aside=Math.abs(-dx*g.dirZ+dz*g.dirX);
      if (aside<gw*.75+1.6 && ahead>-2.5) {
        // The strip was read to the door: square it there.
        const lead=Math.min(4.6,Math.max(2.2,total(points)*.3)),at=[g.x+g.dirX*lead,g.z+g.dirZ*lead],rest=cutNear(points,at);
        pad=[corridor([[g.x-g.dirX*.4,g.z-g.dirZ*.4],at],gw/2)];
        points=[[g.x-g.dirX*.4,g.z-g.dirZ*.4],at,...rest];
        house=Math.max(Math.min(house,gw),2.7);
      } else if (Math.hypot(dx,dz)<17) {
        // The door faces another way: a spur takes cars round to it.
        const lead=[g.x+g.dirX*4.4,g.z+g.dirZ*4.4],h=project(points,lead[0],lead[1]);
        // A long spur across the lawn joins a neighbour's drive, not this house's: it has its own.
        if (h.distance>5.5) return plain(f,g);
        pad=[corridor([[g.x-g.dirX*.4,g.z-g.dirZ*.4],lead],gw/2),corridor([lead,[h.x,h.z]],Math.min(gw,3.4)/2,{cap:'round'}),circle(lead[0],lead[1],Math.min(gw,3.4)/2,16)];
      } else return plain(f,g);
    }
    if (!g || points===joined.points) {
      // Run on to the wall it was read beside.
      const s=points[0];
      points=[[s[0]-(hint.nx ?? 0)*1.1,s[1]-(hint.nz ?? 0)*1.1],...points];
    }
    return push(f,g?'garage':'wall','seen',points,house,hint.street,{pad,hit:joined.hit});
  }
  /**
   * A circular drive: a second paved strip from the same house front to the same street, joined to the first along the front.
   * Only what the photograph plainly shows, in front of this house and of no neighbour's drive.
   */
  function loop(d) {
    const b=byId.get(d.id),f=frontage.find(q=>q.id===d.id);
    if (!b || !f) return;
    const {x:kx,z:kz,ux,uz}=d.at,tx=-uz,tz=ux,at=(x,z)=>{const i=field.cell(x,z);return i<0 || field.blocked[i]?-1:field.raw[i];};
    let lo=Infinity,hi=-Infinity,front=Infinity;
    for (const [x,z] of b.outer) {const s=(x-kx)*tx+(z-kz)*tz,t=(kx-x)*ux+(kz-z)*uz;lo=Math.min(lo,s);hi=Math.max(hi,s);front=Math.min(front,t);}
    const depth=front-1.2;
    if (depth<7 || depth>26 || hi-lo<9) return;
    // Mean of what is paved over a strip from a to b, 2.4 m wide, and of the turf either side; -1 where a building or water lies on it.
    const strip=(ax,az,bx,bz,side=3.4)=>{
      const l=Math.hypot(bx-ax,bz-az),vx=(bx-ax)/l,vz=(bz-az)/l;let on=0,off=0,n=0,low=1;
      for (let t=.5;t<l;t+=1) {
        let row=0;
        for (const o of [-1,0,1]) {const v=at(ax+vx*t-vz*o,az+vz*t+vx*o);if (v<0) return null;row+=v/3;}
        on+=row;low=Math.min(low,row);n++;
        for (const o of [-side,side]) off+=Math.max(0,at(ax+vx*t-vz*o,az+vz*t+vx*o))/2;
      }
      return n?{on:on/n,off:off/n,low}:null;
    };
    let best=null;
    for (let s=lo+1.5;s<=hi-1.5;s+=.5) {
      if (Math.abs(s)<8) continue;
      const ex=kx+tx*s,ez=kz+tz*s,hx=ex-ux*depth,hz=ez-uz*depth;
      if (drives.some(o=>o!==d && o.at && Math.hypot(o.at.x-ex,o.at.z-ez)<5)) continue;
      const leg=strip(ex,ez,hx,hz),band=strip(kx-ux*depth,kz-uz*depth,hx,hz,0);
      if (!leg || !band || leg.on<.7 || leg.low<.5 || leg.on-leg.off<.25 || band.on<.6) continue;
      // What makes it a loop: the island the two legs and the front walk enclose is plainly not paved, at a third and two thirds of the way in.
      const a=Math.min(0,s)+2.6,c=Math.max(0,s)-2.6;
      if (c-a<3) continue;
      const island=[.33,.66].map(f=>strip(kx+tx*a-ux*depth*f,kz+tz*a-uz*depth*f,kx+tx*c-ux*depth*f,kz+tz*c-uz*depth*f,0));
      if (island.some(q=>!q || q.on>.3)) continue;
      if (!best || leg.on+band.on>best.v) best={v:leg.on+band.on,s,ex,ez,hx,hz};
    }
    if (!best) return;
    const end=project(d.edge.points,best.ex,best.ez),joint=[kx-ux*depth,kz-uz*depth];
    push({...f,id:`${d.id}:loop`},'loop','seen',[[best.hx,best.hz],[best.ex,best.ez],[end.x,end.z]],3,snapWidth(3),
      {pad:[corridor([joint,[best.hx,best.hz]],1.5,{cap:'round'})],hit:{...end,edge:d.edge}});
  }
  /** No picture to go by: straight out of the door, then square to the street. */
  function plain(f,g) {
    const best=street(g.x,g.z,52,{dirX:g.dirX,dirZ:g.dirZ,name:named.get(f.id)});
    if (!best || best.facing<.1 && best.distance>26 || isMinor(best.edge) && best.distance>24) return false;
    const w=Math.max(2.7,g.width+.5),start=[g.x-g.dirX*.4,g.z-g.dirZ*.4],lead=Math.min(5.5,best.distance*.4),a=[g.x+g.dirX*lead,g.z+g.dirZ*lead],end=project(best.edge.points,a[0],a[1]);
    const throat=best.distance>22?Math.min(w,4.2):w;
    return push(f,'garage','implied',[start,a,[end.x,end.z]],w,snapWidth(throat),{hit:{...end,edge:best.edge}});
  }
  /** A house with no garage in a neighbourhood of drives: along its clearer side wall. */
  function beside(f,b,hint) {
    // Where an alley runs behind the lots, cars come in from it: no drive is laid across the front lawn.
    const cx=(b.box[0]+b.box[2])/2,cz=(b.box[1]+b.box[3])/2;
    if (ways.some(e=>e.service==='alley' && overlaps(e.box,[cx-38,cz-38,cx+38,cz+38]) && project(e.points,cx,cz).distance<38)) return false;
    // Lots laid out before cars came mostly have none, unless the picture hints at one.
    if (tile.housing?.at?.(cx,cz)?.year<1925 && !(hint?.share>.4)) return false;
    const d=f.door ?? {x:cx,z:cz,dirX:0,dirZ:0},best=street(d.x,d.z,46,{dirX:d.dirX,dirZ:d.dirZ,name:named.get(f.id),alley:false});
    if (!best || best.distance<6) return false;
    const ux=best.dx,uz=best.dz,nx=(best.x-d.x)/best.distance,nz=(best.z-d.z)/best.distance;
    let lo=Infinity,hi=-Infinity,front=-Infinity,back=Infinity;
    for (const [x,z] of b.outer) {const s=(x-d.x)*ux+(z-d.z)*uz,t=(x-d.x)*nx+(z-d.z)*nz;lo=Math.min(lo,s);hi=Math.max(hi,s);front=Math.max(front,t);back=Math.min(back,t);}
    const options=[];
    for (const s of [lo-1.9,hi+1.9]) {
      let v=0,clear=true;
      const from=front-Math.min(4.5,(front-back)*.5),line=[[d.x+ux*s+nx*from,d.z+uz*s+nz*from],[d.x+ux*s+nx*best.distance,d.z+uz*s+nz*best.distance]];
      for (const p of samples(line,1)) for (const o of [-1.2,0,1.2]) {
        const i=field.cell(p.x-p.dz*o,p.z+p.dx*o);
        if (i<0 || field.blocked[i]) {clear=false;continue;}
        v+=field.raw[i];
      }
      if (clear) options.push({v:v/(best.distance+5)+(hint && Math.hypot(hint.x-line[0][0],hint.z-line[0][1])<6?.6:0)+(hashPoint(...fixedOf(b.box[0],b.box[1],tile.origin),3)%100)/400*Math.sign(s),line});
    }
    const pick=options.sort((p,q)=>q.v-p.v)[0];
    if (!pick) return false;
    const end=project(best.edge.points,pick.line[1][0],pick.line[1][1]);
    return push(f,'beside','implied',[pick.line[0],[end.x,end.z]],2.9,2.9,{hit:{...end,edge:best.edge}});
  }
}

export function privateJoin(kind,points,edge,field) {
  if (kind!=='garage' || edge.service!=='driveway' || total(points)>16) return false;
  const end=points.at(-1);
  if (project(edge.points,...end).distance>edge.half-.4) return false;
  for (const p of samples(points,.65)) {
    if (p.s<1.5) continue;
    for (const off of [-1,0,1]) {
      const i=field.cell(p.x-off*p.dz,p.z+off*p.dx);
      if (i<0 || field.blocked[i]) return false;
    }
  }
  return true;
}

/**
 * Two homes whose read drives come to the kerb at one place share that drive (the photograph shows one strip, both houses
 * answer to it): one apron and one lowered kerb, the widest throat's, kept by the drive whose id sorts first, so every tile lays the same.
 */
export function shareMouths(drives) {
  const at=drives.filter(d=>d.at && d.apron).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  for (let i=0;i<at.length;i++) {
    const a=at[i];
    if (a.shared) continue;
    for (let j=i+1;j<at.length;j++) {
      const b=at[j];
      if (b.shared || b.edge!==a.edge || Math.hypot(a.at.x-b.at.x,a.at.z-b.at.z)>Math.max(1.6,Math.min(a.street,b.street)*.5)) continue;
      if (b.street>a.street) {a.apron=b.apron;a.opening=b.opening;a.mouth=b.mouth;a.at=b.at;a.street=b.street;}
      b.apron=null;b.opening=[];b.shared=a.id;a.sharedBy=[...(a.sharedBy ?? []),b.id];
    }
  }
  return drives;
}
const total=points=>points.reduce((s,p,i)=>i?s+Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1]):0,0);
/** A strip whose width eases from w0 to w1 over its middle. */
function taper(points,w0,w1) {
  const list=samples(points,.9),end=list.at(-1).s,left=[],right=[];
  for (const p of list) {
    const k=Math.max(0,Math.min(1,(p.s/end-.22)/.46)),h=(w0+(w1-w0)*k*k*(3-2*k))/2;
    left.push([p.x-p.dz*h,p.z+p.dx*h]);right.push([p.x+p.dz*h,p.z-p.dx*h]);
  }
  return clip.polygonRegion([{outer:[...left,...right.reverse()]}]);
}
/** The rest of a line beyond the place nearest to a point. */
function cutNear(points,[x,z]) {
  const h=project(points,x,z),rest=[];
  let run=0;
  for (let i=1;i<points.length;i++) {
    run+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
    if (run>h.s+2.2) rest.push(points[i]);
  }
  return rest.length?rest:[points.at(-1)];
}

/** A walk from a recessed door turns only once it has cleared the garage.
 * Project onto the drive in front of the door, never the pad under its sill. */
export function turnByGarage(b,d,g,half) {
  if (!g || d.dirX*g.dirX+d.dirZ*g.dirZ<.95) return b;
  const reach=(g.x-b[0])*d.dirX+(g.z-b[1])*d.dirZ+half+.65;
  if (reach<=0 || reach>9) return b;
  return [b[0]+d.dirX*reach,b[1]+d.dirZ*reach];
}

/** Front walks of homes, and of doors that say where theirs goes: door to the drive beside it, else to the street. Their middle lines stay on tile.frontLines. */
export function planWalks(tile,edges) {
  const out=[],mine=new Map();
  // Their own lines too: the joints of a walk run across it (laid.js).
  const lay=(points,half)=>{out.push(corridor(points,half,{cap:'round'}));(tile.frontLines ??=[]).push({points,half});};
  tile.frontLines=[];
  for (const d of tile.drivePlan?.drives ?? []) if (!mine.has(d.id)) mine.set(d.id,d);
  // Asked for every door of the neighbourhood: the streets are picked out once, and by a door only their boxes are read.
  const streets=edges.filter(e=>!isMinor(e) && !e.freeway),boxes=new Float64Array(streets.length*4);
  streets.forEach((e,i)=>boxes.set(e.box,i*4));
  for (const f of tile.buildingPlan?.frontage ?? []) {
    for (const d of f.doors?.length?f.doors:f.door?[f.door]:[]) {
      if (!d.path && !isHome(f)) continue; // streetscape/door-ways.js
      const s=d.walk ?? d,a=[s.x+d.dirX*.1,s.z+d.dirZ*.1],drive=mine.get(f.id),half=(d.walk?.width ?? 1.2)/2;
      if (d.path) {
        if (Math.hypot(d.path[0]-a[0],d.path[1]-a[1])>.1) lay([a,d.path],half);
        continue;
      }
      const b=turnByGarage([s.x+d.dirX*1.8,s.z+d.dirZ*1.8],d,drive && f.kind==='house'?f.garage:null,half);
      if (drive) {
        const p=drive.points,h=project(p.length>2?p.slice(0,3):p,b[0],b[1]);
        if (h.distance<15) {
          // Out of the door, then across to the drive, square to it.
          const t=Math.max(0,(h.x-b[0])*d.dirX+(h.z-b[1])*d.dirZ),c=[b[0]+d.dirX*t,b[1]+d.dirZ*t];
          lay([a,b,...(t>.6 && t<9?[c]:[]),[h.x,h.z]],half);
          continue;
        }
      }
      let best=null;
      for (let i=0,o=0;i<streets.length;i++,o+=4) {
        if (!(boxes[o]<d.x+30 && boxes[o+1]<d.z+30 && boxes[o+2]>d.x-30 && boxes[o+3]>d.z-30)) continue;
        const h=project(streets[i].points,b[0],b[1]);
        if (h.distance<26 && (!best || h.distance<best.distance) && (h.x-b[0])*d.dirX+(h.z-b[1])*d.dirZ>0) best=h;
      }
      if (best) lay([a,b,[best.x,best.z]],half);
    }
  }
  return out;
}

/** Every dwelling near the tile and whether it has a drive, for curb parking. */
export function homesOf(tile) {
  const own=new Set((tile.drivePlan?.drives ?? []).map(d=>d.id));
  return (tile.buildingPlan?.frontage ?? []).filter(f=>/^(house|mobilehome|rowhouse|townhouse|tripledecker|apartment)$/.test(f.kind)).map(f=>{
    const a=f.door ?? f.garage ?? tile.buildingPlan.byId?.get(f.id)?.reg;
    return a && {x:a.x ?? a.cx,z:a.z ?? a.cz,drive:own.has(f.id),year:tile.housing?.at?.(a.x ?? a.cx,a.z ?? a.cz)?.year};
  }).filter(Boolean);
}
