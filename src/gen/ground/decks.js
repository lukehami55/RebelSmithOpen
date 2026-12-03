// Bridge decks from structure profiles: a walkable slab clipped exactly to the tile, girders,
// parapets that open where decks join, abutment walls, bents that stand clear of what passes below.
import {MeshBuilder} from '../../core/packets.js';
import {pointAt,project,samples,slice} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {DEPTH} from '../roads/structures.js';
import {isMinor} from '../roads/network.js';
import * as clip from './clip.js';
import {meshRegion} from './mesh.js';

const SLAB=.3,LIP=.3,RAIL=.86,BACK=1.4,BENT=30,CLEAR=1.2;
const lift=(p,o,y)=>[p.x-p.dz*o,y,p.z+p.dx*o];

/** Plan outline of each deck over a window, less what a senior neighbour already covers. */
export function deckRegions(structures,box) {
  const list=structures.edges.filter(e=>overlaps(e.box,box,e.half+3)),out=new Map();
  const senior=(a,b)=>b.rank-a.rank || b.half-a.half || (a.id<b.id?-1:1);
  for (const edge of list.toSorted(senior)) {
    const line=edge.points,grounded=node=>node.edges.some(({edge:o})=>!o.bridge) || node.edges.length===1;
    const back=(p,q,d)=>{const l=Math.hypot(p[0]-q[0],p[1]-q[1]) || 1;return [p[0]+(p[0]-q[0])/l*d,p[1]+(p[1]-q[1])/l*d];};
    const points=line.slice(),parts=[];
    // Onto the ground a little at abutments; round where the structure carries on.
    if (grounded(edge.a)) points.unshift(back(line[0],line[1],BACK));else parts.push(clip.circle(...line[0],edge.half,24));
    if (grounded(edge.b)) points.push(back(line.at(-1),line.at(-2),BACK));else parts.push(clip.circle(...line.at(-1),edge.half,24));
    let region=clip.union(clip.corridor(points,edge.half),...parts);
    for (const [o,other] of out) {
      if (!overlaps(o.box,edge.box,o.half+edge.half)) continue;
      let lo=Infinity,hi=-Infinity;
      for (const p of samples(line,4)) {
        const q=project(o.points,p.x,p.z);
        if (q.distance<o.half+edge.half && Math.abs(structures.yAt(o,q.s)-structures.yAt(edge,p.s))<1.3) {lo=Math.min(lo,q.s-5);hi=Math.max(hi,q.s+5);}
      }
      if (hi>lo) region=clip.subtract(region,lo<=0 && hi>=o.length?other.whole:clip.intersect(other.whole,clip.corridor(slice(o.points,lo,hi),o.half+.05)));
    }
    out.set(edge,{region:clip.dropSmall(region,.4),whole:region});
  }
  return out;
}

/** standing: {roads:[edge], rails:[{points}], water(x,z)} for placing columns. */
export function buildDecks(tile,structures,field,standing={roads:[],rails:[]}) {
  const {bounds}=tile,[w,n,e,s]=bounds,inside=(x,z)=>x>=w && x<e && z>=n && z<s;
  const concrete=new MeshBuilder('bridge',{castShadow:true}),meshes=[],colliders=[];
  const regions=deckRegions(structures,tile.padded),rect=clip.rectRegion(bounds);
  for (const [edge,{region}] of regions) {
    if (!overlaps(edge.box,bounds,edge.half+3)) continue;
    const local=clip.intersect(region,rect);
    if (local.length) meshes.push(...slab(local,bounds,(x,z)=>structures.height(edge,x,z)));
    outline(edge,region);
    girders(edge);
    for (const end of ['a','b']) abutment(edge,end);
    if (edge.half>1.4) bents(edge);
  }
  return {meshes:[...meshes,concrete.packet()].filter(Boolean),colliders};

  // What is solid is looked up tile by tile, so each side of a seam holds a piece that lies across it.
  function solid(c) {
    const xs=c.ring.map(p=>p[0]),zs=c.ring.map(p=>p[1]);
    if (Math.max(...xs)>w && Math.min(...xs)<e && Math.max(...zs)>n && Math.min(...zs)<s) colliders.push(c);
  }
  function onto(p,q) {return Math.min(p[0],q[0])<e+.5 && Math.max(p[0],q[0])>w-.5 && Math.min(p[1],q[1])<s+.5 && Math.max(p[1],q[1])>n-.5;}

  function outline(edge,region) {
    for (const ring of region) for (let i=0;i<ring.length;i++) {
      const a=[ring[i].X/clip.SCALE,ring[i].Y/clip.SCALE],q=ring[(i+1)%ring.length],b=[q.X/clip.SCALE,q.Y/clip.SCALE],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if (l<.02) continue;
      const nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l,steps=Math.max(1,Math.ceil(l/3));
      for (let k=0;k<steps;k++) {
        const p=[a[0]+(b[0]-a[0])*k/steps,a[1]+(b[1]-a[1])*k/steps],r=[a[0]+(b[0]-a[0])*(k+1)/steps,a[1]+(b[1]-a[1])*(k+1)/steps],mx=(p[0]+r[0])/2,mz=(p[1]+r[1])/2;
        if (!onto(p,r)) continue;
        const mine=inside(mx,mz),y=structures.height(edge,mx,mz);
        if (open(edge,mx,mz,nx,nz,y)) continue;
        const yp=structures.height(edge,...p),yr=structures.height(edge,...r);
        solid({type:'prism',kind:'wall',material:'concrete',y0:Math.min(yp,yr)-DEPTH,y1:Math.max(yp,yr)+RAIL,
          ring:[[p[0],p[1]],[r[0],r[1]],[r[0]+nx*LIP,r[1]+nz*LIP],[p[0]+nx*LIP,p[1]+nz*LIP]]});
        if (!mine) continue;
        // Inner face stands a little inside the edge, so the pavement always meets it.
        const at=(u,d,h)=>[u[0]+nx*d,(u===p?yp:yr)+h,u[1]+nz*d];
        concrete.quad(at(p,-.02,-.02),at(r,-.02,-.02),at(r,.04,RAIL),at(p,.04,RAIL));
        concrete.quad(at(p,.04,RAIL),at(r,.04,RAIL),at(r,LIP,RAIL),at(p,LIP,RAIL));
        concrete.quad(at(p,LIP,RAIL),at(r,LIP,RAIL),at(r,LIP,-DEPTH),at(p,LIP,-DEPTH));
        concrete.quad(at(p,LIP,-DEPTH),at(r,LIP,-DEPTH),at(r,-.3,-DEPTH),at(p,-.3,-DEPTH));
        concrete.quad(at(p,-.3,-DEPTH),at(r,-.3,-DEPTH),at(r,-.3,-SLAB),at(p,-.3,-SLAB));
      }
    }
  }
  // No parapet across an abutment, a gore, or beside a deck or street at the same height.
  function open(edge,x,z,nx,nz,y) {
    const at=project(edge.points,x,z);
    if ((at.s<.05 || at.s>edge.length-.05) && Math.abs(nx*at.dx+nz*at.dz)>.6) return true;
    const qx=x+nx*.45,qz=z+nz*.45;
    for (const o of structures.near(qx,qz,.3)) {
      if (o===edge) continue;
      const p=project(o.points,qx,qz);
      if (p.distance<o.half+.1 && Math.abs(structures.yAt(o,p.s)-y)<1.3) return true;
    }
    for (const o of standing.roads) {
      if (qx<o.box[0]-o.half || qx>o.box[2]+o.half || qz<o.box[1]-o.half || qz>o.box[3]+o.half) continue;
      if (project(o.points,qx,qz).distance<o.half-.2 && Math.abs(field.base(qx,qz)-y)<.7) return true;
    }
    return false;
  }
  function girders(edge) {
    const count=Math.max(2,Math.round(edge.half*2/2.7)),list=samples(edge.points,6),spread=edge.half-.9;
    for (let i=1;i<list.length;i++) {
      const a=list[i-1],b=list[i],mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;
      const ya=structures.yAt(edge,a.s),yb=structures.yAt(edge,b.s),low=Math.min(ya,yb),r=edge.half+.1;
      solid({type:'prism',kind:'deck',material:'concrete',y0:low-DEPTH,y1:low-.22,
        ring:[[a,-r],[b,-r],[b,r],[a,r]].map(([p,o])=>[p.x-p.dz*o,p.z+p.dx*o])});
      if (!inside(mx,mz)) continue;
      for (let k=0;k<count;k++) {
        const o=count>1?-spread+spread*2*k/(count-1):0,g=.22,t=-SLAB+.02,d=-DEPTH;
        concrete.quad(lift(a,o+g,ya+t),lift(a,o+g,ya+d),lift(b,o+g,yb+d),lift(b,o+g,yb+t));
        concrete.quad(lift(b,o-g,yb+t),lift(b,o-g,yb+d),lift(a,o-g,ya+d),lift(a,o-g,ya+t));
        concrete.quad(lift(a,o+g,ya+d),lift(a,o-g,ya+d),lift(b,o-g,yb+d),lift(b,o+g,yb+d));
      }
    }
  }
  function abutment(edge,end) {
    const node=edge[end];
    if (!node.edges.some(({edge:o})=>!o.bridge)) return;
    const p=pointAt(edge.points,end==='a'?.01:edge.length-.01),sign=end==='a'?1:-1,half=edge.half+LIP;
    // Faces the span, standing just under the deck's end.
    const px=p.x+p.dx*sign*.3,pz=p.z+p.dz*sign*.3;
    if (!inside(px,pz)) return;
    const top=structures.yAt(edge,end==='a'?0:edge.length)-.04,steps=Math.max(2,Math.round(half)),q={x:px,z:pz,dx:p.dx*sign,dz:p.dz*sign};
    let lowest=top;
    for (let k=0;k<steps;k++) {
      const a=-half+2*half*k/steps,b=-half+2*half*(k+1)/steps,u=lift(q,a,0),v=lift(q,b,0);
      const ya=Math.min(top-DEPTH,field.base(u[0]+q.dx*2,u[2]+q.dz*2))-.8,yb=Math.min(top-DEPTH,field.base(v[0]+q.dx*2,v[2]+q.dz*2))-.8;
      lowest=Math.min(lowest,ya,yb);
      concrete.quad([u[0],top,u[2]],[v[0],top,v[2]],[v[0],yb,v[2]],[u[0],ya,u[2]]);
    }
    // Cheeks close the ends where the ground falls away beside the road.
    for (const side of [-1,1]) {
      const u=lift(q,side*half,0),v=[u[0]-q.dx*3,0,u[2]-q.dz*3],yv=field.base(v[0],v[2])-.8;
      const face=[[u[0],top,u[2]],[u[0],lowest,u[2]],[v[0],Math.min(yv,top),v[2]],[v[0],top,v[2]]];
      concrete.quad(...(side<0?face:face.toReversed()));
    }
    const u=lift(q,-half,0),v=lift(q,half,0);
    if (top-lowest>1) colliders.push({type:'prism',kind:'wall',material:'concrete',y0:lowest,y1:top-.3,
      ring:[[u[0],u[2]],[v[0],v[2]],[v[0]-q.dx*.8,v[2]-q.dz*.8],[u[0]-q.dx*.8,u[2]-q.dz*.8]]});
  }
  function free(edge,x,z,top) {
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
      for (const shift of [0,2.5,-2.5,5,-5,7.5,-7.5,10,-10,12.5,-12.5]) {
        const p=pointAt(edge.points,gap*k+shift),top=structures.yAt(edge,gap*k+shift)-DEPTH;
        const layout=columns===1?[[0],[-edge.half-1.3,edge.half+1.3]]:[Array.from({length:columns},(_,i)=>-spread+2*spread*i/(columns-1)),[-edge.half-1.3,edge.half+1.3]];
        for (const [j,offsets] of layout.entries()) {
          const ok=offsets.map(o=>{const q=lift(p,o,0);return {o,x:q[0],z:q[2],g:field.base(q[0],q[2])};}).filter(c=>top-c.g>2.2 && free(edge,c.x,c.z,top));
          // Wide water is crossed in long steps; a brook is stepped over.
          const wet=ok.some(c=>water(c.x,c.z)<1);
          if (ok.length<offsets.length*(j?1:.99) || wet && k%2) continue;
          const score=Math.abs(shift)+j*9;
          if (!best || score<best.score) best={p,top,feet:ok,score,straddle:j>0};
        }
        if (best && best.score<=Math.abs(shift)) break;
      }
      if (!best || !inside(best.p.x,best.p.z)) continue;
      cap(edge,best);
      for (const c of best.feet) column(c.x,c.z,c.g-.6,best.top-1);
    }
  }
  function cap(edge,{p,top,feet,straddle}) {
    const reach=straddle?Math.max(...feet.map(c=>Math.abs(c.o)))+.7:edge.half-.2,t=.75,y1=top+.02,y0=top-1.1;
    const at=(f,o,y)=>[p.x+p.dx*f-p.dz*o,y,p.z+p.dz*f+p.dx*o],taper=feet.length===1?.55:1;
    const A=at(-t,-reach,y1),B=at(t,-reach,y1),C=at(t,reach,y1),D=at(-t,reach,y1),a=at(-t,-reach*taper,y0),b=at(t,-reach*taper,y0),c=at(t,reach*taper,y0),d=at(-t,reach*taper,y0);
    concrete.quad(A,a,d,D);concrete.quad(C,c,b,B);concrete.quad(B,b,a,A);concrete.quad(D,d,c,C);concrete.quad(a,b,c,d);
    if (straddle) concrete.quad(D,C,B,A);
    colliders.push({type:'prism',kind:'pier',material:'concrete',y0,y1,ring:[A,B,C,D].map(v=>[v[0],v[2]])});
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

/** Top and underside of a deck region, following a height function. */
function slab(region,bounds,height) {
  const surface=meshRegion(region,bounds,4),count=surface.p.length/2;
  if (!surface.i.length) return [];
  const position=new Float32Array(count*3),normal=new Int16Array(count*3),under=new Float32Array(count*3),down=new Int16Array(count*3);
  const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for (let k=0;k<count;k++) {
    const x=surface.p[k*2],z=surface.p[k*2+1],y=height(x,z)+.015,gx=(height(x+1,z)-height(x-1,z))/2,gz=(height(x,z+1)-height(x,z-1))/2,l=Math.hypot(gx,1,gz);
    position.set([x,y,z],k*3);under.set([x,y-SLAB,z],k*3);
    normal.set([-gx/l,1/l,-gz/l].map(v=>Math.round(v*32767)),k*3);down.set([0,-32767,0],k*3);
    for (const [a,v] of [x,y,z].entries()) {box[a]=Math.min(box[a],v);box[a+3]=Math.max(box[a+3],v);}
  }
  const Index=count>65535?Uint32Array:Uint16Array,flip=[];
  for (let k=0;k<surface.i.length;k+=3) flip.push(surface.i[k],surface.i[k+2],surface.i[k+1]);
  const common={uv:null,color:null,receiveShadow:true,lod:'all'};
  return [{...common,material:'deck',position,normal,index:new Index(surface.i),castShadow:true,bounds:box},
    {...common,material:'bridge',position:under,normal:down,index:new Index(flip),castShadow:false,bounds:[box[0],box[1]-SLAB,box[2],box[3],box[4]-SLAB,box[5]]}];
}
