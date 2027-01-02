// Meshes: the water surface with what its shader needs at every vertex, and the
// bed beneath it. Fine along the shore, coarse in the open.
import * as clip from '../ground/clip.js';
import {meshRegion,mergePackets,rimPacket,surfacePacket} from '../ground/mesh.js';
import {createGrid,fillPolygon} from '../ground/raster.js';
import {boundsOf} from '../recreation/builder.js';
import {CODE,KINDS,SALT} from './kinds.js';
import {waterField} from './field.js';
import {wetAt} from './around.js';
import {evidenceOf} from '../../world/feature-evidence.js';
import {bodyFields} from './bodies.js';
import {S} from './shore.js';
import {CUT} from './steps.js';
import {around,fallRock,fallSheets,fallsOf,landings,sprayAt,whiteAt,whites} from './falls.js';
import {brokenWater,churnOf} from './white.js';

const BAND=9,DEEP=30,TUCK=.9,SWASH=9;
const BED_TONE={sand:248,gravel:185,soil:101};

/** Packets for one tile. field: the finished ground. */
export function waterMeshes(tile,plan,field) {
  const {bounds}=tile,{regions}=plan,out=[],within=region=>clip.intersect(region,clip.rectRegion(bounds));
  const wet=within(regions.all);
  if (!wet.length && !within(clip.offset(regions.all,SWASH)).length) return out;
  const inner=clip.offset(regions.all,-BAND),deep=clip.offset(regions.all,-DEEP),middle=clip.subtract(inner,deep);
  // Nothing spans a step: bed and surface are cut along it, under what stands there and behind what falls.
  const falls=fallsOf(tile,plan),edges=[...(plan.mapped?.lines ?? []).flatMap(l=>clip.corridor(l,CUT)),...falls.flatMap(f=>clip.corridor([-1,1].map(k=>[f.x+f.dx*k*(f.l/2+.05),f.z+f.dz*k*(f.l/2+.05)]),Math.min(f.half,CUT)))];
  const beside=(x,z)=>plan.distance(x,z)<0?plan.level(x,z):field.height(x,z,true);
  if (falls.length) field=Object.create(field,{height:{value:underFalls(plan,field,falls)}});
  if (wet.length) {
    const bed=(x,z)=>plan.bed(x,z,field.height(x,z,true));
    const beds=[[clip.subtract(regions.all,inner),4],[middle,8]].map(([r,cell])=>surfacePacket(meshRegion(within(edges.length?clip.subtract(r,edges):r),bounds,cell),'bed',field,{heightAt:bed})).filter(Boolean);
    // Closed from below along the tile's edge, as the ground is.
    const rim=rimPacket(beds,bounds,1.5),rock=beds.length?fallRock(falls,bounds,tile.origin,beside):null;
    // The rock that water falls over is a part of the bed.
    if (rock) beds[0]=mergePackets([beds[0],{...beds[0],position:Float32Array.from(rock.position),normal:Int16Array.from(rock.normal,v=>Math.round(v*32767)),index:rock.index,bounds:boundsOf(rock.position)}]);
    out.push(...beds,rim);
    // Solid, never drawn: the water over it is opaque.
    out.push(surfacePacket(meshRegion(within(deep),bounds,16),'bedDeep',field,{roadway:true}));
  }
  // The surface runs on under the bank, so its edge is wherever the ground rises through it.
  const salt=[...regions.byKind].filter(([k])=>SALT.has(k)).flatMap(([,r])=>r),fresh=[...regions.byKind].filter(([k])=>!SALT.has(k)).flatMap(([,r])=>r);
  const reach=clip.union(clip.offset(fresh,TUCK),clip.offset(salt,SWASH),regions.all);
  const open=[...regions.byKind.keys()].some(k=>k==='river' || k==='stream' || k==='canal')?8:16;
  // Where water lands the surface is meshed fine, for the white of it: finest below a weir, where that is a narrow strip.
  const cells=falls.length?onCells(bounds,[landings(falls.filter(f=>!f.wild)),[...landings(falls.filter(f=>f.wild)),...around(falls)],whites(falls)]):[[],[],[]],
    [weir,land]=cells.slice(0,2).map(c=>c.length?clip.intersect(reach,c):c),below=cells[2].length?clip.subtract(clip.intersect(clip.intersect(reach,inner),cells[2]),edges):[],gone=[...weir,...land,...below,...edges],cut=region=>gone.length?clip.subtract(region,gone):region;
  const parts=[meshRegion(within(cut(clip.subtract(reach,inner))),bounds,2),meshRegion(within(cut(middle)),bounds,8)];
  for (const [region,cell] of [[weir,2],[land,4]]) if (region.length) parts.push(meshRegion(clip.subtract(region,edges),bounds,cell));
  if (below.length) parts.push(meshRegion(below,bounds,8));
  const sheets=fallSheets(falls,bounds,{origin:tile.origin,beside});
  if (sheets) parts.push(sheets);
  out.push(surface(tile,plan,field,parts,'water',falls),surface(tile,plan,field,[meshRegion(within(cut(deep)),bounds,open)],'waterDeep'));
  return out.filter(Boolean);
}

const CELL=8;
/** Lists of rings as regions of whole cells of a tile, each without the cells of those before it: quick to cut out and to mesh. */
function onCells(bounds,lists) {
  const fine=createGrid(bounds,CELL/4,Uint8Array),n=fine.cols/4,taken=new Uint8Array(n*n);
  return lists.map((rings,k)=>{
    fine.data.fill(0);
    for (const ring of rings) fillPolygon(fine,[ring],1);
    for (let i=0;i<fine.data.length;i++) if (fine.data[i]) {const o=(i/fine.cols>>2)*n+(i%fine.cols>>2);if (!taken[o]) taken[o]=k+1;}
    const rects=[],open=new Map();
    for (let j=0;j<=n;j++) {
      const now=new Map();
      for (let i=0;j<n && i<n;i++) if (taken[j*n+i]===k+1) {const a=i;while (i<n && taken[j*n+i]===k+1) i++;now.set(a*64+i,open.get(a*64+i) ?? j);}
      for (const [key,top] of open) if (!now.has(key)) rects.push([bounds[0]+(key>>6)*CELL,bounds[1]+top*CELL,bounds[0]+(key&63)*CELL,bounds[1]+j*CELL]);
      open.clear();
      for (const [key,top] of now) open.set(key,top);
    }
    return rects.length>1?clip.union(...rects.map(clip.rectRegion)):rects.length?clip.rectRegion(rects[0]):[];
  });
}

// The finished ground is held on a lattice and runs down from the upper bed to the lower one: at a fall it would stand in the lower water.
// Past the end of a fall over rock the water itself comes down in a few metres, its triangles and the bed's not the same ones: there the bed
// lies as much lower as the water falls across one of them, or it would stand out in splinters.
const underFalls=(plan,field,falls)=>{
  const wild=falls.filter(f=>f.wild),box=boxOf(wild,30);
  return (x,z,...more)=>{
    const y=field.height(x,z,...more),d=plan.distance(x,z);
    if (d>=-1.5) return y;
    let low=plan.level(x,z)-.9;
    if (x>box[0] && x<box[2] && z>box[1] && z<box[3]) {
      const fall=Math.hypot(...plan.steep(x,z));
      if (fall>.3) low-=Math.min(30,fall*7)*Math.min(1,(-d-1.5)/4);
    }
    return Math.min(y,low);
  };
};
const boxOf=(falls,by)=>falls.reduce((b,f)=>[Math.min(b[0],f.x-by),Math.min(b[1],f.z-by),Math.max(b[2],f.x+by),Math.max(b[3],f.z+by)],[Infinity,Infinity,-Infinity,-Infinity]);

const fieldsOf=new WeakMap();
function toneField(tile) {
  if (!fieldsOf.has(tile)) {const ev=evidenceOf(tile);fieldsOf.set(tile,waterField(ev.coarseColor,wetAt(ev.around?.water ?? tile.vectors.water)));}
  return fieldsOf.get(tile);
}
function surface(tile,plan,field,parts,material,falls=[]) {
  const count=parts.reduce((n,p)=>n+p.p.length/2,0),indices=parts.reduce((n,p)=>n+p.i.length,0);
  if (!indices) return null;
  const position=new Float32Array(count*3),normal=new Int16Array(count*3),body=new Float32Array(count*4),motion=new Float32Array(count*4),rimA=new Uint8Array(count*4),rimB=new Uint8Array(count*4),tone=new Uint8Array(count*4),tint=toneField(tile),fields=bodyFields(tile),q2=[0,0],way=[0,0,0],broken=brokenWater(tile,plan),seen=[0,0];
  const index=count>65535?new Uint32Array(indices):new Uint16Array(indices),rim=plan.rim(),r=new Float32Array(9),f=[0,0];
  let v=0,at=0;
  for (const part of parts) {
    const base=v;
    for (let k=0;k<part.p.length;k+=2,v++) {
      const x=part.p[k],z=part.p[k+1],ground=plan.bed(x,z,field.height(x,z,true)),d=plan.distance(x,z),code=plan.kindAt(x,z),salt=code===CODE.ocean || code===CODE.bay;
      let y=part.y?.[k/2] ?? plan.level(x,z);
      if (Number.isNaN(y)) y=ground-.5;
      const beach=salt?plan.shore.beach(x,z)*plan.surf(x,z):0;
      const depth=part.depth?.[k/2] ?? y-ground;
      // Where waves run up a beach the sheet lies on the sand.
      if (d>0 && beach>.05) y=Math.max(y,ground+.035);
      position[v*3]=x;position[v*3+1]=y;position[v*3+2]=z;
      normal[v*3+1]=32767;
      const pour=part.pour && !Number.isNaN(part.pour[k/2*5])?part.pour.slice(k/2*5,k/2*5+5):null;
      body.set(pour?[pour[0],pour[1],code,pour[2]]:[depth,d,code,0],v*4);
      if (part.flow) {f[0]=part.flow[k];f[1]=part.flow[k+1];} else {plan.flow(x,z,way);f[0]=way[0];f[1]=way[1];}
      let churn=0;
      if (!part.white && (code===CODE.river || code===CODE.stream)) {if (code===CODE.river) broken(x,z,d,seen,way[2]>.014);else seen[0]=seen[1]=0;churn=churnOf(way[2],d,...seen);}
      motion.set(pour?[f[0],f[1],pour[3],-1-pour[4]]:[f[0],f[1],part.white?.[k/2] ?? (falls.length?Math.max(churn,whiteAt(falls,x,z,tile.bounds)):churn),beach],v*4);
      const own=fields.body(x,z)?.tone;
      if (own) {q2[0]=own[0];q2[1]=own[1];} else tint(x,z,KINDS[code],q2);
      tone[v*4]=Math.round(q2[0]*127.5);tone[v*4+1]=Math.round(q2[1]*255);tone[v*4+2]=salt?0:Math.round(fields.plants(x,z,d,plan.fetch(x,z))*255);
      // Far patches carry their kind here. The near mesh has a spare byte for
      // the substrate, from organic shallows through gravel to pale sand.
      const bank=d>-18?plan.shore.at(x,z):S.none;
      const exposed=bank===S.bare || (bank===S.wild || bank===S.lawn) && plan.shore.width(x,z)>1.5;
      tone[v*4+3]=bank===S.marsh?0:bank===S.mud?40:bank===S.beach?255:exposed?
        BED_TONE[plan.shore.cover(x,z)]:bank===S.wild?84:128;
      if (rim) {
        rim(x,z,r);
        for (let q=0;q<4;q++) {rimA[v*4+q]=Math.round(r[q]*255);rimB[v*4+q]=Math.round(r[q+4]*255);}
        if (!pour) body[v*4+3]=Math.min(1,r[8]/600);
      }
    }
    for (let k=0;k<part.i.length;k++) index[at++]=part.i[k]+base;
    if (falls.length && !part.y) whiten(position,motion,index,at-part.i.length,at,tile.bounds);
  }
  return {material,position,normal,uv:null,color:null,index,castShadow:false,receiveShadow:false,lod:'all',bounds:boundsOf(position),
    extra:{aBody:{array:body,itemSize:4,normalized:false},aMotion:{array:motion,itemSize:4,normalized:false},
      aTone:{array:tone,itemSize:4,normalized:true},aRimA:{array:rimA,itemSize:4,normalized:true},aRimB:{array:rimB,itemSize:4,normalized:true}}};
}

// Past the end of a fall the surface itself comes down from the upper water to the lower, all in a triangle or two. Water that stands so
// steep is white. (Not on the tile's edge, where the neighbour may have no such triangle.)
export function whiten(position,motion,index,from,to,[w,n,e,s]) {
  for (let k=from;k<to;k+=3) {
    const [a,b,c]=[index[k]*3,index[k+1]*3,index[k+2]*3],h=q=>position[q+1],tall=Math.max(h(a),h(b),h(c))-Math.min(h(a),h(b),h(c));
    if (tall<.8) continue;
    const X=q=>position[q]-position[a],Y=q=>h(q)-h(a),Z=q=>position[q+2]-position[a+2],flat=Math.abs(X(b)*Z(c)-Z(b)*X(c));
    if (flat>1.4*Math.hypot(Y(b)*Z(c)-Z(b)*Y(c),X(b)*Y(c)-Y(b)*X(c))) continue;
    for (const q of [a,b,c]) if (position[q]>w && position[q]<e && position[q+2]>n && position[q+2]<s) motion[q/3*4+2]=Math.max(3.2,motion[q/3*4+2]);
  }
}

const STEP=4;
/** What physics needs: level, distance to the waterline, kind and current on a 4 m lattice. */
export function waterMeta(tile,plan) {
  const meta=tile.waterMeta,[w,n,e]=tile.bounds;
  if (!plan) return meta;
  const size=Math.round((e-w)/STEP)+1,level=new Float32Array(size*size),shore=new Int8Array(size*size),kind=new Uint8Array(size*size),flow=new Int8Array(size*size*2),f=[0,0];
  let any=false;
  for (let r=0;r<size;r++) for (let c=0;c<size;c++) {
    const o=r*size+c,x=w+c*STEP,z=n+r*STEP,d=plan.distance(x,z);
    level[o]=plan.level(x,z);
    shore[o]=Math.round(Math.max(-12.7,Math.min(12.7,d))*10);
    kind[o]=plan.kindAt(x,z);
    if (d<4) any=true;
    plan.flow(x,z,f);
    flow[o*2]=Math.round(f[0]*40);flow[o*2+1]=Math.round(f[1]*40);
  }
  if (any) Object.assign(meta,{step:STEP,size,level,shore,kind,flow,names:KINDS});
  const spray=sprayAt(fallsOf(tile,plan),tile.bounds);
  if (spray.length) meta.spray=spray;
  return meta;
}
