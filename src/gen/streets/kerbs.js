// Kerbside parking. A street whose blocks stand wall to wall along the walk has cars at its curbs: both sides where its
// pavement holds them, slanted where it is wide and slow. Judged block by block from the mapped outlines over the whole
// length of the block, so every tile that meets a block says the same.
import {pointAt,project,samples} from '../../core/line.js';
import {hashPoint,rng} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {insidePolygon,overlaps} from '../../data/geography.js';
import {asPlanned} from '../streets2/section.js';
import {APPROACH,addParking,fitWalks,slantParking,specKerb} from '../streets2/kerbside.js';

const CLASS=/^(residential|unclassified|living_street|tertiary|secondary|primary)$/,STEP=6,WALL=7.5,LANE=3.2,BAY=2.35,LONG=6.6,SLANT={angle:Math.PI/3,depth:5.3,pitch:3.1};

const FAR=15;
/** Share of a block's length with a wall close behind the curb, on its right and left; `gap`: how far off those walls stand. */
export function wallShares(edge,built) {
  const reach=Math.min(FAR,edge.half+WALL),walls=built.filter(b=>b.solid!==false && b.area>45 && overlaps(b.box,edge.box,reach)),hit=[0,0],n=[0,0],gaps=[],sides=[[],[]];
  for (const p of samples(edge.points,STEP)) {
    if (p.s<10 || p.s>edge.length-10) continue;
    [1,-1].forEach((side,k)=>{
      n[k]++;
      for (let d=3;d<=reach;d+=.5) {
        const x=p.x-p.dz*side*d,z=p.z+p.dx*side*d;
        if (walls.some(b=>x>b.box[0] && z>b.box[1] && x<b.box[2] && z<b.box[3] && (!b.outer || insidePolygon(x,z,{outer:b.outer,holes:[]})))) {hit[k]++;gaps.push(d);sides[k].push(d);break;}
      }
    });
  }
  const low=list=>list.length?list.sort((a,b)=>a-b)[Math.floor(list.length*.15)]:Infinity;
  // `gaps`: the same, each side ([right,left]).
  return Object.assign(hit.map((v,k)=>n[k]?v/n[k]:0),{gap:low(gaps),gaps:sides.map(low)});
}

/** What a block's curbs hold: {right,left: 'along'|'slant'|null} or null; and the lanes that leaves. */
export function kerbPlan(edge,shares) {
  if (!CLASS.test(edge.cls) || edge.link || edge.bridge || edge.freeway || edge.divided || !edge.curbed || edge.length<34) return null;
  const [r,l]=shares,most=Math.max(r,l),least=Math.min(r,l);
  if (most<.5 || r+l<.75) return null;
  const width=edge.half*2,slow=edge.rank<6,both=least>.2;
  if (edge.oneway) {
    if (width<LANE+BAY+.1) return null;
    const two=width>=LANE*.95+2*BAY;
    return {right:two || r>=l?'along':null,left:two || l>r?'along':null,lanes:[Math.max(1,Math.floor((width-(two?2:1)*BAY)/3)),0],centre:0,shift:two?0:r>=l?1:-1};
  }
  // Angled bays only where the survey says so (parking:<side>:orientation): else cars stand along the kerb.
  const angled=(edge.survey?.parking ?? []).some(v=>/diagonal|perpendicular/.test(v ?? ''));
  if (slow && both && angled && width>=2*(LANE+SLANT.depth)+.2) return {right:'slant',left:'slant',lanes:[1,1],centre:0};
  if (width>=2*(LANE+BAY)-.5) {
    const room=width-2*BAY,each=Math.max(1,Math.floor(room/2/3.05)),centre=edge.centre && room-each*2*3.05>=2.9?Math.min(edge.centre,room-each*2*3.05):0;
    return {right:'along',left:'along',lanes:[each,each],centre};
  }
  // One side, and drivers give way to one another.
  if (width>=2*2.7+BAY && edge.lanes[0]<2) return {right:r>=l?'along':null,left:r>=l?null:'along',lanes:edge.lanes,centre:0,tight:true};
  return null;
}
const fitLanes=edge=>{
  const each=edge.oneway?Math.max(1,Math.floor((edge.half*2-.6)/3)):Math.max(1,Math.floor((edge.half-(edge.centre ?? 0)/2-.2)/3));
  if (edge.centre && edge.half-edge.centre/2<3) edge.centre=0;
  edge.lanes=edge.lanes.map(n=>Math.min(n,each));
};
/** [right, left]: a tram or light rail track runs along the street near that kerb (its kerb lane is the track's). */
export function tramSides(edge,rails) {
  const out=[false,false],trams=(rails ?? []).filter(r=>/^(tram|light_rail)$/.test(r.kind ?? '') && overlaps(r.box,edge.box,edge.half+6));
  if (!trams.length) return out;
  for (const s of samples(edge.points,8)) for (const t of trams) {
    const q=project(t.points,s.x,s.z);
    if (!q || Math.abs(q.dx*s.dx+q.dz*s.dz)<.9) continue;
    const o=(q.x-s.x)*-s.dz+(q.z-s.z)*s.dx;
    if (Math.abs(o)>edge.half-3.6 && Math.abs(o)<edge.half+3) out[o>0?0:1]=true;
  }
  return out;
}
/** Before lanes and paint: blocks with parked curbs keep their lanes off them. */
export function fitKerbs(network,tile) {
  const built=tile.vectors.built ?? [];
  if (!built.length) return;
  for (const edge of network.edges) {
    if (!overlaps(edge.box,tile.padded,4) || !CLASS.test(edge.cls) || edge.half<2.7) continue;
    const shares=wallShares(edge,built);
    // Planned from the survey's tags (gen/streets2): its parking lanes are the bays, and its width already holds them.
    if (asPlanned(edge)) {
      if (edge.link || edge.bridge || edge.freeway || edge.length<34) continue;
      const walled=edge.curbed && !edge.divided && CLASS.test(edge.cls) && Math.max(...shares)>=.5 && shares[0]+shares[1]>=.75;
      // Cars stand at the kerbs of a walled block: the planned street makes room for them, as far as the walls and walks allow.
      if (walled && shares.gap<FAR) addParking(edge,Math.max(edge.half,shares.gap-(shares.gap<6?1.9:shares.gap<9?2.5:3.2)),{trams:tramSides(edge,tile.vectors.rails),shares});
      if (walled) {slantParking(edge,shares);fitWalks(edge,shares);}
      const k=specKerb(edge,walled);
      if (k) edge.kerb=k;
      continue;
    }
    // Pavement seen from wall to wall is a street and its walks.
    if (edge.curbed && !edge.divided && shares[0]+shares[1]>=.75 && shares.gap<FAR) {
      const walk=shares.gap<6?1.9:shares.gap<9?2.5:3.2;
      edge.half=Math.min(edge.half,Math.max(edge.oneway?2.45:3,Math.round((shares.gap-walk)*4)/4));
      fitLanes(edge);
    }
    const plan=kerbPlan(edge,shares);
    if (!plan) continue;
    edge.kerb=plan;
    edge.lanes=plan.lanes.slice();edge.centre=plan.centre;
  }
}

/** Parked cars, as stalls for parkCars. blocked(x,z,ox,oz): (x,z) is not roadway, or a drive opens behind it. */
export function kerbStalls(edges,bounds,blocked,origin=null) {
  const out=[];
  for (const edge of edges) if (edge.kerb && overlaps(edge.box,bounds,4)) for (const q of bays(edge)) {
    if (q.x<bounds[0]-3 || q.x>=bounds[2]+3 || q.z<bounds[1]-3 || q.z>=bounds[3]+3 || blocked(q.ox,q.oz,q.x,q.z)) continue;
    const roll=rng(hashPoint(...fixedOf(q.x,q.z,origin),47))();
    out.push({x:q.x,z:q.z,fx:q.fx,fz:q.fz,occupancy:1,curb:q.kind==='along',roll,slant:q.kind==='slant'});
  }
  return out;
}
// Where a side's bays run: clear of the corners, and of the last stretch where its kerb lane turns (`kerb.approach`).
const runOf=(edge,k)=>{const end=edge.kerb.approach?.[k];return [Math.max(edge.trimA+(end==='a'?APPROACH:8.5),9),edge.length-Math.max(edge.trimB+(end==='b'?APPROACH:8.5),9)];};
/** After ground/parking.js kerbsideClass: a bay by shops and offices (park 6) is taken nine times in ten before the hour's presence, one by homes
 *  about two in three (fewer angled). */
export const kerbKept=p=>!('roll' in p) || p.roll<=(p.park===6?.9:p.slant?.6:.68);
export function bays(edge) {
  const out=[];
  for (const [kind,side] of [[edge.kerb.right,1],[edge.kerb.left,-1]]) {
    if (!kind) continue;
    const [from,to]=runOf(edge,side>0?0:1);
    const pitch=kind==='slant'?SLANT.pitch:LONG,n=Math.floor((to-from)/pitch),start=from+(to-from-n*pitch)/2;
    for (let i=0;i<n;i++) {
      const p=pointAt(edge.points,start+pitch*(i+.5)),way=edge.oneway?1:side,nx=-p.dz*side,nz=p.dx*side;
      if (kind==='along') out.push({kind,x:p.x+nx*(edge.half-1.2),z:p.z+nz*(edge.half-1.2),fx:p.dx*way,fz:p.dz*way,ox:p.x+nx*(edge.half+1.2),oz:p.z+nz*(edge.half+1.2)});
      else {
        const c=Math.cos(SLANT.angle),s=Math.sin(SLANT.angle),d=edge.half-SLANT.depth/2;
        out.push({kind,x:p.x+nx*d,z:p.z+nz*d,fx:p.dx*side*c+nx*s,fz:p.dz*side*c+nz*s,ox:p.x+nx*(edge.half+1.2),oz:p.z+nz*(edge.half+1.2)});
      }
    }
  }
  return out;
}
/** Stall marks: ticks along the curb, or slanted lines. */
export function paintKerbs(paint,edges,bounds,blocked,white) {
  for (const edge of edges) {
    if (!edge.kerb || edge.kerb.tight || edge.rank<4 && edge.kerb.right!=='slant' || !overlaps(edge.box,bounds,4)) continue;
    for (const [kind,side] of [[edge.kerb.right,1],[edge.kerb.left,-1]]) {
      if (!kind) continue;
      const pitch=kind==='slant'?SLANT.pitch:LONG,[from,to]=runOf(edge,side>0?0:1),n=Math.floor((to-from)/pitch),start=from+(to-from-n*pitch)/2;
      for (let i=0;i<=n;i++) {
        const p=pointAt(edge.points,start+pitch*i),nx=-p.dz*side,nz=p.dx*side,x=p.x+nx*(edge.half-.6),z=p.z+nz*(edge.half-.6);
        if (blocked(p.x+nx*(edge.half+1.2),p.z+nz*(edge.half+1.2),x,z)) continue;
        // Forward towards the curb, from the stall's mouth.
        const c=kind==='slant'?Math.cos(SLANT.angle):0,s=kind==='slant'?Math.sin(SLANT.angle):1,dx=p.dx*side*c+nx*s,dz=p.dz*side*c+nz*s,l=kind==='slant'?SLANT.depth/s:BAY,mx=p.x+nx*(edge.half-.15)-dx*l,mz=p.z+nz*(edge.half-.15)-dz*l;
        paint.polygon([mx,mz],dx,dz,[[0,-.05],[l-.1,-.05],[l-.1,.05],[0,.05]],white);
        if (kind==='along') paint.polygon([mx,mz],dx,dz,[[-.05,-.45],[.05,-.45],[.05,.45],[-.05,.45]],white);
      }
    }
  }
}
