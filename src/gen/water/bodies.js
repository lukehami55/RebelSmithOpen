// One body of water, one reading: its kind, its colour and whether anything floats on it are settled from the whole
// body (world/feature-evidence.js), so every tile that holds a part of it draws the same lake.
import {overlaps} from '../../data/geography.js';
import {decide,evidenceOf} from '../../world/feature-evidence.js';
import {createGrid,distanceTo,fillPolygon,sampler} from '../ground/raster.js';
import {SALT,MOVING,kindOf} from './kinds.js';
import {FALLBACK,classifyWater} from './tone.js';

/** A pixel of duckweed, lily pads or algae: greener than anything wet, lit, and alive in infrared where that is known. Pure. */
export function floats(r,g,b,v,usual) {
  const l=r*.3+g*.59+b*.11,max=Math.max(r,g,b);
  return l>Math.max(72,usual+16) && l<190 && g>b*1.16 && g>r*1.03 && (max-Math.min(r,g,b))/max>.16 && (v==null || v>.12 || v>-.04 && l>140);
}

/**
 * Pure: points of one whole body -> {amount 0..1, reach metres, local: where the body as a whole says nothing against a few mats by its bank} of what floats on it. Conservative: mats lie along the
 * bank, in part of the water, with ragged outlines; glint, murk, shade and the edge of a flight line do not.
 */
export function readFloating(points,step) {
  const none={amount:0,reach:0};
  if (points.length<60) return {...none,local:points.length>20};
  // Water itself is dark: a pond green from side to side does not make its own mats the usual thing.
  const lum=points.map(p=>p.l).sort((a,b)=>a-b),usual=Math.min(70,lum[Math.floor(lum.length*.35)]),at=new Map();
  points.forEach((p,i)=>at.set(`${Math.floor(p.x/step)},${Math.floor(p.z/step)}`,i));
  const mat=points.map(p=>floats(p.r,p.g,p.b,p.v,usual)?1:0),count=mat.reduce((a,b)=>a+b,0),share=count/points.length;
  if (share<.025) return {...none,local:true,usual};
  // All of it one green: the water's own colour, unless infrared says it is leaf.
  const known=points.filter(p=>p.v!=null).length>points.length*.8;
  if (share>.6) {
    const leaf=known && points.reduce((s,p)=>s+(p.v>.2?1:0),0)>points.length*.5,mats=points.filter((p,i)=>mat[i]),mid=f=>mats.map(f).sort((a,b)=>a-b)[mats.length>>1];
    // Or a lime no water has, with dark water showing between.
    const lime=mid(p=>p.l)>118 && mid(p=>p.g/Math.max(1,p.b))>1.28 && lum[Math.floor(lum.length*.08)]<mid(p=>p.l)*.66;
    if (!leaf && !lime) return none;
  }
  // Steps from the bank, layer by layer.
  const depth=new Int32Array(points.length).fill(-1),near=[[1,0],[-1,0],[0,1],[0,-1]],next=(p,[i,j])=>at.get(`${Math.floor(p.x/step)+i},${Math.floor(p.z/step)+j}`);
  let front=[];
  points.forEach((p,i)=>{if (near.some(d=>next(p,d)===undefined)) {depth[i]=0;front.push(i);}});
  for (let k=1;front.length;k++) {
    const list=[];
    for (const i of front) for (const d of near) {const q=next(points[i],d);if (q!==undefined && depth[q]<0) {depth[q]=k;list.push(q);}}
    front=list;
  }
  const depths=[];
  points.forEach((p,i)=>{if (mat[i]) depths.push(depth[i]);});
  depths.sort((a,b)=>a-b);
  const deepest=Math.max(...depth),middle=depths[depths.length>>1]*step;
  // The outermost ring alone is bank and overhanging crowns.
  if (depths[Math.floor(depths.length*.8)]*step<Math.min(5,deepest*step*.3)) return none;
  if (middle>Math.max(45,deepest*step*.45) && share<.6) return none;
  if (share<.6 && straight(points,mat,step)) return none;
  return {amount:share<.07?.4:share<.2?.65:share<.45?.85:1,reach:Math.round(Math.max(6,Math.min(60,depths[Math.floor(depths.length*.85)]*step))),usual};
}
// Two flights meet in a straight line: everything green lies to one side of it.
function straight(points,mat,step) {
  for (const key of ['x','z']) {
    const cols=new Map();
    points.forEach((p,i)=>{const k=Math.floor(p[key]/step);if (!cols.has(k)) cols.set(k,[0,0]);const c=cols.get(k);c[0]+=mat[i];c[1]++;});
    const list=[...cols].sort((a,b)=>a[0]-b[0]).map(c=>c[1]),n=list.length;
    if (n<8) continue;
    const total=list.reduce((a,c)=>[a[0]+c[0],a[1]+c[1]],[0,0]);
    let m=0,t=0;
    for (let k=0;k<n-2;k++) {
      m+=list[k][0];t+=list[k][1];
      if (k<2 || t<points.length*.12 || total[1]-t<points.length*.12) continue;
      const a=m/t,b=(total[0]-m)/(total[1]-t),side=Math.max(a,b),other=Math.min(a,b);
      // The change must happen across one or two columns, not drift.
      const here=list.slice(Math.max(0,k-1),k+1).reduce((q,c)=>[q[0]+c[0],q[1]+c[1]],[0,0]),there=list.slice(k+1,k+3).reduce((q,c)=>[q[0]+c[0],q[1]+c[1]],[0,0]);
      if (side>.45 && other<side*.12 && Math.abs(here[0]/here[1]-there[0]/there[1])>side*.6) return true;
    }
  }
  return false;
}

const cache=new WeakMap();
/** Bodies of a tile: [{id, kind, whole, tone:[hue,pale]|null, algae:{amount,reach}, feature}]. */
export function waterBodies(tile) {
  if (cache.has(tile)) return cache.get(tile);
  const ev=evidenceOf(tile),byId=new Map();
  for (const f of tile.vectors.water) {
    if (!overlaps(f.box,tile.padded ?? tile.bounds)) continue;
    const shape=ev.shape(f),key=`${f.id}:${shape.box.map(v=>Math.round(v)).join()}`;
    if (!byId.has(key)) byId.set(key,read(tile,ev,f,shape,key));
    byId.get(key).features.push(f);
  }
  const out=[...byId.values()];
  cache.set(tile,out);
  return out;
}
/** One body from its evidence; used for distant patches as well. */
export function readBody(ev,f,shape=ev.shape(f)) {
  const kind=kindOf({...f,box:shape.box}),still=!MOVING.has(kind) && !SALT.has(kind),long=Math.max(shape.box[2]-shape.box[0],shape.box[3]-shape.box[1]);
  if (!still || !shape.whole) return {kind,whole:false,tone:null,algae:{amount:0,reach:0}};
  const list=ev.samples(f,{inset:long>190?8:2}),tone=(list.length>8?classifyWater(list.map(p=>[p.r,p.g,p.b])):null) ?? FALLBACK[kind] ?? FALLBACK.lake;
  // A long lake is read too thinly to say more than how dark its water is.
  const lum=list.map(p=>p.l).sort((a,b)=>a-b);
  let algae={amount:0,reach:0,local:lum.length>60,usual:Math.min(70,lum[Math.floor(lum.length*.35)] ?? 56)};
  if (long<2500) {
    const all=ev.samples(f),step=all.length>1?Math.min(...all.slice(1,40).map((p,i)=>Math.hypot(p.x-all[i].x,p.z-all[i].z)).filter(d=>d>.1)):1;
    algae=readFloating(all,step);
  }
  return {kind,whole:true,tone,algae};
}
function read(tile,ev,f,shape,id) {
  const body=readBody(ev,f,shape);
  decide(tile,'waterKind',id,body.kind);
  if (body.tone) {decide(tile,'waterTone',id,body.tone);decide(tile,'algae',id,[body.algae.amount,body.algae.reach,Boolean(body.algae.local)]);}
  return {id,...body,features:[]};
}

/** {body(x,z) -> body or null, tone(x,z,out) -> true where a body's own colour holds, plants(x,z,d,fetch) -> 0..1}. */
export function bodyFields(tile) {
  const bodies=waterBodies(tile),STEP=8,area=tile.padded,index=createGrid(area,STEP,Uint8Array),{cols,rows,data,bounds:[w,n]}=index;
  bodies.forEach((b,i)=>{for (const f of b.features) fillPolygon(index,[f.outer,...f.holes],i+1);});
  // Carried ashore, so the bank's vertices know their water.
  let src=data.slice();
  for (let pass=0;pass<3;pass++) {
    const out=src.slice();
    for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) if (!src[r*cols+c]) out[r*cols+c]=(c && src[r*cols+c-1]) || (c<cols-1 && src[r*cols+c+1]) || (r && src[(r-1)*cols+c]) || (r<rows-1 && src[(r+1)*cols+c]) || 0;
    src=out;
  }
  const at=(x,z)=>{const c=Math.floor((x-w)/STEP),r=Math.floor((z-n)/STEP);return c<0 || r<0 || c>=cols || r>=rows?null:bodies[src[r*cols+c]-1] ?? null;};
  const some=bodies.some(b=>b.algae.amount>0 || b.algae.local);
  let seen=null,open=null;
  if (some && tile.imagery) {
    // Where mats show, smoothed over about 20 m: a soft field, never the photograph's pixels.
    const g=createGrid(area,STEP,Float32Array),c=[0,0,0];
    for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
      const b=bodies[src[r*cols+k]-1];
      if (!b || !(b.algae.amount || b.algae.local)) continue;
      let hit=0,total=0;
      for (let j=-1.5;j<=1.5;j++) for (let i=-1.5;i<=1.5;i++) {
        const x=w+(k+.5)*STEP+i*2,z=n+(r+.5)*STEP+j*2;
        if (!tile.imagery.color(x,z,c)) continue;
        total++;hit+=floats(c[0],c[1],c[2],tile.imagery.ndvi(x,z),Math.max(52,b.algae.usual ?? 56))?1:0;
      }
      g.data[r*cols+k]=total?hit/total:0;
    }
    let a=g.data;
    for (let pass=0;pass<2;pass++) {
      const t=new Float32Array(a.length);
      for (let r=0;r<rows;r++) for (let k=0;k<cols;k++) {
        let s=0,m=0;
        for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) {const q=r+j,p=k+i;if (q<0 || p<0 || q>=rows || p>=cols) continue;const e=(2-Math.abs(i))*(2-Math.abs(j));s+=a[q*cols+p]*e;m+=e;}
        t[r*cols+k]=s/m;
      }
      a=t;
    }
    seen=sampler({...g,data:a});
    // What the open water beside it looks like: a mat stands out from that, the far side of a flight line does not.
    const far=distanceTo({...index,data:src},v=>v===0).data,sum=new Float32Array(a.length),held=new Float32Array(a.length),R=6;
    for (let i=0;i<a.length;i++) if (far[i]>56) {sum[i]=g.data[i];held[i]=1;}
    const wide=q=>{let t=q;for (const [dx,dz] of [[1,0],[0,1]]) {const u=new Float32Array(t.length);for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {let v=0;for (let k=-R;k<=R;k++) {const y=r+dz*k,x=c+dx*k;if (x>=0 && y>=0 && x<cols && y<rows) v+=t[y*cols+x];}u[r*cols+c]=v;}t=u;}return t;};
    const num=wide(sum),den=wide(held);
    open=sampler({...g,data:Float32Array.from(num,(v,i)=>den[i]?v/den[i]:0)});
  }
  const ramp=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
  return {body:at,
    plants(x,z,d,fetch) {
      const b=some?at(x,z):null;
      if (!b || d>-.5 || !(b.algae.amount || b.algae.local)) return 0;
      const {amount,reach}=b.algae,off=-d,e=seen?seen(x,z):0,rim=ramp(.4,2.2,off);
      if (!amount) return Math.min(1,ramp(.12,.6,e)*.95*(1-ramp(45,90,off))*(1-ramp(.06,.3,open?open(x,z):0)))*rim;
      const shelter=1-.6*ramp(70,320,fetch),margin=(1-ramp(reach*.5,reach*1.5,off))*.38*shelter;
      // Where nearly all of a patch shows green the raft is whole.
      return Math.min(1,Math.max(amount*(margin+e*.95),ramp(.35,.8,e)*1.15*Math.min(1,amount+.3)))*rim;
    }};
}
