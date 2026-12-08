// Read: rinks. A mapped rink is told by its game; an unlabelled pitch is one when it has the size and rounded corners of one; a rink
// nobody mapped is a paved rounded rectangle of rink size standing alone on a park's grass. The photograph says what the sheet is in
// summer (concrete, asphalt or the lawn it floods) and how round its corners are.
import {overlaps} from '../../data/geography.js';
import {areaOf,insideShape,makeFrame,rectFrame,ringMayTouchBox} from './geometry.js';
import {components,patch,ridge} from './evidence.js';
import {lifeless} from './find-courts.js';
import {oncePerPicture} from '../ground/pixels.js';

/** Games played inside boards on ice or on a rink floor. Field hockey is not one. */
export const RINK_GAMES=/^(ice_hockey|hockey|ice_skating|skating|roller_hockey|inline_hockey|street_hockey|ball_hockey|broomball|bandy|roller_skating|curling)$/;
export const iceGame=tags=>tags.some(t=>RINK_GAMES.test(t));
const DRY=/^(roller_hockey|inline_hockey|street_hockey|ball_hockey|roller_skating)$/;

/** Length and width a rink of boards may have, metres. */
export const RINK={long:[44,66],wide:[19,33]};
export const rinkSized=f=>f.hu*2>=RINK.long[0] && f.hu*2<=RINK.long[1] && f.hv*2>=RINK.wide[0] && f.hv*2<=RINK.wide[1] && f.hu>f.hv*1.55;

/** Corner radius an outline implies: its area short of the box is the four corners left out. */
export function cornerOfOutline(ring,f) {
  const fill=areaOf({outer:ring,holes:[]})/(f.hu*f.hv*4);
  return fill>.992?null:Math.max(3,Math.min(8.6,Math.sqrt(Math.max(0,(1-fill)*f.hu*f.hv*4/(4-Math.PI)))));
}

/** How far in from the box corner, along the diagonal, the sheet begins: the radius by the photograph. */
function cornerOfPhoto(tile,f) {
  if (!tile.imagery) return null;
  const c=[0,0,0],tone=(x,z)=>tile.imagery.color(x,z,c)?[c[0],c[1],c[2],tile.imagery.ndvi(x,z) ?? 0]:null,mid=tone(...f.at(f.hu*.55,f.hv*.4));
  if (!mid) return null;
  const like=q=>q && Math.hypot(q[0]-mid[0],q[1]-mid[1],q[2]-mid[2])<34 && Math.abs(q[3]-mid[3])<.1,found=[];
  for (const [a,b] of [[1,1],[1,-1],[-1,1],[-1,-1]]) {
    // Along the diagonal from the corner: where the sheet's own tone starts and stays.
    let at=null;
    for (let d=0;d<=4.2;d+=.3) {
      const q=k=>tone(...f.at(a*(f.hu-(d+k)*.7071),b*(f.hv-(d+k)*.7071)));
      if (like(q(0)) && like(q(.6)) && like(q(1.2))) {at=d;break;}
    }
    if (at!==null) found.push(at/(Math.SQRT2-1));
  }
  if (found.length<3) return null;
  found.sort((a,b)=>a-b);
  return Math.max(2.5,Math.min(8.6,(found[1]+found[found.length-2])/2));
}

/** The look of the sheet when it is not ice: {soft, finish} from the middle of it. */
export function sheetOf(tile,f) {
  const tone=tile.imagery?patch(tile,f,f.hu*.75,f.hv*.75,1)?.tone(()=>true):null;
  if (!tone) return {soft:false,finish:'rink',tone:null};
  const soft=tone.ndvi>.14 || tone.ndvi>.07 && /tan|brown|green|yellow/.test(tone.cls);
  return {soft,finish:soft?null:tone.l<100?'asphalt':'rink',tone};
}

/** Boards show as a line round the sheet: brighter, or a shadow, where the outline says. */
function boardsSeen(tile,f,r) {
  if (!tile.imagery) return 0;
  let sum=0;
  for (const s of [-1,1]) {
    sum+=Math.abs(ridge(tile,f.at(-f.hu+r,s*f.hv),f.at(f.hu-r,s*f.hv),{side:.9,step:.7}));
    sum+=Math.abs(ridge(tile,f.at(s*f.hu,-f.hv+r),f.at(s*f.hu,f.hv-r),{side:.9,step:.7}));
  }
  return sum/4;
}

/**
 * p: mapped pitch (or a found one). -> {id, frame, r, boards, soft, finish, dry, hockey, sure} or null when it is no rink of boards or ice.
 * An outline the size of a rink is snapped to a rounded rectangle; a pond or lawn skated on keeps its own shape and has no boards.
 */
export function readRink(tile,p,tags) {
  const f=rectFrame(p.outer),sized=rinkSized(f),dry=tags.length>0 && tags.every(t=>DRY.test(t)),sheet=sheetOf(tile,f);
  const hockey=tags.some(t=>/hockey|broomball|bandy/.test(t)),curling=tags.includes('curling') && !hockey;
  if (curling || areaOf({outer:p.outer,holes:p.holes ?? []})<250) return null;
  const outlineR=cornerOfOutline(p.outer,f),photoR=sized && !sheet.soft?cornerOfPhoto(tile,f):null;
  const r=photoR ?? outlineR ?? 7;
  // A sheet of rink size is a rink of boards: a hockey game says so, and so do rounded corners or boards seen round a lawn.
  const boards=sized && (hockey || dry || outlineR!==null && outlineR>2.5 || !sheet.soft || boardsSeen(tile,f,r)>2.2);
  return {id:String(p.id),p,frame:f,r:Math.min(r,f.hv*.66),boards,soft:sheet.soft,finish:sheet.finish,dry,// Boards round a sheet of hockey size make a hockey rink, however it is tagged: pleasure rinks have none.
    hockey:hockey || boards,lit:Boolean(p.lit),name:p.name ?? '',sure:p.source!=='seen'};
}

/** Is an unlabelled pitch a rink? Rink size, rounded corners, and boards or a sheet to show for it. */
export function looksLikeRink(tile,p) {
  const f=rectFrame(p.outer);
  if (!rinkSized(f)) return false;
  const r=cornerOfOutline(p.outer,f);
  return r!==null && r>3 || boardsSeen(tile,f,6)>3;
}

const CELL=96,EDGE=40,STEP=.8,SHIFT=Math.round(CELL/STEP),BIGGEST=Math.floor(RINK.long[1]*RINK.wide[1]*.985/(STEP*STEP));
const GROUND=/^(park|recreation_ground|village_green|school|schoolyard|sports_centre)$/;
/** Paved rounded rectangles of rink size whose middle lies in one world cell, from the picture alone. */
function sheetsIn(tile,ci,cj,store=null) {
  const f=makeFrame((ci+.5)*CELL,(cj+.5)*CELL,1,0),p=patch(tile,f,CELL/2+EDGE,CELL/2+EDGE,STEP,store && {store,shift:SHIFT,ci,cj});
  if (!p) return [];
  const {cols,rows,ndvi,lum,n}=p,dead=lifeless(tile,f.x,f.z)+.03,mask=new Uint8Array(n);
  let count=0;
  for (let o=0;o<n;o++) if (ndvi[o]<dead && lum[o]>70) {mask[o]=1;count++;}
  // Too little paved to hold one part of the least size kept (components' min).
  if (count<700) return [];
  // In a dry summer the grass is as dead as pavement: then the sheet is told by being the palest thing about.
  const lums=new Float32Array(count);
  for (let o=0,k=0;o<n;o++) if (mask[o]) lums[k++]=lum[o];
  // The value a sort would put at 70%, found without sorting.
  const pale=new Uint8Array(n),cut=lums.length?kth(lums,Math.floor(lums.length*.7)):Infinity;
  for (let o=0;o<n;o++) if (mask[o] && lum[o]>cut) pale[o]=1;
  // Walks, drives and a pad beside it join a sheet to everything paved about: part what is joined by less than about 3 m.
  // A part larger than the largest rink at the fullest fill kept is turned down below whatever its shape: it is not measured.
  const out=[],found=[mask,pale].flatMap(m=>components(openMask(m,cols,rows,2),cols,rows,STEP,{min:700,max:BIGGEST,diagonal:false,origin:[-p.hu,-p.hv]}).map(c=>({c,m})));
  for (const {c,m} of found) {
    // The palest cells lose a little round the edge: their outline fills its box less.
    if (c.long<RINK.long[0] || c.long>RINK.long[1] || c.short<RINK.wide[0] || c.short>RINK.wide[1] || c.fill<(m===mask?.88:.8) || c.fill>.985) continue;
    const [x,z]=f.at(c.u,c.v);
    if (Math.floor(x/CELL)!==ci || Math.floor(z/CELL)!==cj) continue;
    if (out.some(q=>Math.hypot(q.x-x,q.z-z)<10)) continue;
    const g=makeFrame(x,z,c.ux,c.uz,c.long/2,c.short/2),at=(u,v)=>{const [a,b]=g.at(u,v),i=Math.floor((a-f.x+p.hu)/STEP),j=Math.floor((b-f.z+p.hv)/STEP);return i>=0 && j>=0 && i<cols && j<rows?m[j*cols+i]:0;};
    // Corners cut round, sides straight and full, and grass all about.
    const corners=[[1,1],[1,-1],[-1,1],[-1,-1]].filter(([a,b])=>!at(a*(g.hu-.9),b*(g.hv-.9))).length;
    // Sides straight and full; for the palest cells, whose edge the boards' shadow eats, a sheet paved all through instead.
    const paved=(u,v)=>{const [a,b]=g.at(u,v),i=Math.floor((a-f.x+p.hu)/STEP),j=Math.floor((b-f.z+p.hv)/STEP);return i>=0 && j>=0 && i<cols && j<rows?mask[j*cols+i]:0;};
    let full=0;
    for (let i=0;i<9;i++) for (let j=0;j<5;j++) full+=paved((i/8*2-1)*(g.hu-2.5),(j/4*2-1)*(g.hv-2.5));
    const sides=m===mask?[-.5,-.25,0,.25,.5].every(t=>at(t*g.hu*2*.8,g.hv-1.2) && at(t*g.hu*2*.8,-g.hv+1.2)) && [-.5,0,.5].every(t=>at(g.hu-1.2,t*g.hv) && at(-g.hu+1.2,t*g.hv)):full>=43;
    const alone=[[0,g.hv+3],[0,-g.hv-3],[g.hu+3,0],[-g.hu-3,0],[g.hu*.6,g.hv+3],[-g.hu*.6,-g.hv-3]].filter(([u,v])=>!at(u,v)).length>=4;
    if (corners>=3 && sides && alone) out.push({x,z,ux:c.ux,uz:c.uz,hu:c.long/2,hv:c.short/2});
  }
  return out;
}
/** The k-th smallest of a list of numbers (no NaN), as a sort would place it; the list is reordered. */
export function kth(list,k) {
  let lo=0,hi=list.length-1;
  while (lo<hi) {
    const pivot=list[(lo+hi)>>1];
    let i=lo,j=hi;
    while (i<=j) {
      while (list[i]<pivot) i++;
      while (list[j]>pivot) j--;
      if (i<=j) {const t=list[i];list[i]=list[j];list[j]=t;i++;j--;}
    }
    if (k<=j) hi=j;
    else if (k>=i) lo=i;
    else return list[k];
  }
  return list[k];
}
/** Erode then grow back by k cells (4-neighbour): what is joined by fewer than 2k cells comes apart, a sheet keeps its shape. */
export function openMask(mask,cols,rows,k) {
  // Each row held as bits, 32 cells a word: a pass is a few shifts a word instead of five looks a cell.
  const words=(cols+31)>>>5,size=words*rows,last=cols&31?(1<<(cols&31))-1:-1;
  let a=new Int32Array(size),b=new Int32Array(size);
  for (let j=0;j<rows;j++) for (let i=0,o=j*cols;i<cols;i++,o++) if (mask[o]) a[j*words+(i>>>5)]|=1<<(i&31);
  for (let r=0;r<2*k;r++) {
    const keep=r<k;
    for (let j=0;j<rows;j++) for (let w=0,o=j*words;w<words;w++,o++) {
      const x=a[o],west=x<<1|(w>0?a[o-1]>>>31:0),east=x>>>1|(w<words-1?a[o+1]<<31:0),north=j>0?a[o-words]:0,south=j<rows-1?a[o+words]:0;
      let y=keep?x&west&east&north&south:x|west|east|north|south;
      if (w===words-1) y&=last;
      b[o]=y;
    }
    const t=a;a=b;b=t;
  }
  const out=new Uint8Array(mask.length);
  for (let j=0;j<rows;j++) for (let i=0,o=j*cols;i<cols;i++,o++) out[o]=mask[o] && a[j*words+(i>>>5)]>>>(i&31)&1;
  return out;
}
/** Rinks on grounds near the tile that no mapped pitch covers: pseudo pitches {id,outer,sport:'ice_hockey',source:'seen'}. */
export function findRinks(tile,known,reach=120) {
  const v=tile.vectors,grounds=(v.grounds ?? []).filter(q=>GROUND.test(q.kind) && areaOf(q)>4000);
  if (!tile.imagery || !grounds.length) return [];
  const solid=[...(v.built ?? v.nearBuildings),...v.water,...v.parking,...v.playgrounds,...v.pools],frames=known.map(q=>rectFrame(q.outer)),out=[],store=new Map();
  const blocked=(x,z)=>solid.some(q=>x>q.box[0] && x<q.box[2] && z>q.box[1] && z<q.box[3] && insideShape(x,z,{outer:q.outer,holes:q.holes ?? []})) || !grounds.some(q=>insideShape(x,z,q));
  const [w,n,e,s]=tile.bounds.map((q,i)=>i<2?q-reach:q+reach);
  for (let j=Math.floor(n/CELL);j*CELL<s;j++) for (let i=Math.floor(w/CELL);i*CELL<e;i++) {
    // A sheet's middle lies in the cell and on a ground: a cell no ground reaches holds none.
    const cell=[i*CELL,j*CELL,(i+1)*CELL,(j+1)*CELL];
    if (!grounds.some(q=>overlaps(q.box,cell) && ringMayTouchBox(q.outer,cell))) continue;
    const box=[i*CELL-EDGE,j*CELL-EDGE,(i+1)*CELL+EDGE,(j+1)*CELL+EDGE];
    for (const g of oncePerPicture(tile.imagery,`rinks ${i},${j}`,box,()=>sheetsIn(tile,i,j,store))) {
      const f=makeFrame(g.x,g.z,g.ux,g.uz,g.hu,g.hv);
      // A mapped pitch beside it may be drawn a little large: only one that holds the sheet's middle stands for it.
      if ([[0,0],[.7,.6],[-.7,-.6],[.7,-.6],[-.7,.6]].some(([a,b])=>blocked(...f.at(a*f.hu,b*f.hv))) || frames.some(k=>{const [u,v]=k.local(f.x,f.z);return Math.abs(u)<k.hu && Math.abs(v)<k.hv;})) continue;
      const outer=f.rect(-f.hu,-f.hv,f.hu,f.hv),xs=outer.map(q=>q[0]),zs=outer.map(q=>q[1]);
      out.push({id:`rink ${Math.round(g.x)},${Math.round(g.z)}`,kind:'pitch',outer,holes:[],box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],name:'',source:'seen',sport:'ice_hockey',surface:'',lit:false,hoops:0,equipment:'',ref:'',covered:false});
    }
  }
  return out;
}
