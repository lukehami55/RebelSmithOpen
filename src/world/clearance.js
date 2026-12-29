// Everything placed asks first. One record per tile of what stands where, in one order of
// precedence, the same in every tile that sees a spot. A kit asks before it places and yields to
// what ranks above it: it moves along, shortens, opens a gap or is left out.
//
//   const space=spaceOf(tile)                       after the ground stage; made on first use
//   space.blocker(kind,shape,{gap,y0,y1,ignore})    null when the shape may stand there, else {kind,id,x,z}
//   space.claim(kind,shape,{id,y0,y1,owner})        records it; returns the claim
//   space.place(kind,shapes,options)                first of the shapes that fits, claimed; or null
//   space.sill(x,z,r)                              how high a plant may grow there before it hides a window ('view' claims, from the sill up)
//   space.runs(kind,points,{half,...})              free stretches [[s0,s1]] of a line, for fences, walls and rails
// Shapes: {x,z,r} | {x,z,ux,uz,hu,hv} (hu along ux,uz) | {ring:[[x,z]...]}. Heights are metres above the ground there.
import {samples} from '../core/line.js';
import {baseClaims} from './clearance-base.js';

/** Precedence: higher stays, lower yields. Equal ranks: the first to claim stays. */
export const RANK={deck:96,track:95,building:90,door:88,queue:86,field:84,court:84,pool:84,island:83,median:82,stall:80,stand:79,panel:79,dock:78,gate:77,tower:76,wall:74,aircraft:73,
  equipment:71,fence:70,play:68,barrier:66,signal:64,pole:62,lamp:60,sign:58,cabinet:56,hydrant:55,siteSign:54,shelter:52,furniture:50,mailbox:48,lotFixture:46,boat:44,car:42,grave:40,way:38,view:37,tree:36,hedge:30,plant:20,crop:12,bed:10};

const YARD=['hard','gravel','dirt'],OPEN=['ground'],WALKS=['ground','sidewalk','path',...YARD],FIRM=['ground',...YARD];
/** on: surfaces it may stand on. road, soft: metres kept from travelled pavement and from walks. tall: metres above the ground it reaches. */
export const RULES={
  siteSign:{on:FIRM,road:.7,soft:.35,tall:8},sign:{on:WALKS,road:.35,tall:2.6},signal:{on:WALKS,road:.5,tall:7},pole:{on:FIRM,road:.5,soft:.1,tall:10},
  lamp:{on:WALKS,road:.35,tall:9},cabinet:{on:FIRM,road:.6,soft:.2,tall:1.6},hydrant:{on:WALKS,road:.3,tall:.9},shelter:{on:WALKS,road:.5,tall:3},
  furniture:{on:[...WALKS,'court'],road:.4,tall:1.2},mailbox:{on:OPEN,road:.05,tall:1.3},fence:{on:FIRM,road:.25,tall:1.8},wall:{on:FIRM,road:.25,tall:2},
  tree:{on:OPEN,road:.5,soft:.4,tall:4},hedge:{on:OPEN,road:.3,soft:.2,tall:1.4},plant:{on:OPEN,road:.25,soft:.15,tall:1},bed:{on:OPEN,road:.15,tall:.1},
  play:{on:[...OPEN,'court'],road:1,tall:3},tower:{on:FIRM,road:1,tall:40},boat:{on:['water'],tall:1.5},dock:{on:['water','ground'],road:1,tall:1},car:{on:['parking','driveway','road'],tall:1.6},
  lotFixture:{on:['parking',...FIRM],tall:1.2},
  // Working places: what stands on a yard, an apron, a burial ground or a field, and the posts of roofs over stalls.
  stand:{on:['parking',...FIRM],road:0,soft:.35,tall:4.2},aircraft:{on:['parking',...FIRM],road:.6,tall:5},equipment:{on:['parking','court',...FIRM],road:.6,soft:.2,tall:4},
  grave:{on:OPEN,road:.8,soft:.6,tall:1},crop:{on:OPEN,road:.6,soft:.4,tall:2},panel:{on:['parking','court',...WALKS],road:.2,tall:3.2},
};
const TRAVEL=/^(road|parking|driveway)$/,CELL=12,RIM=15;

const boxOf=s=>{
  if (s.ring) return s.ring.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
  const a=s.r ?? Math.abs(s.ux)*s.hu+Math.abs(s.uz)*s.hv,b=s.r ?? Math.abs(s.uz)*s.hu+Math.abs(s.ux)*s.hv;
  return [s.x-a,s.z-b,s.x+a,s.z+b];
};
const corners=s=>s.ring ?? [[-1,-1],[1,-1],[1,1],[-1,1]].map(([p,q])=>[s.x+s.ux*s.hu*p-s.uz*s.hv*q,s.z+s.uz*s.hu*p+s.ux*s.hv*q]);
export function insideRing(ring,x,z) {
  let odd=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    // Indexed, not destructured: no iterator per corner (s4).
    const p=ring[j],q=ring[i],ax=p[0],az=p[1],bx=q[0],bz=q[1];
    if ((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) odd=!odd;
  }
  return odd;
}
function ringGap(ring,x,z) {
  let best=Infinity,most=Infinity;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const p=ring[j],q=ring[i],ax=p[0],az=p[1],dx=q[0]-ax,dz=q[1]-az,k=((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1),t=k<0?0:k>1?1:k,u=x-ax-dx*t,v=z-az-dz*t;
    // The root is taken only where the side may be the nearest yet; the hair over is for its rounding.
    if (u*u+v*v>most) continue;
    best=Math.min(best,Math.hypot(u,v));most=best*best*(1+1e-9);
  }
  return best;
}
/** Metres from a point to a shape, 0 inside. */
export function gapTo(s,x,z) {
  if (s.r!==undefined) return Math.max(0,Math.hypot(x-s.x,z-s.z)-s.r);
  if (s.ring) return insideRing(s.ring,x,z)?0:ringGap(s.ring,x,z);
  const dx=x-s.x,dz=z-s.z,u=Math.abs(dx*s.ux+dz*s.uz)-s.hu,v=Math.abs(dz*s.ux-dx*s.uz)-s.hv;
  return Math.hypot(Math.max(0,u),Math.max(0,v));
}
/** Two shapes come within `gap` of one another. */
export function meets(a,b,gap=0) {
  if (a.r!==undefined) return gapTo(b,a.x,a.z)<=a.r+gap;
  if (b.r!==undefined) return gapTo(a,b.x,b.z)<=b.r+gap;
  const p=corners(a),q=corners(b);
  for (let i=0;i<p.length;i++) if (gapTo(b,p[i][0],p[i][1])<=gap) return true;
  for (let i=0;i<q.length;i++) if (gapTo(a,q[i][0],q[i][1])<=gap) return true;
  // Neither holds a corner of the other: their edges cross or they are apart.
  for (let i=0;i<p.length;i++) for (let j=0;j<q.length;j++) {
    const P0=p[i],P1=p[(i+1)%p.length],Q0=q[j],Q1=q[(j+1)%q.length],ax=P0[0],az=P0[1],bx=P1[0],bz=P1[1],cx=Q0[0],cz=Q0[1],dx=Q1[0],dz=Q1[1],d=(bx-ax)*(dz-cz)-(bz-az)*(dx-cx);
    if (Math.abs(d)<1e-9) continue;
    const t=((cx-ax)*(dz-cz)-(cz-az)*(dx-cx))/d,u=((cx-ax)*(bz-az)-(cz-az)*(bx-ax))/d;
    if (t>=0 && t<=1 && u>=0 && u<=1) return true;
  }
  return false;
}
/** Points that cover a shape grown by `gap`, its rim first. */
// Each handed to visit(x,z) in that order, none kept, until one answers (s4: the points the list of them held, in its order).
function probe(s,gap,visit) {
  if (s.r!==undefined) {
    const r=s.r+gap,n=r<.2?4:r<1?8:16;
    if (visit(s.x,s.z)) return true;
    for (let k=0;k<n;k++) if (visit(s.x+Math.cos(k/n*6.2832)*r,s.z+Math.sin(k/n*6.2832)*r)) return true;
    return false;
  }
  if (s.ring) {
    const ring=s.ring;
    for (let i=0;i<ring.length;i++) {
      const p=ring[i],q=ring[(i+1)%ring.length],n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/.8));
      for (let k=0;k<n;k++) if (visit(p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n)) return true;
    }
    return false;
  }
  const hu=s.hu+gap,hv=s.hv+gap,n=Math.max(1,Math.ceil(hu/.35)),m=Math.max(1,Math.ceil(hv/.35));
  for (let i=-n;i<=n;i++) for (let j=-m;j<=m;j++) if (visit(s.x+s.ux*hu*i/n-s.uz*hv*j/m,s.z+s.uz*hu*i/n+s.ux*hv*j/m)) return true;
  return false;
}

const SOLID={building:'building',porch:'building',stairs:'building',post:'building',unit:'building',fence:'fence',wall:'wall',pier:'wall',dock:'dock',pump:'lotFixture'};

export class Space {
  constructor(tile) {
    this.tile=tile;
    this.cells=new Map();
    this.claims=[];
    this.area=tile.bounds.map((v,i)=>i<2?v-RIM:v+RIM);
  }
  /** Within the window this tile knows surely: decisions here are the same next door. */
  known(x,z) {const [w,n,e,s]=this.area;return x>w && z>n && x<e && z<s;}
  claim(kind,shape,{id='',y0=-1,y1=RULES[kind]?.tall ?? 3,owner=''}={}) {
    const c={kind,rank:RANK[kind] ?? 0,shape,id,y0,y1,owner,box:boxOf(shape)};
    this.claims.push(c);
    for (let j=Math.floor(c.box[1]/CELL);j<=Math.floor(c.box[3]/CELL);j++) for (let i=Math.floor(c.box[0]/CELL);i<=Math.floor(c.box[2]/CELL);i++) {
      const k=i*65536+j,list=this.cells.get(k);
      if (list) list.push(c);else this.cells.set(k,[c]);
    }
    return c;
  }
  near(box,visit) {
    for (let j=Math.floor(box[1]/CELL);j<=Math.floor(box[3]/CELL);j++) for (let i=Math.floor(box[0]/CELL);i<=Math.floor(box[2]/CELL);i++) {
      const list=this.cells.get(i*65536+j);
      if (list) for (const c of list) if (c.box[0]<=box[2] && c.box[2]>=box[0] && c.box[1]<=box[3] && c.box[3]>=box[1] && visit(c)) return c;
    }
    return null;
  }
  /** Something recorded here that outranks `kind` (or came first). ignore: kinds, or a claim's owner. */
  standing(kind,shape,{gap=.1,y0=0,y1=RULES[kind]?.tall ?? 3,ignore=null,owner=''}={}) {
    const rank=RANK[kind] ?? 0,b=boxOf(shape),box=[b[0]-gap,b[1]-gap,b[2]+gap,b[3]+gap];
    return this.near(box,c=>c.rank>=rank && c.y0<y1 && c.y1>y0 && !(owner && c.owner===owner) && !ignore?.includes(c.kind) && meets(shape,c.shape,gap));
  }
  /** Ground the kind may not stand on, under or too near the shape: {kind:'surface:road',x,z} or null. */
  surface(kind,shape,{on=RULES[kind]?.on ?? OPEN,road=RULES[kind]?.road ?? 0,soft=RULES[kind]?.soft ?? 0}={}) {
    const {tile}=this;
    // Probed one point at a time, no list of them made (s4).
    let hit=null;
    const off=(x,z)=>{const s=tile.surfaceAt(x,z);if (on.includes(s)) return false;hit={kind:`surface:${s}`,x,z};return true;};
    if (probe(shape,0,off)) return hit;
    if (soft && probe(shape,soft,off)) return hit;
    if (road && probe(shape,road,(x,z)=>{const s=tile.surfaceAt(x,z);if (!TRAVEL.test(s) || on.includes(s)) return false;hit={kind:`surface:${s}`,x,z};return true;})) return hit;
    return null;
  }
  /** How high a plant of radius r may grow here before it stands in front of a window: metres above the ground, Infinity where there is none. */
  sill(x,z,r=.3) {
    let low=Infinity;
    this.near([x-r,z-r,x+r,z+r],c=>{if (c.kind==='view' && gapTo(c.shape,x,z)<r) low=Math.min(low,c.y0);return false;});
    return low;
  }
  blocker(kind,shape,options={}) {
    return this.surface(kind,shape,options) ?? this.standing(kind,shape,options);
  }
  place(kind,shapes,options={}) {
    for (const shape of shapes) if (!this.blocker(kind,shape,options)) {this.claim(kind,shape,options);return shape;}
    return null;
  }
  /** Colliders another kit made, recorded as what they are. */
  solids(colliders) {
    for (const c of colliders ?? []) {
      const kind=SOLID[c.kind] ?? (c.kind==='deck' && String(c.id).startsWith('b:') && c.y0-(this.tile.height?.(c.ring[0][0],c.ring[0][1]) ?? 0)<1.2?'building':/^(tree|car|deck|boat|rubble)/.test(c.kind)?null:/^sign|^lamp|^pole/.test(c.kind)?'sign':/^(play|sport)\./.test(c.kind)?'play':'furniture');
      if (!kind || !(c.r>0 || c.ring?.length>2)) continue;
      const shape=c.r!==undefined?{x:c.x,z:c.z,r:c.r}:{ring:c.ring},[x,z]=c.ring?[c.ring.reduce((n,p)=>n+p[0],0)/c.ring.length,c.ring.reduce((n,p)=>n+p[1],0)/c.ring.length]:[c.x,c.z];
      if (!this.known(x,z)) continue;
      const y=this.tile.height?.(x,z) ?? 0;
      this.claim(kind,shape,{id:c.id ?? c.kind,y0:c.y0-y,y1:c.y1-y,owner:c.id ?? ''});
    }
  }
  /** Free stretches of a line: [[s0,s1]] in metres along it, none shorter than `least`. */
  runs(kind,points,{half=.06,step=.5,least=1,...options}={}) {
    const list=samples(points,step),out=[];
    let from=null,last=0;
    for (let i=1;i<list.length;i++) {
      const a=list[i-1],b=list[i],l=Math.hypot(b.x-a.x,b.z-a.z);
      if (l<1e-4) continue;
      const shape={x:(a.x+b.x)/2,z:(a.z+b.z)/2,ux:(b.x-a.x)/l,uz:(b.z-a.z)/l,hu:l/2,hv:half},free=!this.blocker(kind,shape,options);
      if (free) {from??=a.s;last=b.s;} else if (from!==null) {if (last-from>=least) out.push([from,last]);from=null;}
    }
    if (from!==null && last-from>=least) out.push([from,last]);
    return out;
  }
}

/** The tile's clearance record. Planned and mapped things are in it from the start, so the order kits run in does not matter to them. */
export function spaceOf(tile) {
  if (!tile.space) {
    tile.space=new Space(tile);
    baseClaims(tile,tile.space);
  }
  return tile.space;
}
