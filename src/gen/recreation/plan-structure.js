// Plan: one composite play structure. Decks sit on a 1.2 m lattice, join edge to edge or by a
// bridge over one empty cell, and every free edge gets exactly one thing: a way up, a way down, or a guard.
import {yawZ} from './geometry.js';

export const PITCH=1.2;
const DIRS=[[0,1],[1,0],[0,-1],[-1,0]];
/** Plan reach beyond a deck edge and half width of what hangs there (for a 1.2 m deck). */
export const HANGERS={
  slideStraight:{reach:2.5,half:.36,down:true,low:.6},slideWave:{reach:2.5,half:.36,down:true,low:.9},slideDouble:{reach:2.5,half:.66,down:true,low:.6},slideSpiral:{reach:1.98,half:1.16,down:true,low:1.15},slideTube:{reach:2.6,half:.46,down:true,low:1.15},
  slideBanked:{reach:2.5,half:.47,down:true,low:.9},climbRungs:{reach:1.1,half:.46,up:true,low:.7},
  stairs:{reach:1.5,half:.5,up:true,low:.4},climbWall:{reach:.5,half:.5,up:true,low:.7},climbNet:{reach:1.05,half:.5,up:true,low:.7},climbArch:{reach:1.3,half:.44,up:true,low:.7},podSteps:{reach:1.75,half:.55,up:true,low:.9},firePole:{reach:.9,half:.34,up:true,low:1.1},
};
const key=(i,j)=>`${i},${j}`;

/** Always has a way up and a way down: an arrangement that boxes itself in is drawn again. */
export function planStructure(options) {
  for (let k=0;k<8;k++) {
    const s=draw(options),has=way=>s.edges.some(e=>HANGERS[e.piece]?.[way]);
    if (s.decks.length>1 && has('up') && has('down')) return s;
  }
  return draw({...options,decks:2,limit:null});
}

/** The arrangement, of several, that comes nearest to a measured one: long x short metres, `top` metres high. */
export function planMeasured({long,short,top,decks,random,rng,...options}) {
  let best=null;
  const toddler=top<2.4;
  for (let k=0;k<10;k++) {
    const seed=Math.floor(random()*1e9),s=planStructure({...options,linked:long>=8 && short>=4 && top>=3.1,toddler,shaded:top<2.9,decks:Math.max(2,Math.min(7,decks+k%3-1)),aspect:Math.max(1,Math.min(3,long/Math.max(1,short))),random:rng(seed),limit:[Math.max(2.4,long*.5),Math.max(1.3,short*.5)]});
    const w=s.box.u1-s.box.u0,d=s.box.v1-s.box.v0,off=Math.abs(Math.log(w/Math.max(2.4,long)))+Math.abs(Math.log(d/Math.max(2.4,short)));
    if (!best || off<best.off) best={off,s};
  }
  // Returns over three metres are its roofs.
  if (top>3.1 && !best.s.decks.some(d=>d.roof)) best.s.decks[0].roof='roofPeak';
  return best.s;
}

/** -> {decks:[{i,j,h,roof}], bridges:[{i,j,dir,h}], edges:[{i,j,dir,piece,h}], box:{u0,v0,u1,v1}} in lattice-local metres. */
function draw({decks:count,linked=false,aspect=1.6,toddler=false,shaded=false,random,limit=null,slideLength=null,slideWidth=null,slideScheme=null,observed=false,activity='beadPanel'}) {
  const heights=toddler?[.6,.9]:[1.2,1.5],decks=[{i:0,j:0,h:heights[random()<.5?0:1]}],bridges=[],at=new Map([[key(0,0),decks[0]]]),taken=new Set();
  const span=()=>[Math.max(...decks.map(d=>d.i))-Math.min(...decks.map(d=>d.i))+1,Math.max(...decks.map(d=>d.j))-Math.min(...decks.map(d=>d.j))+1];
  for (let guard=0;decks.length<count && guard<60;guard++) {
    const from=decks[Math.floor(random()*decks.length)],[sx,sz]=span();
    // Lean toward the wanted proportions: i is the long axis.
    const wantLong=sx<sz*aspect,choices=random()<.8?DIRS.filter(([a])=>wantLong===Boolean(a)):DIRS,[di,dj]=choices[Math.floor(random()*choices.length)];
    const hop=!toddler && (random()<.45 || linked && decks.length===1)?2:1,i=from.i+di*hop,j=from.j+dj*hop;
    if (at.has(key(i,j)) || taken.has(key(i,j))) continue;
    if (hop===2 && (at.has(key(from.i+di,from.j+dj)) || taken.has(key(from.i+di,from.j+dj)))) continue;
    if (limit && (Math.abs(i)*PITCH>limit[0] || Math.abs(j)*PITCH>limit[1])) continue;
    // A bridge is level; neighbours differ by at most one 0.3 m step.
    const h=hop===2?from.h:Math.max(heights[0],Math.min(toddler?.9:1.8,from.h+[-.3,0,0,.3][Math.floor(random()*4)]));
    const deck={i,j,h:Math.round(h*10)/10};
    decks.push(deck);
    at.set(key(i,j),deck);
    if (hop===2) {taken.add(key(from.i+di,from.j+dj));bridges.push({i:from.i+di,j:from.j+dj,dir:DIRS.findIndex(d=>d[0]===di && d[1]===dj),h:from.h,tunnel:random()<.3});}
  }
  const bridged=(d,k)=>bridges.some(b=>(b.dir%2===k%2) && d.i+DIRS[k][0]===b.i && d.j+DIRS[k][1]===b.j && b.h===d.h);
  const free=[];
  for (const d of decks) for (let k=0;k<4;k++) {
    const n=at.get(key(d.i+DIRS[k][0],d.j+DIRS[k][1]));
    if (n || bridged(d,k)) continue;
    free.push({i:d.i,j:d.j,h:d.h,dir:k,piece:null});
  }
  const cells=[...decks.map(d=>[d.i,d.j]),...bridges.map(b=>[b.i,b.j])];
  const rectOf=(e,piece)=>{
    const s=HANGERS[piece],k=e.h/1.2,[a,b]=DIRS[e.dir],x=e.i*PITCH+a*PITCH/2,y=e.j*PITCH+b*PITCH/2,r=s.down && slideLength?slideLength:s.reach*(s.down || piece==='stairs'?k:1),half=s.down && slideWidth?slideWidth/2:s.half;
    return {x0:x+Math.min(0,a*r)-(a?0:half),x1:x+Math.max(0,a*r)+(a?0:half),y0:y+Math.min(0,b*r)-(b?0:half),y1:y+Math.max(0,b*r)+(b?0:half)};
  };
  const placed=[];
  const clear=(e,piece)=>{
    if (e.h<HANGERS[piece].low-.01) return false;
    const q=rectOf(e,piece);
    for (const [i,j] of cells) {
      const x=i*PITCH,y=j*PITCH,m=PITCH/2+.02;
      if (q.x0<x+m && q.x1>x-m && q.y0<y+m && q.y1>y-m && !(i===e.i && j===e.j)) return false;
    }
    return placed.every(p=>q.x0>p.x1+.15 || q.x1<p.x0-.15 || q.y0>p.y1+.15 || q.y1<p.y0-.15);
  };
  const shuffled=free.map(e=>[random(),e]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]);
  const give=(choices,order=shuffled)=>{
    for (const piece of choices) for (const e of order) {
      if (e.piece || !clear(e,piece)) continue;
      e.piece=piece;
      placed.push(rectOf(e,piece));
      return true;
    }
    return false;
  };
  const low=shuffled.slice().sort((a,b)=>a.h-b.h),high=shuffled.slice().sort((a,b)=>b.h-a.h);
  give(['stairs'],low);
  give(toddler?['slideStraight','slideDouble']:random()<.5?['slideSpiral','slideStraight']:['slideTube','slideDouble','slideWave','slideStraight'],high);
  const ups=toddler?['climbArch','climbWall']:['climbWall','climbNet','climbArch','podSteps','firePole'],downs=toddler?['slideStraight']:['slideWave','slideStraight','slideDouble','slideSpiral','slideTube'];
  if (observed && !toddler) {ups.push('climbRungs');downs.push('slideBanked');}
  for (let k=1;k<count;k++) {
    if (k%2) give([ups[Math.floor(random()*ups.length)],...ups],shuffled);
    else give([downs[Math.floor(random()*downs.length)],...downs],high);
  }
  for (const e of free) e.piece ??= random()<.3?'panel':random()<.12?activity:'rail';
  // One set carries one kind of roof.
  const roof=['roofPeak','roofPeak','roofBarrel','roofLeaf'][Math.floor(random()*4)];
  if (!shaded) decks.forEach((d,k)=>{d.roof=random()<(k===0?.85:.4)?roof:null;});
  // Keep the linked towers legible from across the street. Prefer existing
  // roofs, moving one to the far end before adding another.
  if (linked && !shaded && bridges.length && !toddler) {
    const a=decks[0],b=decks[1],spare=decks.slice(2).filter(d=>d.roof);
    for (const d of [a,b]) if (!d.roof) {
      const other=spare.pop();
      if (other) other.roof=null;
      d.roof=roof;
    }
  }
  const box={u0:Infinity,v0:Infinity,u1:-Infinity,v1:-Infinity};
  const extend=(x0,y0,x1,y1)=>{box.u0=Math.min(box.u0,x0);box.v0=Math.min(box.v0,y0);box.u1=Math.max(box.u1,x1);box.v1=Math.max(box.v1,y1);};
  for (const [i,j] of cells) extend(i*PITCH-.66,j*PITCH-.66,i*PITCH+.66,j*PITCH+.66);
  for (const p of placed) extend(p.x0,p.y0,p.x1,p.y1);
  return {decks,bridges,edges:free,box,slideLength,slideWidth,slideScheme};
}

/** Structure in a frame (u = lattice i) to instanced pieces. */
export function structurePieces(s,f,scheme) {
  const out=[],dirYaw=k=>{const [a,b]=DIRS[k];return yawZ(f.ux*a-f.uz*b,f.uz*a+f.ux*b);};
  for (const d of s.decks) {
    const [x,z]=f.at(d.i*PITCH,d.j*PITCH),yaw=dirYaw(0);
    out.push({kind:'play.posts',x,z,yaw,sy:d.roof?d.h+2.05:d.h+1.12,variant:scheme},{kind:'play.deck',x,z,yaw,dy:d.h,variant:scheme,box:[.62,.62],h:d.h+1});
    if (d.roof) out.push({kind:'play.'+d.roof,x,z,yaw:dirYaw(0),dy:d.h+2.05,variant:scheme});
  }
  for (const b of s.bridges) {const [x,z]=f.at(b.i*PITCH,b.j*PITCH);out.push({kind:b.tunnel?'play.tunnel':'play.bridge',x,z,yaw:dirYaw(b.dir),dy:b.h,variant:scheme});}
  for (const e of s.edges) {
    const [a,b]=DIRS[e.dir],[x,z]=f.at((e.i+a/2)*PITCH,(e.j+b/2)*PITCH),yaw=dirYaw(e.dir),hang=HANGERS[e.piece],k=e.h/1.2;
    if (hang) {
      out.push({kind:'play.'+e.piece,x,z,yaw,sy:k,sx:hang.down && s.slideWidth?s.slideWidth/(2*hang.half):1,sz:hang.down && s.slideLength?s.slideLength/hang.reach:hang.down || e.piece==='stairs'?k:1,variant:hang.down?s.slideScheme ?? scheme:scheme});
      if (!hang.down && /climbNet|climbArch|firePole/.test(e.piece)) out.push({kind:'play.arch',x,z,yaw,dy:e.h,variant:scheme});
    } else out.push({kind:'play.'+e.piece,x,z,yaw,dy:e.h,variant:scheme});
  }
  return out;
}
