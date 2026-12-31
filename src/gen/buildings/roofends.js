// The grammar of a roof: every slope ends at an eave, a ridge, a hip, a valley or a full gable. A slope that still climbs where it stops
// leaves half a gable standing in the air; one that falls against a taller wall drains into the house. The survey shows either now and
// then, where a tree, a gap in the returns or an outline drawn too tight hides the other half. No builder makes them, so the kit has no
// such piece: whatever was fitted is completed here to the piece of the catalogue that explains the returns best.
import {solid,within,heightAt,planeAt,sideNormal,ridgeOf} from './roof.js';

const STEP=.3,LEAST=.9,DROP=.5,CLIMB=.12,CAP=1.3;
const slopeAt=(s,u,v)=>{let h=Infinity,g=s.planes[0];for (const p of s.planes) {const y=planeAt(p,u,v);if (y<h) {h=y;g=p;}}return g;};

/** Ends that break the rule: [{what:'sheer'|'trap', solid (whose slope), side (of it, or of the wall `wall` it falls against), from, to, drop}]. */
export function openEnds(solids) {
  const W=[],out=[];
  solids.forEach((s,i)=>{if (s.walls && !s.dormer) W.push(i);});
  let by=-1;
  const top=(u,v,skip)=>{let h=-Infinity;by=-1;for (const i of W) if (i!==skip && within(solids[i],u,v,.001)) {const y=heightAt(solids[i],u,v);if (y>h) {h=y;by=i;}}return h;};
  for (const i of W) for (let side=0;side<4;side++) {
    const s=solids[i],k=side%2,far=side<2,[nu,nv]=sideNormal(s,side),from=s.rect[1-k],len=s.rect[3-k]-from,edge=s.rect[far?k+2:k];
    const at=(t,o)=>{const q=[0,0];q[k]=edge+(far?o:-o);q[1-k]=from+t;return s.rot?[q[0]*s.cos-q[1]*s.sin,q[0]*s.sin+q[1]*s.cos]:q;};
    const runs={sheer:null,trap:null},end=(what,t)=>{const r=runs[what];if (r && t-r.from>=LEAST) out.push({...r,to:t});runs[what]=null;};
    const note=(what,t,who,drop)=>{const r=runs[what];if (r && r.solid===who) r.drop=Math.max(r.drop,drop);else {end(what,t-STEP/2);runs[what]={what,solid:who,wall:what==='trap'?i:-1,side,from:t-STEP/2,drop};}};
    let t=STEP/2;
    for (;t<len;t+=STEP) {
      const [u,v]=at(t,-.05),h=heightAt(s,u,v);
      if (top(u,v,i)>h-.02) {end('sheer',t-STEP/2);end('trap',t-STEP/2);continue;}
      const g=slopeAt(s,u,v),next=top(...at(t,.06),i),who=by;
      const drop=g[0]*nu+g[1]*nv>CLIMB?Math.min(h-s.eave,h-Math.max(next,top(...at(t,.45),i))):0;
      if (drop>DROP) note('sheer',t,i,drop);else end('sheer',t-STEP/2);
      let falls=false;
      if (who>=0 && h-next>.4) {const q=slopeAt(solids[who],...at(t,.06));falls=q[0]*nu+q[1]*nv>CLIMB && top(...at(t,1.2),i)>next+.1;}
      if (falls) note('trap',t,who,h-next);else end('trap',t-STEP/2);
    }
    end('sheer',t-STEP/2);end('trap',t-STEP/2);
  }
  return out;
}

/**
 * A gable set across a slope runs back until its ridge dies into the roof: over a hip that is farther than the middle of the house. Where
 * no roof behind it is as high it is pitched lower, for its back would stand open. -> the gable, or null where nothing is left of it.
 */
export function runBack(solids,g) {
  const k=g.side%2,back=g.side<2?-1:1,edge=k+(back>0?2:0),mid=(g.rect[1-k]+g.rect[3-k])/2,half=(g.rect[3-k]-g.rect[1-k])/2,ridge=g.eave+g.slope*half;
  const roof=d=>{const q=[0,0];q[k]=g.rect[edge]+back*d;q[1-k]=mid;let h=-Infinity;for (const s of solids) if (s!==g && s.walls && within(s,...q,.02)) h=Math.max(h,heightAt(s,...q));return h;};
  if (g.rot || roof(-.05)>ridge-.05) return g;
  let top=-Infinity,at=0;
  for (let d=0;d<5 && top<ridge-.03;d+=.2) {const h=roof(d);if (h===-Infinity) break;if (h>top+.005) {top=h;at=d;}}
  const slope=Math.min(g.slope,(top-g.eave)/half),rect=g.rect.slice();
  if (!(slope>g.slope*.6)) return null;
  rect[edge]+=back*(at+.02);
  return solid({...g,rect,slope});
}

/**
 * The wing whose gable end stands as a wall in the slope of the roof it meets, run back into that roof with its eave at `eave`: two valleys
 * instead. null: it cannot, as its ridge is higher than what stands behind it.
 */
function runIn(solids,w,side,eave) {
  const end=side<2?1:0,hip=[0,1].map(i=>i!==end && Boolean(w.hip?.[i])),open=solid({...w,eave,hip,side:(side+2)%4}),t=runBack(solids.filter(s=>s!==w),open);
  return t && t!==open && t.slope===w.slope?solid({...t,side:w.side,joins:[...new Set([...w.joins ?? [],side])]}):null;
}

/**
 * A slope closed against a wall must not stand up over the survey, say as the gable of a whole long side: a piece that rose so stays as it was, one that was
 * as high before comes down to it. limit: how high.
 */
export const keepUnder=(was,now,limit)=>now.map((s,i)=>{
  const top=ridgeOf(s);
  if (s===was[i] || !(top>limit)) return s;
  return top>ridgeOf(was[i])+.6?was[i]:s.eave<limit-.3?solid({...s,slope:s.slope*(limit-s.eave)/(top-s.eave)}):s;
});

/** A gable over a long side: the ridge runs the short way of a long piece. Nobody builds it; the returns of one slope alone can look like it. */
const broad=t=>{const w=t.rect[2]-t.rect[0],d=t.rect[3]-t.rect[1],long=Math.max(w,d);return t.type==='gable' && long>14 && long>Math.min(w,d)*1.6 && (t.axis==='u')!==(w>d);};

const PLAIN={hip:[false,false],rise:null,buried:null,joins:[],lift:null};
/**
 * How well one piece of a roof explains the returns within `box`, the others staying: {miss(piece), eaves(piece) (the heights its eave could have)}.
 */
function judge(solids,i,box,dots) {
  const s=solids[i],Q=dots.filter(([u,v])=>u>box[0]-1 && u<box[2]+1 && v>box[1]-1 && v<box[3]+1);
  const rest=Q.map(([u,v])=>{let h=-Infinity;solids.forEach((t,j)=>{if (j!==i && t.walls && within(t,u,v,.02)) h=Math.max(h,heightAt(t,u,v));});return h;});
  const mine=Q.filter(([u,v],j)=>within(s,u,v,-.05) && heightAt(s,u,v)>rest[j]-.02);
  return {mine,miss(t) {
    let e=0,n=0;
    Q.forEach(([u,v,y,w=1],j)=>{const h=within(t,u,v,.02)?Math.max(rest[j],heightAt(t,u,v)):rest[j];e+=w*(h===-Infinity?CAP*.6:Math.min(CAP,Math.abs(y-h)));n+=w;});
    return n?e/n:0;
  },eaves(t) {
    const flat=solid({...t,eave:0}),lies=mine.map(([u,v,y])=>y-heightAt(flat,u,v)).sort((a,b)=>a-b);
    return lies.length>4?[...new Set([lies[lies.length>>1],lies[lies.length>>2]])]:[s.eave];
  }};
}
/** The best of some pieces in place of solids[i] that leaves fewer ends to mend; `most`: what it may miss the returns by. */
function put(solids,i,tries,was,most=Infinity) {
  for (const {t,e} of tries.sort((a,b)=>a.e-b.e)) {
    if (e>most) return null;
    const next=solids.slice();next[i]=t;
    const left=openEnds(next);
    if (left.length<was && !left.some(q=>q.solid===i && q.what==='sheer')) return next;
  }
  return null;
}

/**
 * solids as fitted (overhangs not yet set); dots: [[u,v,height(,weight)]...] of the survey; ground: solids that give the outline; slopes: pitches
 * seen; next(u,v): does another building stand there. -> solids whose slopes all end as slopes do.
 */
export function closeEnds(solids,dots,ground,slopes,next=()=>false) {
  let now=solids;
  const kept=new Set(),over=ground.filter(s=>s.walls && !s.decor),stands=(u,v)=>over.some(s=>within(s,u,v,.05)) || now.some(s=>s.walls && within(s,u,v,.05));
  for (let turn=0;turn<9;turn++) {
    const all=openEnds(now),ends=all.filter(e=>e.what==='sheer' && now[e.solid].type==='shed' && !now[e.solid].decor && !kept.has(e.solid));
    if (!ends.length) break;
    const i=ends.reduce((a,e)=>e.drop*(e.to-e.from)>a.drop*(a.to-a.from)?e:a).solid,s=now[i],k=s.rise%2,up=s.rise<2,deep=s.rect[k+2]-s.rect[k],wide=s.rect[3-k]-s.rect[1-k],hi=up?k+2:k,across=k?'u':'v';
    const reach=(d,o)=>{const q=[0,0];q[k]=s.rect[hi]+(up?d:-d);q[1-k]=s.rect[1-k]+o*wide;return q;},box=s.rect.slice();
    box[hi]+=up?deep:-deep;
    const {mine,miss,eaves}=judge(now,i,box,dots),tries=[],add=(fee,o)=>{const t=solid({...s,...PLAIN,...o});tries.push({t,e:miss(t)+fee});},lifted=l=>l>.05?(up?[0,l]:[l,0]):null;
    // The other half of the pair, over what stands beyond the ridge, as far as the outline goes: a gable, or a saltbox where there is less room.
    let room=0;
    while (room<deep-.01 && [.03,.2,.4,.6,.8,.97].filter(o=>stands(...reach(room+.15,o))).length>4) room=Math.min(deep,room+.3);
    // A true single slope stays: low as such roofs are, or half of a pair whose other half is the house next door, and the returns lie on it.
    const high=mine.filter(([u,v])=>heightAt(s,u,v)>s.eave+s.slope*deep*.5),lies=high.length>11 && high.filter(([u,v,y])=>Math.abs(y-heightAt(s,u,v))<.3).length>high.length*.7;
    if (room<.6 && lies && (s.slope<.36 || [.2,.5,.8].filter(o=>next(...reach(.7,o))).length>1)) {kept.add(i);continue;}
    for (const d of new Set([room,room*.5])) if (d>.55) {const rect=s.rect.slice();rect[hi]+=up?d:-d;add(0,{type:'gable',axis:across,rect,lift:lifted(s.slope*(deep-d))});}
    // Or the ridge drawn in from an outer wall: the short side of a saltbox.
    for (const c of [.2,.33]) if (deep*c>.55) add(.006,{type:'gable',axis:across,lift:lifted(s.slope*deep*(1-2*c))});
    const free=o=>{for (const y of eaves(solid({...s,...PLAIN,...o}))) add(.012,{...o,eave:Math.max(1.9,Math.min(s.eave+s.slope*deep,y))});};
    for (const slope of [...new Set([s.slope,...slopes])].slice(0,4)) for (const axis of ['u','v']) free({type:'gable',axis,slope});
    // A lean-to climbs no higher than what it leans on.
    for (const slope of [.35,.25,.17,.1,.04]) if (slope<s.slope) free({type:'shed',rise:s.rise,slope,buried:s.buried});
    let to=put(now,i,tries,all.length);
    // Not a gable over the long side: another piece, and where the returns lie on the slope itself it must do as well by them, else the slope stays.
    if (to && broad(to[i])) {to=put(now,i,tries.filter(q=>!broad(q.t)),all.length,lies?miss(s)+.03:Infinity);if (!to && lies) {kept.add(i);continue;}}
    if (to) now=to;else {now=now.slice();now[i]=solid({...s,slope:Math.min(s.slope,.45/deep)});kept.add(i);}
  }
  // A slope that falls against the gable end of a wing: the wing runs on until its ridge dies into that slope. Its eave may move to where
  // the returns have it, or by half a metre at most to where the ridge meets the other; all of it only if the returns do not object.
  const tried=new Set();
  for (let turn=0;turn<8;turn++) {
    const all=openEnds(now),e=all.find(e=>e.what==='trap' && !tried.has(now[e.wall]));
    if (!e) break;
    const i=e.wall,w=now[i];
    tried.add(w);
    if (w.type!=='gable' || w.decor || w.rot || (w.axis==='u')!==(e.side%2===0)) continue;
    const {mine,eaves}=judge(now,i,w.rect,dots),seat=eaves(w),runs=[0,.15,.3,.45].flatMap(d=>[w.eave,...mine.length>4?seat:[]].map(y=>runIn(now,w,e.side,Math.max(1.9,y-d)))).filter(t=>t && Math.abs(t.eave-w.eave)<.6);
    if (!runs.length) continue;
    const far=runs.reduce((b,t)=>b.map((v,k)=>k<2?Math.min(v,t.rect[k]):Math.max(v,t.rect[k])),w.rect),{miss}=judge(now,i,far,dots);
    now=put(now,i,runs.map((t,k)=>({t,e:miss(t)+k*1e-4})),all.length,miss(w)+.01) ?? now;
  }
  // A slope that falls against a taller wall: a lean-to or a gable end there, where the returns are no farther from it. Where they do show
  // two gables side by side of unequal height, those were built.
  const seen=new Set();
  for (let turn=0;turn<8;turn++) {
    const all=openEnds(now),e=all.find(e=>e.what==='trap' && now[e.solid].type==='gable' && !now[e.solid].decor && !now[e.solid].rot && !seen.has(e.solid));
    if (!e) break;
    const i=e.solid,s=now[i],{miss,eaves}=judge(now,i,s.rect,dots),tries=[],k=e.side%2;
    seen.add(i);
    for (const o of [{type:'shed',rise:(e.side+2)%4,buried:(e.side+2)%4},{type:'gable',axis:k?'v':'u',buried:(e.side+2)%4}]) for (const slope of new Set([s.slope,s.slope/2,.33,.17])) for (const y of eaves(solid({...s,...PLAIN,...o,slope}))) {
      const t=solid({...s,...PLAIN,...o,slope,eave:Math.max(1.9,y)});if (!broad(t) || broad(s)) tries.push({t,e:miss(t)});
    }
    now=put(now,i,tries,all.length,miss(s)+.03) ?? now;
  }
  // Two single slopes back to back share one ridge, and a lean-to ends at its wall: no eave hangs out over either.
  return now.map((t,i)=>{
    if (t.type!=='shed' || !t.walls || t.decor || t.rot || t.buried===t.rise) return t;
    const k=t.rise%2,up=t.rise<2,met=[.1,.3,.5,.7,.9].filter(o=>{
      const q=[0,0];q[k]=t.rect[up?k+2:k]+(up?.15:-.15);q[1-k]=t.rect[1-k]+o*(t.rect[3-k]-t.rect[1-k]);
      return now.some((r,j)=>j!==i && r.walls && within(r,...q,.001) && heightAt(r,...q)>t.eave+t.slope*(t.rect[k+2]-t.rect[k])-DROP);
    });
    return met.length>2?solid({...t,buried:t.rise}):t;
  });
}
