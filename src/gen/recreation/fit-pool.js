// Read: pools as the photograph shows them. A mapped pool says that a pool is here; the water itself says where, what shape,
// and how many basins there are. A traced outline is often years old (a leisure pool rebuilt as a lap pool) or hand-drawn round
// two basins at once, so the map is the question and the picture the answer. Where the picture cannot see water (no picture, a
// roof, a winter cover) the map stands.
import {areaOf,boundsOf,grow,insideShape,join,lineDistance,makeFrame,ringDistance} from './geometry.js';
import {components,describe} from './evidence.js';
import {cellShapes} from '../golf/outline.js';
import {lifeless} from './find-courts.js';
import {oncePerPicture,pixelReader} from '../ground/pixels.js';

const STEP=.5,REACH=24;
// Lengths pools are built to: 25 yards, 25 metres, 50 metres.
const LENGTHS=[22.86,25,50];

/**
 * Open water of a pool at one pixel: teal to pale cyan, and dark in near infrared beside its own green. Deep water is so dark in red
 * that NDVI says nothing there (it reads +.3 to +.6 over a lap pool); the infrared/green ratio holds from a deep lane to a beach entry
 * (.2 to .5), while sail cloth, painted roofs, decks and grass all stand near 1.
 */
export function poolPixel(r,g,b,nir) {
  if (b<60 || b-r<28 || g-r<12 || g<b*.55) return false;
  return nir!=null && nir<g*.7;
}
/** Blue that hides water from above: sail cloth and painted canopies are blue to the eye but bright in infrared. */
const shadePixel=(r,g,b,ndvi)=>b>60 && b-r>35 && ndvi!=null && ndvi>.12;

/** Fills holes of a mask smaller than `most` cells (lane lines, swimmers, floats). */
function fillHoles(mask,cols,rows,most) {
  const out=Uint8Array.from(mask,v=>v?1:0),seen=new Uint8Array(mask.length),stack=[];
  for (let o=0;o<mask.length;o++) {
    if (out[o] || seen[o]) continue;
    const hole=[];let edge=false;
    stack.push(o);seen[o]=1;
    while (stack.length) {
      const q=stack.pop(),i=q%cols,j=(q-i)/cols;
      hole.push(q);
      if (i===0 || j===0 || i===cols-1 || j===rows-1) edge=true;
      for (const n of [q-1,q+1,q-cols,q+cols]) if (n>=0 && n<mask.length && !out[n] && !seen[n] && Math.abs(n%cols-i)<=1) {seen[n]=1;stack.push(n);}
    }
    if (!edge && hole.length<=most) for (const q of hole) out[q]=1;
  }
  return out;
}
const spread=(mask,cols,rows,value)=>{
  const out=mask.slice();
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) if (mask[j*cols+i]===value) for (let b=-1;b<=1;b++) for (let a=-1;a<=1;a++) {const x=i+a,y=j+b;if (x>=0 && y>=0 && x<cols && y<rows) out[y*cols+x]=value;}
  return out;
};

/** A basin as built: a rectangle where it fills one (lap pools, wading pools), else its own traced shape. */
function basin(c,cells,shade,field) {
  const {cols,step,origin}=field,f=makeFrame(c.u,c.v,c.ux,c.uz,c.long/2,c.short/2);
  // Water and the blue that hides it, inside the box the water spans.
  let held=0,total=0;
  for (let v=-f.hv+step/2;v<f.hv;v+=step) for (let u=-f.hu+step/2;u<f.hu;u+=step) {
    const [x,z]=f.at(u,v),i=Math.floor((x-origin[0])/step),j=Math.floor((z-origin[1])/step),o=j*cols+i;
    total++;
    if (cells.has(o) || shade[o]) held++;
  }
  const rect=held/Math.max(1,total)>.84 && c.short>2.2;
  if (rect) {
    const snap=LENGTHS.find(L=>Math.abs(c.long-L)<1.3),g=makeFrame(f.x,f.z,f.ux,f.uz,(snap ?? c.long)/2,f.hv);
    return {ring:g.rect(-g.hu,-g.hv,g.hu,g.hv),rect:true,frame:g};
  }
  const shape=cellShapes([...cells],field,1.1)[0];
  return shape && {ring:shape.outer,rect:false};
}

/** Basins and their deck about a group of mapped pools: {pools:[{ring,rect,area}], deck:{outer,holes}|null} or null when the picture is silent. */
export function lookAt(tile,box,blocked,publicPools=[]) {
  const [w,n,e,s]=box,cols=Math.round((e-w)/STEP),rows=Math.round((s-n)/STEP),px=pixelReader(tile.imagery),dead=lifeless(tile,(w+e)/2,(n+s)/2);
  const water=new Uint8Array(cols*rows),shade=new Uint8Array(cols*rows),paved=new Uint8Array(cols*rows);
  let seen=0;
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const x=w+(i+.5)*STEP,z=n+(j+.5)*STEP,o=j*cols+i;
    if (!px.colour(x,z)) continue;
    seen++;
    const {r,g,b}=px,v=tile.imagery.ndvi(x,z),nir=tile.imagery.nir(x,z);
    if (blocked(x,z)) continue;
    // Some deep ends are nearly black in infrared *and* green. Only relax the
    // ratio over mapped public water, never over the adjoining deck or roofs.
    if (poolPixel(r,g,b,nir) || (nir!=null && nir<78 && nir<g*.94 && g<=95 && b>=55 &&
      b-r>=32 && g-r>=17 && g>=b*.55 && publicPools.some(p=>insideShape(x,z,p)))) water[o]=1;
    else if (shadePixel(r,g,b,v)) shade[o]=1;
    else if (v!=null && v<dead+.05 && r*.21+g*.72+b*.07>105) paved[o]=1;
  }
  if (seen<cols*rows*.9) return null;
  // Lane lines and swimmers close up; separate basins stay apart (decks between them are wider than a metre).
  const closed=fillHoles(spread(spread(water,cols,rows,1),cols,rows,0),cols,rows,140);
  const field={cols,rows,step:STEP,origin:[w,n]},pools=[];
  // Two basins that touch through a neck narrower than three metres (a beach entry, a slot under a bridge) are two basins.
  let core=closed;
  for (let k=0;k<3;k++) core=spread(core,cols,rows,0);
  const cores=components(core,cols,rows,STEP,{min:20,diagonal:false,origin:[w,n]}),owner=new Int32Array(closed.length).fill(-1);
  cores.forEach((c,k)=>{for (const o of c.cells) owner[o]=k;});
  // Grow each core back over the water it came from, one ring at a time, so a neck is shared out and nothing is lost.
  for (let ring=0;ring<6;ring++) {
    const next=owner.slice();
    for (let o=0;o<closed.length;o++) if (closed[o] && owner[o]<0) {const i=o%cols;for (const q of [o-1,o+1,o-cols,o+cols]) if (q>=0 && q<closed.length && Math.abs(q%cols-i)<=1 && owner[q]>=0) {next[o]=owner[q];break;}}
    owner.set(next);
  }
  const parts=cores.map((_,k)=>[]);
  for (let o=0;o<closed.length;o++) if (owner[o]>=0) parts[owner[o]].push(o);
  // Small basins too narrow to keep a core (a spa, a wading strip) stand as they are.
  for (const c of components(Uint8Array.from(closed,(v,o)=>v && owner[o]<0?1:0),cols,rows,STEP,{min:16,diagonal:false,origin:[w,n]})) parts.push(c.cells);
  for (const cells of parts) {
    if (cells.length*STEP*STEP<4) continue;
    const c=describe(cells,cols,STEP,[w,n]);
    // A strip narrower than a person can swim in is a wet edge or a gutter, not a basin.
    if (c.short<2.2) continue;
    const b=basin(c,new Set(cells),shade,field);
    if (b) pools.push({...b,area:c.area});
  }
  if (!pools.length) return {pools,deck:null};
  // The deck: pale lifeless ground joined to the water, no farther from it than a deck runs.
  const wet=pools.map(p=>({outer:p.ring,holes:[]})),reachOf=(x,z)=>wet.reduce((d,p)=>Math.min(d,insideShape(x,z,p)?0:ringDistance(x,z,p.outer)),Infinity);
  const ground=new Uint8Array(cols*rows);
  for (let o=0;o<ground.length;o++) if (paved[o] || water[o] || closed[o] || shade[o]) {const i=o%cols,j=(o-i)/cols;if (reachOf(w+(i+.5)*STEP,n+(j+.5)*STEP)<16) ground[o]=1;}
  const near=components(fillHoles(ground,cols,rows,60),cols,rows,STEP,{min:40,diagonal:false,origin:[w,n]}).filter(c=>c.cells.some(o=>closed[o]));
  const deck=near.length?join(near.flatMap(c=>cellShapes(c.cells,field,1.4))).sort((a,b)=>areaOf(b)-areaOf(a))[0] ?? null:null;
  return {pools,deck};
}

/**
 * Mapped pools -> groups as seen: [{ids, pools:[{ring,rect,area,seen}], deck, isPublic}]. Pools of one group share a deck and a fence.
 * isPublic(pitch): a community pool rather than a back-yard one.
 */
export function fitPools(tile,mapped,{isPublic}) {
  const groups=join(mapped.map(p=>({outer:p.outer,holes:[]})).flatMap(p=>grow(p,REACH/2))).map(g=>({shape:g,members:mapped.filter(p=>insideShape(...p.outer[0],g))})).filter(g=>g.members.length);
  const buildings=tile.vectors.nearBuildings.filter(b=>(b.minHeight ?? 0)<2),parking=tile.vectors.parking,roads=tile.vectors.roads;
  const out=[];
  for (const {shape,members} of groups) {
    const box=boundsOf(shape.outer).map((v,i)=>Math.round(i<2?v-6:v+6)),id=members.map(p=>p.id).sort().join('+');
    const indoor=members.every(p=>buildings.some(b=>insideShape(...p.outer[0],{outer:b.outer,holes:[]}) && areaOf({outer:b.outer,holes:[]})>areaOf(p)));
    const blocked=(x,z)=>buildings.some(b=>x>b.box[0] && x<b.box[2] && z>b.box[1] && z<b.box[3] && insideShape(x,z,{outer:b.outer,holes:[]})) ||
      parking.some(q=>x>q.box[0] && x<q.box[2] && z>q.box[1] && z<q.box[3] && insideShape(x,z,q)) || roads.some(r=>!r.bridge && x>r.box[0]-5 && x<r.box[2]+5 && z>r.box[1]-5 && z<r.box[3]+5 && lineDistance(x,z,r.points)<3);
    const publicPools=members.filter(p=>isPublic(p)),publicGroup=publicPools.length>0;
    const look=!indoor && tile.imagery?oncePerPicture(tile.imagery,`pools ${id} ${box}`,box,()=>lookAt(tile,box,blocked,publicPools)):null;
    const mappedPools=members.map(p=>({ring:p.outer,rect:false,area:areaOf(p),seen:false,id:p.id}));
    // A few scattered blue pixels beside a covered pool cannot replace its
    // outline. A clearly wet replacement still wins, even if it moved.
    const scant=publicGroup && look && look.pools.reduce((a,p)=>a+p.area,0)<Math.min(20,mappedPools.reduce((a,p)=>a+p.area,0)*.04);
    if (!look || !look.pools.length || scant) {
      // Silent picture: the map stands. Grass where the map says water is a pool filled in.
      const gone=look && members.every(p=>grassUnder(tile,p));
      if (!gone) out.push({id,pools:mappedPools,deck:null,isPublic:publicGroup,seen:false});
      continue;
    }
    // Basins far smaller than the mapped water near them are spas beside it; all are kept.
    const pools=look.pools.filter(p=>p.area>=(publicGroup?3:5)).map((p,k)=>({...p,seen:true,id:`${id}#${k}`}));
    out.push({id,pools,deck:publicGroup?look.deck:null,isPublic:publicGroup,seen:true});
  }
  return out;
}
function grassUnder(tile,p) {
  const [x0,z0,x1,z1]=boundsOf(p.outer);let n=0,green=0;
  for (let z=z0+.5;z<z1;z+=1) for (let x=x0+.5;x<x1;x+=1) {
    if (!insideShape(x,z,p)) continue;
    const v=tile.imagery.ndvi(x,z);
    if (v==null) continue;
    n++;if (v>.25) green++;
  }
  return n>8 && green>n*.7;
}
