// Bridge decks from structure profiles: a walkable slab clipped exactly to the tile, girders,
// parapets that open where decks join, abutment walls, bents that stand clear of what passes below.
import {MeshBuilder} from '../../core/packets.js';
import {pointAt,project,samples,slice} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {DEPTH} from '../roads/structures.js';
import {bearings,capClears,soffit,CAP_DEPTH,PAD_HEIGHT} from '../roads/soffit.js';
import {behind,outward,past,planJoints,reachOf} from '../roads/joints.js';
import {medianDecks,medianHalves} from '../roads/medians.js';
import {insideRing} from '../../world/clearance.js';
import {isMinor} from '../roads/network.js';
import {roadFinish} from '../roads/surface.js';
import {wallEdge,BARE_TOP} from '../roads/retaining.js';
import {roadLook} from '../../core/roadlook.js';
import {SpanKit} from '../roads/span-kit.js';
import {terminal} from '../roads/terminals.js';
import {deckWalks,walkStrips} from '../roads/deck-walks.js';
import * as clip from './clip.js';
import {meshRegion} from './mesh.js';

const SLAB=.3,LIP=.3,RAIL=.86,BENT=30,CLEAR=1.2,LIFT=.015;
const lift=(p,o,y)=>[p.x-p.dz*o,y,p.z+p.dx*o];

/** Plan outline of each deck over a window, less what a senior neighbour already covers. */
export function deckRegions(structures,box,middles=new Map(),joints=planJoints(structures)) {
  const list=structures.edges.filter(e=>overlaps(e.box,box,e.half+3)),out=new Map();
  const senior=(a,b)=>b.rank-a.rank || b.half-a.half || (a.id<b.id?-1:1);
  for (const edge of list.toSorted(senior)) {
    const line=edge.points,{a,b}=joints.get(edge);
    const back=(p,q,d)=>{const l=Math.hypot(p[0]-q[0],p[1]-q[1]) || 1;return [p[0]+(p[0]-q[0])/l*d,p[1]+(p[1]-q[1])/l*d];};
    const points=line.slice(),parts=[];
    // To the joint line at abutments; round where the structure carries on.
    const far=j=>Math.abs(j.k)*reachOf(edge)+1;
    if (a) points.unshift(back(line[0],line[1],far(a)));else parts.push(clip.circle(...line[0],edge.half,24));
    if (b) points.push(back(line.at(-1),line.at(-2),far(b)));else parts.push(clip.circle(...line.at(-1),edge.half,24));
    // Twin decks close together are one deck, out to the middle between them.
    let region=clip.union(clip.corridor(points,edge.half),middles.get(edge) ?? [],...parts,walkStrips(edge,points));
    for (const j of [a,b]) if (j) region=clip.subtract(region,behind(j));
    for (const [o,other] of out) {
      if (!overlaps(o.box,edge.box,o.half+edge.half)) continue;
      let lo=Infinity,hi=-Infinity;
      for (const p of samples(line,4)) {
        const q=project(o.points,p.x,p.z);
        if (q.distance<o.half+edge.half && Math.abs(structures.yAt(o,q.s)-structures.yAt(edge,p.s))<1.3) {lo=Math.min(lo,q.s-5);hi=Math.max(hi,q.s+5);}
      }
      if (hi>lo) region=clip.subtract(region,lo<=0 && hi>=o.length?other.whole:clip.intersect(other.whole,clip.corridor(slice(other.points,lo<=0?0:lo+other.lead,hi>=o.length?other.total:hi+other.lead),o.half+.05)));
    }
    out.set(edge,{region:clip.dropSmall(region,.4),whole:region,points,lead:a?far(a):0,total:edge.length+(a?far(a):0)+(b?far(b):0)});
  }
  return out;
}

/** standing: {roads:[edge], rails:[{points}], water(x,z)} for placing columns. */
export function buildDecks(tile,structures,field,standing={roads:[],rails:[]}) {
  const {bounds}=tile,[w,n,e,s]=bounds,inside=(x,z)=>x>=w && x<e && z>=n && z<s;
  const concrete=new MeshBuilder('bridge',{castShadow:true}),meshes=[],colliders=[],edges=[];
  // A parapet says how high above the deck and how far under its top each corner is, as walls and barriers do (render: gen/rails/materials.js).
  const cast=(...pts)=>{const n=concrete.count;concrete.quad(...pts);pts.forEach((p,i)=>{edges[(n+i)*2]=p[3];edges[(n+i)*2+1]=p[4];});};
  const poured=()=>{const p=concrete.packet();if (p && edges.length && roadLook('worn')) p.extra={aWallEdge:wallEdge(Array.from({length:concrete.count*2},(_,i)=>edges[i] ?? 0))};return p;};
  const rooms_=new Map(),halves=medianHalves(tile.medians).filter(m=>!m.edge.bridge || structures.has(m.edge)),joints=tile.joints ?? planJoints(structures),regions=tile.deckRegions ?? deckRegions(structures,tile.padded,medianDecks(tile.medians),joints),rect=clip.rectRegion(bounds);
  const kit=new SpanKit(inside,(x,z)=>field.base(x,z),{...standing,built:(x,z)=>tile.surfaceAt?.(x,z)==='building'});
  const ending={own:inside,base:(x,z)=>field.base(x,z),concrete,kit,solid,guards:tile.vectors?.guards,state:(x,z)=>tile.housing?.at(x,z)?.state,blocked:(x,z)=>/road|parking|driveway|sidewalk|path|water|building|hard|ballast/.test(tile.surfaceAt?.(x,z) ?? '')};
  for (const [edge,{region}] of regions) {
    if (!overlaps(edge.box,bounds,edge.half+24) || edge.foot && low(edge)) continue;
    const local=clip.intersect(indoors(edge,region),rect);
    if (local.length) meshes.push(...slab(local,bounds,(x,z)=>structures.height(edge,x,z),liftOf(edge),edge.middle || edge.link?2:4,[roadFinish(edge)===3?3:0,8+(edge.deckAge ?? .47)]));
    outline(edge,indoors(edge,region));
    girders(edge);
    for (const end of ['a','b']) abutment(edge,end);
    if (edge.half>1.4) bents(edge);
  }
  for (const {path,plan} of tile.spanPlan?.list ?? []) if (overlaps(path.box,bounds,30) && !(path.foot && path.edges.some(({edge})=>low(edge)))) kit.build(path,plan,path.foot?.45:DEPTH);
  for (const c of kit.colliders) c.ring?solid(c):colliders.push(c);
  return {meshes:[...meshes,poured(),...kit.packets(),...deckWalks(structures,joints,past,inside)].filter(Boolean),colliders};

  // Flush with the pavement at its joints, a hair above it elsewhere.
  function liftOf(edge) {
    const {a,b}=joints.get(edge),ends=[a,b].filter(Boolean);
    return (x,z)=>LIFT*Math.min(1,...ends.map(j=>Math.max(.1,past(j,x,z)/1.5)));
  }
  // A footbridge known only to leave and reach the ground says nothing of how it clears a street close by: a wall across
  // the lanes is worse than no bridge.
  function low(edge) {
    const count=Math.max(1,Math.ceil(edge.length/2));
    for (let k=0;k<=count;k++) {
      const p=pointAt(edge.points,edge.length*k/count),y=structures.yAt(edge,edge.length*k/count);
      for (const o of standing.roads) {
        if (p.x<o.box[0]-o.half || p.x>o.box[2]+o.half || p.z<o.box[1]-o.half || p.z>o.box[3]+o.half || o.service==='driveway' || o.cls==='track') continue;
        if (project(o.points,p.x,p.z).distance<o.half-.6 && y-DEPTH-field.base(p.x,p.z)<3.3) return true;
      }
    }
    return false;
  }
  // A skyway ends at the walls it joins: inside, the floor is the building's.
  function indoors(edge,region) {
    const rooms=roomsOf(edge);
    return rooms.length?clip.dropSmall(clip.subtract(region,clip.polygonRegion(rooms)),.6):region;
  }
  function roomsOf(edge) {
    if (!edge.foot) return [];
    if (!rooms_.has(edge)) rooms_.set(edge,(tile.vectors.nearBuildings ?? []).filter(b=>!b.part && overlaps(b.box,edge.box,edge.half+1) && (b.minHeight ?? 0)<3 && (b.height ?? 6)>4));
    return rooms_.get(edge);
  }
  // What is solid is looked up tile by tile, so each side of a seam holds a piece that lies across it.
  function solid(c) {
    const xs=c.ring.map(p=>p[0]),zs=c.ring.map(p=>p[1]);
    if (Math.max(...xs)>w && Math.min(...xs)<e && Math.max(...zs)>n && Math.min(...zs)<s) colliders.push(c);
  }
  function onto(p,q) {return Math.min(p[0],q[0])<e+.5 && Math.max(p[0],q[0])>w-.5 && Math.min(p[1],q[1])<s+.5 && Math.max(p[1],q[1])>n-.5;}

  function outline(edge,region) {
    for (const ring of region) {
      const list=[];
      for (let i=0;i<ring.length;i++) {
        const a=[ring[i].X/clip.SCALE,ring[i].Y/clip.SCALE],q=ring[(i+1)%ring.length],b=[q.X/clip.SCALE,q.Y/clip.SCALE],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
        if (l<.02) continue;
        const nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l,steps=Math.max(1,Math.ceil(l/3));
        for (let k=0;k<steps;k++) {
          const p=[a[0]+(b[0]-a[0])*k/steps,a[1]+(b[1]-a[1])*k/steps],r=[a[0]+(b[0]-a[0])*(k+1)/steps,a[1]+(b[1]-a[1])*(k+1)/steps],mx=(p[0]+r[0])/2,mz=(p[1]+r[1])/2;
          const why=open(edge,mx,mz,nx,nz,structures.height(edge,mx,mz));
          list.push({p,r,nx,nz,mx,mz,l:l/steps,open:Boolean(why),why});
        }
      }
      whole(list);
      // Measure complete pours before tile ownership cuts the ring. A tile
      // edge or an extra survey vertex must not restart the panel spacing.
      const begin=Math.max(0,list.findIndex(q=>q.open));
      let run=0;
      for (let i=0;i<list.length;i++) {
        const q=list[(begin+i)%list.length];
        q.station=run;run=q.open?0:run+q.l;
      }
      const {a:ja,b:jb}=joints.get(edge);
      list.forEach((q,i)=>{
        // Where the wall stops at an abutment it does not stop dead.
        if (q.open || tile.spanPlan?.light(edge)) return;
        for (const [end,at] of [[list[(i+list.length-1)%list.length],q.p],[list[(i+1)%list.length],q.r]]) if (end.open) {
          const j=[ja,jb].find(v=>v && !v.loose && Math.abs(past(v,...at))<.8 && Math.hypot(at[0]-v.x,at[1]-v.z)<reachOf(edge)*1.7+2);
          if (j) terminal(j,structures.extension(edge,j.end),at,RAIL,ending);
        }
      });
      list.forEach((q,i)=>{if (!q.open && onto(q.p,q.r)) parapet(edge,q,list[(i+list.length-1)%list.length],list[(i+1)%list.length]);});
    }
  }
  // A parapet is one wall from end to end: crumbs of it are left out, and slots in it closed.
  function whole(list) {
    const n=list.length,start=list.findIndex((q,i)=>q.open!==list[(i+n-1)%n].open);
    if (start<0) return;
    for (const [value,least] of [[true,1.6],[false,6]]) for (let k=0;k<n;) {
      const first=(start+k)%n;
      let m=0,length=0;
      while (k+m<n && list[(start+k+m)%n].open===list[first].open) length+=list[(start+k+m++)%n].l;
      // Between two places where decks join, a short wall would stand in the middle of the road.
      const most=!value && list[(first+n-1)%n].why==='deck' && list[(start+k+m)%n].why==='deck'?18:least;
      if (list[first].open===value && length<most) for (let t=0;t<m;t++) list[(start+k+t)%n].open=!value;
      k+=m;
    }
  }
  function parapet(edge,{p,r,nx,nz,mx,mz,l,station},before,after) {
    const yp=structures.height(edge,...p),yr=structures.height(edge,...r);
    // A bridge with sides of its own (gen/roads/spans.js) needs only the slab's edge.
    if (tile.spanPlan?.light(edge)) {
      solid({type:'prism',kind:'wall',material:'metal',y0:Math.min(yp,yr)-.45,y1:Math.max(yp,yr)+1.3,ring:[[p[0],p[1]],[r[0],r[1]],[r[0]+nx*.12,r[1]+nz*.12],[p[0]+nx*.12,p[1]+nz*.12]]});
      if (inside(mx,mz)) concrete.quad([p[0],yp+.02,p[1]],[r[0],yr+.02,r[1]],[r[0],yr-.45,r[1]],[p[0],yp-.45,p[1]]);
      return;
    }
    solid({type:'prism',kind:'wall',material:'concrete',y0:Math.min(yp,yr)-DEPTH,y1:Math.max(yp,yr)+RAIL,
      ring:[[p[0],p[1]],[r[0],r[1]],[r[0]+nx*LIP,r[1]+nz*LIP],[p[0]+nx*LIP,p[1]+nz*LIP]]});
    if (!inside(mx,mz)) return;
    // Inner face stands a little inside the edge, so the pavement always meets it.
    const at=(u,d,h)=>[u[0]+nx*d,(u===p?yp:yr)+h,u[1]+nz*d,d<.1 && h>-.1?Math.max(0,h)+.4:0,RAIL-h+BARE_TOP];
    cast(at(p,-.02,-.02),at(r,-.02,-.02),at(r,.04,RAIL),at(p,.04,RAIL));
    cast(at(p,.04,RAIL),at(r,.04,RAIL),at(r,LIP,RAIL),at(p,LIP,RAIL));
    cast(at(p,LIP,RAIL),at(r,LIP,RAIL),at(r,LIP,-DEPTH),at(p,LIP,-DEPTH));
    cast(at(p,LIP,-DEPTH),at(r,LIP,-DEPTH),at(r,-.3,-DEPTH),at(p,-.3,-DEPTH));
    cast(at(p,-.3,-DEPTH),at(r,-.3,-DEPTH),at(r,-.3,-SLAB),at(p,-.3,-SLAB));
    if (detailed(edge)) parapetFinish(kit.steel,at,p,r,l,station,before.open,after.open);
    // Both ends are closed, and filled at the corners of the outline.
    if (before.open) cast(at(p,-.02,-.02),at(p,.04,RAIL),at(p,LIP,RAIL),at(p,LIP,-DEPTH));
    if (after.open) cast(at(r,LIP,-DEPTH),at(r,LIP,RAIL),at(r,.04,RAIL),at(r,-.02,-.02));
    else if (nx*after.nz-nz*after.nx>.04 || nx*after.nz-nz*after.nx<-.04) {
      const u=[r[0]+after.nx*LIP,yr,r[1]+after.nz*LIP],v=at(r,LIP,0),c=[r[0]+nx*.04,yr+RAIL,r[1]+nz*.04];
      const turn=nx*after.nz-nz*after.nx>0,top=[[v[0],yr+RAIL,v[2]],[u[0],yr+RAIL,u[2]]],low=[[v[0],yr-DEPTH,v[2]],[u[0],yr-DEPTH,u[2]]];
      if (turn) {concrete.quad(c,top[1],top[0],top[0]);concrete.quad(top[0],top[1],low[1],low[0]);}
    }
  }
  // No parapet across an abutment, a gore, or beside a deck or street at the same height.
  function open(edge,x,z,nx,nz,y) {
    const {a,b}=joints.get(edge);
    for (const j of [a,b]) if (j && Math.abs(past(j,x,z))<.3 && Math.hypot(x-j.x,z-j.z)<reachOf(edge)*1.6+2) {
      const [ox,oz]=outward(j);
      if (nx*ox+nz*oz>.6) return true;
    }
    const qx=x+nx*.45,qz=z+nz*.45;
    if ((edge.foot || isMinor(edge)) && (tile.surfaceAt?.(x,z)==='building' || roomsOf(edge).some(b=>insideRing(b.outer,qx,qz)))) return true;
    for (const o of structures.near(qx,qz,.3)) {
      if (o===edge) continue;
      const p=project(o.points,qx,qz);
      // Past its own joint a deck is ground.
      const end=p.s<.05?joints.get(o)?.a:p.s>o.length-.05?joints.get(o)?.b:null;
      if (end && past(end,qx,qz)<0) continue;
      if (p.distance<o.half+.1 && Math.abs(structures.yAt(o,p.s)-y)<1.3) return 'deck';
    }
    for (const o of standing.roads) {
      if (qx<o.box[0]-o.half || qx>o.box[2]+o.half || qz<o.box[1]-o.half || qz>o.box[3]+o.half) continue;
      if (project(o.points,qx,qz).distance<o.half-.2 && Math.abs(field.base(qx,qz)-y)<.3) return true;
    }
    // The middle of a divided road, paved out to from the other side.
    for (const m of halves) {
      if (m.edge===edge && m.edge.bridge || qx<m.box[0] || qx>m.box[2] || qz<m.box[1] || qz>m.box[3] || !insideRing(m.ring,qx,qz)) continue;
      if (Math.abs((m.edge.bridge?structures.height(m.edge,qx,qz):field.base(qx,qz))-y)<1.3) return true;
    }
    return false;
  }
  function girderCount(edge) {return Math.max(2,Math.round(edge.half*2/2.7));}
  function detailed(edge) {return !edge.foot && edge.half>=3.4 && edge.length>=14;}
  function girders(edge) {
    const count=girderCount(edge),list=samples(edge.points,6),spread=edge.half-.9;
    for (let i=1;i<list.length;i++) {
      const a=list[i-1],b=list[i],mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;
      if ((edge.foot || isMinor(edge)) && (tile.surfaceAt?.(mx,mz)==='building' || roomsOf(edge).some(q=>insideRing(q.outer,mx,mz)))) continue;
      const ya=structures.yAt(edge,a.s),yb=structures.yAt(edge,b.s),low=Math.min(ya,yb),r=edge.half+.1;
      solid({type:'prism',kind:'deck',material:'concrete',y0:low-(tile.spanPlan?.light(edge)?.45:DEPTH),y1:low-.22,
        ring:[[a,-r],[b,-r],[b,r],[a,r]].map(([p,o])=>[p.x-p.dz*o,p.z+p.dx*o])});
      if (!inside(mx,mz) || tile.spanPlan?.light(edge)) continue;
      if (detailed(edge) && !tile.spanPlan?.quiet(edge,(a.s+b.s)/2)) {
        soffit(kit.steel,a,b,ya,yb,edge.half,count,i%3===2,i%6===2);
        continue;
      }
      for (let k=0;k<count;k++) {
        const o=count>1?-spread+spread*2*k/(count-1):0,g=.22,t=-SLAB+.02,d=-DEPTH;
        concrete.quad(lift(a,o+g,ya+t),lift(a,o+g,ya+d),lift(b,o+g,yb+d),lift(b,o+g,yb+t));
        concrete.quad(lift(b,o-g,yb+t),lift(b,o-g,yb+d),lift(a,o-g,ya+d),lift(a,o-g,ya+t));
        concrete.quad(lift(a,o+g,ya+d),lift(a,o-g,ya+d),lift(b,o-g,yb+d),lift(b,o+g,yb+d));
      }
    }
  }
  function abutment(edge,end) {
    const j=joints.get(edge)[end];
    if (!j || j.loose || !inside(j.x,j.z)) return;
    // Stands under the deck's end along the joint line, facing the span; out to the middle of a joined twin.
    const wide=edge.half+LIP,inner=edge.middle && !j.blunt?reachOf(edge):wide,half=end==='a'?[inner,wide]:[wide,inner];
    const q={dx:j.dx,dz:j.dz},foot=o=>{const t=j.k*o+.3;return [j.x+j.dx*t-j.dz*o,0,j.z+j.dz*t+j.dx*o];};
    const top=Math.min(...[0,-.96*half[0],.96*half[1]].map(o=>{const v=foot(o);return structures.height(edge,v[0],v[2]);}))-.04,steps=Math.max(2,Math.round((half[0]+half[1])/2));
    if (detailed(edge) && !tile.spanPlan?.light(edge)) {
      // Compression seal between steel nosings. Sample the actual skew and
      // grade, leaving both outside edges inside the travelled deck.
      const joint=(o,t)=>{
        const x=j.x+j.dx*(j.k*o+t)-j.dz*o,z=j.z+j.dz*(j.k*o+t)+j.dx*o;
        return [x,structures.height(edge,x,z)+.019,z];
      };
      for (let k=0;k<steps;k++) {
        const a=(2*k/steps-1)*(edge.half-.14),b=(2*(k+1)/steps-1)*(edge.half-.14);
        for (const [t,u,color] of [[.05,.10,NOSE],[.10,.19,SEAL],[.19,.24,NOSE]])
          kit.steel.quad(joint(a,t),joint(b,t),joint(b,u),joint(a,u),null,color);
      }
    }
    let lowest=top;
    for (let k=0;k<steps;k++) {
      const a=-half[0]+(half[0]+half[1])*k/steps,b=-half[0]+(half[0]+half[1])*(k+1)/steps,u=foot(a),v=foot(b);
      const ya=Math.min(top-DEPTH,field.base(u[0]+q.dx*3.2,u[2]+q.dz*3.2))-.8,yb=Math.min(top-DEPTH,field.base(v[0]+q.dx*3.2,v[2]+q.dz*3.2))-.8;
      lowest=Math.min(lowest,ya,yb);
      concrete.quad([u[0],top,u[2]],[v[0],top,v[2]],[v[0],yb,v[2]],[u[0],ya,u[2]]);
    }
    // Cheeks close the ends where the ground falls away beside the road.
    // Cast a short shelf on exposed abutments only. It follows the
    // skewed joint and sits under the girder ends. Keep the shelf within
    // the support collider and away from crossings and open water.
    const seat=top-DEPTH-PAD_HEIGHT;
    const exposed=detailed(edge) && !tile.spanPlan?.light(edge) && !tile.spanPlan?.quiet(edge,end==='a'?0:edge.length) &&
      field.base(j.x-q.dx*2,j.z-q.dz*2)>seat &&
      field.base(j.x+q.dx*1.1,j.z+q.dz*1.1)<seat-.25 &&
      [-half[0],0,half[1]].every(o=>{
        const [x,,z]=foot(o),sx=x+q.dx*.64,sz=z+q.dz*.64;
        return (standing.water?.(sx,sz) ?? Infinity)>0 && !/road|path|sidewalk|water|ballast/.test(tile.surfaceAt?.(sx,sz));
      });
    if (exposed) {
      const at=(f,o,y)=>{const p=foot(o);return [p[0]+q.dx*f,y,p[2]+q.dz*f];};
      const a=-half[0]+.12,b=half[1]-.12;
      concrete.quad(at(0,a,seat),at(0,b,seat),at(.64,b,seat),at(.64,a,seat));
      concrete.quad(at(.64,a,seat),at(.64,b,seat),at(.64,b,seat-.32),at(.64,a,seat-.32));
      concrete.quad(at(.64,a,seat-.32),at(.64,b,seat-.32),at(0,b,seat-.52),at(0,a,seat-.52));
      bearings(kit.steel,(f,o,y)=>at(.24+f,o,y),edge.half,girderCount(edge),top-DEPTH);
      colliders.push({type:'prism',kind:'wall',material:'concrete',y0:seat-.52,y1:seat,
        ring:[[0,a],[0,b],[.64,b],[.64,a]].map(([f,o])=>{const [x,,z]=at(f,o,0);return [x,z];})});
    }
    for (const side of [-1,1]) {
      // Toward a joined twin there is no end to close.
      if (edge.middle && side===(end==='a'?-1:1)) continue;
      const u=foot(side<0?-half[0]:half[1]),v=[u[0]-q.dx*3,0,u[2]-q.dz*3],yv=field.base(v[0],v[2])-.8;
      const face=[[u[0],top,u[2]],[u[0],lowest,u[2]],[v[0],Math.min(yv,top),v[2]],[v[0],top,v[2]]];
      concrete.quad(...(side<0?face:face.toReversed()));
      if (detailed(edge)) {
        const at=(t,h)=>[u[0]-q.dx*t-q.dz*side*.009,top-h,u[2]-q.dz*t+q.dx*side*.009];
        const lip=[at(0,.05),at(0,.28),at(3,.28),at(3,.05)];
        kit.steel.quad(...(side<0?lip:lip.toReversed()),null,NOSE);
      }
    }
    const u=foot(-half[0]),v=foot(half[1]);
    if (top-lowest>1) colliders.push({type:'prism',kind:'wall',material:'concrete',y0:lowest,y1:top-.3,
      ring:[[u[0],u[2]],[v[0],v[2]],[v[0]-q.dx*.8,v[2]-q.dz*.8],[u[0]-q.dx*.8,u[2]-q.dz*.8]]});
  }
  function free(edge,x,z,top) {
    if (tile.surfaceAt?.(x,z)==='building') return false;
    for (const o of standing.roads) {
      if (x<o.box[0]-o.half-2 || x>o.box[2]+o.half+2 || z<o.box[1]-o.half-2 || z>o.box[3]+o.half+2) continue;
      if (project(o.points,x,z).distance<o.half+CLEAR+.6 && !(isMinor(o) && o.service==='driveway')) return false;
    }
    for (const o of structures.near(x,z,CLEAR+1)) {
      if (o===edge) continue;
      const p=project(o.points,x,z);
      if (p.distance<o.half+CLEAR+.6 && structures.yAt(o,p.s)<top+1) return false;
    }
    for (const r of standing.rails) {
      if (x<r.box[0]-5 || x>r.box[2]+5 || z<r.box[1]-5 || z>r.box[3]+5) continue;
      if (project(r.points,x,z).distance<3.8) return false;
    }
    return true;
  }
  function bents(edge) {
    const total=edge.length,count=Math.floor((total-18)/BENT);
    if (count<1) return;
    const gap=total/(count+1),columns=edge.half<=5.6?1:Math.max(2,Math.round(edge.half*2/7.5)),spread=edge.half-1.9;
    const water=(x,z)=>standing.water?.(x,z) ?? 99;
    for (let k=1;k<=count;k++) {
      let best=null;
      if (tile.spanPlan?.quiet(edge,gap*k)) continue;
      for (const shift of [0,2.5,-2.5,5,-5,7.5,-7.5,10,-10,12.5,-12.5]) {
        const p=pointAt(edge.points,gap*k+shift),top=structures.yAt(edge,gap*k+shift)-DEPTH;
        const layout=columns===1?[[0],[-edge.half-1.3,edge.half+1.3]]:[Array.from({length:columns},(_,i)=>-spread+2*spread*i/(columns-1)),[-edge.half-1.3,edge.half+1.3]];
        for (const [j,offsets] of layout.entries()) {
          const ok=offsets.map(o=>{const q=lift(p,o,0);return {o,x:q[0],z:q[2],g:field.base(q[0],q[2])};}).filter(c=>top-c.g>2.2 && free(edge,c.x,c.z,top));
          // Wide water is crossed in long steps; a brook is stepped over.
          const wet=ok.some(c=>water(c.x,c.z)<1);
          if (ok.length<offsets.length*(j?1:.99) || wet && k%2) continue;
          const score=Math.abs(shift)+j*9;
          if (best && best.score<=score) continue;
          const reach=j?edge.half+2:edge.half-.2;
          if (!capClears(edge,p,reach,top,standing,structures,(x,z)=>field.base(x,z))) continue;
          best={p,top,feet:ok,score,straddle:j>0};
        }
        if (best && best.score<=Math.abs(shift)) break;
      }
      if (!best || !inside(best.p.x,best.p.z)) continue;
      cap(edge,best);
      for (const c of best.feet) column(c.x,c.z,c.g-.6,best.top-1);
    }
  }
  function cap(edge,{p,top,feet,straddle}) {
    const reach=straddle?Math.max(...feet.map(c=>Math.abs(c.o)))+.7:edge.half-.2,t=.75,y1=detailed(edge)?top-PAD_HEIGHT:top+.02,y0=top-CAP_DEPTH;
    const at=(f,o,y)=>[p.x+p.dx*f-p.dz*o,y,p.z+p.dz*f+p.dx*o],taper=feet.length===1?.55:1;
    const A=at(-t,-reach,y1),B=at(t,-reach,y1),C=at(t,reach,y1),D=at(-t,reach,y1),a=at(-t,-reach*taper,y0),b=at(t,-reach*taper,y0),c=at(t,reach*taper,y0),d=at(-t,reach*taper,y0);
    concrete.quad(A,a,d,D);concrete.quad(C,c,b,B);concrete.quad(B,b,a,A);concrete.quad(D,d,c,C);concrete.quad(a,b,c,d);
    if (straddle || detailed(edge)) concrete.quad(D,C,B,A);
    if (detailed(edge)) bearings(kit.steel,at,edge.half,girderCount(edge),top);
    colliders.push({type:'prism',kind:'pier',material:'concrete',y0,y1:top+.02,ring:[A,B,C,D].map(v=>[v[0],v[2]])});
  }
  function column(x,z,y0,y1,r=.6) {
    const n=14;
    for (let k=0;k<n;k++) {
      const q=(t,y)=>[x+Math.cos(t)*r,y,z+Math.sin(t)*r],a=k/n*Math.PI*2,b=(k+1)/n*Math.PI*2;
      concrete.quad(q(a,y0),q(a,y1),q(b,y1),q(b,y0));
    }
    colliders.push({type:'cylinder',kind:'pier',material:'concrete',x,z,r,y0,y1});
  }
}

const NOSE=[.21,.21,.195],SEAL=[.058,.054,.049],IRON=[.115,.113,.106],AMBER=[.94,.52,.08];
/** A recessed toe, fascia drip edge, pour breaks, delineators and scuppers.
 * Work in the local sloping section, never projecting below the girder. */
function parapetFinish(mesh,at,p,r,l,station,start,end) {
  const P=(s,d,y)=>{
    const a=at(p,d,y),b=at(r,d,y);
    return a.map((v,k)=>v+(b[k]-v)*s/l);
  };
  const strip=(a,b,d,h,e,k,c)=>mesh.quad(P(a,d,h),P(b,d,h),P(b,e,k),P(a,e,k),null,c);
  if (!roadLook('worn')) strip(0,l,-.028,.022,-.021,.123,NOSE); // (worn: its foot is as dirty as the road there has made it)
  strip(0,l,LIP+.009,-.23,LIP+.009,-.34,NOSE);
  for (let n=Math.ceil((station-4.5)/9);n*9+4.5<station+l;n++) {
    const s=n*9+4.5-station,a=s-.027,b=s+.027;
    strip(a,b,-.035,0,.026,RAIL,IRON);
    strip(a,b,.026,RAIL+.006,LIP+.014,RAIL+.006,IRON);
    strip(a,b,LIP+.014,RAIL,LIP+.014,-DEPTH,IRON);
    if (n%3!==1 || l<1.1) continue;
    const drain=s<.52?s+.10:s-.47;
    strip(drain,drain+.37,-.043,.025,-.031,.17,SEAL);
    strip(drain,drain+.37,LIP+.018,-.015,LIP+.018,-.16,SEAL);
    for (let i=1;i<5;i++) strip(drain+i*.07,drain+.02+i*.07,-.047,.025,-.035,.17,NOSE);
    // A short projecting sill, with a tapered runoff stain beneath it.
    strip(drain-.04,drain+.41,LIP+.036,-.16,LIP+.036,-.21,IRON);
    mesh.quad(P(drain,LIP+.006,-.21),P(drain+.37,LIP+.006,-.21),
      P(drain+.27,LIP+.006,-.85),P(drain+.06,LIP+.006,-1.1),null,[.275,.256,.218]);
  }
  if (start || end) {
    const a=start?0:Math.max(0,l-.34),b=start?Math.min(.34,l):l;
    strip(a,b,-.005,.42,.016,.72,IRON);
    strip(a,b,-.008,.49,.003,.63,AMBER);
    strip(a,b,.04,RAIL+.009,LIP,RAIL+.009,NOSE);
  }
}

/** Top and underside of a deck region, following a height function. pave: what the top is paved with, and 8 + how worn it is (render/ground-materials.js). */
function slab(region,bounds,height,lift=()=>LIFT,cell=4,pave=[0,8.47]) {
  const surface=meshRegion(region,bounds,cell),count=surface.p.length/2;
  if (!surface.i.length) return [];
  const position=new Float32Array(count*3),normal=new Int16Array(count*3),under=new Float32Array(count*3),down=new Int16Array(count*3);
  const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],uv=new Float32Array(count*2);
  for (let k=0;k<count;k++) {
    uv.set(pave,k*2);
    const x=surface.p[k*2],z=surface.p[k*2+1],h=height(x,z),y=h+lift(x,z),gx=height(x+1,z)-h,gz=height(x,z+1)-h,l=Math.hypot(gx,1,gz);
    position.set([x,y,z],k*3);under.set([x,y-SLAB,z],k*3);
    normal.set([-gx/l,1/l,-gz/l].map(v=>Math.round(v*32767)),k*3);down.set([0,-32767,0],k*3);
    for (const [a,v] of [x,y,z].entries()) {box[a]=Math.min(box[a],v);box[a+3]=Math.max(box[a+3],v);}
  }
  const Index=count>65535?Uint32Array:Uint16Array,flip=[];
  for (let k=0;k<surface.i.length;k+=3) flip.push(surface.i[k],surface.i[k+2],surface.i[k+1]);
  const common={uv:null,color:null,receiveShadow:true,lod:'all'};
  return [{...common,uv,material:'deck',position,normal,index:new Index(surface.i),castShadow:false,bounds:box},
    {...common,material:'bridge',position:under,normal:down,index:new Index(flip),castShadow:true,bounds:[box[0],box[1]-SLAB,box[2],box[3],box[4]-SLAB,box[5]]}];
}
