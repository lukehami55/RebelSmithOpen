// Bridges of the distant country: the same plan the near tiles make (structures.js, spans.js) from coarse heights, built
// with the pieces that can be seen from where no tile stands. Cut where tiles meet, so each gives way to its own tile.
import {samples} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {railSpans} from '../rails/plan.js';
import {railGirders} from '../rails/girders.js';
import {wetTest} from '../rails/water.js';
import {footbridges} from './footbridges.js';
import {skywayOfPath} from '../buildings/skyways.js';
import {planMedians} from './medians.js';
import {buildNetwork} from './network.js';
import {DEPTH,planStructures,structureBoxes} from './structures.js';
import {planForm,planSpans,readBridge} from './spans.js';
import {SpanKit} from './span-kit.js';
import {markDeckWalks} from './deck-walks.js';

const TILE=256,STEP=12,REACH=3000,THIN=.24,RAIL=.86,BENT=30,DECK=[.5,.48,.44],RAILDECK=1.5;
const grow=(b,d)=>b.map((v,i)=>i<2?v-d:v+d);

/** The window a patch must know the ground of: every structure over it from end to end. Null where there is none. */
export function bridgeBox(v,bounds) {
  if (!v || ![v.roads,v.rails,v.paths].some(l=>l.some(r=>r.bridge && overlaps(r.box,bounds,30)))) return null;
  const list=structureBoxes([...v.roads,...v.rails,...v.paths],bounds),limit=grow(bounds,REACH);
  const b=grow(list.reduce((q,r)=>[Math.min(q[0],r[0]),Math.min(q[1],r[1]),Math.max(q[2],r[2]),Math.max(q[3],r[3])],[Infinity,Infinity,-Infinity,-Infinity]),64);
  return {box:b.map((q,i)=>(i<2?Math.max:Math.min)(q,limit[i])),list};
}
/** Lattice points of that window, and the sampler over the heights found there. */
export function bridgeLattice({box:[w,n,e,s]}) {
  const x0=Math.floor(w/STEP)*STEP,z0=Math.floor(n/STEP)*STEP,cols=Math.ceil((e-x0)/STEP)+1,rows=Math.ceil((s-z0)/STEP)+1,points=new Float64Array(cols*rows*2);
  for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {points[(r*cols+c)*2]=x0+c*STEP;points[(r*cols+c)*2+1]=z0+r*STEP;}
  return {points,over:h=>(x,z)=>{
    const u=(x-x0)/STEP,v=(z-z0)/STEP;
    if (u<0 || v<0 || u>cols-1 || v>rows-1) return null;
    const i=Math.min(cols-2,Math.floor(u)),j=Math.min(rows-2,Math.floor(v)),a=u-i,b=v-j,o=j*cols+i;
    return (h[o]*(1-a)+h[o+1]*a)*(1-b)+(h[o+cols]*(1-a)+h[o+cols+1]*a)*b;
  }};
}

// Flat faces, kept apart by the tile that will replace them.
class Parts {
  constructor() {this.tiles=new Map();}
  at(x,z) {
    const tx=Math.floor(x/TILE),tz=Math.floor(z/TILE),key=tx+','+tz;
    if (!this.tiles.has(key)) this.tiles.set(key,{tx,tz,position:[],normal:[],color:[]});
    return this.tiles.get(key);
  }
  quad(a,b,c,d,_,color) {
    const p=this.part ?? this.at((a[0]+c[0])/2,(a[2]+c[2])/2),ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const k=127/(Math.hypot(nx,ny,nz) || 1);
    nx=Math.round(nx*k);ny=Math.round(ny*k);nz=Math.round(nz*k);
    for (const v of [a,b,c,a,c,d]) {p.position.push(v[0],v[1],v[2]);p.normal.push(nx,ny,nz,0);p.color.push(color[0]*255,color[1]*255,color[2]*255,255);}
  }
  list() {return [...this.tiles.values()].map(p=>({tx:p.tx,tz:p.tz,position:new Float32Array(p.position),normal:new Int8Array(p.normal),color:Uint8Array.from(p.color,Math.round)}));}
}
// The near kit's members, less those too thin to be seen, without their ends, and with nothing to run into.
class FarKit extends SpanKit {
  constructor(own,base,parts) {
    super(own,base);
    this.parts=parts;this.steel=parts;
  }
  beam(p,q,w,h,color,up) {
    if (Math.max(w,h)<THIN) return;
    const x=(p[0]+q[0])/2,z=(p[2]+q[2])/2,a=[q[0]-p[0],q[2]-p[2]];
    if (!this.own(x,z)) return;
    // Every face of a member belongs to the tile its middle is in, as the member does there.
    this.parts.part=this.parts.at(x,z);
    const l=Math.hypot(a[0],q[1]-p[1],a[1]);
    if (l>.05) super.beam(p,q,w,h,color,up);
    this.parts.part=null;
  }
  box(F,f0,f1,o0,o1,y0,y1,color) {
    const m=F((f0+f1)/2,(o0+o1)/2,0);
    this.parts.part=this.parts.at(m[0],m[2]);
    super.box(F,f0,f1,o0,o1,y0,y1,color,null);
    this.parts.part=null;
  }
  post() {}
}

/** {decks:[{half,bridge,list:[{x,z,dx,dz,y}]}], parts:[{tx,tz,position,normal,color}]}; v: features of a patch, far(x,z): heights or null. */
export function farBridges(v,bounds,found,far,heightAt,origin=null) {
  const near=found.list.map(b=>grow(b,50)),by=r=>near.some(b=>overlaps(r.box,b));
  const network=buildNetwork(v.roads.filter(r=>by(r) && r.service!=='driveway' && r.cls!=='track'),null,[],null,origin);
  planMedians(network,bounds);
  markDeckWalks(v.paths.filter(by),network.edges);
  for (const p of v.paths) if (p.skyway===undefined) p.skyway=Boolean(skywayOfPath(p,v.built ?? v.nearBuildings ?? v.buildings ?? []));
  const feet=footbridges(v.paths,network.edges,bounds,v.decks ?? []).filter(e=>e.length>40);
  const structures=planStructures({edges:[...network.edges,...feet]},far,{rails:(v.rails ?? []).filter(by)},bounds),plans=planSpans(structures,v.bridges);
  const [w,n,e,s]=bounds,own=(x,z)=>x>=w && x<e && z>=n && z<s,ground=(x,z)=>far(x,z) ?? heightAt(x,z),parts=new Parts(),kit=new FarKit(own,ground,parts),decks=[];
  const streets=network.edges.filter(q=>!q.bridge);
  kit.standing={roads:streets};
  for (const edge of structures.edges) {
    if (!overlaps(edge.box,bounds,edge.half+20)) continue;
    const list=cut(samples(edge.points,8)).map(p=>({...p,y:structures.yAt(edge,p.s)}));
    decks.push({half:edge.half+(edge.middle ?? 0),cls:edge.cls,foot:edge.foot,list});
    sides(list,edge.half+.15,edge.foot && plans.light(edge)?.45:DEPTH,edge.foot?.1:RAIL,DECK);
    if (edge.half>1.4) bents(edge);
  }
  for (const {path,plan} of plans.list) if (overlaps(path.box,bounds,30)) kit.build(path,plan,path.foot?.45:DEPTH);
  const soaked=wetTest(v.water);
  for (const path of railSpans(v.rails ?? [],bounds,far,v.water,streets)) {
    const plan=planForm(path,readBridge(path,v.bridges)),list=cut(path.pts.filter((_,i)=>i%3===0 || i===path.pts.length-1)),plain=!plan || plan.form==='girder';
    decks.push({half:2.6,rail:true,list});
    sides(list,2.85,plain?.6:RAILDECK,plain?.3:.55,[.3,.29,.28]);
    if (!plain) kit.build(path,plan,RAILDECK);
    else railGirders(kit,path,{wet:soaked,depth:RAILDECK});
  }
  return {decks,parts:parts.list()};

  // A wall each side from rail to girder, seen from within and without, and the underside.
  function sides(list,half,deep,rail,color) {
    const P=(p,o,h)=>[p.x-p.dz*o,p.y+h,p.z+p.dx*o];
    for (let i=1;i<list.length;i++) {
      const a=list[i-1],b=list[i],x=(a.x+b.x)/2,z=(a.z+b.z)/2;
      if (!own(x,z)) continue;
      parts.part=parts.at(x,z);
      for (const o of [-half,half]) {
        const out=[P(a,o,rail),P(a,o,-deep),P(b,o,-deep),P(b,o,rail)],inner=[P(a,o,0),P(a,o,rail),P(b,o,rail),P(b,o,0)];
        parts.quad(...(o<0?out.toReversed():out),null,color);
        if (rail>.2) parts.quad(...(o<0?inner.toReversed():inner),null,color);
      }
      parts.quad(P(a,half,-deep),P(a,-half,-deep),P(b,-half,-deep),P(b,half,-deep),null,color);
    }
    parts.part=null;
  }
  function bents(edge) {
    const count=Math.floor((edge.length-18)/BENT);
    if (count<1) return;
    const gap=edge.length/(count+1),columns=edge.half<=5.6?1:Math.max(2,Math.round(edge.half*2/7.5)),spread=edge.half-1.9,look=at(samples(edge.points,8));
    for (let k=1;k<=count;k++) {
      const here=gap*k,p=look(here),top=structures.yAt(edge,here)-DEPTH;
      if (!own(p.x,p.z) || plans.quiet(edge,here) || k%2 && wet(p.x,p.z)) continue;
      const F=frame(look)(here);
      parts.part=parts.at(p.x,p.z);
      let stands=0;
      for (let i=0;i<columns;i++) {
        const o=columns===1?0:-spread+2*spread*i/(columns-1),q=F(0,o,0),low=ground(q[0],q[2])-.6;
        if (top-low<2.6 || kit.taken(q[0],q[2],1.8)) continue;
        stands++;
        post(F,o,low,top-1);
      }
      if (stands) {
        const r=edge.half-.2,y0=top-1.1,y1=top+.02;
        for (const t of [-.75,.75]) {const f=[F(t,-r,y1),F(t,-r*.6,y0),F(t,r*.6,y0),F(t,r,y1)];parts.quad(...(t<0?f:f.toReversed()),null,DECK);}
      }
      parts.part=null;
    }
  }
  function post(F,o,y0,y1) {
    const r=.55,c=[[-r,o-r],[r,o-r],[r,o+r],[-r,o+r]];
    for (let k=0;k<4;k++) {const n=(k+1)%4;parts.quad(F(...c[k],y0),F(...c[k],y1),F(...c[n],y1),F(...c[n],y0),null,DECK);}
  }
  function wet(x,z) {return v.water.some(b=>x>b.box[0] && x<b.box[2] && z>b.box[1] && z<b.box[3] && inRing(b.outer,x,z));}
}

/** Points at distances along a list of samples. */
function at(pts) {
  return s=>{
    let i=1;
    while (i<pts.length-1 && pts[i].s<s) i++;
    const a=pts[i-1],b=pts[i],t=Math.max(0,Math.min(1,(s-a.s)/(b.s-a.s || 1)));
    return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,y:a.y==null?0:a.y+(b.y-a.y)*t,dx:a.dx,dz:a.dz};
  };
}
const frame=look=>s=>{const p=look(s);return (f,o,y)=>[p.x+p.dx*f-p.dz*o,y,p.z+p.dz*f+p.dx*o];};

/** A sample wherever the line passes from one tile to the next. */
export function cut(list) {
  const out=[list[0]];
  for (let i=1;i<list.length;i++) {
    const a=list[i-1],b=list[i],at=[];
    for (const k of ['x','z']) {
      const [lo,hi]=a[k]<b[k]?[a[k],b[k]]:[b[k],a[k]];
      for (let t=Math.ceil(lo/TILE)*TILE;t<hi;t+=TILE) if (t>lo) at.push((t-a[k])/(b[k]-a[k]));
    }
    for (const t of at.sort((p,q)=>p-q)) out.push(Object.fromEntries(['x','z','s','dx','dz','y'].filter(k=>a[k]!=null).map(k=>[k,a[k]+(b[k]-a[k])*t])));
    out.push(b);
  }
  return out;
}
function inRing(ring,x,z) {
  let odd=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) if ((ring[i][1]>z)!==(ring[j][1]>z) && x<(ring[j][0]-ring[i][0])*(z-ring[i][1])/(ring[j][1]-ring[i][1])+ring[i][0]) odd=!odd;
  return odd;
}
