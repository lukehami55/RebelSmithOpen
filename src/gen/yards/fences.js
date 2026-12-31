// Plan: lot-line fences. Neighbours share corners, so runs always meet; each line is built once.
import {hashPoint,hashString,rng,weighted} from '../../core/rng.js';
import {runFence} from '../recreation/fence.js';
import {lineDistance} from '../recreation/geometry.js';
import {project,slice} from '../../core/line.js';
import {joinRears,lotLines} from './lots.js';
import {THROUGH} from './read.js';
import {within} from './seams.js';

/** How often a back yard is fenced where homes stand at an ordinary distance, and with what. */
export const CUSTOM={
  desert:[.97,[['block',8],['iron',.6]]],highdesert:[.85,[['block',4],['wood',4],['chain',2]]],california:[.9,[['wood',8],['block',2],['chain',1]]],
  texas:[.8,[['wood',9],['iron',.8],['chain',1]]],florida:[.4,[['wood',4],['vinyl',3],['chain',3]]],hawaii:[.5,[['chain',3],['block',3],['wood',2]]],
  southeast:[.33,[['wood',5],['chain',3],['vinyl',1.5],['iron',1]]],south:[.45,[['wood',5],['chain',4]]],plains:[.65,[['wood',6],['chain',4]]],
  midwest:[.35,[['wood',5],['chain',4],['vinyl',1.2],['picket',.5]]],northeast:[.36,[['wood',3],['chain',4],['vinyl',2.5],['picket',.8]]],
  mountain:[.7,[['wood',8],['rail',1.5],['chain',1]]],northwest:[.66,[['wood',9],['chain',2]]],alaska:[.2,[['wood',4],['chain',4]]],
};
/**
 * Where homes turn their backs on a through street, the builder of the estate put one wall along all of them; the yards' own fences
 * begin behind it, or behind the alley between. In these climate regions it is masonry (in photographs from 10 places the rule was not set on: 8 with such walls,
 * 2 without; on the plains, in the Midwest and the mountains it is the yards' timber).
 */
const STREETWALL={texas:['brick','brick','tanbrick'],california:['block','stucco']};
const streetWall=(h,region,built)=>{
  const road=h.past?.road ?? h.rearRoad,looks=built>=1965 && THROUGH.test(road?.cls ?? '')?STREETWALL[region.biome]:null;
  return looks?{style:'block',colour:looks[hashString(road.name || road.cls)%looks.length]}:null;
};
/** Wire came to back yards after the war and vinyl in the nineties: [style, before 1965, 1965 to 1990, since]. */
const AGE={chain:[1.7,1,.3],vinyl:[.5,.7,1.7],picket:[1.4,1,.7]};
const FINISH={wood:['cedar','weathered','brown'],vinyl:['white'],picket:['white'],chain:['galv','galv','black'],block:['block','stucco'],iron:['black'],rail:['weathered']};

const pointsLength=l=>l.reduce((n,p,i)=>i?n+Math.hypot(p[0]-l[i-1][0],p[1]-l[i-1][1]):0,0);
const add=(p,d,k)=>[p[0]+d[0]*k,p[1]+d[1]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];

/** Where a fence run from `start` toward `aim` first meets the real outline (a box round the house is not its wall), or null. */
export function meetWall(start,aim,ring) {
  const dx=aim[0]-start[0],dz=aim[1]-start[1],l=Math.hypot(dx,dz) || 1,ex=start[0]+dx/l*(l+4.5),ez=start[1]+dz/l*(l+4.5);
  let best=null;
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],rx=ex-start[0],rz=ez-start[1],sx=b[0]-a[0],sz=b[1]-a[1],k=rx*sz-rz*sx;
    if (Math.abs(k)<1e-9) continue;
    const t=((a[0]-start[0])*sz-(a[1]-start[1])*sx)/k,q=((a[0]-start[0])*rz-(a[1]-start[1])*rx)/k;
    if (t>0 && t<=1 && q>=0 && q<=1 && (!best || t<best)) best=t;
  }
  return best===null?null:[start[0]+(ex-start[0])*best,start[1]+(ez-start[1])*best];
}

/** What an ordinary lot shows on its two plainest lines, and the spread: share standing (survey), grey levels (photograph). */
const WALL=[.18,.15],THIN=[7.6,3.5];
const BLOCK=110,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const blockHash=(h,salt)=>hashPoint(Math.round((h.fix ?? [h.frame.x])[0]/BLOCK),Math.round((h.fix ?? [0,h.frame.z])[1]/BLOCK),salt)/4294967296;

/** Spots all over a circle of 60 m, to tell how much of it a box holds. */
const DISC=Array.from({length:81},(_,k)=>[(k%9-4)*13.3,(Math.floor(k/9)-4)*13.3]).filter(([x,z])=>x*x+z*z<3600);
const shareOf=(box,x,z)=>DISC.reduce((s,[a,b])=>s+(x+a>=box[0] && x+a<=box[2] && z+b>=box[1] && z+b<=box[3]),0)/DISC.length;

/**
 * How likely each back yard is closed, as one likelihood for the block with each lot's own signs on top: h.closed 0..1.
 * seen: what stands on each house's lines (lots.js lineSeen), [{survey,photo,plain}]. wanted: the homes asked about; box: `houses` holds
 * those in it only.
 */
export function weighFences(houses,region,seen,year=null,{wanted=houses,box=null}={}) {
  const share=(CUSTOM[region.biome] ?? CUSTOM.midwest)[0],humid=share<.6,known=new Map();
  const own=h=>{
    if (known.has(h)) return known.get(h);
    const all=seen(h).filter(q=>q.length>4),two=list=>{const v=list.filter(q=>q!==null).sort((a,b)=>b-a);return v.length?(v[0]+(v[1] ?? v[0]))/2:null;},wall=two(all.map(q=>q.survey)),thin=two(all.map(q=>q.photo));
    // Over what an ordinary lot shows, clipped: a hedge or a row of cars alone does not decide.
    h.signs=[wall,thin];
    const v=(wall===null?0:clamp((wall-WALL[0])/WALL[1],-1,2)*.45)+(thin===null?0:clamp((thin-THIN[0])/THIN[1],-1.5,2)*.55);
    known.set(h,v);
    return v;
  };
  for (const h of wanted) {
    let n=0,w=0,signs=0,narrow=0;
    for (const q of houses) {
      const d=Math.hypot(q.frame.x-h.frame.x,q.frame.z-h.frame.z);
      if (d>60) continue;
      n++;if (Math.min(q.frame.hv,q.area/4/q.frame.hv)<4.6) narrow++;
      if (q!==h) {const e=Math.exp(-((d/30)**2));w+=e;signs+=e*own(q);}
    }
    if (box) {const part=Math.max(.2,shareOf(box,h.frame.x,h.frame.z));n/=part;narrow/=part;}
    // Parks of mobile homes have lawns in common. Small town lots are closed more often than broad suburban ones.
    const old=(year?.(h) ?? 1978)<1965,park=n>=16 && narrow>n*.5 && humid && !old,open=(h.rearKind==='open'?.5:0)+Object.values(h.sides).filter(s=>s.kind==='open').length*.25;
    let g=Math.log(share/(1-share))+(humid?clamp((n-11)*.11,-.9,old?1.8:1)+(old?.35:0):0)-(park?3:0)-(humid?1:.3)*open+own(h)+(w?signs/w*1.5:0);
    // A pool is closed in by law, under its own screen or by the yard's fence.
    if (h.hasPool) g+=h.hasPool==='caged'?0:1.8;
    if (h.rearKind==='road' && !park) g+=.5;
    if (h.rear<4) g-=2;
    // Shared drives serve a row as a whole.
    if (h.multi) g-=1;
    h.closed=1/(1+Math.exp(-g));
  }
}

/**
 * -> [run]. seen(h,lots) what shows on its lines; skip(x,z) leaves gaps; room(points) -> [[s0,s1]] the stretches a fence may stand on.
 * shared: the lots as every tile that sees them reads them (seams.js); then only what lies in `bounds` is built, up to the very edge.
 */
export function planFences(all,region,{seen=null,skip,room=null,year=null,shared=null,bounds=null}) {
  const styles=(CUSTOM[region.biome] ?? CUSTOM.midwest)[1],houses=shared?all.filter(h=>h.mine):all;
  let lots;
  if (shared) lots=shared.plan((w,wanted)=>weighFences(w.list,region,h=>w.seen(h,w.lots),year,{wanted,box:w.box}));
  else {
    lots=lotLines(houses);
    joinRears(houses,lots);
    weighFences(houses,region,h=>seen?seen(h,lots):[],year);
  }
  for (const h of houses) {
    const random=rng(hashString(h.key)),block=blockHash(h,17),built=year?.(h) ?? 1978,era=built<1965?0:built<1990?1:2;
    // Streets have habits: three quarters of the draw is the block's, and a likelihood off the middle counts for more than it says.
    const sure=clamp((h.closed-.5)*1.7+.5,.02,.98);
    h.fenced=block*.75+random()*.25<sure && !h.shared;
    const aged=styles.map(([s,w])=>[s,w*(AGE[s]?.[era] ?? 1)]),pickBlock=blockHash(h,29)<.55?weighted(()=>(block*7)%1,aged):null;
    h.style=pickBlock ?? weighted(random,aged);
    if (h.rearKind==='road' && h.style==='chain' && !h.hasPool) h.style=region.arid?'block':'wood';
    h.wall=streetWall(h,region,built);
    if (h.rearKind==='open' && !h.hasPool && h.rear>=12 && region.biome==='mountain') h.style='rail';
    if (h.hasPool && h.style==='chain' && random()<.6) h.style='iron';
    h.colour=FINISH[h.style][Math.floor((h.style==='block'?block*1.99:random())*FINISH[h.style].length)] ?? FINISH[h.style][0];
  }
  const runs=[],built=[];
  const make=(h,points,gate=null,swing=null,look=h)=>{
    // It stops short of drives, walks and whatever else stands in the line, and goes on beyond.
    const parts=room?room(points):null;
    for (const part of parts?parts.map(([a,b])=>({points:slice(points,a,b),whole:b-a>pointsLength(points)-.7})):[{points,whole:true}]) {
      // Cut at the tile's edge, not panel by panel: next door goes on from that very spot, however it divides its own part.
      const points=bounds && !gate && part.points.length===2?within(part.points,bounds):part.points;
      if (!points || points.length<2) continue;
      const run=runFence({points,minimum:points===part.points?undefined:.15,style:look.style,height:look.style==='chain'?1.2:undefined,colour:look.colour,gate:part.whole?gate:null,skip});
      if (run) {for (const g of run.gates) g.swing=swing;runs.push(run);}
    }
  };
  // Past an alley the wall keeps one distance from the street, from lot to lot.
  for (const h of houses) if (h.wall && h.past && h.rearLine) {
    const {road,off}=h.past,[p,q]=[h.rearLine.a,h.rearLine.b].map(([x,z])=>{const f=project(road.points,x,z);return f && f.distance>off?[f.x+(x-f.x)*off/f.distance,f.z+(z-f.z)*off/f.distance]:null;});
    if (p && q) make(h,[p,q],null,null,h.wall);
  }
  for (const h of houses) if ((h.fenced || h.wall && !h.past) && h.rearLine) {
    const {a,b}=h.rearLine,l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l;
    // Only the stretches nobody has built yet.
    const n=Math.max(1,Math.round(l/.8)),open=[];
    for (let k=0;k<=n;k++) {const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;open.push(!built.some(q=>Math.abs(q.dx*dx+q.dz*dz)>.94 && lineDistance(x,z,[q.a,q.b])<.5));}
    for (let k=0;k<=n;) {
      if (!open[k]) {k++;continue;}
      let e=k;
      while (e<n && open[e+1]) e++;
      if (e-k>1) make(h,[[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],[a[0]+(b[0]-a[0])*e/n,a[1]+(b[1]-a[1])*e/n]],null,null,h.past?h:h.wall ?? h);
      k=e+1;
    }
    built.push({a,b,dx,dz});
  }
  for (const line of lots.sides.values()) {
    const owner=line.houses.find(h=>h.fenced);
    if (!owner || line.end-line.start<2.5) continue;
    const corner=lots.corners.get(line.key),start=add(line.p,line.d,line.start);
    if (dot([corner[0]-start[0],corner[1]-start[1]],line.d)>1.5) make(owner,[start,corner]);
    // Return to the house wall, with a gate on one side.
    for (const h of line.houses) if (h.fenced) {
      const [u,v]=h.frame.local(...start),s=Math.sign(v) || 1,edge=s*h.frame.hv,at=Math.max(-h.frame.hu+.3,Math.min(h.frame.hu-.5,u));
      if (Math.abs(v)-h.frame.hv<.5 || Math.abs(u-at)>4) continue;
      const wall=meetWall(start,h.frame.at(u,edge),h.building.outer);
      if (Math.abs(u)>h.frame.hu || !wall) continue;
      make(h,[start,wall],Math.abs(v)-h.frame.hv>1.9?{at:.62,width:1}:null,[-h.frame.ux,-h.frame.uz]);
    }
  }
  return runs;
}
