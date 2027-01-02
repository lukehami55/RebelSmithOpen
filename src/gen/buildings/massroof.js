// Roof pieces for buildings other than houses, from measured planes where there are any.
import {decompose} from './wings.js';
import {decomposeSkew} from './skew.js';
import {solid,ridgeOf,mappedForm,mappedProfile,heightAt,sideNormal,within} from './roof.js';
import {roofSamples} from './read.js';
import {fitRoofs,cost,snapSlope} from './rooffit.js';
import {closeEnds} from './roofends.js';
import {deckAt,deckSeen,decked,emitDeck} from './deckroof.js';
import {rng} from '../../core/rng.js';
import {inside,area,clip} from './poly.js';
import {wallFaces} from './faces.js';
import {fromRing,offset,polygonRegion,subtract,toPolygons} from '../ground/clip.js';
import {emitRoof,placement,wallPolygon} from './shell.js';
import {ringEdges,wallQuad,facadeQuad,flatRoof,copingEdge,cap} from './flat.js';
import {scale,ROOF} from './style.js';
import {fits,overlapsRect} from '../rooftop/geometry.js';

/**
 * Pitched solids over a rectilinear plan, floor-relative, or null.
 * o: {eave, slope, hip, over, maxWings, maxSpan, cover}
 */
export function pitchedSolids(p,{eave,slope,hip=false,over=.45,maxWings=10,cover=.97,maxRise=4.2}) {
  const {reg,obs}=p;
  if (!reg.orthogonal) return turnedSolids(p,{eave,slope,hip,over,maxRise});
  const dec=decompose(reg.local,{maxWings});
  // An outline that is no neat set of rectangles along its walls, or one around a court: its main pieces, and a deck between them.
  if (!dec || dec.coverage<cover || wide(p) && courts(p).length) return wide(p)?turnedSolids(p,{eave,slope,hip,over,maxRise}):null;
  const form=!obs?.good && p.kind!=='barn' && mappedForm(p.b);
  if (form==='flat') return null;
  if (form) hip=form==='hip';
  const finish=s=>solid({...s,over:[over,over,over,over]}),solids=[];
  for (const w of dec.wings) {
    const r=w.rect,W=r[2]-r[0],D=r[3]-r[1],short=Math.min(W,D);
    if (form && !solids.length) {
      const profile=mappedProfile(p.b,form,reg.frame,w,slope,maxRise);
      solids.push(finish({rect:r.slice(),eave,...profile,storeys:p.massing.storeys}));
      continue;
    }
    // Every wing shares the ridge height of the body, so roofs meet cleanly.
    const s=solids.length?Math.min(.75,(ridgeOf(solids[0])-eave)/(short/2)):Math.min(slope,maxRise/(short/2));
    solids.push(finish(solid({rect:r.slice(),eave,slope:Math.max(.06,s),axis:W>=D?'u':'v',type:'gable',hip:hip?[true,true]:[false,false],hipped:hip,storeys:p.massing.storeys})));
  }
  if (obs?.good && obs.planes.length && !obs.flat) {
    // Large roofs, seen from far off and often in few planes: only a slope that leaves a bare wall gets its other half (rooffit.js). Closing every end turned long halls into one gable.
    const lift=p.lift ?? .1,seen={...obs,large:true,ridge:obs.ridge-lift,planes:obs.planes.map(q=>({...q,c:q.c-lift}))};
    const fit=fitRoofs(solids,seen,finish);
    if (fit) return fit.solids.filter(s=>!s.dormer).map(s=>s.eave<2.4?solid({...s,eave:2.4}):s);
  }
  return solids;
}
/** Slopes that end as slopes do, after eaves were set apart from what was fitted; pieces that change take the overhang of the rest. */
function ended(solids,ground,over,dots=[]) {
  const all=closeEnds(solids,dots ?? [],ground,[solids[0].slope]);
  return all.every((s,i)=>s===solids[i])?solids:all.map(s=>solids.includes(s)?s:solid({...s,hipped:Boolean(s.hip?.[0] || s.hip?.[1]),over:[0,1,2,3].map(k=>k===s.buried?0:over)}));
}

/** The floor of a garage is the drive's, as far as the bank behind it allows; g: the ground along its walls. */
export function outbuildingFloor(p,tile,g) {
  const G=p.kind==='garage' && p.garage,drive=G?tile.height(G.x+G.dirX*.4,G.z+G.dirZ*.4)+.05:Infinity;
  return Math.min(g.hi+.04,Math.max(drive,g.hi-1));
}
// Both models ask for the same roof: it is fitted once for a building, its survey and its kind.
const fitted=new WeakMap();
const once=(p,make)=>{
  const was=fitted.get(p.f);
  if (was && was.obs===p.obs && was.kind===p.kind && was.front===p.front) return was.solids;
  const solids=make(p);
  fitted.set(p.f,{obs:p.obs,kind:p.kind,front:p.front,solids});
  return solids;
};
/** The highest eave of a garage: two floors of rooms over the cars. Not where the photo shows trees over it: that height may be theirs. */
const ROOMS_ABOVE=9.6;
/** The eave of a garage with one floor of rooms. */
const ONE_FLOOR=5.4;
/**
 * The roof of a garage with rooms whose ridge the survey has nearer one side, a long slope and a short one: fitted with the ridge in the middle it stands on walls as high all
 * round as the higher one. Taken where the points lie a third nearer to it.
 */
function unevenRoof(p,solids,finish) {
  const {obs}=p,lift=p.lift ?? .1,[s]=solids;
  if (solids.length>1 || s.rot || s.type!=='gable' || s.eave<4.8) return solids;
  const seen=roofSamples(obs,(u,v)=>within(s,u,v,-.15)).map(([u,v,y,w])=>[u,v,y-lift,w]),now=cost([s],seen),slopes=new Set([s.slope,...obs.planes.filter(q=>q.pitch>=8).map(q=>snapSlope(Math.hypot(q.a,q.b)))]);
  if (seen.length<14) return solids;
  slopes.add(snapSlope([...slopes].reduce((a,b)=>a+b)/slopes.size));
  let best=null,least=Math.min(now*.67,now-.1);
  for (const axis of ['u','v']) {
    const k=axis==='u'?1:0,lo=s.rect[k],hi=s.rect[k+2];
    for (const slope of slopes) for (let t=.2;t<.81;t+=.05) {
      if (Math.abs(t-.5)<.09) continue; // the outline may lie that far off the roof
      const at=lo+(hi-lo)*t,tops=seen.map(q=>q[2]+slope*Math.abs(q[k]-at)).sort((a,b)=>a-b),ridge=tops[tops.length>>1],a=ridge-slope*(at-lo),b=ridge-slope*(hi-at),eave=Math.min(a,b);
      if (eave<2.6) continue;
      const q=finish({rect:s.rect.slice(),eave,slope,axis,type:'gable',storeys:1,lift:[a-eave,b-eave]}),c=cost([q],seen);
      if (c<least) {least=c;best=q;}
    }
  }
  return best?[best]:solids;
}
/** Roof of a garage or shed on `floor`: solids over it, or null where the outline gives no wings. */
export const outbuildingSolids=(p,floor)=>once(p,p=>shedRoof(p,floor));
function shedRoof(p,floor) {
  const {reg,kind,obs}=p,dec=reg.orthogonal?decompose(reg.local):null;
  if (!dec) return null;
  const shed=kind==='shed',h=shed?(p.f.area<14?1.95:2.25):2.6,least=shed?1.95:2.4,r=dec.wings[0].rect,W=r[2]-r[0],D=r[3]-r[1],long=W>=D?'u':'v',o=shed?.15:.3;
  const axis=kind!=='strip-garage' && rng((p.f.seed^0x6a7a)>>>0)()<.75?(p.front%2===1?'v':'u'):long,finish=s=>solid({...s,over:[0,1,2,3].map(k=>k===s.buried?0:o)});
  const solids=dec.wings.map((w,i)=>finish({rect:w.rect.slice(),eave:i?h-.2:h,slope:Math.min(shed?.5:p.district.pitch,2.4/(Math.min(W,D)/2)),axis,type:p.district.hip>.6?'hip':'gable',storeys:1}));
  // A level roof as the survey has it: no gable is made up for it.
  const level=obs?.good && obs.flat?flatMeasured(p,floor ?? obs.ground+(p.lift ?? .1)):0;
  const most=kind==='garage' && !p.underTrees?ROOMS_ABOVE:6;
  // Level at two floors or more, but met over part of it only: one floor of rooms, and a pitched roof with its ridge at that height.
  if (kind==='garage' && level>ONE_FLOOR+.6 && level<most && dec.wings.length===1 && obs.planes.reduce((a,q)=>a+q.area,0)<p.f.area*.6) {
    const half=Math.min(W,D)/2,eave=Math.max(level-half,Math.min(ONE_FLOOR,level-half*.35));
    return [finish({rect:r.slice(),eave,slope:(level-eave)/half,axis:long,type:'gable',storeys:1})];
  }
  if (level>1.6 && level<most) return dec.wings.map((w,i)=>finish({rect:w.rect.slice(),eave:Math.max(least,level)-(i?.02:0),slope:0,axis:long,type:'flat',storeys:1}));
  const fit=asSeen(p,solids,finish,least,o,most);
  return kind==='garage' && obs?.good && !obs.flat && !p.underTrees?unevenRoof(p,fit,finish):fit;
}
/** A barn: one steep body and lower wings; null where the outline is no barn's. */
export const barnSolids=p=>once(p,barnRoof);
function barnRoof(p) {
  const dec=p.reg.orthogonal?decompose(p.reg.local):null,h=Math.max(3.6,p.massing.height*.68),finish=s=>solid({...s,over:[0,1,2,3].map(k=>k===s.buried?0:.32)});
  return dec && dec.coverage>=.9?asSeen(p,dec.wings.map((w,i)=>{
    const [a,b,c,d]=w.rect,u=c-a,v=d-b;
    return finish({rect:w.rect.slice(),eave:i?h*.8:h,slope:Math.min(.5,10/Math.min(u,v)),axis:u>=v?'u':'v',type:'gable',storeys:1});
  }),finish,2.9,.32):null;
}
/** Solids as the survey has them, where it saw a sloped roof, or as they were guessed: also where an eave above `most` (two storeys) says that something else stands there. */
function asSeen(p,solids,finish,least,over,most=Infinity) {
  const {obs}=p,lift=p.lift ?? .1;
  const fit=obs?.good && obs.planes.length && !obs.flat && fitRoofs(solids,{...obs,eave:obs.eave-lift,ridge:obs.ridge-lift,planes:obs.planes.map(q=>({...q,c:q.c-lift})),dots:obs.dots?.map(([u,v,y])=>[u,v,y-lift])},finish);
  return ended(fit && fit.solids.every(s=>s.dormer || s.eave<most)?fit.solids.filter(s=>!s.dormer).map(s=>s.eave<least?solid({...s,eave:least}):s):solids,solids,over);
}

/**
 * Levels of a flat roof: {base (height over ground of the main deck), raised:[{u,v,w,d,y}]} or null.
 * Raised decks become plain boxes aligned with the building.
 */
export function roofLevels(p) {
  const levels=p.obs?.levels;
  if (!levels?.length) return null;
  const foot=Math.abs(area(p.reg.ring)),big=levels.filter(l=>l.area>foot*.18);
  if (!big.length) return null;
  const base=big[0],raised=[],holes=(p.b.holes ?? []).map(h=>h.map(q=>p.reg.frame.local(...q)));
  for (const l of levels) {
    if (l.y<base.y+1.3) continue;
    for (const part of l.parts) {
      let u0=Infinity,v0=Infinity,u1=-Infinity,v1=-Infinity;
      for (const [u,v] of part.poly) {u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
      // A hull much larger than its returns is an L or a ring: not one box.
      if ((u1-u0)*(v1-v0)>part.area*1.9 || part.area<Math.max(26,foot*.03)) continue;
      const inset=.15,ring=p.reg.local,corners=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
      const shrink=corners.every(([u,v])=>inside(u,v,ring))?inset:inset+.4;
      const u=(u0+u1)/2,v=(v0+v1)/2,w=u1-u0-shrink*2,d=v1-v0-shrink*2;
      if (w>3 && d>3 && fits(u,v,w,d,0,ring,holes,.1)) raised.push({u,v,w,d,y:l.y});
    }
  }
  const rect=r=>({x:r.u,z:r.v,w:r.w,d:r.d,angle:0}),kept=[];
  for (const r of raised.sort((a,b)=>b.y-a.y || b.w*b.d-a.w*a.d)) {
    if (!kept.some(q=>overlapsRect(rect(q),rect(r),.1))) kept.push(r);
    if (kept.length===6) break;
  }
  return {base:base.y,raised:kept};
}

/** The same for the level roof of a home, over the floor it is built from, wherever that lies on the ground; 0 without a good survey. */
export const flatMeasured=(p,floor)=>p.obs?.good?p.obs.ground+p.obs.eave-floor:0;

/** Top of the walls: a measured roof keeps its own height over the sea. */
export const wallTop=(p,floor,least=3)=>Math.max(floor+least,p.obs && p.massing.seen?p.obs.ground+p.massing.height:floor+p.massing.height);

/**
 * A roof fitted with its ridge the short way across a long hall stands metres over what the survey saw. Turned along the hall, with hips where planes
 * fall to its ends; lower if that is not enough.
 */
export function belowRidge(s,limit,obs) {
  if (ridgeOf(s)<=limit) return s;
  const other=solid({...s,axis:s.axis==='u'?'v':'u',type:'gable',hip:[false,false],hipped:false}),best=ridgeOf(other)<ridgeOf(s)-1?other:s;
  const steep=obs.planes.filter(p=>p.pitch>=8),sum=l=>l.reduce((n,p)=>n+p.area,0),hip=s.type==='gable' && sum(steep.filter(p=>(Math.abs(p.a)>Math.abs(p.b))===(best.axis==='u')))>sum(steep)*.15;
  const top=ridgeOf(best);
  return solid({...best,...(hip?{hip:[true,true],hipped:true}:{}),slope:top>limit?Math.max(.08,best.slope*(limit-best.eave)/(top-best.eave)):best.slope});
}
/** Whether what is known of a building already rules out a pitched roof over its walls. Takes a record or a plan. */
export function pitchRefused(p) {
  const {b,f,reg,obs,kind}=p;
  if (!obs?.good) {const form=mappedForm(b);return !form || form==='flat' || b.holes?.length>0 || !!f?.courts || !reg.orthogonal;}
  if (deckHall(p)) return false;
  if (obs.flat || obs.pitch<9) return true;
  // Planes the returns call a roof, under an eave far below what the map says of the building, are not its roof (a sloped deck, a
  // setback, equipment): a five-storey block is not one storey under a gable. Spires make church heights say nothing.
  return kind!=='church' && farUnder(p) && !slopes(p);
}
/** Whether a hall gets a deck roof: where the heights show one (deckSeen) and its pieces are nearer to them than one level roof and than the slopes it would have. */
const decks=new WeakMap();
export function deckHall(p) {
  const {obs}=p;
  if (!p.campus?.age || obs?.noDeck || !deckSeen(p)) return false;
  if (!decks.has(obs.cells)) {
    decks.set(obs.cells,false);
    const floor=obs.ground+.1,o={over:.5,least:2.9},deck=deckRoof(p,floor,o),seen=cellsOver(p,floor,2.9),far=({solids,eave})=>{
      const roofs=solids.filter(s=>s.walls && !s.decor);
      return off(seen,([u,v])=>Math.max(eave,...roofs.filter(s=>within(s,u,v)).map(s=>deckAt(s,u,v))));
    };
    if (deck) {
      const now=far(deck),mid=middle(seen.map(q=>q[2])),slopes=!obs.flat && obs.pitch>=9 && sloped(p,floor,o);
      // A level roof passes for a middle that lies sunk: what tells it is the slopes about it, side by side (deckSeen).
      const {well}=deckSeen(p),near=now<off(seen,()=>mid)*(well?1.15:.85);
      decks.set(obs.cells,near && !(slopes && far(slopes)<now*(well?1:1.15)));
    }
  }
  return decks.get(obs.cells);
}
function deckRoof(p,floor,{over,least}) {
  const {obs,reg}=p,seen=deckSeen(p),top=seen.top-floor,eave=Math.max(least,top-seen.rise),rise=Math.max(1,top-eave),slope=rise/seen.wide;
  const dec=reg.orthogonal && !courts(p).length && decompose(reg.local,{maxWings:10}),o={eave,slope,over,maxRise:14};
  const wings=dec && dec.coverage>.94?dec.wings.map(w=>solid({rect:w.rect.slice(),eave,slope,axis:'u',type:'gable',over:[over,over,over,over]})):turnedSolids({massing:{},finish:{},...p,obs:{...obs,flat:false}},o);
  return wings?.length?{solids:decked(wings,{...seen,slope,rise},eave),partial:wings.partial,eave}:null;
}
const farUnder=({b,f,obs})=>{const mapped=b?.height>0?b.height:f?.levels>0?f.levels*3.4:0;return mapped>8 && obs.eave<mapped*.55;};
/**
 * The map often has the height of a spire, and a porch makes the eave low. There the roof itself is asked: slopes where no one height holds most of it
 * and the pieces fitted to it are clearly nearer to what the survey met than a level roof. One answer for a building, from its plan on.
 */
const asked=new WeakMap();
function slopes(p) {
  const {obs,f}=p;
  if (!wide(p)) return false;
  const was=asked.get(obs.planes);
  if (was?.f===f) return was.yes;
  const floor=obs.ground+.1,pitch=heldBy(p)<.7 && measured(p,floor,{over:.5,least:2.9}),yes=Boolean(pitch && slopesSeen(p,pitch,floor));
  asked.set(obs.planes,{f,yes});
  return yes;
}
/** The pitched roof a hall is going to have as a height over the ground at (u, v), whether its pieces fit the outline only loosely, lie far from what was met (poor), and farther than a level lid would; null where it gets none. */
export function hallRoof(p) {
  if (!p.obs?.good) return pitchRefused(p)?null:{loose:false};
  const pitch=measuredPitch(p,p.obs.ground+.1);
  if (!pitch) return null;
  const roofs=pitch.solids.filter(s=>s.walls && !s.decor),at=(u,v)=>.1+Math.max(pitch.eave,...roofs.filter(s=>within(s,u,v)).map(s=>deckAt(s,u,v)));
  // How far it lies from what the survey met, and how far one level roof at the middle height would: slopes that tell little of a hall of many parts.
  const seen=p.campus?.age && p.obs.cells?cellsOver(p,p.obs.ground):[],mid=seen.length>39 && middle(seen.map(q=>q[2])),far=mid?off(seen,([u,v])=>at(u,v)):0;
  return {loose:Boolean(pitch.solids.loose) || farUnder(p) && !deckHall(p),at,poor:far>1.2,lid:far>1.2 && off(seen,()=>mid)<far-.3};
}
/** Whether the pitched roof `at` (see hallRoof) is clearly nearer to what the survey met than the arch read from the same cells (see vaultOf). */
export function notArched(p,{rect,along,eave,top,rest},{at}) {
  const seen=cellsOver(p,p.obs.ground),k=along?0:1,arch=q=>{
    const t=(q[k]-rect[k])/(rect[k+2]-rect[k])*2-1;
    return rest===null || Math.abs(t)<1 && q[1-k]>rect[1-k] && q[1-k]<rect[3-k]?eave+(top-eave)*Math.sqrt(Math.max(0,1-t*t)):rest;
  },a=off(seen,arch),b=off(seen,q=>at(q[0],q[1]));
  // A level middle between slopes reads as a low arch too.
  return deckHall(p)?b<a:b<a*.8 && a-b>.2;
}
/** Courts of a building, in its own frame: a roof may lie over a light well, not over them. */
const courts=({b,reg})=>(b.holes ?? []).filter(h=>Math.abs(area(h))>30).map(h=>h.map(q=>reg.frame.local(...q)));
/** Buildings whose roof the survey may split into pieces that leave gaps: large ones with a roof of their own. Shops and sheds keep to their neat outlines. */
const wide=({campus,kind,obs,f})=>Boolean(obs?.good) && (Boolean(campus?.age) || f?.area>180 && /^(school|civic|church|apartment)$/.test(kind));
/** The share of what was met that lies within a metre of the height most of it has. */
const heldBy=p=>{const ys=cellsOver(p,p.obs.ground).map(q=>q[2]),mid=middle(ys);return ys.length<20?1:ys.filter(y=>Math.abs(y-mid)<1).length/ys.length;};
/** What the survey met of a building, in its own frame: [[u, v, height over `floor`]...]: its cells, or points of the planes it traced. low: cells where next to nothing stands count too, as walls so high. */
function cellsOver({obs,b,reg},floor,low=null) {
  const c=obs.cells,out=[];
  if (!c) return roofSamples(obs,(u,v)=>inside(u,v,reg.local)).map(([u,v,y])=>[u,v,y+obs.ground-floor]);
  for (let n=0;c && n<c.y.length;n++) {
    const x=c.x0+(n%c.cols+.5)*c.step,z=c.z0+(Math.floor(n/c.cols)+.5)*c.step,y=c.y[n]-floor;
    if ((y>2 || low!==null && y>-3) && inside(x,z,b.outer)) out.push([...reg.frame.local(x,z),low===null?y:Math.max(low,y)]);
  }
  return out;
}
const middle=ys=>ys.sort((a,b)=>a-b)[ys.length>>1],off=(seen,h)=>seen.reduce((t,q)=>t+Math.min(6,Math.abs(h(q)-q[2])),0)/seen.length;
/**
 * Whether slopes are nearer to what the survey met than one level roof at the height most of it has. Low slopes lie close to that height everywhere, and the traced planes
 * told them already: there a little is enough. Where the map speaks for a higher roof than they do, and one height holds half of it, they have to be clearly nearer.
 */
export function slopesSeen(p,{solids,eave},floor) {
  const roofs=solids.filter(s=>s.walls && !s.decor),seen=cellsOver(p,floor);
  if (seen.length<20) return false;
  const mid=middle(seen.map(q=>q[2])),held=seen.filter(q=>Math.abs(q[2]-mid)<1).length/seen.length;
  return off(seen,([u,v])=>Math.max(eave,...roofs.filter(s=>within(s,u,v)).map(s=>heightAt(s,u,v))))<off(seen,()=>mid)*(held<.5 || !farUnder(p)?.93:.8);
}
/**
 * What the pieces of a roof leave of the outline of a hall (bays, turrets, strips beside them): level decks {outer, holes, y over the floor} in the
 * building's frame, as high as the eave of the piece each lies at, or as low as the survey met it where that is a storey less. What it met higher is a tower or a tree.
 */
export function decksBetween(p,solids,floor,low) {
  const at=h=>h.map(q=>p.reg.frame.local(...q)),roofs=solids.filter(s=>s.walls && !s.decor),seen=cellsOver(p,floor),foot=s=>{
    const [a,b,c,d]=s.rect,e=s.rot?s.cos:1,f=s.rot?s.sin:0;
    return {outer:[[a,b],[c,b],[c,d],[a,d]].map(([u,v])=>[u*e-v*f,u*f+v*e])};
  };
  let left=polygonRegion([{outer:p.reg.local,holes:(p.b.holes ?? []).map(at)}]);
  for (const s of roofs) left=subtract(left,offset(polygonRegion([foot(s)]),.12,{round:false}));
  return toPolygons(left).map(q=>({outer:fromRing(q.outer),holes:q.holes.map(fromRing)})).filter(q=>Math.abs(area(q.outer))>1).map(q=>{
    const touch=new Map(),n=q.outer.length;
    q.outer.forEach((a,i)=>{
      const b=q.outer[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.round(l));
      for (let j=0;j<k;j++) for (const s of roofs) if (within(s,a[0]+(b[0]-a[0])*(j+.5)/k,a[1]+(b[1]-a[1])*(j+.5)/k,.3)) touch.set(s,(touch.get(s) ?? 0)+l/k);
    });
    const beside=[...touch].sort((a,b)=>b[1]-a[1])[0]?.[0].eave ?? low,ys=seen.filter(c=>inside(c[0],c[1],q.outer)).map(c=>c[2]),own=ys.length>7 && Math.abs(area(q.outer))>30?middle(ys):beside;
    return {...q,y:Math.max(low,own<beside-1.5?own:beside)};
  });
}
/**
 * The pieces of a roof of many, each as the heights over it say: which way its ridge runs, hips or gables, how steep, and where its eave lies. The traced planes
 * tell little of such a roof, for few of its slopes are large. A piece stays as it was where that is not clearly nearer. all: false for a roof whose planes
 * tell enough: only its long pieces with the ridge the short way are weighed. hips: whether an end may turn from gable to hip by them.
 */
function asMet(p,solids,floor,least,all=true,seen=cellsOver(p,floor),hips=true) {
  const top=p.obs.ground+p.obs.ridge-floor+1;
  return solids.map(s=>{
    const lean=all && s.type==='shed';
    if (!s.walls || s.decor || s.type!=='gable' && !lean) return s;
    const W=s.rect[2]-s.rect[0],D=s.rect[3]-s.rect[1],across=!lean && Math.max(W,D)>14 && (s.axis==='u'?W<D*.65:D<W*.65);
    if (!all && !across) return s;
    const over=seen.filter(q=>within(s,q[0],q[1],-.5)),alone=over.filter(q=>!solids.some(o=>o!==s && o.walls && !o.decor && within(o,q[0],q[1]))),own=alone.length>over.length*.4?alone:over;
    if (own.length<10) {
      // Too little to tell a slope by, enough to tell that it stands storeys too high or too low.
      const d=all && own.length>3?middle(own.map(q=>q[2]-heightAt(s,q[0],q[1]))):0;
      return Math.abs(d)>2.5?solid({...s,eave:Math.max(least,s.eave+d)}):s;
    }
    const miss=t=>off(own,q=>heightAt(t,q[0],q[1]));
    // A ridge the short way over a long piece shows one huge gable: it is kept only where no roof along the piece is as near.
    // Where the planes tell enough they also tell how steep.
    const most=all?2:Math.max(s.slope,Math.tan(p.obs.pitch*Math.PI/180))*1.3;
    let best=s,least1=miss(s)+(across?0:-.2);
    for (const axis of ['u','v']) for (const hip of hips?[false,true]:[Boolean(s.hipped)]) for (const slope of [.06,.2,.35,.5,.7,.95,1.25,1.6]) {
      const half=(axis==='u'?D:W)/2;
      if (slope*half>14 || slope>most || (axis==='u'?W<D*.65:D<W*.65)) continue;
      const at=e=>solid({...s,type:'gable',axis,slope,eave:e,hip:[hip,hip],hipped:hip}),low=at(0),t=at(Math.max(least,Math.min(top-slope*half,middle(own.map(q=>q[2]-heightAt(low,q[0],q[1])))))),m=miss(t);
      // Where neither is near the heights say little of it: a piece is turned for half a metre only.
      if (m<(across && m>1.5?least1-.5:least1)) {best=t;if (!across || m<=1.5) least1=m;else least1=m+.5;}
    }
    return best;
  });
}
/** A lean-to needs something to lean on. Where its high side stands free for three metres or more, that stretch of it is a level roof as high as the survey met it (seen), or at its middle height. */
export function leaning(solids,seen=[]) {
  return solids.flatMap(s=>{
    if (s.type!=='shed' || !s.walls || s.decor) return [s];
    const c=s.rot?Math.cos(s.rot):1,n=s.rot?Math.sin(s.rot):0,r=s.rect,at=(x,y)=>[x*c-y*n,x*n+y*c],mid=[(r[0]+r[2])/2,(r[1]+r[3])/2];
    // The side it is highest at: across which axis, and at which end of it.
    const spot=(k,e,t,out)=>{const q=[t,t];q[k]=e?r[k+2]+out:r[k]-out;return at(...q);},sides=[[0,0],[0,1],[1,0],[1,1]].map(([k,e])=>({k,e,h:heightAt(s,...spot(k,e,mid[1-k],-.05))})).sort((a,b)=>b.h-a.h),{k,e,h}=sides[0],low=sides[3].h,l=1-k;
    if (h-low<1.2) return [s];
    const len=r[l+2]-r[l],m=Math.max(1,Math.round(len)),runs=[];
    for (let i=0;i<m;i++) {
      const q=spot(k,e,r[l]+(i+.5)*len/m,.6),free=!solids.some(o=>o!==s && o.walls && !o.decor && within(o,...q) && heightAt(o,...q)>h-1.5),last=runs.at(-1);
      if (last?.free===free) last.to=i+1;else runs.push({free,from:i,to:i+1});
    }
    // Less than three metres go with what is beside them.
    for (let i=0;runs.length>1 && i<runs.length;) if ((runs[i].to-runs[i].from)*len/m<3) {
      const [q]=runs.splice(i,1),a=runs[i-1],b=runs[i];
      if (a) a.to=q.to;else b.from=q.from;
      if (a && b && a.free===b.free) {a.to=b.to;runs.splice(i,1);}
      i=0;
    } else i++;
    if (!runs.some(q=>q.free)) return [s];
    return runs.map(q=>{
      const rect=r.slice();rect[l]=r[l]+q.from*len/m;rect[l+2]=r[l]+q.to*len/m;
      const t=solid({...s,rect});
      if (!q.free) return t;
      const ys=seen.filter(q=>within(t,q[0],q[1])).map(q=>q[2]);
      return solid({...t,type:'gable',axis:rect[2]-rect[0]>=rect[3]-rect[1]?'u':'v',slope:.06,eave:ys.length>5?middle(ys):(h+low)/2,hip:[false,false],hipped:false,rise:null});
    });
  });
}
/** Of a hall whose planes tell its roof: where what they gave is far from the heights all the same, every piece is weighed; the whole has to come nearer by it. */
function nearer(p,solids,floor,least,fitted) {
  const turned=asMet(p,solids,floor,least,fitted);
  if (!p.campus?.age || !p.obs.cells) return turned;
  const seen=cellsOver(p,floor,least),far=l=>{const low=Math.min(...l.map(s=>s.eave));return off(seen,([u,v])=>Math.max(low,...l.filter(s=>s.walls && !s.decor && within(s,u,v)).map(s=>heightAt(s,u,v))));};
  if (seen.length<40) return turned;
  const now=far(turned);
  if (now<.8) return turned;
  const tries=[turned,stepped(turned,seen)].map(l=>asMet(p,l,floor,least,true,seen,false)).map(l=>[l,far(l)]).sort((a,b)=>a[1]-b[1]);
  return tries[0][1]<now-.15?tries[0][0]:turned;
}
/** Heights counted by the half metre, as the search below asks for the same ones thousands of times: how far those of a set lie outside two metres of their middle. */
const bin=y=>Math.max(0,Math.min(159,Math.round(y*2)));
function strays(count,n) {
  let m=0,k=0,sum=0;
  while ((k+=count[m])<=n/2) m++;
  for (let i=0;i<m-4;i++) if (count[i]) sum+=count[i]*Math.min(5,(m-i)/2-2);
  for (let i=m+5;i<160;i++) if (count[i]) sum+=count[i]*Math.min(5,(i-m)/2-2);
  return sum;
}
/** The rectangle cut in up to 2^deep by the heights over it, where every cut is worth its fee: {sum, rects}. */
function parted(cells,rect,deep,fee) {
  const all=new Uint16Array(160);
  for (const q of cells) all[bin(q[2])]++;
  let best={sum:strays(all,cells.length)},cut=null;
  if (deep && best.sum>fee) for (const k of [0,1]) {
    const line=cells.slice().sort((a,b)=>a[k]-b[k]),left=new Uint16Array(160),right=all.slice();
    let i=0;
    for (let at=rect[k]+3;at<=rect[k+2]-3;at+=deep>1?2:1) {
      for (;i<line.length && line[i][k]<at;i++) {const b=bin(line[i][2]);left[b]++;right[b]--;}
      if (i<6 || line.length-i<6) continue;
      let sum=fee,two=null;
      if (deep>1) {
        const a=rect.slice(),b=rect.slice();a[k+2]=b[k]=at;
        two=[parted(line.slice(0,i),a,deep-1,fee),parted(line.slice(i),b,deep-1,fee)];sum+=two[0].sum+two[1].sum;
      } else sum+=strays(left,i)+strays(right,line.length-i);
      if (sum<best.sum) {best={sum};cut={k,at,two};}
    }
  }
  if (!cut) return {...best,rects:[rect]};
  const a=rect.slice(),b=rect.slice();a[cut.k+2]=b[cut.k]=cut.at;
  return {...best,rects:cut.two?cut.two.flatMap(q=>q.rects):[a,b]};
}
/**
 * Pieces that run on over a step in the heights, cut there: a wing of four storeys and the annex of one in its corner are no single roof. Up to two cuts deep, so an
 * annex in a corner comes out too. What lies within two metres of the middle height is the slope of a roof and no step.
 */
export function stepped(solids,seen) {
  return solids.flatMap((s,i)=>{
    if (!s.walls || s.decor || s.type==='flat') return [s];
    const c=s.rot?Math.cos(s.rot):1,n=s.rot?Math.sin(s.rot):0,mine=seen.filter(q=>within(s,q[0],q[1]) && !solids.some((o,j)=>j!==i && o.walls && !o.decor && within(o,q[0],q[1]) && heightAt(o,q[0],q[1])>q[2]-2)).map(([u,v,y])=>[u*c+v*n,v*c-u*n,y]);
    if (mine.length<14) return [s];
    const fee=mine.length*.25,{rects}=parted(mine,s.rect,2,fee);
    return rects.length<2?[s]:rects.map(rect=>solid({...s,rect,type:'gable',axis:rect[2]-rect[0]>=rect[3]-rect[1]?'u':'v',hip:[false,false],hipped:false,buried:undefined,joins:undefined,rise:null}));
  });
}
/**
 * Where windowed walls end at one height all round, a wing far above it would stand up as a blank wall: every eave keeps within a storey (`by`) of the
 * one most of the roof has, `main`.
 */
function evened(solids,by=1.5) {
  const sizes=solids.map(s=>[s.eave,(s.rect[2]-s.rect[0])*(s.rect[3]-s.rect[1])]).sort((a,b)=>a[0]-b[0]);
  let half=sizes.reduce((s,q)=>s+q[1],0)/2;
  const main=sizes.find(q=>(half-=q[1])<=0)[0];
  return {main,solids:solids.map(s=>Math.abs(s.eave-main)>by?solid({...s,eave:Math.max(main-by,Math.min(main+by,s.eave))}):s)};
}
/** Measured pitched roof over commercial or civic walls: {solids, eave} relative to the floor, or null. */
export function measuredPitch(p,floor,{over=.5,least=2.9}={}) {
  const {obs}=p;
  if (pitchRefused(p)) return null;
  if (!obs?.good) {
    if (p.finish?.form==='parapet' || p.finish?.form==='mansard' || p.trade) return null;
    // The map normally reports the total height. Without it, retain the
    // usable storeys and add the roof rather than lowering the windows.
    const minimum=Math.max(least,(p.b.levels || 1)*2.65);
    const height=p.b.height || p.massing.height || minimum;
    const slope=p.campus?.slope ?? (p.kind==='warehouse'?.14:p.district?.pitch ?? .4);
    const solids=pitchedSolids(p,{eave:0,slope,over,cover:.97,maxRise:Math.min(6,height*.62)});
    if (!solids) return null;
    const rise=ridgeOf(solids[0]),eave=Math.max(minimum,height-(p.b.height?rise:Math.min(.65,rise)));
    return {solids:solids.map(s=>solid({...s,eave})),eave};
  }
  const pitch=measured(p,floor,{over,least});
  return pitch?.solids.loose && !slopesSeen(p,pitch,floor)?null:pitch;
}
const measured=(p,floor,o)=>deckHall(p)?deckRoof(p,floor,o):sloped(p,floor,o);
function sloped(p,floor,{over,least}) {
  const {obs}=p,solids=pitchedSolids({massing:{},finish:{},...p,lift:floor-obs.ground},{eave:Math.max(least,obs.ground+obs.eave-floor+.2),slope:Math.tan(Math.min(50,obs.pitch)*Math.PI/180),over,cover:.94,maxRise:14});
  if (!solids) return null;
  const limit=obs.ground+obs.ridge-floor+1.3,tall=solids.map(s=>belowRidge(s.eave<least?solid({...s,eave:least}):s,limit,obs));
  // Halls and churches have walls that go up to each eave, other kinds walls of one height.
  const fitted=wide(p) && (solids.loose || farUnder(p)),now=wide(p)?nearer(p,tall,floor,least,Boolean(fitted)):tall,met=fitted && !p.campus?.age && p.kind!=='church'?evened(now,1).solids:p.campus?.age && now.some(s=>s.type==='shed')?leaning(now,cellsOver(p,floor,least)):now;
  met.loose=solids.loose;
  return {solids:met,partial:solids.partial,eave:Math.min(...met.map(s=>s.eave))};
}
/**
 * The sloped roof of an office, inn or block of flats of about six storeys or fewer, where the survey shows one: {solids, eave} relative
 * to the floor, or null. Flat is what most of these are, and a parapet, a plant room or a sloping deck can look like a pitch: the
 * pitched roof is only believed when it explains the returns clearly better than one flat deck does.
 */
const BLOCK_STOREYS=6;
export function blockPitch(p,floor,{share=.62}={}) {
  const {obs}=p;
  if (!obs?.good || obs.flat || p.b.part || p.parts || p.b.minHeight>=1.5 || p.b.holes?.length || (p.massing.storeys ?? 0)>BLOCK_STOREYS || p.finish?.form==='mansard') return null;
  const found=measuredPitch(p,floor,{over:.4,least:2.9});
  if (!found) return null;
  // Whether the roof with its eaves evened is still this building is asked of the returns below.
  const {main,solids}=evened(found.solids);
  const eave=Math.min(...solids.map(s=>s.eave));
  // A low wing cannot be shown under walls of one height, flat roof or not: it says nothing for or against the slopes of the rest.
  const low=found.solids.filter(s=>s.eave<main-2.5),lift=floor-obs.ground,ring=p.reg.local;
  const samples=roofSamples(obs,(u,v)=>inside(u,v,ring) && !low.some(s=>within(s,u,v,-.3)));
  if (samples.length<14) return null;
  const miss=level=>{
    let sum=0,n=0;
    for (const [u,v,y,w] of samples) {sum+=w*Math.min(6,Math.abs(level(u,v)-y));n+=w;}
    return sum/n;
  };
  const heights=samples.map(q=>q[2]).sort((a,b)=>a-b),deck=heights[heights.length>>1];
  const missOf=list=>{const low=Math.min(...list.map(s=>s.eave));return miss((u,v)=>{
    let h=found.partial?low:-Infinity;
    for (const s of list) if (s.walls && within(s,u,v,.02)) h=Math.max(h,heightAt(s,u,v));
    return h===-Infinity?-Infinity:h+lift;
  });};
  let best=solids,sloped=missOf(solids);
  // Slopes that run up to a wide flat deck, as on many old hotels and public buildings, are lower at the wall and steeper than one plane
  // through both, and go round the ends. Cut level at the deck, as low and as steep as the returns say.
  const level=deckLevel(samples,eave+lift,Math.max(...solids.map(ridgeOf))+lift);
  if (level!==null) for (const hip of [false,true]) for (const drop of [0,1,2,3]) for (const k of [1,1.5,2.2,3.2]) {
    const cut=solids.map(s=>{
      const t=solid({...s,eave:Math.max(2.9,s.eave-drop),slope:s.slope*k,over:s.over.map(o=>o/k),...(hip?{hip:[true,true],hipped:true}:{})});
      t.planes.push([0,0,level-lift]);
      return t;
    }),m=missOf(cut);
    if (m<sloped-.02) {best=cut;sloped=m;}
  }
  return sloped<Math.max(1,.15*(obs.ridge-obs.eave)) && sloped<miss(()=>deck)*share?{solids:best,partial:found.partial,eave:Math.min(...best.map(s=>s.eave))}:null;
}
/**
 * The sloped roof of a shop in a row, under the same test as a block's: {solids, partial, eave, drop (from the eave down to the top of its cornice)}, or null.
 * A shop front needs a wall of 3.9 m. An eave a little lower is raised to that, roof and all; one far lower is no shop front's, and the roof stays level.
 */
export function shopPitch(p,floor) {
  const q=p.steps || p.gallery || p.auditorium?null:blockPitch(p,floor,{share:.75});
  if (!q) return null;
  const drop=Math.min(.45,.06+.4*Math.max(...q.solids.map(s=>s.slope))),up=Math.max(0,3.9+drop-q.eave),f=p.reg.frame;
  if (up>1) return null;
  const walls=ringEdges(p.reg.ring,p).filter(e=>(p.contacts?.[e.i] ?? []).reduce((n,[a,b])=>n+b-a,0)>e.len*.4);
  return {...q,drop,eave:q.eave+up,solids:q.solids.map(s=>{
    // No eaves into the house next door.
    const over=s.over.map((o,k)=>{
      const n=sideNormal(s,k),[nx,nz]=f.dir(...n),c=[(s.rect[0]+s.rect[2])/2,(s.rect[1]+s.rect[3])/2],l=[k===0?s.rect[2]:k===2?s.rect[0]:c[0],k===1?s.rect[3]:k===3?s.rect[1]:c[1]],[x,z]=f.world(l[0]*s.cos-l[1]*s.sin,l[0]*s.sin+l[1]*s.cos);
      return walls.some(e=>e.nx*nx+e.nz*nz>.95 && Math.abs((x-e.a[0])*e.nx+(z-e.a[1])*e.nz)<.6)?Math.min(o,.02):o;
    }),t=solid({...s,eave:s.eave+up,over});
    // Planes cut level at a deck are kept.
    t.planes=s.planes.map(([a,b,h])=>[a,b,h+up]);
    return t;
  })};
}
/** The height of a level deck in the upper part of a roof, or null. On a plain slope no tenth of the rise holds a quarter of the returns. */
export function deckLevel(samples,eave,ridge) {
  const rise=ridge-eave,reach=.1*rise;
  if (rise<2.5) return null;
  let all=0,most=0,level=0;
  for (const q of samples) all+=q[3];
  for (let y=eave+.35*rise;y<ridge+1;y+=.1) {
    let sum=0,n=0;
    for (const q of samples) if (Math.abs(q[2]-y)<=reach) {n+=q[3];sum+=q[3]*q[2];}
    if (n>most) {most=n;level=sum/n;}
  }
  return most>.45*all?level:null;
}
/** What a block's sloped roof is covered with: painted metal where the photograph shows a strong colour all over it, else shingles as seen. */
export const pitchStyle=p=>p.finish.roof.code===ROOF.seam?{...p.style,roof:p.finish.roof.colour,roofCode:ROOF.seam}:p.style;
/** Wings at several angles, as of a fan of classrooms. What lies between them stays a low deck (`partial`). */
function turnedSolids(p,{eave,slope,hip,over,maxRise}) {
  const {reg,obs}=p,A=Math.abs(area(reg.ring));
  if (A<(wide(p)?180:500) || A>14000 || !(p.finish.painted || obs?.good && !obs.flat)) return null;
  const dec=decomposeSkew(reg.local,{cell:Math.max(.6,Math.sqrt(A)/70),maxWings:8,holes:wide(p)?courts(p):[]}),gaps=(p.b.holes ?? []).map(h=>h.map(q=>reg.frame.local(...q)));
  // A building with many bays and turrets is no neat set of wings: what they leave is a deck, and what the survey met judges the whole.
  if (!dec || dec.coverage<(wide(p)?.45:.88)) return null;
  const loose=A<500 || dec.coverage<.88 || reg.orthogonal,solids=[];
  for (const w of dec.wings) {
    const [a,b,c,d]=w.rect,W=c-a,D=d-b,short=Math.min(W,D),cos=Math.cos(w.rot),sin=Math.sin(w.rot);
    if (short<5) continue;
    let open=0;
    for (let i=0;i<8;i++) for (let j=0;j<8;j++) {
      const u=a+W*(i+.5)/8,v=b+D*(j+.5)/8,x=u*cos-v*sin,z=u*sin+v*cos;
      open+=Number(gaps.some(h=>inside(x,z,h)));
    }
    if (open>1) continue;
    solids.push(solid({rect:w.rect.slice(),rot:w.rot,eave,slope:Math.min(slope,maxRise/(short/2)),axis:W>=D?'u':'v',type:'gable',hip:hip?[true,true]:[false,false],hipped:hip,storeys:p.massing.storeys,over:[over,over,over,over]}));
  }
  return solids.length===dec.wings.length?Object.assign(solids,{partial:true,loose}):null;
}

/** A sloped metal roof read from its colour alone, where the survey is silent: {solids, eave} or null. */
export function tintedPitch(p,height) {
  if (p.obs?.good || !p.finish.painted) return null;
  const eave=Math.max(3,height*.82),solids=pitchedSolids(p,{eave,slope:.3,hip:true,over:.6,cover:.93,maxRise:4.5});
  return solids && {solids,partial:solids.partial,eave};
}
/** Roof of a measuredPitch and the gable walls above `eave`. */
export function emitPitch(sink,p,floor,pitch,{style,code,colour,seed}) {
  const place=placement(p.reg.frame,floor);
  if (pitch.decks) for (const q of pitch.decks) {
    const ring=q.outer.map(c=>p.reg.frame.world(...c));
    cap(sink.buf('bldgRoof'),ring,q.holes.map(h=>h.map(c=>p.reg.frame.world(...c))),floor+q.y-.04,[.4,.39,.37],[ROOF.membrane*256+seed],true,p.reg.frame);
    // Its sides over what lies lower beside it.
    if (q.y>pitch.eave+.1) for (const e of ringEdges(ring)) wallQuad(sink,e,0,e.len,floor+pitch.eave-.05,floor+q.y,code,colour,seed,{floor});
  } else if (pitch.solids.partial || pitch.partial) cap(sink.buf('bldgRoof'),p.reg.ring,p.b.holes ?? [],floor+pitch.eave-.04,[.4,.39,.37],[ROOF.membrane*256+seed],true,p.reg.frame);
  emitRoof(sink,{place,solids:pitch.solids,style,seed,fascia:.22});
  emitDeck(sink,p,floor,pitch.solids);
  for (const face of wallFaces(pitch.solids)) {
    const F=place.face(face.line);
    for (const q of face.spans) {
      const b0=q.ground?pitch.eave-.03:Math.max(q.b0-.05,pitch.eave-.03),b1=q.ground?pitch.eave-.03:Math.max(q.b1-.05,pitch.eave-.03);
      let pts=[[q.s0,b0],[q.s1,b1],[q.s1,q.t1-.015],[q.s0,q.t0-.015]];
      pts=clip(pts,0,1,-(pitch.eave-.03));
      if (pts.length>2) wallPolygon(sink,F,pts,t=>q.t0+(q.t1-q.t0)*(t-q.s0)/Math.max(1e-6,q.s1-q.s0),[{code,colour}],seed,0);
    }
  }
}

/** Decks measured above the main one. o: {y0 (world roof height), on (r) -> whether it stands on this roof, ground, code, colour, roof:{code,colour}, facade|null, home: a storey of a house, which has windows when it is one high} */
export function raisedDecks(sink,p,o) {
  const levels=roofLevels(p),avoid=[];
  if (!levels) return avoid;
  const f=p.reg.frame;
  for (const r of levels.raised) {
    const top=p.obs.ground+r.y+.45;
    if (top<o.y0+1.4 || o.on && !o.on(r)) continue;
    const ring=[[r.u-r.w/2,r.v-r.d/2],[r.u+r.w/2,r.v-r.d/2],[r.u+r.w/2,r.v+r.d/2],[r.u-r.w/2,r.v+r.d/2]].map(q=>f.world(...q));
    flatRoof(sink,{ring,y:top-.45,parapet:.45,thick:.2,code:o.roof.code,colour:o.roof.colour,coping:scale(o.colour,.6),seed:p.seed,frame:f,inner:scale(o.colour,.8)});
    const windows=o.facade && top-o.y0>(o.home?2.4:5) && r.w*r.d>(o.home?40:110),levelsUp=windows?Math.max(1,Math.round((top-.8-o.y0)/o.facade.floorH)):0;
    for (const e of ringEdges(ring)) {
      if (windows) {
        facadeQuad(sink,e,0,e.len,o.y0,top-.8,{floorH:(top-.8-o.y0)/levelsUp,bay:o.facade.bay,style:o.facade.style,colour:o.colour,seed:p.seed});
        wallQuad(sink,e,0,e.len,top-.8,top,o.code,o.colour,p.seed,{top,floor:o.y0});
      } else wallQuad(sink,e,0,e.len,o.y0,top,o.code,o.colour,p.seed,{top,floor:o.y0-1});
      copingEdge(sink,e,top,scale(o.colour,.6));
    }
    sink.colliders.push({type:'prism',ring,y0:o.y0,y1:top,kind:'building'});
    avoid.push([r.u,r.v,Math.hypot(r.w,r.d)/2+1]);
  }
  return avoid;
}
