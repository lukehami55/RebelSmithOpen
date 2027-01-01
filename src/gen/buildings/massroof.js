// Roof pieces for buildings other than houses, from measured planes where there are any.
import {decompose} from './wings.js';
import {decomposeSkew} from './skew.js';
import {solid,ridgeOf,mappedForm,mappedProfile,heightAt,within} from './roof.js';
import {roofSamples} from './read.js';
import {fitRoofs} from './rooffit.js';
import {closeEnds} from './roofends.js';
import {rng} from '../../core/rng.js';
import {inside,area,clip} from './poly.js';
import {wallFaces} from './faces.js';
import {polygon} from './mesh.js';
import {emitRoof,placement,wallPolygon} from './shell.js';
import {ringEdges,wallQuad,facadeQuad,flatRoof,copingEdge,cap} from './flat.js';
import {scale,ROOF} from './style.js';
import {fits,overlapsRect} from '../rooftop/geometry.js';
import {FREE} from './campus-kit.js';

// The wings of an outline are asked for when a hall is planned and again when it is drawn: found once. Nobody writes to them.
const wings=new WeakMap();
const wingsOf=(ring,o,find)=>{
  const key=o.maxWings+'/'+(o.cell ?? ''),had=wings.get(ring) ?? new Map();
  if (!had.has(key)) {had.set(key,find(ring,o));wings.set(ring,had);}
  return had.get(key);
};
/**
 * Pitched solids over a rectilinear plan, floor-relative, or null.
 * o: {eave, slope, hip, over, maxWings, maxSpan, cover}
 */
export function pitchedSolids(p,{eave,slope,hip=false,over=.45,maxWings=10,cover=.97,maxRise=4.2}) {
  const {reg,obs}=p;
  if (!reg.orthogonal) return turnedSolids(p,{eave,slope,hip,over,maxRise});
  const dec=wingsOf(reg.local,{maxWings},decompose);
  if (!dec || dec.coverage<cover) return null;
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
/** Roof of a garage or shed: floor-relative solids, or null where the outline gives no wings. */
export const outbuildingSolids=p=>once(p,shedRoof);
function shedRoof(p) {
  const {reg,kind,obs}=p,dec=reg.orthogonal?decompose(reg.local):null;
  if (!dec) return null;
  const shed=kind==='shed',h=shed?(p.f.area<14?1.95:2.25):2.6,least=shed?1.95:2.4,r=dec.wings[0].rect,W=r[2]-r[0],D=r[3]-r[1],long=W>=D?'u':'v',o=shed?.15:.3;
  const axis=kind!=='strip-garage' && rng((p.f.seed^0x6a7a)>>>0)()<.75?(p.front%2===1?'v':'u'):long,finish=s=>solid({...s,over:[0,1,2,3].map(k=>k===s.buried?0:o)});
  const solids=dec.wings.map((w,i)=>finish({rect:w.rect.slice(),eave:i?h-.2:h,slope:Math.min(shed?.5:p.district.pitch,2.4/(Math.min(W,D)/2)),axis,type:p.district.hip>.6?'hip':'gable',storeys:1}));
  return asSeen(p,solids,finish,least,o,6);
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
export function pitchRefused({b,f,reg,obs,kind}) {
  if (!obs?.good) {const form=mappedForm(b);return !form || form==='flat' || b.holes?.length>0 || !!f?.courts || !reg.orthogonal;}
  if (obs.flat || obs.pitch<9) return true;
  // Planes the returns call a roof, under an eave far below what the map says of the building, are not its roof (a sloped deck, a
  // setback, equipment): a five-storey block is not one storey under a gable. Spires make church heights say nothing.
  // But a map's height goes to the ridge: slopes that cover most of the roof and come up to half of it and more are the roof, however low their eave.
  return kind!=='church' && lowEave(b,f,obs) && slopesTop(obs)<=saidHeight(b,f)*.5;
}
const saidHeight=(b,f)=>b?.height>0?b.height:f?.levels>0?f.levels*3.4:0;
/** Whether the map makes a building so tall that its surveyed eave is hardly half way up. */
export const lowEave=(b,f,obs)=>saidHeight(b,f)>8 && obs.eave<saidHeight(b,f)*.55;
/** How high the slopes go that most of a roof lies under, or 0. */
export function slopesTop({planes}) {
  let up=0,all=0,top=0;
  for (const p of planes) {all+=p.area;if (p.pitch>=9) {up+=p.area;if (p.area>4) for (const [u,v] of p.poly) top=Math.max(top,p.a*u+p.b*v+p.c);}}
  return up>all*.5?top:0;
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
  const solids=pitchedSolids({...p,lift:floor-obs.ground},{eave:Math.max(least,obs.ground+obs.eave-floor+.2),slope:Math.tan(Math.min(50,obs.pitch)*Math.PI/180),over,cover:.94,maxRise:14});
  if (!solids) return null;
  // A tower is no part of the slopes under it.
  const limit=obs.ground+(p.campus?.tower && slopesTop(obs) || obs.ridge)-floor+1.3,tall=solids.map(s=>belowRidge(s.eave<least?solid({...s,eave:least}):s,limit,obs));
  return {solids:tall,partial:solids.partial,eave:Math.min(...tall.map(s=>s.eave))};
}
/**
 * The sloped roof of an office, inn or block of flats of about six storeys or fewer, where the survey shows one: {solids, eave} relative
 * to the floor, or null. Flat is what most of these are, and a parapet, a plant room or a sloping deck can look like a pitch: the
 * pitched roof is only believed when it explains the returns clearly better than one flat deck does.
 */
const BLOCK_STOREYS=6;
export function blockPitch(p,floor) {
  const {obs}=p;
  if (!obs?.good || obs.flat || p.b.part || p.parts || p.b.minHeight>=1.5 || p.b.holes?.length || (p.massing.storeys ?? 0)>BLOCK_STOREYS || p.finish?.form==='mansard') return null;
  const found=measuredPitch(p,floor,{over:.4,least:2.9});
  if (!found) return null;
  // The windowed walls end at one height all round. A wing far above it would stand up as a blank wall, so every eave keeps within a
  // storey of the one most of the roof has; whether that is still this building is asked of the returns below.
  const sizes=found.solids.map(s=>[s.eave,(s.rect[2]-s.rect[0])*(s.rect[3]-s.rect[1])]).sort((a,b)=>a[0]-b[0]);
  let half=sizes.reduce((s,q)=>s+q[1],0)/2;
  const main=sizes.find(q=>(half-=q[1])<=0)[0];
  const solids=found.solids.map(s=>Math.abs(s.eave-main)>1.5?solid({...s,eave:Math.max(main-1.5,Math.min(main+1.5,s.eave))}):s);
  const eave=Math.min(...solids.map(s=>s.eave));
  // A low wing cannot be shown under walls of one height, flat roof or not: it says nothing for or against the slopes of the rest.
  const low=found.solids.filter(s=>s.eave<main-2.5),lift=floor-obs.ground,ring=p.reg.local;
  const samples=roofSamples(obs,(u,v)=>inside(u,v,ring) && !low.some(s=>within(s,u,v,-.3)));
  if (samples.length<14) return null;
  const heights=samples.map(q=>q[2]).sort((a,b)=>a-b),deck=heights[heights.length>>1];
  const missOf=list=>missUnder(samples,list,lift,found.partial);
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
  return sloped<Math.max(1,.15*(obs.ridge-obs.eave)) && sloped<missed(samples,()=>deck)*.62?{solids:best,partial:found.partial,eave:Math.min(...best.map(s=>s.eave))}:null;
}
/** Mean distance, m, of a roof from what the survey saw. level(u, v): its height there. */
function missed(samples,level) {
  let sum=0,n=0;
  for (const [u,v,y,w] of samples) {sum+=w*Math.min(6,Math.abs(level(u,v)-y));n+=w;}
  return sum/n;
}
function missUnder(samples,list,lift,partial) {
  const low=Math.min(...list.map(s=>s.eave));
  return missed(samples,(u,v)=>{
    let h=partial?low:-Infinity;
    for (const s of list) if (s.walls && within(s,u,v,.02)) h=Math.max(h,heightAt(s,u,v));
    return h===-Infinity?-Infinity:h+lift;
  });
}
/**
 * The roof of a hall, each mass of it cut level where the survey saw a wide deck on top of its slopes, or flat where it saw no slope at all,
 * if the whole is nearer to what it saw by .15 m or more. No wall gets lower by more than a fifth.
 */
export function withDeck(p,floor,pitch) {
  const {obs}=p,ring=p.reg.local,lift=floor-(obs?.ground ?? 0);
  if (!pitch || !obs?.good) return pitch;
  const samples=roofSamples(obs,(u,v)=>inside(u,v,ring));
  if (samples.length<14) return pitch;
  const missOf=list=>missUnder(samples,list,lift,pitch.partial),first=missOf(pitch.solids),flats=obs.planes.filter(q=>Math.hypot(q.a,q.b)<.21);
  let best=pitch.solids,cost=first;
  if (first<.2 || !flats.length) return pitch;
  for (const [i,s] of pitch.solids.entries()) {
    if (!s.walls || s.type==='flat') continue;
    const mine=samples.filter(([u,v])=>within(s,u,v)),own=mine.map(q=>q[2]-lift).sort((a,b)=>a-b);
    const even=mine.filter(([u,v,y])=>flats.some(q=>inside(u,v,q.poly) && Math.abs(q.a*u+q.b*v+q.c-y)<.4)).map(q=>q[2]-lift);
    if (own.length<10) continue;
    const others=best.filter((o,k)=>k!==i),walled=others.filter(o=>o.walls),low=Math.min(...others.map(o=>o.eave)),here=samples.map(([u,v])=>within(s,u,v,.02));
    const rest=samples.map(([u,v])=>{let h=-Infinity;for (const o of walled) if (within(o,u,v,.02)) h=Math.max(h,heightAt(o,u,v));return h;});
    const from=best,put=(t,drop)=>{
      const base=pitch.partial?Math.min(low,t.eave):-Infinity;let k=0;
      const m=missed(samples,(u,v)=>{const h=Math.max(base,rest[k],here[k]?heightAt(t,u,v):-Infinity);k++;return h+lift;})+.05*drop;
      if (m<cost-.02) {best=from.map((o,j)=>j===i?t:o);cost=m;}
    };
    for (const part of [.3,.5,.7,.85]) {
      const level=own[Math.floor(part*own.length)];
      // A deck holds a quarter of the returns, and the survey met them as an even piece of under 12 degrees: a cut slope alone can fit by chance.
      if (even.filter(y=>Math.abs(y-level)<.4).length<.25*own.length) continue;
      if (level>=.8*s.eave && level<s.eave+.8) put(solid({...s,type:'flat',hip:[false,false],hipped:false,slope:0,eave:level}),0);
      for (const hip of [false,true]) for (const drop of [0,1,2,3]) for (const k of [1,1.5,2.2,3.2]) {
        const eave=s.eave-drop;
        if (eave<Math.max(2.9,.8*s.eave) || level<eave+.8) continue;
        const t=solid({...s,eave,slope:s.slope*k,over:s.over.map(o=>o/k),...(hip?{hip:[true,true],hipped:true}:{})});
        t.planes.push([0,0,level]);put(t,drop);
      }
    }
  }
  const least=missOf(best);
  return least<first-.15?{...pitch,solids:best,eave:Math.min(...best.map(s=>s.eave)),deck:true,slope:pitch.solids[0].slope}:pitch;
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
  if (A<500 || A>14000 || !(p.finish.painted || obs?.good && !obs.flat)) return null;
  const dec=wingsOf(reg.local,{cell:Math.max(.6,Math.sqrt(A)/70),maxWings:8},decomposeSkew),gaps=(p.b.holes ?? []).map(h=>h.map(q=>reg.frame.local(...q)));
  if (!dec || dec.coverage<.88) return null;
  const solids=[];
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
  return solids.length===dec.wings.length?Object.assign(solids,{partial:true}):null;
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
  if (pitch.solids.partial || pitch.partial) cap(sink.buf('bldgRoof'),p.reg.ring,p.b.holes ?? [],floor+pitch.eave-.04,[.4,.39,.37],[ROOF.membrane*256+seed],true,p.reg.frame);
  emitRoof(sink,{place,solids:pitch.solids,style,seed,fascia:.22,flush:true});
  gableWalls(sink,place,pitch,{code,colour,seed,roof:style});
}
const STEP=.9;
/**
 * The walls above `eave` under a set of roof solids. wanted(solid, u, v): whether that of a solid is, by a spot just outside its middle.
 * roof: what the roofs are laid with; a step between two of them too low for a wall is shut with the same, as roofers do: seen from above a strip
 * of brick along a ridge looks like an open joint.
 * dress(solid, line, s0, s1, lo, hi) -> whether it has drawn the stretch between the highest of the roofs below and the solid's own eave.
 */
export function gableWalls(sink,place,pitch,{code,colour,seed,roof=null},wanted=null,dress=null) {
  for (const face of wallFaces(pitch.solids)) {
    // A gable that stands out over the wall ends on top of it, however low another roof of the building begins.
    const F=place.face(face.line),foot=pitch.solids[face.solid].foot ?? pitch.eave;
    const spans=wanted?face.spans.filter(q=>{const {line:l}=face,s=(q.s0+q.s1)/2;return wanted(face.solid,l.u+l.ru*s+l.nu*.2,l.v+l.rv*s+l.nv*.2);}):face.spans,own=pitch.solids[face.solid].eave,free=new Map();
    if (dress) {
      const runs=[];
      for (const q of spans) {
        const lo=Math.max(q.b0,q.b1,foot),last=runs[runs.length-1],on=last && Math.abs(last.s1-q.s0)<.05;
        if (q.ground || Math.min(q.t0,q.t1)<own-.06 || own-lo<FREE) continue;
        if (on) {last.s1=q.s1;last.lo=Math.max(last.lo,lo);last.of.push(q);} else runs.push({s0:q.s0,s1:q.s1,lo,of:[q]});
      }
      for (const r of runs) if (dress(face.solid,face.line,r.s0,r.s1,r.lo,own)) for (const q of r.of) free.set(q,r.lo);
    }
    for (const q of spans) {
      const b0=q.ground?foot-.03:Math.max(q.b0-.05,foot-.03),b1=q.ground?foot-.03:Math.max(q.b1-.05,foot-.03);
      let pts=[[q.s0,b0],[q.s1,b1],[q.s1,q.t1-.015],[q.s0,q.t0-.015]];
      pts=clip(pts,0,1,-(foot-.03));
      if (roof && !q.ground && Math.max(q.t0-q.b0,q.t1-q.b1)<STEP) {
        if (pts.length>2) polygon(sink.buf('bldgRoof'),pts.map(([s,y])=>F(s,y)),roof.roof,(_,i)=>pts[i],[roof.roofCode*256+seed]);
        continue;
      }
      const lo=free.get(q),top=t=>q.t0+(q.t1-q.t0)*(t-q.s0)/Math.max(1e-6,q.s1-q.s0);
      for (const part of lo==null?[pts]:[clip(pts,0,-1,lo),clip(pts,0,1,-own)]) if (part.length>2) wallPolygon(sink,F,part,top,[{code,colour}],seed,0);
    }
  }
}

/** Decks measured above the main one. o: {y0 (world roof height), on (r) -> whether it stands on this roof, ground, code, colour, roof:{code,colour}, facade|null} */
export function raisedDecks(sink,p,o) {
  const levels=roofLevels(p),avoid=[];
  if (!levels) return avoid;
  const f=p.reg.frame;
  for (const r of levels.raised) {
    const top=p.obs.ground+r.y+.45;
    if (top<o.y0+1.4 || o.on && !o.on(r)) continue;
    const ring=[[r.u-r.w/2,r.v-r.d/2],[r.u+r.w/2,r.v-r.d/2],[r.u+r.w/2,r.v+r.d/2],[r.u-r.w/2,r.v+r.d/2]].map(q=>f.world(...q));
    flatRoof(sink,{ring,y:top-.45,parapet:.45,thick:.2,code:o.roof.code,colour:o.roof.colour,coping:scale(o.colour,.6),seed:p.seed,frame:f,inner:scale(o.colour,.8)});
    const windows=o.facade && top-o.y0>5 && r.w*r.d>110,levelsUp=windows?Math.max(1,Math.round((top-.8-o.y0)/o.facade.floorH)):0;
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
