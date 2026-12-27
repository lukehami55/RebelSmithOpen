// Read: grass and turf fields. Which game, how many to a polygon, where the painted rectangle lies, whether the carpet is
// synthetic, how worn the goal mouths are, and how a running track wraps it all.
import {areaOf,boxesOverlap,insideRing,makeFrame,rectFrame} from './geometry.js';
import {patch} from './evidence.js';
import {sportsOf} from './read-courts.js';
import {layoutEvidence,paintedRectangles} from './field-lines.js';

export const FIELD={american_football:'football',football:'football',flag_football:'football',canadian_football:'football',soccer:'soccer',gaelic_games:'soccer',australian_football:'soccer',
  lacrosse:'lacrosse',field_hockey:'hockey',rugby:'rugby',rugby_union:'rugby',rugby_league:'rugby',ultimate:'ultimate',cricket:'cricket'};
/** Largest playing size [long, wide] and clear margin inside a mapped outline. */
const LIMITS={soccer:[110,75,1.5],lacrosse:[100.6,54.9,2],hockey:[91.4,55,2],rugby:[110,68,2],ultimate:[100,37,2]};
/** Youth games are smaller all through: goal, penalty and goal areas, circle (metres). */
export const SOCCER=[
  {name:'4v4',upTo:40,goal:[1.83,1.22],pen:null,area:null,circle:7.3,spot:0},
  {name:'7v7',upTo:62,goal:[5.6,2],pen:[11,22],area:[3.7,7.3],circle:7.3,spot:9.1,build:12.8},
  {name:'9v9',upTo:82,goal:[6.4,2.1],pen:[12.8,32.9],area:[4.6,14.6],circle:7.3,spot:9.1},
  {name:'11v11',upTo:Infinity,goal:[7.32,2.44],pen:[16.5,40.32],area:[5.5,18.32],circle:9.15,spot:11},
];
export const soccerFormat=length=>SOCCER.find(s=>length<s.upTo);

/** What an unlabelled open rectangle most likely is, or null. */
export function guessField(tile,p,f) {
  const L=f.hu*2,W=f.hv*2,fill=areaOf({outer:p.outer,holes:[]})/(L*W);
  if (L<24 || W<15 || L>190 || fill<.72 || L>W*2.6) return null;
  const look=tile.imagery && patch(tile,f,f.hu*.8,f.hv*.8,2)?.tone(()=>true),soft=/grass|turf/.test(p.surface ?? '');
  if (!soft && (!look || look.ndvi<.1 && look.cls!=='green')) return null;
  if (L>88 && L<125 && W>40 && W<62 && tile.imagery && yardLines(tile,f)) return 'football';
  return 'soccer';
}
/** A gridiron shows a line every 4.57 m across its length. */
export const yardLines=(tile,f)=>yardGrid(tile,f)!=null;
function yardGrid(tile,f) {
  const p=patch(tile,f.shift(0,0,50,16),50,16,.5);
  if (!p) return null;
  const {cols,rows,lum}=p,row=new Float32Array(cols);
  for (let i=2;i<cols-2;i++) for (let j=0;j<rows;j++) {
    const o=j*cols+i,v=lum[o]-(lum[o-2]+lum[o+2])/2;
    row[i]+=v===v?Math.max(-8,Math.min(8,v))/rows:0;
  }
  let phase;
  const power=step=>{
    let a=0,b=0;
    for (let i=0;i<cols;i++) {const t=i*.5/step*Math.PI*2;a+=row[i]*Math.cos(t);b+=row[i]*Math.sin(t);}
    if (step===4.572) phase=Math.atan2(b,a)*step/Math.PI;
    return Math.hypot(a,b)/cols;
  };
  const own=power(4.572);
  if (own<=.16 || own<=Math.max(...[3.4,3.9,5.3,6.1].map(power))*1.5) return null;
  // A soccer box and halfway stripe can also peak at this frequency.
  // At the measured phase, require actual paint at ten different yard lines.
  const period=4.572*2;
  let hits=0;
  const centre=(cols-1)/2,middle=phase+period*Math.round((centre-phase)/period);
  for (let i=-10;i<=10;i++) {
    const x=middle+i*period;
    if (x<2 || x>=cols-2) continue;
    const k=Math.round(x);
    if (Math.max(row[k-1],row[k],row[k+1])>1.5 && ++hits>=10) return f.shift((middle-centre)*.5,0,45.72,24.385);
  }
  return null;
}

/** Synthetic carpet stays green but reflects little infrared. */
function carpet(tile,frame,surface) {
  const area=tile.imagery && patch(tile,frame,frame.hu*.8,frame.hv*.8,1.5),look=area?.tone(()=>true);
  let spread=99;
  if (area && look) {
    let s=0;
    for (let k=0;k<area.n;k++) s+=Math.abs(area.rgb[k*3]-area.rgb[k*3+1]-(look.rgb[0]-look.rgb[1]));
    spread=s/area.n;
  }
  return {turf:/artificial|turf|tartan/.test(surface ?? '') || Boolean(look && look.ndvi<0 && spread<6.5 && look.rgb[1]-look.rgb[0]>14),look,spread,dark:Boolean(look && look.l<92)};
}

/** How bare each goal mouth and the centre are against the rest of the grass, 0..1. */
function wearOf(tile,f) {
  if (!tile.imagery) return {a:.25,b:.25,mid:.1};
  const med=(u,v,r)=>{
    const list=[];
    for (let y=-r;y<=r;y++) for (let x=-r;x<=r;x++) {const n=tile.imagery.ndvi(...f.at(u+x,v+y));if (n!=null) list.push(n);}
    return list.sort((a,b)=>a-b)[list.length>>1] ?? 0;
  };
  const base=[[.5,.5],[-.5,.5],[.5,-.5],[-.5,-.5]].map(([a,b])=>med(a*f.hu,b*f.hv,3)).sort((a,b)=>a-b)[2],loss=v=>Math.max(0,Math.min(1,(base-v-.02)/Math.max(.1,base*.6)));
  return {a:loss(med(-f.hu+2.5,0,2)),b:loss(med(f.hu-2.5,0,2)),mid:loss(med(0,0,2))};
}

export function makeField(tile,pitch,sport,frame,seen,extra={}) {
  const {turf,look,spread,dark}=carpet(tile,frame,pitch.surface);
  return {id:String(pitch.id),sport,frame,turf,dark,seen,probe:look && [look.ndvi,spread,look.rgb.map(Math.round)],outer:pitch.outer,
    wear:turf?{a:0,b:0,mid:0}:wearOf(tile,frame),lit:Boolean(pitch.lit),...extra};
}

/** Every field in one mapped pitch: [] when it is not a field at all. */
export function readFields(tile,pitch) {
  const tags=sportsOf(pitch.sport),named=tags.map(t=>FIELD[t]).filter(Boolean),f=rectFrame(pitch.outer);
  const vague=!pitch.hoops && (!tags.length || tags.includes('multi') || tags.includes('team_sports'));
  const sport=named[0] ?? (vague && f.hu>12 && f.hv>7.5?guessField(tile,pitch,f):null);
  if (!sport || f.hu<8 || f.hv<5) return [];
  // Preserve the mapped game. Only overlay yard lines if real stripes
  // support them, including when both games are listed on the map.
  const yards=sport==='soccer' && named.length && f.hu*2>=95 && f.hu*2<=185 && f.hv*2>=45 && tile.imagery?yardGrid(tile,f):null;
  const second=yards?'football':named.find(s=>s!==sport && s!=='football') ?? null;
  if (sport==='cricket') return [makeField(tile,pitch,sport,f,false)];
  if (sport==='football') {
    const k=Math.min(1,(f.hu*2+3)/109.73,(f.hv*2+3)/48.77);
    return [makeField(tile,pitch,sport,f.shift(0,0,54.865*k,24.385*k),false,{second})];
  }
  const [l,w,m]=LIMITS[sport],roomy=f.hu*2>l*1.12 || f.hv*2>w*1.25 || f.hv>f.hu*.82 && f.hu>26;
  const seen=paintedRectangles(tile,f,{most:roomy?4:1,across:roomy,least:roomy?[26,16]:null});
  if (seen.length) return seen.map((q,k)=>{
    const g=f.shift((q.u0+q.u1)/2,(q.v0+q.v1)/2,(q.u1-q.u0)/2,(q.v1-q.v0)/2);
    return makeField(tile,pitch,sport,g.hv>g.hu?g.turn(1):g,true,{second,yards:k?null:yards,...(k?{id:`${pitch.id}/${k}`}:{})});
  });
  // Nothing visible: one field of the size the outline allows, or a row of ordinary ones where it holds several.
  const out=[],several=f.hu*2>l*1.35 && f.hv*2>50,n=several?Math.max(1,Math.round(f.hu*2/Math.min(w,f.hv*1.25))):1;
  for (let k=0;k<n;k++) {
    const cell=f.shift((k-(n-1)/2)*f.hu*2/n,0,f.hu/n,f.hv),g=n>1?cell.turn(1):cell;
    const frame=makeFrame(g.x,g.z,g.ux,g.uz,Math.max(6,Math.min(l/2,g.hu-(g.hu<20?.6:m))),Math.max(4,Math.min(w/2,g.hv-(g.hv<14?.6:m))));
    out.push(makeField(tile,pitch,sport,frame,false,{second,yards:k?null:yards,...(k?{id:`${pitch.id}/${k}`}:{})}));
  }
  return out;
}
/** The main field of a pitch. */
export const readField=(tile,pitch)=>readFields(tile,pitch)[0] ?? null;

/** Small fields laid across a big one: where neighbours together carry a full-size layout, that is painted too. */
export function readCombined(tile,fields) {
  const out=[];
  if (!tile.imagery) return out;
  for (let i=0;i<fields.length;i++) for (let k=i+1;k<fields.length;k++) {
    const a=fields[i],b=fields[k];
    if (a.sport!=='soccer' || b.sport!=='soccer' || !a.outer || !b.outer || a.outer===b.outer || a.frame.hu>40 || b.frame.hu>40) continue;
    const fa=rectFrame(a.outer),fb=rectFrame(b.outer),d=Math.hypot(fa.x-fb.x,fa.z-fb.z);
    if (d>Math.max(fa.hv+fb.hv,fa.hu+fb.hu)+8 || Math.abs(fa.ux*fb.ux+fa.uz*fb.uz)<.97) continue;
    const f=rectFrame([...a.outer,...b.outer]);
    if (f.hu*2<78 || f.hu*2>140 || f.hv*2<42 || f.hv*2>95 || f.hu*f.hv>1.25*(fa.hu*fa.hv+fb.hu*fb.hv)) continue;
    const q=paintedRectangles(tile,f,{least:[72,42]})[0];
    if (!q) continue;
    const frame=f.shift((q.u0+q.u1)/2,(q.v0+q.v1)/2,(q.u1-q.u0)/2,(q.v1-q.v0)/2),e=layoutEvidence(tile,frame,9.15);
    if (e.mid<.8 || e.circle<1.6 && (e.mid<3 || e.weak<3)) continue;
    out.push(makeField(tile,{id:`${a.id}+${b.id}`,outer:[...a.outer,...b.outer],surface:''},'soccer',frame,true,{over:[a.id,b.id]}));
  }
  return out;
}

/** One field, painted once, however many polygons name it. */
export function distinctFields(fields) {
  // The seen one wins, then the mapped one, then the first.
  const rank=q=>(q.seen?2:0)+(q.found?0:1),better=(g,f,k,i)=>rank(g)>rank(f) || rank(g)===rank(f) && k<i;
  return fields.filter((f,i)=>!fields.some((g,k)=>{
    if (k===i || f.over || g.over) return false;
    const same=Math.hypot(g.frame.x-f.frame.x,g.frame.z-f.frame.z)<8 && Math.abs(g.frame.hu-f.frame.hu)<9;
    const deep=Math.min(f.frame.hv,g.frame.hv)*.8,shared=boxesOverlap(f.frame,g.frame,-deep);
    return (same || shared) && better(g,f,k,i);
  }));
}

/** Stadium track: {x,z,ux,uz,straight (half), inner, outer radii, lanes, tone} */
export function readTrack(tile,pitch,fields) {
  const f=rectFrame(pitch.outer);
  if (f.hu<30 || f.hv<18) return null;
  let frame=f,inside=fields.find(q=>insideRing(q.frame.x,q.frame.z,pitch.outer));
  const hole=pitch.holes?.length?pitch.holes.reduce((a,b)=>areaOf({outer:a,holes:[]})>areaOf({outer:b,holes:[]})?a:b):null;
  if (inside && Math.abs(inside.frame.ux*f.ux+inside.frame.uz*f.uz)>.9) frame=makeFrame(f.x,f.z,inside.frame.ux,inside.frame.uz,f.hu,f.hv);
  else inside=null;
  let outer,inner,straight,x=frame.x,z=frame.z;
  if (hole) {
    const h=rectFrame(hole);
    inner=h.hv;straight=Math.max(0,h.hu-h.hv);outer=Math.min(f.hv,inner+12.2);
    x=h.x;z=h.z;
    frame=makeFrame(x,z,h.ux,h.uz,h.hu,h.hv);
  } else {
    // Radii are narrow in practice; a chute or an attached area can stretch the polygon, so trust the field within.
    const spread=extentAcross(pitch.outer,inside?inside.frame:frame);
    outer=Math.min(spread.hv,48);
    if (inside) {x=inside.frame.x;z=inside.frame.z;outer=Math.min(outer,48);frame=inside.frame;}
    inner=outer-(outer>40?9.76:7.32);
    straight=Math.min(Math.max(20,(400-2*Math.PI*(inner+.3))/4),Math.max(20,f.hu-outer));
    if (inside && outer<38) {outer=46.3;inner=36.5;straight=42.2;}
  }
  // A 400 m oval is so standard that anything close to one is one.
  if (Math.abs(inner-36.5)<3.2 && Math.abs(straight-42.2)<7) {inner=36.5;straight=42.2;outer=inner+Math.round((outer-inner)/1.22)*1.22;}
  const lanes=Math.max(4,Math.min(9,Math.round((outer-inner)/1.22)));
  outer=inner+lanes*1.22;
  const g=makeFrame(x,z,frame.ux,frame.uz),look=tile.imagery && patch(tile,g,straight+outer,outer,1)?.tone((u,v)=>{
    const r=Math.hypot(Math.max(0,Math.abs(u)-straight),v);
    return r>inner+1 && r<outer-1;
  });
  return {id:String(pitch.id),x,z,ux:frame.ux,uz:frame.uz,straight,inner,outer,lanes,tone:look,surface:pitch.surface ?? ''};
}
function extentAcross(ring,f) {
  const v=ring.map(([x,z])=>f.local(x,z)[1]).sort((a,b)=>a-b);
  return {hv:Math.min(Math.abs(v[0]),Math.abs(v.at(-1)))};
}
