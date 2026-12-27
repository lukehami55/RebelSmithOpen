// Farm fences: they follow the line between the strip a country road owns and the land behind it, open where a drive comes through, turn in
// where that land ends, and stop for homes, walks, water and other roads. Tiles own posts and panels by place, and both sides of a border
// come to the same ones: every choice hangs on places fixed to the Earth and on what both of them know.
import {project,samples} from '../../core/line.js';
import {fixedOf} from '../../core/fixed.js';
import {hashPoint} from '../../core/rng.js';
import {overlaps} from '../../data/geography.js';
import {ditched} from '../roads/ditches.js';
import {VERGE,isHome} from '../rural/set-back.js';
import {spaceOf} from '../../world/clearance.js';
import {canopyOf} from '../vegetation/read.js';
import {KINDS,fencedShare,kindOf,landOf} from './land.js';

const STEP=2,SEEN=58,NEAR=13,YARD=36,LEAST=22,HOLDING=290,RANCH=820,LEG=56;
const unit=(seed,salt)=>(hashPoint(seed,salt,77)%4096)/4096;
/** A country road land is fenced off from: one without kerbs or walks, or a freeway in open country. */
export const country=e=>ditched(e) || e.freeway && e.rural && !e.link && !e.bridge && !e.tunnel;
const roadside=e=>Math.max((VERGE[e.cls] ?? 10)+(e.freeway?6:0),e.half+4.2);

/** Posts where a line crosses the ruled lines of the Earth that lie most nearly across it: the same ones whoever walks it, and from either end. */
export function postsAlong(points,step,origin) {
  const out=[];
  for (let i=1;i<points.length;i++) {
    const [ax,az]=points[i-1],[bx,bz]=points[i];
    if (Math.hypot(bx-ax,bz-az)<1e-6) continue;
    // One of four rulings, an eighth of a turn apart.
    const turn=((Math.round(Math.atan2(bz-az,bx-ax)/(Math.PI/4))%4)+4)%4,c=Math.cos(turn*Math.PI/4),s=Math.sin(turn*Math.PI/4);
    const [au,av]=fixedOf(ax,az,origin),[bu,bv]=fixedOf(bx,bz,origin),p=(au*c+av*s)/step,q=(bu*c+bv*s)/step,list=[];
    for (let k=Math.ceil(Math.min(p,q));k<=Math.max(p,q);k++) list.push((k-p)/(q-p));
    for (const t of list.sort((a,b)=>a-b)) if (t>=0 && t<1) out.push({x:ax+(bx-ax)*t,z:az+(bz-az)*t,i:i-1+t,o:au+(bu-au)*t+(av+(bv-av)*t)*.37});
  }
  // Where one ruling gives way to the next two may fall together: the western stays.
  return out.filter((p,k)=>![out[k-1],out[k+1]].some(q=>q && q.o<p.o && Math.hypot(p.x-q.x,p.z-q.z)<step*.4));
}

/** Joins the lines that go on where one stretch of road ends and the next begins, and those that meet at the corner of two roads. */
export function joined(lines) {
  const list=lines.slice(),flip=l=>({...l,points:l.points.toReversed(),start:l.end,end:l.start,first:l.last,last:l.first});
  for (let i=0;i<list.length;i++) for (let j=0;j<list.length;j++) {
    let a=list[i],b=list[j];
    if (i===j || !a || !b || a.kind!==b.kind) continue;
    let best=null;
    for (const [p,q] of [[a,b],[a,flip(b)],[flip(a),b]]) if ((p.end===null || p.end==='road') && (q.start===null || q.start==='road')) {
      const e=p.points.at(-1),f=q.points[0],d=Math.hypot(e[0]-f[0],e[1]-f[1]);
      if (d<7 && (!best || d<best.d)) best={d,p,q,corner:p.end==='road' && q.start==='road' && [(e[0]+f[0])/2,(e[1]+f[1])/2,1]};
    }
    if (!best) continue;
    const {p,q,corner}=best;
    list[i]={...p,end:q.end,last:q.last,points:[...p.points,...corner?[corner]:[],...q.points.slice(best.d<.5?1:0)]};list[j]=null;j=-1;
  }
  return list.filter(Boolean);
}

/** What lies behind a point of the line, looked at past the strip the survey's coarse cells still count to the road. The survey calls a wooded
 *  bank or an overgrown lot pasture as soon as its cell is half open: the crowns the photograph shows there have the last word. */
function behind(land,x,z,nx,nz,arid,crowned) {
  const votes=new Map();
  for (const d of [14,26,40]) {const k=land?landOf(land(x+nx*d,z+nz*d)):arid?'range':null;if (k) votes.set(k,(votes.get(k) ?? 0)+(d===26?1.5:1));}
  let best=null,most=0;
  for (const [k,n] of votes) if (n>most) {best=k;most=n;}
  if (best==='pasture' || best==='hay' || best==='range') {let trees=0;for (const d of [3,8,13,18,24]) if (crowned(x+nx*d,z+nz*d)) trees++;if (trees>2) return 'woods';}
  return best;
}

/** [{kind,land,seed,points,posts:[{x,z,stout}],spans:[{a,b,gate}]}] */
export function farmFences(tile) {
  const net=tile.network;
  if (!net || !tile.surfaceAt) return [];
  const [w,n,e,s]=tile.bounds,roads=net.edges.filter(q=>!q.foot && q.points?.length>1),mine=roads.filter(q=>country(q) && overlaps(q.box,tile.bounds,45));
  if (!mine.length) return [];
  const {origin,region,land}=tile,arid=Boolean(region?.arid),biome=region?.biome,space=spaceOf(tile);
  const minor=q=>q.service || q.cls==='service' || q.cls==='track' || q.cls==='unknown',big=roads.filter(q=>!minor(q)),small=roads.filter(minor);
  const homes=(tile.vectors.nearBuildings ?? []).filter(b=>b.box && b.outer?.length>2 && (b.minHeight ?? 0)<2).map(b=>({box:b.box,keep:isHome(b)?YARD:9}));
  const ways=[...small.map(q=>({box:q.box,points:q.points,reach:q.half+1.3,home:q.service==='driveway'})),
    ...(tile.drivePlan?.drives ?? []).map(d=>{const xs=d.points.map(p=>p[0]),zs=d.points.map(p=>p[1]);return {box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],points:d.points,reach:(d.street ?? 3)/2+1.2,home:true};})];
  const canopy=tile.imagery?canopyOf(tile):null,crowned=(x,z)=>{const k=canopy?canopy.grid.index(x,z):-1;return k>=0 && Boolean(canopy.seg.mask[k]);};
  const inTile=(x,z,m)=>x>w-m && x<e+m && z>n-m && z<s+m;
  const taken=(x,z)=>homes.some(({box:b,keep})=>x>b[0]-keep && x<b[2]+keep && z>b[1]-keep && z<b[3]+keep);
  const crossing=(x,z)=>ways.find(q=>x>q.box[0]-q.reach && x<q.box[2]+q.reach && z>q.box[1]-q.reach && z<q.box[3]+q.reach && project(q.points,x,z).distance<q.reach);
  // Asked only where this tile knows the ground: a border's posts stand within that on both sides of it.
  const open=(x,z)=>{
    if (!inTile(x,z,NEAR)) return true;
    const spot={x,z,r:.12};
    return !space.surface('fence',spot,{on:['ground','dirt','gravel'],road:.8,soft:.8}) && !space.standing('fence',spot,{gap:.5,y1:1.3,owner:'farm'});
  };
  const holding=(x,z,nx,nz)=>{const [u,v]=fixedOf(x+nx*34,z+nz*34,origin),q=arid || biome==='plains'?RANCH:HOLDING;return hashPoint(Math.floor(u/q),Math.floor(v/q),431);};
  const lines=[];
  for (const edge of mine) {
    const off=roadside(edge),all=samples(edge.points,STEP),rivals=big.filter(q=>q!==edge && overlaps(q.box,edge.box,off+q.half+8));
    for (const side of edge.freeway && edge.oneway?[1]:[-1,1]) {
      let run=null,before=null;
      const end=why=>{if (run) {if (run.lapse) run.points.length-=Math.min(run.points.length-1,Math.round(run.lapse/STEP));run.end=why;lines.push(run);}run=null;before=why;};
      for (const p of all) {
        const nx=-p.dz*side,nz=p.dx*side,x=p.x+nx*off,z=p.z+nz*off;
        if (!inTile(x,z,SEEN)) {end(null);continue;}
        // Inside a bend, at a crossing, between two carriageways: nearer to a road than its own strip is wide.
        if (project(edge.points,x,z).distance<off-.3 || near(rivals,x,z)) {end('road');continue;}
        const seed=holding(x,z,nx,nz),kind=taken(x,z)?'built':behind(land,x,z,nx,nz,arid,crowned),fenced=kind && unit(seed,1)<fencedShare(kind,biome);
        if (!fenced) {
          // A cell or two of something else amid a pasture (a pond, a copse) does not end its fence.
          if (run && kind && kind!=='built' && (run.lapse=(run.lapse ?? 0)+STEP)<34) run.points.push([x,z]);
          else end(kind==='built'?'yard':'land');
          continue;
        }
        const type=kindOf(biome,unit(seed,2),kind);
        if (run && run.seed!==seed && type!==run.kind) {run.lapse=0;run.points.push([x,z]);end('next');}
        run??={seed,land:kind,kind:type,first:[nx,nz],start:before,points:[]};
        run.lapse=0;run.points.push([x,z]);run.last=[nx,nz];
      }
      end(null);
    }
  }
  const out=[];
  for (const line of joined(lines)) {
    // An end still loose within what both tiles know is an end; at the rim of it the fence just goes on.
    const goes=(why,[x,z])=>why===null && !inTile(x,z,SEEN-5),head=!goes(line.start,line.points[0]),tail=!goes(line.end,line.points.at(-1));
    if (line.points.length<3 || line.points.length*STEP<LEAST && head && tail) continue;
    const spec=KINDS[line.kind],legs=[],[p0,p1]=line.points,turn=(p1[0]-p0[0])*line.first[1]-(p1[1]-p0[1])*line.first[0]>0?1:-1;
    // Where the land ends the fence turns in and goes on along the side of it.
    for (const [why,at,[nx,nz]] of [[line.start,line.points[0],line.first],[line.end,line.points.at(-1),line.last]]) if (why==='land' || why==='yard') {
      const leg=[at];
      for (let d=STEP;d<=LEG;d+=STEP) {
        const x=at[0]+nx*d,z=at[1]+nz*d,k=land?landOf(land(x,z)):null;
        if (!inTile(x,z,SEEN) || k==='wet' || homes.some(({box:b})=>x>b[0]-5 && x<b[2]+5 && z>b[1]-5 && z<b[3]+5) || near(big,x,z)) break;
        leg.push([x,z]);
      }
      if (leg.length>7) legs.push(leg);
    }
    for (const [i,points] of [line.points,...legs].entries()) {
      const fence={kind:line.kind,land:line.land,seed:line.seed,turn,posts:[],spans:[]},stout=[];
      points.forEach((p,k)=>{if (p[2]) stout.push({x:p[0],z:p[1],i:k,stout:true});});
      // The corner a leg starts from stands already.
      if (i || head) stout.push({x:points[0][0],z:points[0][1],i:0,stout:true,there:Boolean(i) || line.start==='next'});
      if (i || tail) stout.push({x:points.at(-1)[0],z:points.at(-1)[1],i:points.length-1,stout:true});
      const posts=postsAlong(points,spec.step,origin).filter(p=>!stout.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<spec.step*.45)).map(p=>{
        // Set by hand: a few centimetres out of the line.
        const [u,v]=fixedOf(p.x,p.z,origin),h=hashPoint(Math.round(u),Math.round(v),19);
        return {...p,x:p.x+((h&15)/15-.5)*.14,z:p.z+((h>>4&15)/15-.5)*.14,h};
      }).concat(stout).sort((a,b)=>a.i-b.i);
      let prior=null,cut=null;
      for (const p of posts) {
        const way=crossing(p.x,p.z);
        if (way || !open(p.x,p.z)) {if (i && fence.spans.length) break;cut=way?{way}:cut ?? {};continue;}
        if (prior) {
          const x=(p.x+prior.x)/2,z=(p.z+prior.z)/2,l=Math.hypot(p.x-prior.x,p.z-prior.z),way=cut?cut.way:crossing(x,z);
          if (cut || way || !open(x,z)) {
            p.stout=prior.stout=true;
            // A track comes through: a gate stands open where it is one gate wide.
            if (way && !way.home && l<13) fence.spans.push({a:[prior.x,prior.z],b:[p.x,p.z],gate:'open'});
          } else if (l<spec.step*2.6) fence.spans.push({a:[prior.x,prior.z],b:[p.x,p.z],h:p.h ?? 0});
        } else if (cut) p.stout=true;
        fence.posts.push(p);prior=p;cut=null;
      }
      if (cut && prior) prior.stout=true;
      // A panel or two left between a drive and a bush are not worth a farmer's while; a leg that never got going neither.
      for (let from=0,k=1;k<=fence.spans.length;k++) {
        const q=fence.spans[k-1],r=fence.spans[k];
        if (r && !r.gate && !q.gate && Math.hypot(r.a[0]-q.b[0],r.a[1]-q.b[1])<.01) continue;
        const [a,b]=[fence.spans[from],q];
        if (Math.hypot(a.a[0]-b.b[0],a.a[1]-b.b[1])<11 && inTile(...a.a,NEAR-6) && inTile(...b.b,NEAR-6)) for (let j=from;j<k;j++) fence.spans[j].drop=true;
        from=k;
      }
      if (i && fence.spans.length && Math.hypot(fence.spans[0].a[0]-points[0][0],fence.spans[0].a[1]-points[0][1])>.01) continue;
      fence.spans=fence.spans.filter(q=>!q.drop);
      const held=(p,q)=>p.x===q[0] && p.z===q[1];
      fence.posts=fence.posts.filter(p=>fence.spans.some(q=>held(p,q.a) || held(p,q.b)));
      // Every so often a gate into the field where nobody drives today.
      if (!i && line.land!=='woods') for (const q of fence.spans) if (!q.gate && q.h%61===7) {
        q.gate='shut';
        for (const p of fence.posts) if (p.x===q.a[0] && p.z===q.a[1] || p.x===q.b[0] && p.z===q.b[1]) p.stout=true;
      }
      if (fence.spans.length) out.push(fence);
    }
  }
  return out;
  function near(list,x,z) {return list.some(q=>x>q.box[0]-32 && x<q.box[2]+32 && z>q.box[1]-32 && z<q.box[3]+32 && project(q.points,x,z).distance<(country(q)?roadside(q):q.half+5)-.3);}
}
