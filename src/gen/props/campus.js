// What people find along the walks of a campus, a hospital and a town park, by rule where the map has none: lamps along one side of
// the walks, a bench and a bin now and then, cycle hoops and a name board where a walk ends at a door, help points on a university's grounds,
// and three flags before the hall where a place is run from. A walk is one line in every tile that holds it, and what stands too near another
// of its kind yields by a number fixed to its own spot, so tiles agree.
import {hashPoint,hashString} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {lengthOf,pointAt,project} from '../../core/line.js';
import {insidePolygon,overlaps} from '../../data/geography.js';
import {groundsOf,laidWalk} from '../ground/tended.js';
import {BUILD} from '../landmarks/structures.js';
import {box} from '../buildings/mesh.js';
import {FINISH} from '../buildings/style.js';
import {lettering} from '../buildings/signs.js';
import {plain} from '../brands/names.js';

const GAP=31,APART=23,LIT=24;                      // metres: lamp to lamp along a walk, lamp to lamp of any walk, no lamp of ours this near a mapped one
const OFF={on:['ground','hard','gravel']};           // beside the walk, never on it
const RUN=/\b(administration|old main|main building|student (union|center)|memorial union|city hall|town hall|village hall|court ?house|capitol|county (building|government center)|medical center|hospital)\b/i;
export const BOARDS=[[.018,.03,.06],[.02,.045,.03],[.075,.012,.02],[.022,.022,.024]],PAINT=[FINISH.metal,0];

/** Stations along a walk, evenly spaced and the same from either end. */
export function stations(length,gap=GAP) {
  const n=Math.round(length/gap);
  return Array.from({length:n},(_,i)=>length/n*(i+.5));
}
/** Of candidates {x,z,rank}, those that no better one within `apart` metres outranks: decided from the neighbourhood alone. */
export function thin(list,apart) {
  return list.filter(a=>!list.some(b=>b!==a && (b.rank>a.rank || b.rank===a.rank && (b.x-a.x || b.z-a.z)>0) && (a.x-b.x)**2+(a.z-b.z)**2<apart*apart));
}
/** Where walks end at a wall: {x,z on the wall, nx,nz out of it, b}. */
export function wallEnds(lines,buildings) {
  const out=[];
  for (const l of lines) for (const end of [l.path.points[0],l.path.points.at(-1)]) {
    let best=null;
    for (const b of buildings) {
      if (!overlaps(b.box,[...end,...end],2.5)) continue;
      const r=b.outer;
      for (let i=0,j=r.length-1;i<r.length;j=i++) {
        const [ax,az]=r[j],dx=r[i][0]-ax,dz=r[i][1]-az,len=Math.hypot(dx,dz) || 1,t=((end[0]-ax)*dx+(end[1]-az)*dz)/len;
        if (len<4 || t<0 || t>len) continue;
        const x=ax+dx/len*t,z=az+dz/len*t,d=Math.hypot(end[0]-x,end[1]-z);
        if (d>2.4 || best && best.d<=d) continue;
        const s=insidePolygon(x-dz/len*.3,z+dx/len*.3,b)?-1:1;
        best={d,x,z,nx:-dz/len*s,nz:dx/len*s,b};
      }
    }
    if (best) out.push(best);
  }
  return out;
}

export function campusFurniture(put,sink) {
  const {tile}=put,{vectors}=tile,at=groundsOf(vectors),reach=tile.bounds.map((v,i)=>i<2?v-46:v+46),near=(x,z)=>x>reach[0] && z>reach[1] && x<reach[2] && z<reach[3];
  const lines=(tile.walkPlan?.lines ?? []).filter(l=>!l.crossing && l.kind==='walk' && laidWalk(l.path) && overlaps(l.path.box,reach));
  if (!lines.length || !(vectors.zones?.length || vectors.land?.length)) return;
  const dice=(x,z,salt)=>hashPoint(...fixedOf(x,z,tile.origin).map(v=>Math.round(v*2)),salt)/4294967296;
  const mapped=(kind,x,z,r)=>(vectors.landmarks ?? []).some(f=>f.kind===kind && f.point && Math.hypot(f.point[0]-x,f.point[1]-z)<r);
  const beside=(p,side,off)=>[p.x-p.dz*side*off,p.z+p.dx*side*off,-p.dz*side,p.dx*side];

  const doors=doorsOf(lines,vectors,at,near);
  for (const d of doors) {
    if (!d.first) continue;
    const {x,z,nx,nz,b,ground}=d,ux=-nz,uz=nx,yaw=Math.atan2(nx,nz),spot=(u,o)=>[x+ux*u+nx*o,z+uz*u+nz*o];
    const name=plain(b.name ?? ''),side=dice(x,z,31)<.5?1:-1;
    if (name && ground.kind!=='park') for (const [u,o] of [[2.6,6.5],[-2.6,6.5],[3,4.6],[-3,4.6],[3.4,9],[-3.4,9],[4.6,6],[-4.6,6],[6,4],[-6,4]]) {
      const s=spot(u*side,o);
      if (put.fits('sign.hall',...s,yaw,OFF)) {board(put,sink,s,yaw,name,hashString(ground.id));break;}
    }
    if (RUN.test(b.name ?? '') || /^(townhall|city_hall|courthouse|capitol)$/.test(b.kind)) flags(put,sink,spot,side);
    if (!mapped('bicycle_parking',x,z,45) && dice(x,z,37)<(ground.kind==='college'?.85:.5)) for (const [u,o] of [[5.4,2],[-5.4,2],[7.5,2],[-7.5,2],[5.4,3.4],[-5.4,3.4]]) {
      const s=spot(u*side,o);
      if (!put.fits('rack.row',...s,yaw,OFF)) continue;
      put.place('rack.row',s,yaw,{tint:dice(Math.floor(x/400),0,41)<.4?[.75,.86,1.1]:[1,1,1]},0);
      const r=[[-1.8,0],[-.9,0],[0,0],[.9,0],[1.8,0]];
      if (put.own(...s)) for (const [a] of r) put.pole(s[0]+ux*a,s[1]+uz*a,.2,.8,'rack.row');
      break;
    }
  }

  // Lamps: candidates of every walk in reach, then the nearest neighbours yield. A walk beside a street has the street's own lamps.
  const lamps=[],seats=[];
  const walks=new Map();
  for (const l of lines) if (!l.beside && l.path.cls!=='steps') {const k=l.whole ?? l.points;if (walks.has(k)) walks.get(k).push(l);else walks.set(k,[l]);}
  for (const [points,parts] of walks) {
    const length=lengthOf(points),l=parts[0];
    if (length<GAP*.75) continue;
    const phase=hashString(String(l.path.id));
    stations(length).forEach((s,i)=>{
      const p=pointAt(points,s),half=halfAt(parts,p);
      if (!near(p.x,p.z)) return;
      const ground=at(p.x,p.z);
      if (!ground || ground.kind==='school') return;
      const rank=dice(p.x,p.z,43)+(half>1.3?1:0)+Math.min(1,length/400);
      lamps.push({x:p.x,z:p.z,p,side:phase&1?1:-1,half,rank,ground});
      if ((i+(phase>>>3))%3===0) seats.push({x:p.x,z:p.z,p,side:phase&1?-1:1,half,rank,ground});
    });
  }
  const streetLamps=vectors.streetLamps ?? [];
  for (const q of thin(lamps,APART)) {
    if (streetLamps.some(([x,z])=>(x-q.x)**2+(z-q.z)**2<LIT*LIT)) continue;
    const kind=walkLamp(q.ground);
    for (const side of [q.side,-q.side]) {
      const [x,z,ox,oz]=beside(q.p,side,q.half+.75),s=put.settle(kind,x,z,ox,oz,{max:1.6,...OFF});
      if (!s || !put.clear(...s,3)) continue;
      put.place(kind,s,Math.atan2(-ox,-oz),{},.08,3.6);
      if (q.ground.kind==='college' && q.half>1.3 && dice(q.x,q.z,47)<.55) banners(put,s,Math.atan2(q.p.dx,q.p.dz),q.ground,kind);
      break;
    }
  }
  for (const q of thin(seats,40)) {
    const p=pointAt([[q.p.x,q.p.z],[q.p.x+q.p.dx*8,q.p.z+q.p.dz*8]],5),[x,z,ox,oz]=beside(p,q.side,q.half+.85),yaw=Math.atan2(-ox,-oz);
    if (mapped('bench',x,z,30)) continue;
    const s=put.settle('bench',x,z,ox,oz,{yaw,max:1.2,...OFF});
    if (!s) continue;
    put.place('bench',s,yaw,{},.4,1);
    const b=[s[0]+p.dx*1.75,s[1]+p.dz*1.75];
    if (!mapped('waste_basket',...b,30) && put.fits('bin',...b,yaw,OFF)) put.place('bin',b,yaw,{},.3,1);
  }
  for (const q of thin(lamps.filter(q=>q.ground.kind==='college'),150)) {
    const [x,z,ox,oz]=beside(q.p,-q.side,q.half+.7),s=put.settle('help.point',x,z,ox,oz,{max:1.6,...OFF});
    if (s) put.place('help.point',s,Math.atan2(-ox,-oz),{},.2,2.7);
  }
}
/** A pair of cloths in the colours of the place, either side of the post, square to the walk. */
function banners(put,at,yaw,ground,kind) {
  if (!put.own(...at)) return;
  const c=BOARDS[hashString(ground.id)%BOARDS.length],k=Math.max(...c);
  put.rows.add('banner.pair',at[0],put.tile.height(...at)-(kind==='lamp.acorn'?.55:0),at[1],yaw,{tint:c.map(v=>k<.03?.25:Math.min(1,.16+v/k*.84))});
}
// The walk's half width there: it is laid in stretches (streetscape/walk-widths.js).
function halfAt(parts,p) {
  if (parts.length<2) return parts[0].half;
  let best=Infinity,half=0;
  for (const l of parts) {const d=project(l.points,p.x,p.z)?.distance ?? Infinity;if (d<best-.01) {best=d;half=l.half;}}
  return half;
}
/** One pattern of lamp to a place. */
export const walkLamp=ground=>hashString(ground.id)%5<2 && ground.kind!=='medical'?'lamp.acorn':'lamp.walk';

// The doors of public buildings: where the walks end, else as the building's own plan has them. `first`: the one that carries the board.
function doorsOf(lines,vectors,at,near) {
  const list=wallEnds(lines,(vectors.nearBuildings ?? []).filter(b=>b.outer && b.area>=380 && !(b.minHeight>1))).filter(d=>near(d.x,d.z));
  for (const d of list) d.ground=at(d.x+d.nx*3,d.z+d.nz*3) ?? at(d.x,d.z);
  const out=list.filter(d=>d.ground),by=new Map();
  for (const d of out) {const o=by.get(d.b.id);if (!o || Math.round(d.x*10)<Math.round(o.x*10) || Math.round(d.x*10)===Math.round(o.x*10) && d.z<o.z) by.set(d.b.id,d);}
  for (const d of by.values()) d.first=true;
  return out;
}

/** Two posts and a board with the hall's own name, facing whoever comes up the walk. */
function board(put,sink,spot,yaw,name,seed) {
  const words=name.split(' '),half=Math.ceil(name.length/2);
  let rows=[name];
  if (name.length>15 && words.length>1) {let i=1;while (i<words.length-1 && words.slice(0,i).join(' ').length<half) i++;rows=[words.slice(0,i).join(' '),words.slice(i).join(' ')];}
  if (rows.some(r=>r.length>24)) return;
  if (!put.reserve('sign.hall',spot,yaw)) return;
  const {tile}=put,[x,z]=spot,g=tile.height(x,z),fx=Math.sin(yaw),fz=Math.cos(yaw),F=(s,y,o=0)=>[x+fz*s+fx*o,g+y,z-fx*s+fz*o],colour=BOARDS[seed%BOARDS.length];
  sink.own(`b:hall-${Math.round(x*4)},${Math.round(z*4)}`,'metal');
  const b=sink.buf('bldgTrim'),tall=rows.length>1?.72:.5;
  for (const s of [-.98,.98]) box(b,F,s-.05,s+.05,-.35,1.42,-.05,.05,[.03,.03,.032],PAINT,'d');
  box(b,F,-.93,.93,1.32-tall,1.32,-.03,.03,colour,PAINT,'');
  for (const [k,face] of [[1,F],[-1,(s,y,o=0)=>F(-s,y,-o)]]) rows.forEach((r,i)=>lettering(sink,face,0,1.32-tall/2+(rows.length>1?(.5-i)*.3:0)-.085,.17,r,[.86,.86,.82],1.7,.034,.05));
  put.colliders.push({type:'prism',kind:'sign.hall',y0:g-.3,y1:g+1.4,ring:[[-1,-.06],[1,-.06],[1,.06],[-1,.06]].map(([s,o])=>{const p=F(s,0,o);return [p[0],p[2]];}),instance:{kind:'sign.hall'}});
  sink.own('');
}
function flags(put,sink,spot,side) {
  for (const [u,o] of [[6.5,9],[-6.5,9],[8.5,7],[-8.5,7],[7,13],[-7,13]]) {
    const row=[-2.3,0,2.3].map(d=>spot(u*side+d,o));
    if (!row.every(s=>put.fits('flag.row',...s,0,OFF)) || (put.tile.vectors.landmarks ?? []).some(l=>l.kind==='flagpole' && l.box && Math.hypot(row[1][0]-l.box[0],row[1][1]-l.box[1])<45)) continue;
    row.forEach((s,i)=>{if (put.reserve('flag.row',s)) BUILD.flagpole(sink,{height:i===1?10.5:9,seed:7+hashPoint(...fixedOf(...row[1],put.tile.origin).map(Math.round),3)%600,field:[ '#1d3160',null,'#d9d8d2'][i]},...s,put.tile.height(...s));});
    return;
  }
}
