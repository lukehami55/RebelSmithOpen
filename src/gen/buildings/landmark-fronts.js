// The landmarks of a street of shops: the theatre with its marquee and upright sign, and the old bank on its corner. A hall or a banking room is one
// high room behind one door, so its walls are no row of shops. What a building is comes from its own name or its mapped use together with its
// size, never from a list of places; in doubt it stays the plain building it was.
import {wallQuad,copingEdge} from './flat.js';
import {pane,casing,OPEN} from './openings.js';
import {box,polygon} from './mesh.js';
import {ownName,lettering,against} from './signs.js';
import {FADE} from './shell.js';
import {WALL,FINISH,rgb,scale,mix} from './style.js';
import {drawSign,recordSign} from '../brands/pieces.js';
import {Face,band as region} from '../brands/fit.js';
import {touchesWall} from './public-wall.js';
import {isHall} from './street-wall.js';

const PAINT=[FINISH.paint,0],STONE=[FINISH.concrete,0],SIGN=[FINISH.sign,0],LAMP=[FINISH.lamp,0],WARM=[1,.82,.52];
const VENUE=/^(theatre|theater|cinema|theatre_venue|movie_theater|performing_arts_theater|auditorium|music_venue)$/;
const BANK=/^(bank|bank_or_credit_union|bank_credit_union)$/,BANKED=/\b(bank|savings|trust co(mpany)?)\b/i,NO_BANK=/\bbank (street|st|ave(nue)?|road|rd|barn|lofts?|apartments?|block)\b|\b(food|blood|river|west|left|right|piggy) bank\b/i;
const size=p=>{const [u0,v0,u1,v1]=p.reg.box ?? [0,0,0,0];return {long:Math.max(u1-u0,v1-v0),wide:Math.min(u1-u0,v1-v0)};};
const has=(p,test)=>p.biz?.tenants?.find(t=>test.test(t.place?.category ?? '') && t.place.confidence>=.75);

/** The name over the marquee of a building that is a theatre by name and by its size, or ''. */
export function theatreName(p) {
  const {long}=size(p),hall=name=>isHall(name,p.b.area,long,p.massing?.height);
  const own=hall(p.b.name)?ownName({b:p.b}).split(/\s+\/\s+/)[0]:'';
  if (own) return own;
  const t=has(p,VENUE);
  return t && hall(t.text) && p.biz.tenants.length<4?t.text:'';
}

/** The name for a marquee over one bay of a building with several shops, where this one is its theatre: by its own name and use, and with room for a hall. */
export function bayHall(p,t) {
  if (!t?.text || t.brand || !VENUE.test(t.place?.category ?? '') || !(t.place.confidence>=.75)) return '';
  return isHall(t.text,p.b.area,size(p).long,p.massing?.height)?t.text:'';
}

/** The kind of front an old bank has, 'brick', 'temple' or 'deco', or ''. Only for the corner building of a street wall that is a bank's own. */
export function bankFront(p) {
  if (p.kind!=='mainstreet' || p.parts || p.b.parts?.length || p.trade || p.wharf || p.gallery || !p.corner?.length) return '';
  const {long,wide}=size(p),h=p.massing.height,year=p.f?.year || p.built?.year || 0,tenants=p.biz?.tenants ?? [];
  if (p.b.area<130 || p.b.area>900 || wide<8 || wide>24 || long>42 || long>wide*3.4 || h<6 || h>16 || p.massing.storeys>4 || year>1948 || p.f.lot?.parking>.3) return '';
  const named=(p.b.kind==='bank' || BANKED.test(p.b.name ?? '')) && !NO_BANK.test(p.b.name ?? '') && tenants.filter(t=>!BANK.test(t.place?.category ?? '')).length<2,t=has(p,BANK);
  if (!named && !(t && tenants.length===1)) return '';
  if (year) return year<1905?'brick':year<1929?'temple':'deco';
  const dry=/california|desert|florida|texas/.test(p.f.region?.biome),k=p.seed%10;
  return k<(dry?3:4)?'brick':k<(dry?6:8)?'temple':'deco';
}

/** Wall of a building with one room behind it: its front with the door, its other walls, or one that is shut. */
export function hallWall(sink,p,e,f,o) {
  if (p.auditorium.bank) bankWall(sink,p,e,f,o);
  else theatreWall(sink,p,e,f,o);
}

// A single lobby and marquee serve the volume of the auditorium. Keep
// its dark room closed, even where a sidewalk continues along the wall.
function theatreWall(sink,p,e,f,{floor,top,grade,open,seed}) {
  const T=sink.buf('bldgTrim'),ink=scale(f.shop,.7),header=Math.min(top-.46,floor+3.62),name=e.i===p.auditorium.edge?theatreName(p):'';
  wallQuad(sink,e,0,e.len,floor,top,f.code,f.colour,seed,{top,floor});
  copingEdge(sink,e,top,f.trim);
  if (open<1.25 || e.len<3 || p.frontUses?.[e.i]==='closed') return;
  blindBays(sink,p,e,f,{from:header+(name?1.55:.55),top});
  if (e.i!==p.auditorium.edge) {
    if (e.len>8 && !touchesWall(p,e,e.len/2-1,e.len/2+1)) {
      const s=e.len/2,y=Math.max(floor-.5,grade(s)+.04);
      pane(sink,e.F,s,y,1.65,2.28,OPEN.service,ink,seed,.13);
      box(T,e.F,s-1.04,s+1.04,y+2.36,y+2.49,0,.85,f.trim,PAINT,'b');
    }
    return;
  }
  const s=p.auditorium.s,w=Math.min(s-.28,e.len-s-.28,4.6),y=Math.max(floor-.48,grade(s)+.04);
  pane(sink,e.F,s,y,2.4,2.7,OPEN.entrance,ink,seed,.19);
  for (const dir of [-1,1]) if (w>2) pane(sink,e.F,s+dir*(w+1.28)/2,y+.3,w-1.36,2.4,OPEN.lobby,ink,seed,.19);
  if (p.entryCovers?.length || header-y<3.1) return;
  if (name) {marquee(sink,p,e,{s,w,y:header-.35,depth:Math.min(open-.3,2.9),top,name,seed});return;}
  const depth=Math.min(open-.3,2.2);
  box(T,e.F,s-w,s+w,header-.55,header,0,depth,ink,PAINT,'b');
  box(T,e.F,s-w,s+w,header,header+.11,0,depth+.06,f.trim,STONE,'bd');
  const title=ownName({b:p.b}).split(/\s+\/\s+/)[0] || p.biz?.tenants?.find(t=>/theat|cinema/.test(t.place?.category))?.text;
  if (title) {
    const q=new Face(e).place(title,[region(s-w+.12,s+w-.12,header-.52,header-.02,{o:depth+.018})],{h:.36,min:.13});
    if (q) drawSign(sink,e.F,q,{ink:[.94,.88,.68]});
  }
}

const TUBES=['#a02a24','#1f3f6a','#2a5a44','#6a2a3a','#3a3134'].map(rgb),BOARD=[.86,.83,.74];
/** The canopy over the walk with a lit board on its three faces, bulbs under it, and the upright sign that is read from down the street. */
export function marquee(sink,p,e,{s,w,y,depth,top,name,seed}) {
  const T=sink.buf('bldgTrim','all',false),colour=TUBES[seed%TUBES.length],y1=y+1.25,F=e.F;
  box(T,F,s-w,s+w,y,y1,0,depth,colour,PAINT,'b');
  // The board stands a hand's width proud of its frame; it and the row of bulbs along either edge light up in the evening.
  box(T,F,s-w+.22,s+w-.22,y+.2,y1-.2,depth,depth+.05,BOARD,SIGN,'b');
  for (const side of [-1,1]) {
    const at=s+side*w,[a,b]=side<0?[at-.05,at]:[at,at+.05];
    box(T,F,a,b,y+.2,y1-.2,.35,depth-.2,BOARD,SIGN,side<0?'r':'l');
  }
  for (const v of [y+.03,y1-.09]) box(T,F,s-w-.03,s+w+.03,v,v+.06,.1,depth+.08,WARM,LAMP,'b');
  const N=sink.near('bldgTrim',FADE.trim),n=Math.max(2,Math.round(w*1.6));
  for (let i=0;i<n;i++) for (const o of depth>1.6?[.3,.72]:[.5]) {const c=s-w+2*w*(i+.5)/n;box(N,F,c-.09,c+.09,y-.04,y,depth*o-.09,depth*o+.09,WARM,[FINISH.lamp,FADE.trim],'u');}
  const face=new Face(e),q=face.place(name,[region(s-w+.3,s+w-.3,y+.24,y1-.24,{o:depth+.065})],{h:.5,min:.16});
  if (q) drawSign(sink,F,q,{ink:[.05,.04,.04]});
  upright(sink,p,e,{s,y0:y1+.45,y1:Math.min(top+1.1,y1+8.5),name,colour});
}
function upright(sink,p,e,{s,y0,y1,name,colour}) {
  // Only its own word stands on the upright, letter under letter: "The Bijou Theatre" is BIJOU there. A long name, or a low wall, has none.
  const word=name.replace(/\b(the|theat(?:er|re)s?|cinemas?|playhouse|company|community|historic|arts|center)\b/ig,' ').trim().split(/\s+/)[0]?.toUpperCase() ?? '',n=word.length;
  if (n<3 || n>10 || y1-y0<3.4) return;
  const pitch=Math.min(.86,(y1-y0-.7)/n),k=Math.min(.6,pitch*.74),hi=y0+n*pitch+.7,T=sink.buf('bldgTrim','all',false),F=e.F,o0=.22,o1=o0+Math.max(.8,k*1.7),half=.17;
  if (k<.26) return;
  box(T,F,s-half,s+half,y0,hi,o0,o1,colour,SIGN,'');
  box(T,F,s-half-.03,s+half+.03,y0+.06,hi-.06,o1,o1+.06,WARM,LAMP,'b');
  for (const v of [y0+.5,hi-.5]) box(T,F,s-.05,s+.05,v-.05,v+.05,0,o0,[.05,.05,.05],[FINISH.metal,0],'fb');
  const pale=against(colour,[.94,.88,.68]);
  for (const side of [1,-1]) {
    const Q=(t,v,o)=>side>0?F(s+half+o,v,(o0+o1)/2-t):F(s-half-o,v,(o0+o1)/2+t);
    for (let i=0;i<n;i++) lettering(sink,Q,0,hi-.35-(i+1)*pitch+(pitch-k)/2,k,word[i],pale,o1-o0-.12,.02,.1);
  }
  recordSign(sink,F,s-half,s+half,y0,hi,o1,0,word,'blade');
}

/** The closed wall of a hall over its lobby, as such halls were built: piers, a course over the lobby, and blind windows on their sills between. */
function blindBays(sink,p,e,f,{from,top}) {
  const T=sink.buf('bldgTrim'),high=top-.75-from;
  if (high<2.4 || e.len<6) return;
  const n=Math.max(1,Math.round((e.len-.8)/5.2)),bay=(e.len-.8)/n,rows=Math.max(1,Math.round(high/4.3)),tall=high/rows,pier=scale(f.colour,.9),deep=scale(f.colour,.62),clear=(a,b)=>!touchesWall(p,e,a,b);
  if (clear(0,e.len)) box(T,e.F,0,e.len,from-.3,from-.05,0,.12,f.trim,STONE,'bd');
  for (let i=0;i<=n;i++) {const s=.4+i*bay;if (clear(s-.34,s+.34)) box(T,e.F,s-.34,s+.34,from-.05,top-.55,0,.14,pier,PAINT,'b');}
  for (let i=0;i<n;i++) {
    const s=.4+(i+.5)*bay,w=Math.min(1.05,bay*.24);
    if (!clear(s-w-.2,s+w+.2)) continue;
    for (let k=0;k<rows;k++) {
      const y=from+k*tall+tall*.24,h=tall*.56;
      box(T,e.F,s-w,s+w,y,y+h,0,.025,deep,PAINT,'b');
      box(T,e.F,s-w-.16,s+w+.16,y-.17,y,0,.13,f.trim,STONE,'b');
      box(T,e.F,s-w-.16,s+w+.16,y+h,y+h+.24,0,.09,f.trim,STONE,'b');
    }
  }
}

const ASHLAR=['#c9c0ac','#bdb5a4','#d3cab6','#b9b3a8'].map(rgb);
/** The high room of an old bank: tall windows between piers under a deep cornice, on the front and along the second street, and one door. */
function bankWall(sink,p,e,f,{floor,top,grade,open,seed,base}) {
  const {bank:look,edge,s:at}=p.auditorium,brick=look==='brick',H=top-floor,stone=ASHLAR[seed%ASHLAR.length],T=sink.buf('bldgTrim','all',false),F=e.F;
  const code=brick?WALL.brick:WALL.stone,colour=brick?(f.code===WALL.brick?f.colour:rgb('#7a4a3c')):stone,trim=brick?mix(stone,f.trim,.25):scale(stone,1.05);
  const street=e.role==='front' || e.i===edge || p.corner?.includes(e.side) && e.role!=='other',seen=street && open>1.25 && p.frontUses?.[e.i]!=='closed' && e.len>3;
  // Behind the street walls the stone ends and plain brick goes on.
  const back=!street && !brick;
  wallQuad(sink,e,0,e.len,floor,top,back?WALL.brick:code,back?rgb('#8a6a58'):colour,seed,{top,floor});
  if (!seen) {copingEdge(sink,e,top,trim);return;}
  const deco=look==='deco',ent=deco?.5:Math.min(1.35,H*.14),y1=top-ent,door=e.i===edge;
  box(T,F,-.02,e.len+.02,base,floor+.85,0,.12,scale(stone,.9),STONE,'bd');
  if (deco) {
    box(T,F,0,e.len,top-.16,top+.06,-.02,.1,trim,STONE,'b');
    if (door && e.len>7) for (const [k,h] of [[.26,.55],[.15,1.05]]) box(T,F,at-e.len*k,at+e.len*k,top,top+h,-.32,.06,trim,STONE,'d');
  } else {
    box(T,F,-.04,e.len+.04,y1,y1+ent*.52,0,.12,trim,STONE,'b');
    box(T,F,-.3,e.len+.3,top-ent*.48,top-ent*.2,0,.34,trim,STONE,'b');
    box(T,F,-.42,e.len+.42,top-ent*.2,top+.08,0,.5,scale(trim,1.03),STONE,'b');
    const near=sink.near('bldgTrim',FADE.fine),m=Math.round(e.len/.62);
    if (m<90) for (let i=0;i<m;i++) {const s=e.len*(i+.5)/m;box(near,F,s-.1,s+.1,top-ent*.66,top-ent*.48,.1,.3,trim,[FINISH.concrete,FADE.fine],'bu');}
  }
  // One tall order of windows for a building of up to two floors; a third or fourth floor has a row of its own over it.
  const n=Math.max(1,Math.round(e.len/(brick?3.4:3.9))),bay=e.len/n,rows=Math.max(0,p.massing.storeys-2),high=Math.min(6.4,(y1-floor-1.5)*(rows?.58:.86)),clear=(a,b)=>!touchesWall(p,e,a,b),ww=Math.min(2.1,bay*.5),foot=floor+1.25;
  const dw=1.9,holds=(a,b)=>door && a<at+dw/2+.75 && b>at-dw/2-.75;
  for (let i=0;i<=n;i++) {
    const s=Math.max(.36,Math.min(e.len-.36,i*bay));
    if (!clear(s-.36,s+.36) || holds(s-.36,s+.36)) continue;
    if (deco) for (const d of [-.24,0,.24]) box(T,F,s+d-.07,s+d+.07,floor+.85,y1+.12,0,.12,trim,STONE,'bd');
    else {
      box(T,F,s-.34,s+.34,floor+.85,y1,0,brick?.12:.2,brick?scale(colour,.93):trim,brick?PAINT:STONE,'bud');
      if (!brick || i===0 || i===n) box(T,F,s-.42,s+.42,y1-.42,y1,0,brick?.17:.28,trim,STONE,'bu');
    }
  }
  const glass=[.1,.09,.08];
  for (let i=0;i<n;i++) {
    const s=bay*(i+.5),a=s-ww/2-.2,b=s+ww/2+.2;
    if (!clear(a,b)) continue;
    if (!holds(a,b) && grade(s)<foot-.3) {
      const h=high-(brick?ww/2:0);
      pane(sink,F,s,foot,ww,h,OPEN.punched,glass,(seed+i*13)&255,.24);
      casing(sink,F,s,foot,ww,h,{kind:'sill',colour:trim});
      if (brick) arch(sink,F,s,foot+h,ww/2,trim,scale(colour,.55));
      else box(T,F,s-ww/2-.2,s+ww/2+.2,foot+h,foot+h+.26,0,.12,trim,STONE,'b');
    }
    for (let k=0;k<rows;k++) {
      const from=foot+high+.7,fh=(y1-.35-from)/rows,h=Math.min(1.75,fh-.55),v=from+k*fh;
      if (h<.8) break;
      for (const d of ww>1.7?[-.55,.55]:[0]) {pane(sink,F,s+d,v,.92,h,OPEN.hung,glass,(seed+i*7+k*31)&255,.16);casing(sink,F,s+d,v,.92,h,{kind:'sill',colour:trim});}
    }
  }
  if (!door) return;
  // The door in its frame of stone, with a lamp on either side and the name of the bank over it.
  const y=Math.max(floor-.6,Math.min(floor+.3,grade(at)+.04)),dh=2.75,x0=at-dw/2,x1=at+dw/2,cap=y+dh+.75;
  pane(sink,F,at,y,dw,dh,OPEN.entrance,[.12,.1,.08],seed,.3);
  for (const [a,b] of [[x0-.5,x0-.04],[x1+.04,x1+.5]]) box(T,F,a,b,y,cap,0,.3,trim,STONE,'bd');
  box(T,F,x0-.62,x1+.62,cap,cap+.34,0,.44,trim,STONE,'b');
  box(T,F,x0-.04,x1+.04,y+dh+.02,cap,0,.16,trim,STONE,'b');
  if (look==='temple') {
    const half=dw/2+.62,B=sink.buf('bldgTrim','all',false),P=(s,v,o)=>F(at+s,v,o),t=cap+.34,r=.62;
    polygon(B,[P(-half,t,.4),P(half,t,.4),P(0,t+r,.4)],trim,null,STONE);
    for (const k of [-1,1]) polygon(B,k<0?[P(0,t+r,0),P(-half,t,0),P(-half,t,.4),P(0,t+r,.4)]:[P(0,t+r,.4),P(half,t,.4),P(half,t,0),P(0,t+r,0)],scale(trim,1.03),null,STONE);
  }
  const N=sink.near('bldgTrim',FADE.trim);
  for (const s of [x0-.27,x1+.27]) {box(N,F,s-.05,s+.05,y+1.95,y+2.05,.3,.46,[.05,.05,.05],[FINISH.metal,FADE.trim],'bf');box(N,F,s-.1,s+.1,y+2.05,y+2.42,.34,.54,WARM,[FINISH.lamp,FADE.trim],'');}
  const title=p.biz?.tenants?.find(t=>BANK.test(t.place?.category ?? ''))?.text ?? ownName({b:p.b});
  if (!title) return;
  const face=new Face(e),wall=deco?[region(.6,e.len-.6,top-1.5,top-.35,{o:.03,wall:colour,s:at})]:[region(.5,e.len-.5,y1+.02,y1+ent*.52-.02,{o:.14,wall:trim,margin:.03,s:at}),region(.5,e.len-.5,y1-.6,y1+ent*.52,{o:.22,wall:trim,margin:.03,s:at})];
  const q=face.place(title,wall,{h:deco?.5:.42,min:.2,maxW:e.len-1.2});
  if (q) drawSign(sink,F,q,{ink:[.09,.08,.07]});
}
/** A round head: glass dark in the arch, a ring of stone about it with a keystone. */
function arch(sink,F,s,y,r,trim,dark) {
  const T=sink.buf('bldgTrim','all',false),N=7,at=(k,q,o)=>{const t=Math.PI*k/N;return F(s+Math.cos(t)*q,y+Math.sin(t)*q,o);};
  polygon(T,Array.from({length:N+1},(_,k)=>at(k,r,.02)),mix(dark,[.05,.06,.07],.7),null,[FINISH.glass,0]);
  for (let k=0;k<N;k++) polygon(T,[at(k,r,.1),at(k,r+.24,.1),at(k+1,r+.24,.1),at(k+1,r,.1)],trim,null,STONE);
  box(T,F,s-.12,s+.12,y+r-.02,y+r+.42,0,.16,trim,STONE,'b');
}
