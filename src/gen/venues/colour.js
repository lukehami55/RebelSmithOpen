// The colours of a venue from the picture above it: which paint each deck's seats wear, which blocks wear another, how its flat roofs are.
import {rgb,mix} from '../buildings/style.js';
import {along} from './curve.js';

const PAINT=['#8c1f24','#a5431c','#1f6a48','#1d7a86','#1f3f8a','#2f6bb0','#4b2f6b','#c09a26'].map(rgb),BENCH=[.42,.43,.435],GREY=rgb('#6d7175'),DARK=rgb('#28323f'),FADED=[.5,.485,.475],PADS=['#1f3f6d','#7a2426','#1f5c46','#2b2d31','#4b2f6b'].map(rgb);
const hue=c=>{const m=Math.max(...c),d=m-Math.min(...c) || 1e-6;return ((m===c[0]?(c[1]-c[2])/d:m===c[1]?2+(c[2]-c[0])/d:4+(c[0]-c[1])/d)*60+360)%360;};
const PAINTS=PAINT.map((c,i)=>({i,h:[2,18,150,188,220,208,268,46][i],c}));
/** Which paint is this patch? Shade is dim and blue by itself, dust and dry grass are tan. k: how much of a hint is enough. */
function vote(c,k=1) {
  const most=Math.max(...c),part=(most-Math.min(...c))/(most || 1),h=hue(c),red=h<29 || h>335;
  if (red?part<.15*k:h>=62 && h<140 || h<40?true:h<62?part<.5:h>185 && h<250?part<(most<150?.6:.2*k):part<.25*k) return -1;
  let best=0,d0=999;
  // A picture's haze turns red toward orange: only a strong orange is one.
  if (red) return part>.55 && h>13 && h<29?1:0;
  for (const p of PAINTS) {const d=Math.min(Math.abs(p.h-h),360-Math.abs(p.h-h))+(h>200 && h<232 && (p.i===4)!==(most<150)?14:0);if (d<d0) {d0=d;best=p.i;}}
  return best;
}
const median=l=>l.sort((a,b)=>a-b)[l.length>>1],part=(l,q)=>l.sort((a,b)=>a-b)[Math.floor(l.length*q)];

/** -> {main (the colour a venue goes by),roof,bank(i)->{bench,colour},at(bank,section)->colour,deck(strip)->colour of a flat roof} */
export function seatColours(tile,v,c,by,seed,rest=[]) {
  const im=tile.imagery,banks=new Map(),lums=[],probe=(k,t,d,e)=>{const a=along(c,k,d),b=along(c,k+1,e),o=im?.color?.(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);return o?[o[0],o[1],o[2]]:null;};
  by.forEach((l,k)=>l.forEach(q=>{
    let e=banks.get(q.s.i);
    if (!e) banks.set(q.s.i,e={n:0,got:new Map(),weak:new Map(),all:new Map(),lum:[],cell:new Map(),under:q.s.under});
    if (q.s.under) return;
    const own=new Map();
    let m=0;
    for (let t=.2;t<.9;t+=.15) for (let s=1.5;s<Math.min(q.a.L,q.b.L)-1;s+=2) {
      const o=probe(k,t,q.a.d0+s,q.b.d0+s);
      if (!o) continue;
      const p=vote(o),w=vote(o,.45),y=o[0]*.3+o[1]*.59+o[2]*.11;
      m++;e.n++;e.lum.push(y);if (e.all.has(k)) e.all.get(k).push(o); else e.all.set(k,[o]);lums.push(y);
      if (p>=0) {own.set(p,(own.get(p) ?? 0)+1);e.got.set(p,(e.got.get(p) ?? 0)+1);}
      if (w>=0) e.weak.set(w,(e.weak.get(w) ?? 0)+1);
    }
    if (m>5) e.cell.set(k,[...own].map(([p,n])=>[p,n/m]).sort((a,b)=>b[1]-a[1])[0] ?? [-1,0]);
  }));
  lums.sort((a,b)=>a-b);
  const bright=lums[Math.floor(lums.length*.92)] ?? 200,all=new Map(),n=[...banks.values()].reduce((t,e)=>t+e.n,0);
  for (const e of banks.values()) for (const [p,m] of e.got) all.set(p,(all.get(p) ?? 0)+m);
  // The colour of the house: the paint seen most, if it is seen at all.
  const [lead,times]=[...all].sort((a,b)=>b[1]-a[1])[0] ?? [-1,0],main=lead>=0 && times>Math.max(24,n*.045)?lead:-1,out=new Map();
  // Decks bleached almost white keep a breath of the house's colour: it shows once the picture's own cast, read off the flat roofs, is out.
  const flat=[];
  if (main>=0 && times>n*.12) for (const s of rest) if (s.kind==='mass') s.list.forEach((q,i)=>{const d=(q.d0+q.d1)/2,o=probe((s.from+i)%c.n,.5,d,d);if (o) flat.push(o);});
  const spread=o=>1-Math.min(...o)/(Math.max(...o) || 1),plain=flat.sort((a,b)=>spread(a)-spread(b)).slice(0,flat.length*.4),cast=plain.length>5?[0,1,2].map(j=>median(plain.map(o=>o[j]))):null,mean=cast && (cast[0]+cast[1]+cast[2])/3;
  const pale=main>=0?mix(PAINT[main],FADED,.6):null,breath=(e,k)=>{const l=cast?e.all.get(k) ?? []:[];return l.length>5 && l.filter(o=>vote(o.map((x,j)=>x*mean/cast[j]),.2)===main).length>l.length*.4;};
  for (const [i,e] of banks) {
    const [p,m]=[...e.got].sort((a,b)=>b[1]-a[1])[0] ?? [-1,0],faint=(e.weak.get(main) ?? 0)/(e.n || 1);
    // Painted seats; seats of the house's colour bleached by the sun; dark ones; else bare benches.
    if (e.n>40 && m>e.n*.3) out.set(i,{bench:false,colour:mix(PAINT[p],GREY,.1),paint:p});
    else if (main>=0 && e.n>40 && faint>.33) out.set(i,{bench:false,colour:mix(PAINT[main],FADED,.34),paint:main});
    // Dark seats between light aisles; what is darker still is only shade. Navy lies cool in the picture, weathered grey metal warm.
    else if (e.n>40 && (median(e.lum)<bright*.72 || part(e.lum,.4)<bright*.66 && part(e.lum,.3)>bright*.5)) {const l=[...e.all.values()].flat();out.set(i,{bench:false,colour:median(l.map(o=>o[2]-o[0]))>-4?DARK:mix(GREY,DARK,.35),paint:-1});}
    // Neither bright benches nor dark seats: grey.
    else if (e.n>40 && median(e.lum)<bright*.8) out.set(i,{bench:false,colour:GREY,paint:-1});
    else if (e.under) out.set(i,{bench:false,colour:main>=0?PAINT[main]:GREY,paint:main});
    else out.set(i,{bench:e.n?true:seed%3>0,colour:e.n || seed%3?BENCH:GREY,paint:-1});
  }
  return {main:main>=0?PAINT[main]:PADS[seed%PADS.length],bank:i=>out.get(i),at(i,k) {
    const o=out.get(i),q=banks.get(i).cell.get(k);
    // One block that reads white between two that do not is the picture's doing.
    if (o.paint<0 && [0,1,-1,2,-2].some(d=>breath(banks.get(i),(k+d+c.n)%c.n))) return pale;
    if (!q) return o.colour;
    // Whole blocks in another colour than the rest of the deck, never single seats.
    return q[1]>.45 && q[0]!==o.paint?mix(PAINT[q[0]],GREY,.1):o.paint>=0 && q[1]<.06 && banks.get(i).got.get(o.paint)>banks.get(i).n*.5?mix(GREY,BENCH,.4):o.colour;
  },deck(s) {
    const l=[];
    s.list.forEach((q,i)=>{for (const u of [.3,.7]) for (const t of [.25,.75]) {const d=q.d0+(q.d1-q.d0)*u,o=probe((s.from+i)%c.n,t,d,d);if (o) l.push(o[0]*.3+o[1]*.59+o[2]*.11);}});
    return grey(l);
  },roof(s) {
    // Painted sheet keeps its paint; the rest is white, grey or dark as it lies there.
    const l=[],paint=new Map();
    s.list.forEach((q,i)=>{for (const u of [.3,.7]) for (const t of [.25,.75]) {const d=q.d0+(q.d1-q.d0)*u,o=probe((s.from+i)%c.n,t,d,d);if (o) {l.push(o[0]*.3+o[1]*.59+o[2]*.11);const p=vote(o);paint.set(p,(paint.get(p) ?? 0)+1);}}});
    const [p,m]=[...paint].sort((a,b)=>b[1]-a[1])[0] ?? [-1,0];
    return p>=0 && m>l.length*.5?mix(PAINT[p],GREY,.15):l.length>3 && median(l)<200?grey(l):[.6,.61,.61];
  },over:spots=>grey(spots.map(q=>im?.color?.(...q)).filter(Boolean).map(o=>o[0]*.3+o[1]*.59+o[2]*.11))};
}
/** A flat roof's tone after how bright it lies in the picture. */
function grey(l) {
  // As the picture has it, but no paler than poured concrete: what is whiter there is the sun's doing.
  const y=Math.max(.12,Math.min(.45,((l.length>3?median(l):190)/255)**2.2));
  return [y,y*.99,y*.965];
}
