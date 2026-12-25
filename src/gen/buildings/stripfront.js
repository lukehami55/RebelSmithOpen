// The public face of a shopping strip. Three kinds stand along American roads: a covered walk behind posts under one long
// fascia; the same under a steep skirt of shingle, tile or metal; and a newer wall that steps in height and depth from
// shop to shop. The covered walk lies inside the outline, since an outline drawn from the air takes in its roof.
import {wallQuad,copingEdge} from './flat.js';
import {box,polygon} from './mesh.js';
import {FADE} from './shell.js';
import {WALL,ROOF,FINISH,rgb,scale,mix} from './style.js';
import {number} from './signs.js';
import {shopBays,tenantsOn} from './shopfront.js';
import {shopOpening,shopGlass,shopSign,slant,underSign} from './storefront.js';
import {Face} from '../brands/fit.js';
import {raised,cladPier} from '../brands/pieces.js';
import {fillShops} from './shop-trades.js';

const METAL=[FINISH.metal,0],PAINT=[FINISH.paint,0],DEPTH=2.5;
const SKIRTS={tile:['#a3674a','#94563c','#b07a58'],shingle:['#5a4a3e','#4b4744','#6b5a4a','#54504c'],seam:['#3f5a4a','#6e3029','#33506e','#54504c','#7a5a40']};
const FIELD=['#d8cdb8','#cbb894','#b9a182','#c9c0ae','#a8876a','#bdb6a8','#8f7a66','#d9c9a8'].map(rgb),STONE=rgb('#93897b');

/** Which of the three a strip is. Known age first, else by its own number; a sloping walk or a shallow shell takes no covered walk. */
export function stripForm(p,e,edges,{floor,top,grade}) {
  const u=(p.seed>>>3)%100,older=p.f.year?p.f.year<1993:u<58;
  const wanted=older?u%5<2?'skirt':'walk':u%3?'steps':'walk';
  if (wanted==='steps' || top-floor<3.7 || p.b.holes?.length || (p.f.area/Math.max(1,e.len))<8) return 'steps';
  // Both ends must run straight back, or the inner corners would leave the outline.
  const n=edges.length,ends=[edges[(e.i+n-1)%n],edges[(e.i+1)%n]];
  if (ends.some(q=>q.len<DEPTH+3 || Math.abs(q.nx*e.nx+q.nz*e.nz)>.12)) return 'steps';
  let lo=Infinity,hi=-Infinity;
  for (let i=0;i<=8;i++) {const y=grade(e.len*i/8);lo=Math.min(lo,y);hi=Math.max(hi,y);}
  return hi-lo>.45?'steps':wanted;
}

/** The outline people walk into: under a covered walk the shops stand back. */
export function walkRing(ring,e) {
  const n=ring.length;
  return ring.map((q,i)=>i===e.i || i===(e.i+1)%n?[q[0]-e.nx*DEPTH,q[1]-e.nz*DEPTH]:q.slice());
}

export function stripFront(sink,p,e,edges,o) {
  if (o.form!=='steps') o.under?.(0,e.len,o.floor);
  const {floor,top,pal,seed,form,grade}=o,H=top-floor,bays=shopBays(p,e,edges,true),held=fillShops(p,e,bays,new Map(tenantsOn(p,e,edges,bays.length,bays).map(q=>[q.i,q.item])));
  (form==='steps'?stepped:covered)(sink,p,e,bays,held,{...o,H});
  if (p.number) number(sink,new Face(e),p.number,{s:1.1,y0:top-.75,y1:top-.3,h:.3,wall:pal.wall});
  void grade;void seed;
}

/** One shop in a wall that stands `back` behind the edge's line. */
export function unit(sink,p,e,bay,t,{floor,foot=floor,lintel,upTo,back,code,colour,base,seed,i,top}) {
  const {s0,s1}=bay,F=back?(s,y,o=0)=>e.F(s,y,o-back):e.F,q=shopOpening({s0:s0+.12,s1:s1-.12,s:bay.s,width:bay.width},{seed:seed+i*37,old:false}),x={top,floor,o:-back};
  const wall=(a,b,y0,y1)=>wallQuad(sink,e,a,b,y0,y1,code,colour,seed,x);
  if (!q) {wall(s0,s1,foot,upTo);return;}
  wall(s0,q.in0,foot,lintel);wall(q.in1,s1,foot,lintel);wall(s0,s1,lintel,upTo);
  shopGlass(sink,F,q,{y0:floor,low:foot,head:lintel,old:false,seed,tenant:t,wall:base?.colour,code:base?.code});
}

function covered(sink,p,e,bays,held,{floor,top,pal,seed,form,H}) {
  const T=sink.buf('bldgTrim'),N=sink.near('bldgTrim',FADE.trim),F=e.F,L=e.len,k=p.seed>>>4,head=floor+Math.min(3,H-1.05),lintel=Math.min(head-.12,floor+2.72);
  // Walk, soffit, and the walls that close its ends.
  polygon(T,[F(0,floor+.012,0),F(L,floor+.012,0),F(L,floor+.012,-DEPTH),F(0,floor+.012,-DEPTH)],rgb('#9b958a'),null,[FINISH.concrete,0]);
  polygon(T,[F(L,head,0),F(0,head,0),F(0,head,-DEPTH),F(L,head,-DEPTH)],mix(pal.upper,[.8,.78,.72],.5),null,PAINT);
  for (const [a,b] of [[[0,0],[0,-DEPTH]],[[L,-DEPTH],[L,0]]]) {
    const q=slant(F,a,b),B=sink.buf('bldgWall');
    polygon(B,[q.F(0,floor),q.F(DEPTH,floor),q.F(DEPTH,head),q.F(0,head)],pal.wall,(_,i)=>[i%3?DEPTH:0,i<2?0:head-floor],[1.4,pal.code*256+seed]);
  }
  // Shop walls in the shade are seldom the finish of the front.
  const inner=k%3?pal.wall:mix(pal.wall,[.8,.77,.7],.5),inCode=pal.code===WALL.brick && k%2?WALL.brick:WALL.stucco;
  for (const [i,bay] of bays.entries()) unit(sink,p,e,bay,held.get(i) ?? null,{floor,lintel,upTo:head+.01,back:DEPTH,code:inCode,colour:inner,base:pal.base,seed,i,top:head});
  // Posts at the party lines, and halfway along a wide shop, never before a door.
  const spots=new Set([.3,L-.3]);
  for (const [i,b] of bays.entries()) {
    if (i) spots.add(b.s0);
    const m=(b.s0+b.s1)/2;
    if (b.s1-b.s0>7 && Math.abs(m-b.s)>b.width/2+.6) spots.add(m);
  }
  const kind=k%5,steel=kind===0 || H<3.9 && kind<3,half=steel?.07:kind<3?.24:.3,B=sink.buf('bldgWall');
  for (const s0 of spots) {
    const s=Math.max(half+.02,Math.min(L-half-.02,s0)),d=half*2,mid=-half-.08;
    if (steel) box(T,F,s-half,s+half,floor-.2,head,mid-half,mid+half,pal.coping,METAL,'ud');
    else {
      const foot=kind===2?floor+.95:0;
      if (foot) cladPier(B,F,s-half-.07,s+half+.07,floor-.3,foot,mid-half-.07,mid+half+.07,pal.base?.colour ?? STONE,pal.base?.code ?? WALL.stone,seed);
      cladPier(B,F,s-half,s+half,foot || floor-.3,head,mid-half,mid+half,pal.wall,pal.code,seed);
      if (kind>2) box(T,F,s-half-.06,s+half+.06,head-.3,head,mid-half-.06,mid+half+.06,pal.coping,PAINT,'u');
    }
    const [x,z]=e.at(s,mid);
    sink.colliders.push({type:'cylinder',x,z,r:d*.62,y0:floor-.4,y1:head,kind:'post'});
  }
  // Round lamps in the soffit, and each shop's small sign across the walk.
  for (const [i,b] of bays.entries()) {
    const s=(b.s0+b.s1)/2;
    if (held.get(i) && head-floor>2.82) underSign(sink,F,s+(b.s<s?1.3:-1.3),head,-DEPTH*.5,held.get(i),seed+i*31);
    box(N,F,s-.62,s+.62,head-.03,head,-DEPTH*.55-.07,-DEPTH*.55+.07,[.88,.82,.66],[-513-((seed+i*31)&255),FADE.trim],'u');
  }
  if (form==='skirt') {
    const out=1.05,y0=head+.3,y1=top+.4,run=Math.hypot(out,y1-y0),{roof,tint}=skirtOf(p);
    polygon(sink.buf('bldgRoof'),[F(-.05,y0,out),F(L+.05,y0,out),F(L+.05,y1,-.02),F(-.05,y1,-.02)],tint,(_,i)=>[i%3?L:0,i<2?0:run],[ROOF[roof]*256+(seed&255)]);
    box(T,F,-.05,L+.05,head-.02,y0+.02,0,out,pal.coping,PAINT,'b');
    // The skirt's back and ends, seen from the roof and the side.
    polygon(T,[F(L,top-.02,-.05),F(0,top-.02,-.05),F(0,y1,-.03),F(L,y1,-.03)],scale(tint,.6),null,PAINT);
    for (const [s,flip] of [[-.05,true],[L+.05,false]]) {const q=[F(s,y0,0),F(s,y0,out),F(s,y1,-.02)];polygon(T,flip?q:q.reverse(),pal.upper,null,PAINT);}
    wallQuad(sink,e,0,L,head,top,pal.code,pal.wall,seed,{top,floor});
    for (const [i,b] of bays.entries()) {
      const t=held.get(i),w=b.s1-b.s0;
      if (!t) continue;
      // A cabinet stands upright on the slope, on its own bracket.
      const G=(s,y,o=0)=>F(s,y,o+out*.86);
      box(T,F,b.s0+w*.2,b.s1-w*.2,y0+.16,y0+.3,.2,out*.9,[.1,.1,.1],METAL,'b');
      shopSign(sink,G,{s0:b.s0+.3,s1:b.s1-.3,head:y0+.2,y1:Math.max(y0+1.25,y1-.05),y0:floor,t,seed,k:seed+i*31,old:false,trim:pal.coping,wall:tint,reach:0,mix:[0,0,100]});
    }
    return;
  }
  // One long fascia. Every third shop and the largest stand up out of it.
  const up=bays.map((b,i)=>lift(p,b,i,bays.length)),two=k%2===1,band=two?mix(pal.wall,pal.upper,.6):pal.wall;
  for (const [i,b] of bays.entries()) {
    const h=top+up[i],accent=up[i]?pal.upper:band;
    if (up[i]) {
      raised(sink,e,b.s0+.05,b.s1-.05,{y0:head,top,up:h,d:.32,code:pal.code,colour:accent,coping:pal.coping,seed});
      polygon(T,[F(b.s1-.05,head,0),F(b.s0+.05,head,0),F(b.s0+.05,head,.32),F(b.s1-.05,head,.32)].reverse(),scale(accent,.8),null,PAINT);
    }
    wallQuad(sink,e,b.s0,b.s1,head,top,pal.code,band,seed,{top,floor});
    shopSign(sink,up[i]?(s,y,o=0)=>F(s,y,o+.32):F,{s0:b.s0+.3,s1:b.s1-.3,head:head+.08,y1:h-.22,y0:floor,t:held.get(i) ?? null,seed,k:seed+i*31,old:false,trim:pal.coping,wall:accent,reach:0,mix:[0,0,36],bare:true,size:Math.max(1,Math.min(1.7,(h-head-.3)/1.3))});
  }
  copingEdge(sink,e,top,pal.coping,{h:.24,o:.08});
  box(sink.buf('bldgTrim','all',false),F,0,L,head-.03,head+.12,0,.06,pal.coping,PAINT,'b');
}

/** How far one shop of a stepped wall stands out and up, and in what. */
function step(p,b,i,n,pal,top) {
  const k=p.seed>>>4,j=(k+i*5)%7,codes=[pal.code,WALL.eifs,pal.code===WALL.brick?WALL.eifs:WALL.brick];
  const proud=b.anchor?.75:n<3?0:j%3===0?.5:j%3===1?0:.22,up=top+(b.anchor?1.35:proud>.4?.85:proud?.4:0);
  const brick=j%3===2,code=proud?codes[(j>>1)%3]:pal.code,colour=proud?brick && code===WALL.brick?rgb(['#8f5442','#7d4a3a','#a0674f'][j%3]):FIELD[(k+i*3)%FIELD.length]:i%2?mix(pal.wall,pal.upper,.5):pal.wall;
  return {proud,up,code,colour};
}
/** How far one shop stands up out of a long fascia. */
const lift=(p,b,i,n)=>b.anchor?1.25:(i+(p.seed>>>4))%3===0 && n>3?.65:0;
/** The same front from afar: the steps, the skirt and the shade under the walk, in the colours of the near one. */
export function stripFar(b,p,e,edges,{floor,top,form,pal,wall,roof}) {
  const X=[0,0,0,0],F=e.F,bays=shopBays(p,e,edges,true),n=bays.length,head=floor+Math.min(3.05,top-floor-1.05),L=e.len;
  if (form!=='steps') {
    polygon(b,[F(.4,floor,.03),F(L-.4,floor,.03),F(L-.4,head,.03),F(.4,head,.03)],[.085,.08,.075],null,X);
    if (form==='skirt') {
      const s=skirtOf(p),y0=head+.25,y1=top+.4,out=1.05;
      polygon(b,[F(0,y0,out),F(L,y0,out),F(L,y1,0),F(0,y1,0)],roof(ROOF[s.roof],s.tint),null,[0,0,0,2]);
      for (const q of [0,L]) {const t=[F(q,y0,0),F(q,y0,out),F(q,y1,0)];polygon(b,q?t.reverse():t,wall(pal.code,pal.upper),null,X);}
    } else for (const [i,q] of bays.entries()) {const h=lift(p,q,i,n);if (h) box(b,F,q.s0+.05,q.s1-.05,head,top+h,-.3,.32,wall(pal.code,pal.upper),X,'d');}
    return;
  }
  for (const [i,q] of bays.entries()) {
    const s=step(p,q,i,n,pal,top),c=wall(s.code,s.colour);
    if (s.proud) box(b,F,q.s0+.04,q.s1-.04,head,s.up,-.3,s.proud,c,X,'d');
    polygon(b,[F(q.s0+.7,floor,s.proud+.03),F(q.s1-.7,floor,s.proud+.03),F(q.s1-.7,head,s.proud+.03),F(q.s0+.7,head,s.proud+.03)],[.1,.105,.105],null,X);
    if (s.proud>.1) for (const [l,r] of [[q.s0+.04,q.s0+.7],[q.s1-.7,q.s1-.04]]) box(b,F,l,r,floor-.2,head,0,s.proud,c,X,'bud');
  }
}
function skirtOf(p) {
  const k=p.seed>>>4,warm=/^(desert|florida|california|highdesert)$/.test(p.district?.group) || /^(california|desert|highdesert|florida)$/.test(p.f.region?.biome);
  const roof=warm?'tile':k%2?'shingle':'seam',list=SKIRTS[roof];
  return {roof,tint:p.finish.tint ?? rgb(list[(k>>>3)%list.length])};
}

function stepped(sink,p,e,bays,held,{floor,top,pal,seed,H,grade,under,open=9}) {
  const T=sink.buf('bldgTrim'),B=sink.buf('bldgWall'),F=e.F,L=e.len,k=p.seed>>>4,n=bays.length;
  const heads=floor+Math.min(H-1.15,3.05),own=pal.base ?? {code:WALL.stone,colour:STONE};
  for (const [i,b] of bays.entries()) {
    const t=held.get(i) ?? null,w=b.s1-b.s0;
    // The walk may fall along the row; each shop stands on its own stretch of it, under one line of lintels.
    const walk=grade?Math.max(floor-3.2,Math.min(floor,grade(b.s)+.05)):floor,y0=floor-walk>.12?walk:floor,head=Math.min(heads,y0+3.3);
    const {proud,up,code,colour}=step(p,b,i,n,pal,top);
    under?.(b.s0,b.s1,Math.min(y0,floor));
    unit(sink,p,e,b,t,{floor:y0,foot:Math.min(y0,floor),lintel:head,upTo:top,back:0,code:pal.code,colour:pal.wall,base:own,seed,i,top});
    const G=proud?(s,y,o=0)=>F(s,y,o+proud):F,a=b.s0+.04,z=b.s1-.04;
    if (proud) {
      const pier=Math.min(.75,w*.11);
      raised(sink,e,a,z,{y0:Math.min(y0,floor)-.3,top,up,d:proud,code,colour,coping:pal.coping,seed,open:{s:(a+z)/2,w:z-a-pier*2,y:head+.05}});
      // Stone to the height of the sills on the piers.
      for (const [l,r] of [[a,a+pier],[z-pier,z]]) cladPier(B,F,l-.04,r+.04,y0-.3,y0+.95,0,proud+.06,own.colour,own.code,seed);
      box(T,F,a-.09,z+.09,up-.34,up-.2,proud,proud+.16,pal.coping,PAINT,'b');
      if (proud>.4) sink.colliders.push(...[[a,a+pier],[z-pier,z]].map(([l,r])=>({type:'prism',ring:[[l,0],[r,0],[r,proud],[l,proud]].map(([s,o])=>e.at(s,o)),y0:y0-1,y1:up,kind:'building'})));
    } else copingEdge(sink,{F:(s,y,o)=>F(b.s0+s,y,o),len:w},top,pal.coping);
    const s=shopSign(sink,G,{s0:a+.35,s1:z-.35,head:head+.1,y1:up-(proud?.4:.24),y0,t,seed,k:seed+i*31,old:false,trim:pal.coping,wall:proud?colour:pal.wall,reach:open>1.6?1.15:0,mix:[0,H>6?0:t?22:40,48],bare:true,size:Math.max(1,Math.min(2.3,(up-head)/1.9))});
    if (s.cover || proud>.4) continue;
    // A thin metal shade on the plainer shops.
    box(T,F,b.s0+.4,b.s1-.4,head-.02,head+.13,0,Math.min(1.2,proud+.95),pal.coping,METAL,'b');
  }
  for (const [i,b] of bays.entries()) if (i) {
    const [x,z]=e.at(b.s0,.12);
    sink.instance('bldgWallPack',x,Math.min(top-.35,heads+.55),z,Math.atan2(e.nx,e.nz));
  }
  void L;
}
export {DEPTH};
