// Read: hard courts nobody mapped. Coloured court paint is a rectangle of one or two strong hues with no life in infrared; in a park
// or a school yard, clear of roofs, pools and play surfaces, hardly anything else is. Its lines say which game.
import {overlaps} from '../../data/geography.js';
import {areaOf,boxesOverlap,insideShape,makeFrame,rectFrame,ringMayTouchBox} from './geometry.js';
import {components,patch,ridge} from './evidence.js';
import {readEvidence} from '../ground/evidence.js';
import {oncePerPicture} from '../ground/pixels.js';
import {PAINTERS,courtFrames,courtLayouts} from './plan-court.js';

const CELL=96,STEP=.8,EDGE=46,SHIFT=Math.round(CELL/STEP);
const GROUND=/^(park|recreation_ground|village_green|school|college|university|schoolyard|sports_centre)$/;

/** The infrared index below which nothing grows: surveys are stretched differently, so it is this picture's own. */
export function lifeless(tile,x,z) {
  const s=readEvidence(tile)?.stats(x,z);
  return s?Math.max(-.02,Math.min(.16,s.paved+(s.green-s.paved)*.4)):.1;
}
/** Strong court paint: not the green of leaves nor the brown of soil. */
function paintLike(r,g,b,v,dead) {
  const max=Math.max(r,g,b),min=Math.min(r,g,b),s=(max-min)/(max+1);
  if (v>dead || max<52) return false;
  if (b>=g && b>r*1.12 && s>.14) return true;
  if (g>r*1.08 && b>r*.92 && g>=b*.98 && s>.1) return true;
  return r>g*1.3 && b<r*.82 && s>.24 && max>90;
}

/** Rectangles of paint whose middle lies in one world cell: [{g, sport once it is known}]. */
function paintIn(tile,ci,cj,store=null) {
  const f=makeFrame((ci+.5)*CELL,(cj+.5)*CELL,1,0),p=patch(tile,f,CELL/2+EDGE,CELL/2+EDGE,STEP,store && {store,shift:SHIFT,ci,cj});
  if (!p) return [];
  const {cols,rows,rgb,ndvi,n}=p,mask=new Uint8Array(n),dead=lifeless(tile,f.x,f.z);
  let any=0;
  for (let o=0;o<n;o++) if (paintLike(rgb[o*3],rgb[o*3+1],rgb[o*3+2],ndvi[o],dead)) {mask[o]=1;any++;}
  if (any<90) return [];
  // Lines, nets and joints are narrower than a court.
  const open=closeMask(mask,cols,rows),out=[];
  for (const c of components(open,cols,rows,STEP,{min:100,diagonal:false,origin:[-p.hu,-p.hv]})) {
    if (c.short<6 || c.long<12 || c.long>95 || c.short>60) continue;
    const ring=[];
    for (const o of c.cells) ring.push(f.at(-p.hu+(o%cols+.5)*STEP,-p.hv+(Math.floor(o/cols)+.5)*STEP));
    const g=rectFrame(ring),fill=c.cells.length*STEP*STEP/(g.hu*g.hv*4);
    if (Math.floor(g.x/CELL)!==ci || Math.floor(g.z/CELL)!==cj || fill<.8) continue;
    if (g.hu<=EDGE) out.push({g,sport:undefined});
  }
  return out;
}
/** Pseudo pitches whose middle lies in one world cell: {id,kind,outer,holes,box,sport}. */
/** store: samples shared by the cells of one search (evidence.js patch). */
export function courtsIn(tile,ci,cj,blocked,store=null) {
  const out=[],x=(ci+.5)*CELL,z=(cj+.5)*CELL,reach=CELL/2+EDGE+1;
  for (const seen of oncePerPicture(tile.imagery,`courts ${ci},${cj}`,[x-reach,z-reach,x+reach,z+reach],()=>paintIn(tile,ci,cj,store))) {
    const {g}=seen;
    if ([[0,0],[.8,.8],[-.8,.8],[.8,-.8],[-.8,-.8]].some(([a,b])=>blocked(...g.at(a*g.hu,b*g.hv)))) continue;
    const frame=makeFrame(g.x,g.z,g.ux,g.uz,g.hu+.2,g.hv+.2),sport=seen.sport===undefined?seen.sport=gameOf(tile,frame):seen.sport;
    if (!sport) continue;
    const outer=frame.rect(-frame.hu,-frame.hv,frame.hu,frame.hv),xs=outer.map(q=>q[0]),zs=outer.map(q=>q[1]);
    out.push({id:`paint ${Math.round(g.x)},${Math.round(g.z)}`,kind:'pitch',outer,holes:[],box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],name:'',source:'seen',sport,surface:'',lit:false,hoops:0,equipment:'',ref:'',covered:false});
  }
  return out;
}
/**
 * dilate(mask,1) then erode(...,1) at once: each row held as bits, 32 cells a word, and the 3x3 square taken as a row of three
 * then a column of three. The same cells: a square clipped to the grid is its rows clipped times its columns clipped.
 */
export function closeMask(mask,cols,rows) {
  const words=(cols+31)>>>5,size=words*rows,last=cols&31?(1<<(cols&31))-1:-1,a=new Int32Array(size),b=new Int32Array(size);
  for (let j=0;j<rows;j++) for (let i=0,o=j*cols;i<cols;i++,o++) if (mask[o]) a[j*words+(i>>>5)]|=1<<(i&31);
  // Grow: off the grid counts as empty.
  for (let j=0;j<rows;j++) for (let w=0,o=j*words;w<words;w++,o++) {
    const x=a[o];
    let y=x|x<<1|(w>0?a[o-1]>>>31:0)|x>>>1|(w<words-1?a[o+1]<<31:0);
    if (w===words-1) y&=last;
    b[o]=y;
  }
  for (let j=0;j<rows;j++) for (let w=0,o=j*words;w<words;w++,o++) a[o]=b[o]|(j>0?b[o-words]:0)|(j<rows-1?b[o+words]:0);
  // Shrink: off the grid counts as full.
  for (let j=0;j<rows;j++) for (let w=0,o=j*words;w<words;w++,o++) {
    const x=w===words-1?a[o]|~last:a[o],west=x<<1|(w>0?a[o-1]>>>31:1),east=x>>>1|(w<words-1?a[o+1]<<31:w===words-1 && last!==-1?0:1<<31);
    b[o]=x&west&east;
  }
  const out=new Uint8Array(mask.length);
  for (let j=0;j<rows;j++) for (let w=0,o=j*words;w<words;w++,o++) {
    const y=b[o]&(j>0?b[o-words]:-1)&(j<rows-1?b[o+words]:-1);
    if (!y) continue;
    for (let i=w<<5,k=0,end=Math.min(cols,i+32);i<end;i++,k++) if (y>>>k&1) out[j*cols+i]=1;
  }
  return out;
}
/** The game whose lines the picture shows, or null. */
export function gameOf(tile,f) {
  let best=null;
  for (const sport of ['tennis','pickleball','basketball']) for (const layout of courtLayouts(sport,f.hu,f.hv).slice(0,4)) {
    if (layout.fit>.75) continue;
    let sum=0,count=0;
    for (const q of courtFrames(f,layout).slice(0,6)) for (const {points} of PAINTERS[sport](q)) {
      if (points.length!==2 || Math.hypot(points[0][0]-points[1][0],points[0][1]-points[1][1])<4) continue;
      sum+=ridge(tile,points[0],points[1],{trim:.4});count++;
    }
    // Banks of courts are for nets; one broad pad is for a hoop at each end.
    const score=(count?sum/count:0)-layout.fit*2.2-(sport==='basketball' && f.hu*f.hv>230?1.6:0)+(sport==='pickleball' && layout.count*layout.rows>3?.3:0)+(sport==='tennis' && layout.fit<.3?.4:0);
    if (!best || score>best.score) best={sport,score,line:count?sum/count:0};
  }
  return best && best.line>.5 && best.score>-.4?best.sport:null;
}

/** Courts on grounds near the tile that no mapped pitch covers. */
export function findCourts(tile,known,reach=150) {
  const v=tile.vectors,grounds=(v.grounds ?? []).filter(p=>GROUND.test(p.kind) && areaOf(p)>2500);
  if (!tile.imagery || !grounds.length) return [];
  const solid=[...(v.built ?? v.nearBuildings),...v.water,...v.playgrounds,...v.pools],blocked=(x,z)=>solid.some(p=>x>p.box[0] && x<p.box[2] && z>p.box[1] && z<p.box[3] && insideShape(x,z,{outer:p.outer,holes:p.holes ?? []})) || !grounds.some(p=>x>p.box[0]-6 && x<p.box[2]+6 && z>p.box[1]-6 && z<p.box[3]+6 && insideShape(x,z,p));
  const [w,n,e,s]=tile.bounds.map((q,i)=>i<2?q-reach:q+reach),out=[],frames=known.map(p=>rectFrame(p.outer)),store=new Map();
  for (let j=Math.floor(n/CELL);j*CELL<s;j++) for (let i=Math.floor(w/CELL);i*CELL<e;i++) {
    // A court's middle lies in the cell and on a ground: a cell no ground reaches holds none.
    const cell=[i*CELL,j*CELL,(i+1)*CELL,(j+1)*CELL];
    if (!grounds.some(p=>overlaps(p.box,cell) && ringMayTouchBox(p.outer,cell))) continue;
    for (const c of courtsIn(tile,i,j,blocked,store)) if (!frames.some(k=>boxesOverlap(k,rectFrame(c.outer),-1))) out.push(c);
  }
  return out;
}
