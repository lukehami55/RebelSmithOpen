// Mid-rise, office and tower blocks with shader-drawn window grids, plus parking decks.
import {ringEdges,wallQuad,facadeQuad,flatRoof,copingEdge,rooftopUnits,roofBox,roofSpots,cap} from './flat.js';
import {pane,OPEN} from './openings.js';
import {gradeAlong} from './site.js';
import {box} from './mesh.js';
import {FADE} from './shell.js';
import {WALL,ROOF,FINISH,rgb,scale,mix,luminance} from './style.js';
import {groundAtFront,mainFront} from './retail.js';
import {lettering,ownName} from './signs.js';
import {recipeById} from '../brands/catalogue.js';
import {sign} from '../brands/pieces.js';
import {placeSiteSign} from '../brands/site-sign.js';
import {area,centroid,inside,offset} from './poly.js';
import {raisedDecks,wallTop} from './massroof.js';

export function baseGround(p,tile,plan) {
  const parent=p.b.part?plan?.byId.get(p.b.parentId):null;
  const ring=parent?.reg.ring ?? p.reg.ring,g=gradeAlong(tile,ring);
  return {...g,parent};
}

export function buildHighrise(sink,p,tile,plan,ctx) {
  const {reg,seed}=p,ring=reg.ring,s=p.finish,{random}=p,g=baseGround(p,tile,plan),edges=ringEdges(ring,p);
  const floor=Math.max(groundAtFront(tile,edges,g)+.05,g.hi-1.5),min=p.b.minHeight || 0,y0=floor+min;
  const top=Math.max(y0+2.6,p.b.part?floor+(p.massing.height ?? 12):wallTop({...p,massing:{...p.massing,height:p.massing.height ?? 12,seen:Boolean(p.f.seen)}},floor)),height=top-floor,parapet=height>30?1.2:.9,roofY=top-parapet;
  const A=Math.abs(area(ring)),fs=s.style+s.clad*16;
  const ground=min<1.5,podium=ground && height>9?Math.min(5.2,height*.4):0,code=s.code;
  const bodyTop=roofY-.1,levels=Math.max(1,Math.round((bodyTop-y0-podium)/s.floorH)),fh=(bodyTop-y0-podium)/levels;
  const {baseCode,baseColour}=s,roof=s.roof.colour;
  flatRoof(sink,{ring,holes:p.b.holes ?? [],y:roofY,parapet,code:s.roof.code,colour:roof,coping:scale(s.colour,.55),seed,frame:reg.frame,inner:scale(s.colour,.75),thick:Math.min(.35,Math.sqrt(A)*.04)});
  const front=mainFront(edges);
  for (const e of edges) {
    if (ground) wallQuad(sink,e,0,e.len,g.lo-.6,y0,WALL.concrete,rgb('#8a867f'),seed,{top,floor:y0});
    if (podium) streetLevel({sink,p,e,y0,podium,baseCode,baseColour,random,seed,s,main:e===front,tile,top});
    facadeQuad(sink,e,0,e.len,y0+podium,bodyTop,{floorH:fh,bay:s.bay,style:fs,colour:s.colour,seed});
    wallQuad(sink,e,0,e.len,bodyTop,top,s.style===3?WALL.panel:code,s.style===3?scale(s.colour,.6):s.colour,seed,{top,floor:y0});
    copingEdge(sink,e,top,scale(s.colour,.5),{h:.28,o:.05});
    if (podium) {
      box(sink.buf('bldgTrim','all',false),e.F,-.1,e.len+.1,y0+podium-.18,y0+podium+.16,0,.16,mix(baseColour,[.6,.58,.54],.3),[FINISH.concrete,0],'b');
    }
    if (s.residential && s.style===8 && e.len>6 && height<75) towerBalconies(sink,e,y0+podium,fh,levels,s,random);
    if (s.style===4 && e.len>4) piers(sink,e,y0+podium,bodyTop,s);
  }
  for (const h of p.b.holes ?? []) {
    const r=area(h)>0?h.slice().reverse():h;
    for (const e of ringEdges(r)) facadeQuad(sink,e,0,e.len,y0,top,{floorH:fh,bay:s.bay,style:fs,colour:s.colour,seed});
  }
  if (!ground) cap(sink.buf('bldgTrim'),ring,[],y0,scale(s.colour,.6),[FINISH.concrete,0],false);
  // Plant: a screened penthouse on taller blocks, units on the rest.
  const avoid=p.b.part?[]:raisedDecks(sink,p,{y0:roofY,code,colour:s.colour,roof:s.roof,facade:{floorH:s.floorH,bay:s.bay,style:fs}});
  const plant=avoid.length?null:penthouse(p,height);
  if (plant) {
    roofBox(sink,p,plant.u,plant.v,plant.w,plant.d,roofY,top+plant.rise,plant.code,plant.colour,scale(roof,.9),ROOF.gravel,seed);
    avoid.push([plant.u,plant.v,Math.hypot(plant.w,plant.d)/2+1.2]);
  }
  rooftopUnits(sink,p,ring,roofY,random,{per:210,max:12,size:1.25,avoid});
  const name=ownName(p),brand=p.brand?recipeById(p.brand):null;
  if (name && front && front.len>8 && ground) {
    // Hotels carry their name at the parapet, other blocks over the door.
    if (brand) sign(sink,front.F,front.len/2,top-1.35,1,brand.text || name,{ink:brand.ink,panel:brand.panel,maxW:front.len*.5,o:.1});
    else lettering(sink,front.F,front.len/2,height>14?y0+podium+.2:top-.95,height>14?.8:.5,name,luminance(s.colour)>.3 && height<=14?[.05,.05,.06]:[.9,.89,.86],front.len*.5,.12);
  }
  if (p.number && front && ground && podium) lettering(sink,front.F,front.len/2+Math.min(3.4,front.len*.3),y0+2.6,.34,p.number,luminance(baseColour)>.25?[.05,.05,.06]:[.85,.84,.8],2.2,.06);
  if (ground && !p.b.part && height<40) placeSiteSign(sink,p,tile,ctx);
  sink.colliders.push({type:'prism',ring:ring.map(q=>q.slice()),y0:ground?g.lo-1:y0,y1:top,kind:'building'});
}

/** Screened plant on taller blocks: shared with the far shell. */
export function penthouse(p,height) {
  const {reg}=p,ring=reg.ring,c=centroid(ring);
  if (Math.abs(area(ring))<260 || height<16 || !inside(...c,ring)) return null;
  const [u,v]=reg.frame.local(...c),w=Math.min((reg.box[2]-reg.box[0])*.4,20),d=Math.min((reg.box[3]-reg.box[1])*.4,14);
  if (![[1,1],[1,-1],[-1,1],[-1,-1]].every(([a,b])=>{const q=reg.frame.world(u+a*w/2,v+b*d/2);return inside(q[0],q[1],ring);})) return null;
  return {u,v,w,d,rise:2.2+Math.min(3,height*.03),code:(p.seed&1)?WALL.metal:WALL.panel,colour:mix(p.finish.colour,[.4,.4,.4],.5)};
}

// Lobby, shopfronts and service doors at the sidewalk.
function streetLevel({sink,p,e,y0,podium,baseCode,baseColour,random,seed,s,main,tile,top}) {
  wallQuad(sink,e,0,e.len,y0,y0+podium,baseCode,baseColour,seed,{top,floor:y0});
  if (e.len<3.5) return;
  const [mx,mz]=e.at(e.len/2,3);
  if (tile.surfaceAt?.(mx,mz)==='building') return;
  const head=podium-.95,quiet=e.role==='rear',n=Math.max(1,Math.round(e.len/(s.residential?5.2:4.6))),w=e.len/n;
  // Street-level names only for what trades at street level.
  const mid=Math.floor(n/2),street=(p.biz?.tenants ?? []).filter(t=>t.food || t.brand),shops=!s.residential && ((p.seed&3)<2 || street.length>0),held=[];
  street.slice(0,n-1).forEach((t,k)=>{held[k>=mid?k+1:k]=t;});
  for (let i=0;i<n;i++) {
    const c=w*(i+.5),gw=w-1.1;
    if (gw<1) continue;
    if (quiet) {
      if (i%4===1) pane(sink,e.F,c,y0+.03,Math.min(3,gw),Math.min(3.1,head),OPEN.dock,[.4,.4,.39],seed+i&255,.15);
      else if (i%4===3) pane(sink,e.F,c,y0+.03,1,2.15,OPEN.service,[.1,.1,.1],seed,.08);
      continue;
    }
    if (main && i===mid) {
      pane(sink,e.F,c,y0+.02,Math.min(3.6,gw),head,OPEN.entrance,s.frame,seed,.35);
      box(sink.buf('bldgTrim'),e.F,c-Math.min(3,gw*.75),c+Math.min(3,gw*.75),y0+Math.min(3.3,head+.1),y0+Math.min(3.55,head+.35),0,1.9,[.07,.07,.07],[FINISH.metal,0],'b');
      continue;
    }
    const sill=s.residential && random()<.5?.7:.12;
    pane(sink,e.F,c,y0+sill,gw,head-sill,s.residential?OPEN.lobby:shops && e.role!=='side'?OPEN.store:OPEN.lobby,s.frame,(seed+i*11)&255,.25);
    if (main && shops && held[i]) lettering(sink,e.F,c,y0+head+.2,.42,held[i].text,luminance(baseColour)>.3?[.05,.05,.06]:[.85,.83,.78],gw*.9,.1);
  }
}
function towerBalconies(sink,e,y0,fh,levels,s,random) {
  const n=Math.max(1,Math.round(e.len/s.bay)),w=e.len/n,b=sink.buf('bldgTrim','all',true),near=sink.buf('bldgTrim','all',false);
  const odd=Math.floor(random()*3);
  for (let i=0;i<n;i++) {
    if ((i+odd)%3) continue;
    const c=w*(i+.5);
    for (let k=levels>1?0:1;k<levels;k++) {
      const y=y0+k*fh;
      box(b,e.F,c-w*.46,c+w*.46,y-.16,y+.02,0,1.4,[.45,.44,.42],[FINISH.concrete,0],'b');
      box(near,e.F,c-w*.46,c+w*.46,y+.1,y+1.05,1.34,1.38,[.16,.19,.2],[FINISH.glass,0],'');
      for (const q of [c-w*.46,c+w*.46-.04]) box(near,e.F,q,q+.04,y+.1,y+1.05,.02,1.36,[.16,.19,.2],[FINISH.glass,0],'bf');
    }
  }
}
function piers(sink,e,y0,y1,s) {
  const n=Math.max(1,Math.round(e.len/s.bay)),b=sink.buf('bldgTrim'),w=e.len/n;
  for (let i=0;i<=n;i++) box(b,e.F,Math.max(-.02,w*i-.2),Math.min(e.len+.02,w*i+.2),y0,y1,0,.3,s.colour,[FINISH.concrete,0],'bd');
}

export function buildParking(sink,p,tile) {
  const {reg,seed,random}=p,ring=reg.ring,g=gradeAlong(tile,ring),edges=ringEdges(ring,p),floor=g.mean;
  const levels=Math.max(1,p.massing.storeys),seen=p.obs?.good?p.obs.ground+p.f.height-floor:0,fh=seen>2.5?seen/levels:3.2,top=floor+levels*fh+1.05,roofY=top-1.05,{colour,roof}=p.finish;
  if (Math.abs(area(ring))<220 || levels<2 && Math.abs(area(ring))<600) {levelDeck();return;}
  levelDeck();
  function levelDeck() {
    flatRoof(sink,{ring,holes:p.b.holes ?? [],y:roofY,parapet:1.05,thick:.22,code:roof.code,colour:roof.colour,coping:scale(colour,.9),seed,frame:reg.frame,inner:colour});
    const front=mainFront(edges);
    for (const e of edges) {
      wallQuad(sink,e,0,e.len,g.lo-.6,floor,WALL.concrete,colour,seed,{top,floor});
      facadeQuad(sink,e,0,e.len,floor,roofY,{floorH:fh,bay:8.4,style:6+48,colour,seed});
      wallQuad(sink,e,0,e.len,roofY,top,WALL.concrete,colour,seed,{top,floor});
      const b=sink.buf('bldgTrim','all',false),n=Math.max(1,Math.round(e.len/8.4));
      for (let i=0;i<=n;i++) box(b,e.F,e.len*i/n-.3,e.len*i/n+.3,floor-.5,top-.4,0,.14,scale(colour,1.06),[FINISH.concrete,0],'bd');
      if (e===front && e.len>9) {
        pane(sink,e.F,e.len/2,floor+.02,7,2.6,OPEN.dock,[.015,.015,.015],seed,.3);
        lettering(sink,e.F,e.len/2,floor+2.75,.5,'PARKING',[.85,.84,.8],6,.2);
      }
    }
    // Stair towers.
    for (const q of roofSpots(ring,reg.frame,random,{count:2,margin:4})) roofBox(sink,p,q.u,q.v,5,4,roofY,top+2.6,WALL.concrete,colour,rgb('#77736c'),ROOF.gravel,seed);
    sink.colliders.push({type:'prism',ring:ring.map(q=>q.slice()),y0:g.lo-1,y1:roofY,kind:'building'});
  }
}
export {offset,streetLevel,towerBalconies,piers};
