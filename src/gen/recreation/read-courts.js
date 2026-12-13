// Read: mapped pitches to court pads. How many courts, which way they run, how far the
// painted pad reaches, and the colour classes on it.
import {overlaps} from '../../data/geography.js';
import {hashString} from '../../core/rng.js';
import {decide} from '../../world/feature-evidence.js';
import {shareEdges} from './court-edges.js';
import {areaOf,boxCorners,boxesOverlap,depthInside,grow,lineDistance,rectFrame} from './geometry.js';
import {contrast,patch,ridge} from './evidence.js';
import {COURTS,PAINTERS,courtFrames,courtLayouts} from './plan-court.js';

const ALIAS={'beach_volleyball':'beachvolleyball',volley:'volleyball',streetball:'basketball',netball:'basketball',padel:'tennis',paddle_tennis:'pickleball'};
export function sportsOf(text) {
  return String(text ?? '').toLowerCase().split(/[;,/ ]+/).filter(Boolean).map(s=>ALIAS[s] ?? s);
}

/** Straightened 0..90 degree difference between two axes. */
const turnBetween=(a,b)=>{
  const c=Math.abs(a.ux*b.ux+a.uz*b.uz),d=Math.acos(Math.min(1,c));
  return Math.min(d,Math.PI/2-d);
};

/** Is this polygon about the size of the painted lines alone? */
function isBare(sport,f) {
  const c=COURTS[sport],L=f.hu*2,W=f.hv*2;
  if (sport==='basketball') return L<31;
  if (sport==='futsal') return L<=43 && W<=25;
  return L<c.long*1.16 && W<c.wide*1.42;
}

/** How far the court's own surface carries on past each side of a box: [u-,u+,v-,v+]. */
export function growSides(tile,f,{ends,sides}) {
  if (!tile.imagery) return [ends*.8,ends*.8,sides*.8,sides*.8];
  const c=[0,0,0],out=[];
  for (const [axis,sign] of [['u',-1],['u',1],['v',-1],['v',1]]) {
    const limit=axis==='u'?ends:sides,half=axis==='u'?f.hv:f.hu,edge=axis==='u'?f.hu:f.hv,n=Math.max(6,Math.round(half*2/1.5));
    const row=d=>{
      const list=[];
      for (let k=0;k<n;k++) {
        const t=-half+.8+(half*2-1.6)*(k+.5)/n,[x,z]=axis==='u'?f.at(sign*(edge+d),t):f.at(t,sign*(edge+d));
        if (tile.imagery.color(x,z,c)) list.push([c[0],c[1],c[2],tile.imagery.ndvi(x,z) ?? 0]);
      }
      return list;
    };
    const near=row(.9),mid=k=>near.map(p=>p[k]).sort((a,b)=>a-b)[near.length>>1] ?? 0,base=[mid(0),mid(1),mid(2)];
    let reach=.6;
    if (near.length && mid(3)<.2) for (let d=1.2;d<=limit+.01;d+=.5) {
      const list=row(d),same=list.filter(p=>Math.hypot(p[0]-base[0],p[1]-base[1],p[2]-base[2])<30 && p[3]<.2).length;
      if (same<list.length*.58) break;
      reach=d;
    }
    out.push(reach);
  }
  return out;
}

/** Guess what an unlabelled small paved pitch is. */
function guessSport(tile,p,f) {
  const long=f.hu*2,wide=f.hv*2;
  // Painted lines traced alone give their game away by size.
  if (Math.abs(long-13.41)<1.1 && Math.abs(wide-6.1)<.8) return 'pickleball';
  if (Math.abs(long-23.77)<1.6 && Math.abs(wide-10.97)<1.5) return 'tennis';
  if (!tile.imagery) return null;
  const look=patch(tile,f,f.hu*.8,f.hv*.8,1)?.tone(()=>true),L=f.hu*2,W=f.hv*2;
  if (!look || look.ndvi>.12) return null;
  if (L>22 && L<45 && W>14 && W<40) return look.cls==='green' || look.cls==='blue'?'tennis':'basketball';
  return L>11 && L<32 && W>8 && W<20?'basketball':null;
}

function readPad(tile,p) {
  const f=rectFrame(p.outer),tags=sportsOf(p.sport);
  let sport=tags.find(s=>COURTS[s]);
  if (!sport && (!tags.length || tags.includes('multi') || tags.includes('team_sports')) && p.hoops>0 && f.hu<26) sport='basketball';
  if (!sport && (!tags.length || tags.includes('multi')) && f.hu<26 && !/grass/.test(p.surface)) sport=guessSport(tile,p,f);
  if (!sport || f.hu<3.2 || f.hv<2.2) return null;
  if (sport==='futsal' && (f.hu<8 || f.hv<4.5)) return null;
  if (f.hu*2>140) return null;
  // Labels are sometimes wrong about size: a "tennis court" 14 m long is a pickleball court.
  if (sport==='tennis' && f.hu*2<17) sport='pickleball';
  if (sport==='volleyball' && (/sand/.test(p.surface) || sandy(tile,f))) sport='beachvolleyball';
  const overlay=sport==='tennis' && tags.includes('pickleball')?'pickleball':null;
  const hoops=sport==='basketball' && Number.isInteger(p.hoops) && p.hoops>0 && p.hoops<=24?p.hoops:0;
  return {id:String(p.id),p,f,sport,overlay,hoops,lit:Boolean(p.lit),surface:/sand/.test(p.surface)?'sand':/clay/.test(p.surface)?'clay':/asphalt/.test(p.surface)?'asphalt':/concrete/.test(p.surface)?'concrete':'',bare:isBare(sport,f)};
}
function sandy(tile,f) {
  const t=tile.imagery && patch(tile,f,f.hu*.7,f.hv*.7,.8)?.tone(()=>true);
  return Boolean(t && t.ndvi<.12 && t.l>150 && (t.cls==='tan' || t.cls==='white' || t.cls==='brown'));
}

/** A single mapped court snapped to its true size. */
function snapCourt(item) {
  const {f,sport}=item,c=COURTS[sport];
  if (sport==='futsal') return {frame:f.shift(0,0,Math.min(20,f.hu-.2),Math.min(11,f.hv-.2)),sport};
  if (sport==='basketball') {
    const half=item.hoops===1 || !item.hoops && f.hu*2<16.5 && f.hv*2>8.5;
    return {frame:f.shift(0,0,Math.min(f.hu-.2,14.3),Math.min(f.hv-.2,c.wide/2)),sport,half};
  }
  return {frame:f.shift(0,0,c.long/2,c.wide/2),sport};
}

// The outline gives an axis, not which way a single hoop faces. Only
// reverse it if the two key sides and foul stripe favour the other end.
function hoopEnd(tile,f) {
  if (!tile.imagery || f.hu<4 || f.hv<3.5) return f;
  const k=Math.min(1,f.hv/7.62),key=1.83*k,u=f.hu-5.8*k;
  function score(s) {
    const a=f.at(s*u,-key),b=f.at(s*u,key);
    return ridge(tile,a,b)+ridge(tile,a,f.at(s*f.hu,-key))+ridge(tile,b,f.at(s*f.hu,key));
  }
  const reverse=score(-1);
  return reverse>8 && reverse>score(1)+6?f.turn(2):f;
}

function lineScore(tile,layout,frames) {
  let sum=0,n=0;
  for (const f of frames.slice(0,4)) for (const {points} of PAINTERS[layout.sport](f)) {
    if (points.length!==2 || Math.hypot(points[0][0]-points[1][0],points[0][1]-points[1][1])<4) continue;
    sum+=ridge(tile,points[0],points[1],{trim:.4});n++;
  }
  return n?sum/n:0;
}

/** -> [pad observation] for plan-court. Pads are ordered and clipped so none overlap. */
export function readCourts(tile,pitches) {
  const items=pitches.map(p=>readPad(tile,p)).filter(Boolean).sort((a,b)=>a.id<b.id?-1:1),pads=[];
  const bare=items.filter(i=>i.bare),used=new Set();
  for (const item of bare) {
    if (used.has(item)) continue;
    const group=[item];
    used.add(item);
    for (let k=0;k<group.length;k++) for (const other of bare) {
      if (used.has(other) || other.sport!==item.sport || turnBetween(group[k].f,other.f)>.1) continue;
      const [u,v]=group[k].f.local(other.f.x,other.f.z),c=COURTS[item.sport];
      const beside=Math.abs(u)<c.long*.3 && Math.abs(v)<c.wide+c.gap*2.2,behind=Math.abs(v)<c.wide*.35 && Math.abs(u)<c.long+5.5;
      if (item.sport!=='basketball' && (beside || behind)) {used.add(other);group.push(other);}
    }
    const courts=group.map(snapCourt);
    // Neighbours share one axis: the average of their own.
    const base=item.f,ring=courts.flatMap(c=>boxCorners(c.frame));
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
    for (const [x,z] of ring) {const [u,v]=base.local(x,z);u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
    const core=base.shift((u0+u1)/2,(v0+v1)/2,(u1-u0)/2,(v1-v0)/2),c=COURTS[item.sport];
    for (const k of courts) {const [u,v]=base.local(k.frame.x,k.frame.z),q=base.shift(u,v,k.frame.hu,k.frame.hv);k.frame=q;}
    const g=growSides(tile,core,{ends:c.end*1.25,sides:c.side*1.4});
    const min=item.sport==='basketball'?.9:c.side*.7,e=item.sport==='basketball'?[.9,3]:[c.end*.75,c.end*1.2],s=[min,Math.max(min,c.side*1.4)];
    const clamp=(x,[a,b])=>Math.max(a,Math.min(b,x)),side=[clamp(g[0],e),clamp(g[1],e),clamp(g[2],s),clamp(g[3],s)];
    const frame=core.shift((side[1]-side[0])/2,(side[3]-side[2])/2,core.hu+(side[0]+side[1])/2,core.hv+(side[2]+side[3])/2);
    pads.push({id:item.id,sport:item.sport,frame,courts,surface:item.surface,overlay:item.overlay,lit:group.some(g=>g.lit)});
  }
  for (const item of items) {
    if (item.bare) continue;
    const {f,sport}=item,layouts=courtLayouts(sport,f.hu,f.hv),pairs=Math.ceil(item.hoops/2);
    // A surveyed pair count can resolve two equally plausible divisions
    // of a large pad. Never shrink the sport to fit an impossible count.
    const compatible=pairs?layouts.filter(l=>l.rows*l.count===pairs):[];
    let best=null;
    for (const layout of (compatible.length?compatible:layouts).slice(0,7)) {
      const frames=courtFrames(f,layout),score=(tile.imagery?lineScore(tile,layout,frames):0)-layout.fit*4.5;
      if (!best || score>best.score) best={layout,frames,score};
    }
    const tight=areaOf({outer:item.p.outer,holes:[]})/(f.hu*f.hv*4)<.93;
    pads.push({id:item.id,sport,frame:f,outline:tight?item.p.outer:null,courts:best.frames.map((frame,i)=>({frame,sport,half:item.hoops===i*2+1})),surface:item.surface,overlay:item.overlay,lit:item.lit});
  }
  shareEdges(pads);
  const done=[];
  for (const pad of pads) {
    for (const c of pad.courts) if (c.half) c.frame=hoopEnd(tile,c.frame);
    const inside=(u,v,m)=>pad.courts.some(c=>{const [x,z]=pad.frame.at(u,v),[a,b]=c.frame.local(x,z);return Math.abs(a)<c.frame.hu+m && Math.abs(b)<c.frame.hv+m;});
    const look=tile.imagery && patch(tile,pad.frame,pad.frame.hu,pad.frame.hv,.5);
    if (look) {
      // Leaves over a court and their shade are not its paint.
      const lit=look.tone(()=>true)?.l ?? 0,clean=test=>look.tone((u,v,o)=>test(u,v) && look.ndvi[o]<.12 && look.lum[o]>lit*.72);
      pad.inner=clean((u,v)=>inside(u,v,-1.2)) ?? look.tone((u,v)=>inside(u,v,-1.2));
      pad.outer=clean((u,v)=>!inside(u,v,.9) && Math.abs(u)<pad.frame.hu-.6 && Math.abs(v)<pad.frame.hv-.6) ?? look.tone((u,v)=>!inside(u,v,.9) && Math.abs(u)<pad.frame.hu-.6 && Math.abs(v)<pad.frame.hv-.6);
      // A basketball court is often painted in three: the keys and the three-point areas apart from the middle.
      if (pad.sport==='basketball') {
        const zone=(u,v,want)=>pad.courts.some(c=>{const [x,z]=pad.frame.at(u,v),[a,b]=c.frame.local(x,z),three=6.02*Math.min(1,(c.frame.hv-.5)/6.5);
          if (Math.abs(a)>c.frame.hu-.4 || Math.abs(b)>c.frame.hv-.4) return false;
          const rim=Math.sign(a || 1)*(c.frame.hu-1.6),inArc=Math.hypot(a-rim,b)<three-.5 || Math.abs(a)>Math.abs(rim) && Math.abs(b)<three-.5;
          return want?inArc && !(c.half && a<0):!inArc && Math.abs(a)<Math.abs(rim)-three-.8+c.frame.hu*.1+(c.half?99:0);});
        const keys=clean((u,v)=>zone(u,v,true)),mid=clean((u,v)=>zone(u,v,false));
        if (keys && mid && contrast(keys,mid)>18 && keys.cls!==mid.cls) {pad.keys=keys;pad.inner=mid;}
      }
      // One paint unless the difference is clear.
      if (pad.sport==='basketball' && ((pad.outer?.ndvi ?? 1)>.08 || /tan|brown|yellow|orange/.test(pad.outer.cls))) pad.outer=null;
      pad.plain=!pad.outer || contrast(pad.inner,pad.outer)<11 || pad.inner.cls===pad.outer.cls && Math.abs(pad.inner.l-pad.outer.l)<16;
      if (pad.plain && pad.inner) pad.outer=pad.inner;
    }
    pad.blocked=done.filter(d=>boxesOverlap(pad.frame,d.frame,1)).map(d=>({outer:d.outline ?? boxCorners(d.frame),holes:[]}));
    const skipBoxes=pad.blocked.flatMap(b=>grow(b,.9));
    pad.skip=skipBoxes.length?(x,z)=>skipBoxes.some(b=>depthInside(x,z,b)>0):null;
    pad.fenced=pad.sport==='tennis' || pad.sport==='pickleball';
    pad.fenceColour=hashString(`fence ${pad.id}`)%3?'black':'galv';
    pad.gateSide=gateSide(tile,pad.frame);
    pad.scheme=hashString(`scheme ${pad.id}`)%2?8:9;
    done.push(pad);
  }
  // One complex, one paint: neighbouring pads of a sport follow the largest.
  for (const pad of done) {
    const kin=done.filter(d=>d.sport===pad.sport && d.inner && Math.hypot(d.frame.x-pad.frame.x,d.frame.z-pad.frame.z)<70);
    if (kin.length<2) continue;
    const lead=kin.slice().sort((a,b)=>b.frame.hu*b.frame.hv-a.frame.hu*a.frame.hv || (a.id<b.id?-1:1))[0];
    if (lead!==pad) pad.lead=lead;
  }
  for (const pad of done) if (pad.lead) {const {inner,outer,plain,fenceColour,keys}=pad.lead;Object.assign(pad,{inner,outer,plain,fenceColour,keys:pad.sport==='basketball'?keys:undefined});}
  for (const pad of done) decide(tile,'court',pad.id,[pad.sport,pad.courts.length,pad.plain?'one':'two',pad.outer?.cls,pad.inner?.cls,pad.fenceColour].join());
  return done;
}

/** Which side a path or street is nearest to. */
function gateSide(tile,f) {
  let best=0,score=Infinity;
  const mids=[[0,-f.hv],[f.hu,0],[0,f.hv],[-f.hu,0]];
  for (const list of [tile.vectors.paths,tile.vectors.roads]) for (const way of list) {
    if (!overlaps(way.box,[f.x-60,f.z-60,f.x+60,f.z+60])) continue;
    mids.forEach(([u,v],k)=>{const d=lineDistance(...f.at(u,v),way.points);if (d<score) {score=d;best=k;}});
  }
  return best;
}
