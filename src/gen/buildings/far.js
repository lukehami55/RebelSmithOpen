import {publicRows,entryTower} from './town-fronts.js';
import {falseFront} from './false-front.js';
// Far shells: the recipe's own massing and finishes with nothing that is under a pixel
// beyond 600 m. Same roofs, eaves, walls and colours as the near shell.
import {Sink,polygon} from './mesh.js';
import {createContext} from './context.js';
import {planBuildings,hydrate,isSlab} from './plan.js';
import {floorsFor,SIDE} from './houseplan.js';
import {placement} from './shell.js';
import {envelope,planeAt,polygonRoof} from './roof.js';
import {wallFaces} from './faces.js';
import {unitCuts} from './types.js';
import {gradeAlong,houseFloor} from './site.js';
import {settle} from './house.js';
import {ringEdges,facadeQuad,cap,deckCap} from './flat.js';
import {whole} from './fronts.js';
import {groundAtFront,hallFloor,retailRoof} from './retail.js';
import {longCover,farLongCover} from './long-cover.js';
import {busySide,mainstreetMass,frontCount,frontCuts} from './mainstreet.js';
import {touchesWall} from './public-wall.js';
import {cutFace} from './corner-shop.js';
import {blockPitch,measuredPitch,pitchStyle,pitchedSolids,roofLevels,wallTop} from './massroof.js';
import {WALL,ROOF,scale,mix} from './style.js';
import {apartmentSolids} from './apartment.js';
import {flatBays,flatRelief,lowerFloors,walkAt} from './flats.js';
import {bodyLevels,penthouse,crownOf,drawWaterTank,podiumHeight} from './highrise.js';
import {mansard} from '../brands/pieces.js';
import {area,cleanRing,inside,offset,segmentDistance} from './poly.js';
import {farParts,farPortal,farStore} from './parts.js';
import {buildBellTower,buildGlasshouse,farCampusWall,farFront,pitchedCampus,roofTower} from './campus-build.js';
import {blockAt,doorLevel,gate,gateOn,mallRoof,skylit,storeFronts} from './mall.js';
import {garden,gardenEnd} from './garden.js';
import {arrival} from './arrival.js';
import {mainFront} from './frontage.js';
import {stripFar,stripForm} from './stripfront.js';
import {bodyWall,massesOf} from './bodyform.js';
import {shedFields,shedScheme} from './shedwall.js';
import {recipeById} from '../brands/catalogue.js';
import earcut from 'earcut';
import {farSkyways} from './skyways.js';
import {tradeTop,stationShell} from './trades.js';
import {isSchool,schoolRows} from './classrooms.js';
import {worshipHall} from './worship-plan.js';
import {worshipTops} from './worship-tops.js';
import {headroom} from './covers.js';
import {farTank} from './tanks.js';

// What each covering averages to once its courses are below a pixel (see shaders/wall.js and roof.js).
const MORTAR=[.36,.34,.31];
export function farWall(code,c) {
  if (code===WALL.brick) return c.map((v,k)=>(v*.94*.86+(MORTAR[k]*.7+v*.3)*.14)*.975);
  const k={[WALL.lap]:.92,[WALL.stucco]:.97,[WALL.batten]:.965,[WALL.stone]:.9,[WALL.shake]:.9,[WALL.eifs]:.95,[WALL.metal]:.93,[WALL.tilt]:.95,[WALL.block]:.93,[WALL.concrete]:.95,[WALL.panel]:.95}[code] ?? .95;
  return scale(c,k);
}
export function farRoof(code,c) {
  return scale(c,{[ROOF.shingle]:.945,[ROOF.tile]:.83,[ROOF.seam]:.95,[ROOF.membrane]:.965,[ROOF.gravel]:.98}[code] ?? .95);
}
const wingTone=p=>c=>farRoof(p.finish.roof?.code,c);
const byte=v=>Math.max(0,Math.min(255,Math.round(v*255)));
const PLAIN=[0,0,0,0],ROOFED=[0,0,0,2],PANEL=[0,0,0,3];

function wall(sink,F,pts,colour,win,su,sv,u0=0) {
  polygon(sink.buf('bldgFar','far',false),pts.map(([s,y])=>F(s,y)),colour,(_,i)=>[(pts[i][0]-u0)*su,pts[i][1]*sv],win);
}
function roofFacets(sink,place,pieces,colour) {
  const b=sink.buf('bldgFar','far',false);
  for (const q of pieces) {
    if (Math.abs(area(q.poly))<.8) continue;
    const pts=q.poly.map(([u,v])=>place.at(u,v,planeAt(q.plane,u,v)));
    // Positive plan area is clockwise from above.
    polygon(b,pts.reverse(),colour,null,ROOFED);
  }
}
/** Walls and roof of solids. o: {place, solids, base, role(side), colour(role,solid), split(role,solid) -> {y,above} where a wall changes, floors(solid), fh, spacing(role)} */
function shell(sink,o) {
  const {place,solids,base}=o;
  for (const face of wallFaces(solids)) {
    const F=place.face(face.line),s=solids[face.solid],role=o.role(face.side),n=o.floors(s),fh=o.fh;
    for (const q of o.units?face.spans.flatMap(v=>byUnit(v,o.units(face))):face.spans) {
      const b0=q.ground?base:q.b0-.05,b1=q.ground?base:q.b1-.05,len=q.s1-q.s0,level=Math.abs(q.t0-q.t1)<.05;
      const colour=q.skin?farWall(q.skin.code ?? o.code,q.skin.wall):o.colour(role,s),low=Math.min(q.t0,q.t1),top=Math.min(low,n*fh+.3);
      const spacing=o.spacing(role),bays=Math.max(1,Math.round((len-Math.min(1.5,len*.28)-.4)/spacing)),bay=len/bays;
      const width=o.window(role),win=q.ground && len>2 && n>0?[byte(Math.min(.8,width/bay)),byte(1.45/fh),byte(.72/fh),1]:PLAIN;
      if (q.ground && top>.9) {
        const foot=q.skin?.wainscot,two=q.skin?(foot?{y:foot.height,above:colour}:null):o.split?.(role,s),cut=two?.y;
        if (cut<top) {
          wall(sink,F,[[q.s0,b0],[q.s1,b1],[q.s1,cut],[q.s0,cut]],foot?farWall(foot.code,foot.colour):colour,win,bays/len,1/fh,q.s0);
          wall(sink,F,[[q.s0,cut],[q.s1,cut],[q.s1,level?q.t1:top],[q.s0,level?q.t0:top]],two.above,win,bays/len,1/fh,q.s0);
        } else wall(sink,F,[[q.s0,b0],[q.s1,b1],[q.s1,level?q.t1:top],[q.s0,level?q.t0:top]],colour,win,bays/len,1/fh,q.s0);
        if (!level) wall(sink,F,[[q.s0,top],[q.s1,top],[q.s1,q.t1],[q.s0,q.t0]].filter((v,i,a)=>Math.hypot(v[0]-a[(i+3)%4][0],v[1]-a[(i+3)%4][1])>.02),q.skin && !o.gabled?colour:o.gable?.(s) ?? colour,PLAIN,0,0);
      } else {
        // Wall over a lower roof goes on in what it is beside that roof.
        const two=o.split?.(role,s),c=level?(two && low>two.y+.3?two.above:colour):o.gable?.(s) ?? colour;
        wall(sink,F,[[q.s0,b0],[q.s1,b1],[q.s1,q.t1],[q.s0,q.t0]].filter((v,i,a)=>Math.hypot(v[0]-a[(i+3)%4][0],v[1]-a[(i+3)%4][1])>.02),c,PLAIN,0,0);
      }
    }
  }
}

// A stretch of wall in the skins of the units along it.
function byUnit(q,units) {
  if (!q.ground || !units.length) return [q];
  if (Math.abs(q.t0-q.t1)>.05) {const m=(q.s0+q.s1)/2;return [{...q,skin:units.find(c=>m>c.s0 && m<c.s1)?.skin}];}
  const cuts=[{s0:q.s0,s1:units[0].s0},...units,{s0:units.at(-1).s1,s1:q.s1}];
  return cuts.map(c=>({...q,s0:Math.max(q.s0,c.s0),s1:Math.min(q.s1,c.s1),skin:c.skin})).filter(c=>c.s1-c.s0>.05);
}
function farHouse(sink,p,tile) {
  const {style}=p,slab=isSlab(tile.region),site=houseFloor(tile,p.reg.ring,p.door,slab,p.raise),{floor,design:d}=settle(p,site);
  const place=placement(p.reg.frame,floor),solids=d.solids.filter((s,i)=>i===0 || !s.brow && !s.dormer && (s.porch?d.porch?.full:(s.box[2]-s.box[0])*(s.box[3]-s.box[1])>(s.decor?12:9))).map(whole),old=p.era==='old',walls=farWall(style.code,style.wall);
  // Bands of the near wall: a low skirt is mixed in by its height, brick below and siding above stay two colours.
  const wains=style.wainscot?farWall(style.wainscot.code,style.wainscot.colour):null,upper=style.accent?farWall(style.accent.code,style.accent.colour):null,gable=style.gable?farWall(style.gable.code,style.gable.colour):upper;
  const skirt=wains && style.wainscot.height<1.05?wains:null,porchRoof=d.porch?.full?d.solids.find(s=>s.porch):null;
  const lower=(role,s)=>role!=='front' && !style.wainscot?.round || !wains || style.wainscot.mass && !s.pop?walls:skirt?mix(walls,skirt,Math.min(1,style.wainscot.height/2.7)):wains;
  // Under a porch the wall lies in shade.
  const shaded=(role,s)=>role==='front' && (s.inset===null || porchRoof && !s.porch);
  shell(sink,{place,solids,code:style.code,gabled:Boolean(style.gable),units:d.units && (face=>unitCuts(d,style,face)),base:site.lo-floor-.4,fh:2.74,floors:s=>s.dormer?0:Math.max(1,Math.floor(s.storeys)),
    role:side=>side===d.front?'front':side===(d.front+2)%4?'rear':'side',
    colour:(role,s)=>{
      const c=lower(role,s);
      return shaded(role,s)?scale(c,.62):c;
    },
    split:(role,s)=>{
      const above=upper && s.eave>3.6?upper:walls,shade=shaded(role,s);
      if (above===upper) return {y:s.storeys===1.5?1.22:2.64,above};
      if (shade && s.eave>3.6) return {y:porchRoof?.eave ?? 2.75,above};
      return wains && !skirt && role==='front' && style.wainscot.height<s.eave-.3?{y:style.wainscot.height,above:shade?scale(above,.62):above}:null;
    },
    gable:s=>s.eave>3.6 && upper?upper:gable ?? walls,spacing:role=>role==='front'?(old?2.5:3.1):role==='rear'?3:(old?3.4:4.6),window:role=>role==='front'?1.45:role==='rear'?1.45:.72});
  roofFacets(sink,place,envelope(solids),farRoof(style.roofCode,style.roof));
  for (const G of d.garages ?? (d.garage?[d.garage]:[])) {
    const [x,z]=p.reg.frame.world(G.u,G.v),y=tile.height(x,z)+.02,[nx,nz]=p.reg.frame.dir(G.nu,G.nv),rx=nz,rz=-nx,o=.06,h=G.w/2;
    polygon(sink.buf('bldgFar','far',false),[[x-rx*h+nx*o,y,z-rz*h+nz*o],[x+rx*h+nx*o,y,z+rz*h+nz*o],[x+rx*h+nx*o,y+2.15,z+rz*h+nz*o],[x-rx*h+nx*o,y+2.15,z-rz*h+nz*o]],scale(style.garage,.92),null,PANEL);
  }
}

const triangulate=ring=>{
  const t=earcut(ring.flat(),null,2),out=[];
  for (let i=0;i<t.length;i+=3) out.push([ring[t[i]],ring[t[i+1]],ring[t[i+2]]]);
  return out;
};
/** Drops corners that move an outline less than `eps`. */
function coarse(ring,eps) {
  let out=cleanRing(ring,.05);
  for (;;) {
    if (out.length<=4) return out;
    let k=-1,least=eps;
    out.forEach((q,i)=>{
      const d=segmentDistance(q[0],q[1],out[(i+out.length-1)%out.length],out[(i+1)%out.length]);
      if (d<least) {least=d;k=i;}
    });
    if (k<0) return out;
    out.splice(k,1);
  }
}

function courtWalls(b,holes,base,top,colour) {
  for (const hole of holes ?? []) for (const e of ringEdges(area(hole)>0?hole.slice().reverse():hole))
    polygon(b,[e.F(0,base),e.F(e.len,base),e.F(e.len,top),e.F(0,top)],colour(e),null,PLAIN);
}

/** Ring block: walls with a window grid and a flat or polygon roof. */
function block(sink,p,o) {
  const ring=p.b.holes?.length?p.reg.ring:coarse(p.reg.ring,o.eps ?? .45),edges=ringEdges(ring,p),b=sink.buf('bldgFar','far',false);
  for (const e of edges) {
    const w=o.skip && Math.abs(e.nx*o.skip.nx+e.nz*o.skip.nz-1)<.02 && Math.abs((e.b[0]-o.skip.b[0])*e.nx+(e.b[1]-o.skip.b[1])*e.nz)<1?null:o.windows?.(e),colour=o.colour(e);
    const F=(s,y)=>e.F(s,y);
    // A big store keeps its foot, its head and its entrance block.
    const pal=o.store?.(e);
    if (pal) {
      const up=o.top-o.floor+(o.lift?.(e) ?? 0);
      farStore(b,e,{s0:0,s1:e.len,t0:up,t1:up,ground:true},{b0:o.base,b1:o.base,floor:o.floor},pal,farWall);
      const at=o.door?.(e);
      if (at) farPortal(b,{e,s:at.s,len:e.len},doorLevel(o.floor,o.ground?.(e,at.s)),o.top,pal,farWall,at.width,at.lift);
      const plot=at && gardenEnd(p,e,at.s);
      if (plot) garden(sink,p,e,plot,{floor:o.floor,top:o.top,roofY:o.top-1},true);
      const way=o.gate?.(e);
      if (way) gate(sink,e,way.s,way.w,{floor:doorLevel(o.floor,o.ground?.(e,way.s)),top:o.top,colour:pal.wall,far:true});
      continue;
    }
    const fields=e.len>=3?o.fields?.(e):null;
    if (fields) {
      wall(sink,F,[[0,o.base],[e.len,o.base],[e.len,o.floor],[0,o.floor]],colour,PLAIN,0,0);
      for (const f of fields) wall(sink,F,[[f.a,o.floor+f.lo],[f.b,o.floor+f.lo],[f.b,o.floor+f.hi],[f.a,o.floor+f.hi]],farWall(f.foot?WALL.block:p.finish.code,f.colour),PLAIN,0,0);
      continue;
    }
    if (!w || e.len<2) {wall(sink,F,[[0,o.base],[e.len,o.base],[e.len,o.top],[0,o.top]],colour,PLAIN,0,0);continue;}
    const n=Math.max(1,Math.round(e.len/w.bay)),bay=e.len/n,top=Math.min(o.top,o.floor+w.rows*w.fh+.02);
    const cuts=o.split && o.floor+o.split<top?[[o.base,o.floor+o.split,colour],[o.floor+o.split,top,o.above]]:[[o.base,top,colour]];
    for (const [y0,y1,c] of cuts) polygon(b,[F(0,y0),F(e.len,y0),F(e.len,y1),F(0,y1)],c,(_,i)=>[i%3?n:0,((i<2?y0:y1)-o.floor)/w.fh],[byte(Math.min(.94,w.w/bay)),byte(Math.min(.94,w.h/w.fh)),byte(w.sill/w.fh),w.bare?4:1]);
    if (o.top-top>.1) wall(sink,F,[[0,top],[e.len,top],[e.len,o.top],[0,o.top]],o.upper?.(e) ?? colour,PLAIN,0,0);
  }
  if (o.roofY!==undefined) {
    deckCap(b,o.wings,ring,p.b.holes ?? [],o.roofY,o.roof,ROOFED,p.reg.frame,wingTone(p));
    courtWalls(b,p.b.holes,o.base,o.top,o.colour);
  }
  return {ring,edges};
}
/** What the walls of a big store or a mall show from afar, by edge. */
function storeWalls(p) {
  const edges=ringEdges(p.reg.ring,p),stores=p.mall?storeFronts(p,edges):null,gates=[],r=p.brand?recipeById(p.brand):null,main=mainFront(edges),near=(a,b)=>a && Math.abs(a.nx*b.nx+a.nz*b.nz-1)<.02 && Math.hypot(a.at(a.len/2)[0]-b.at(b.len/2)[0],a.at(a.len/2)[1]-b.at(b.len/2)[1])<4;
  const own=e=>p.mall?blockAt(p,...e.at(e.len/2,-1)):null;
  return {store:e=>own(e)?.pal ?? p.finish.pal,lift:e=>own(e)?.lift ?? 0,
    door:e=>{const b=own(e);if (b) return near(stores.get(b),e)?{s:e.len/2}:null;return !p.mall && near(main,e) && p.door?.s!=null?{s:Math.max(6,Math.min(e.len-6,p.door.s)),width:r?.entryWidth,lift:r?.entryLift}:null;},
    gate:e=>p.mall && !own(e)?gateOn(p,e,gates):null};
}
function decks(sink,p,o) {
  for (const r of roofLevels(p)?.raised ?? []) {
    const top=p.obs.ground+r.y+.45;
    if (top<o.y0+1.4) continue;
    const ring=[[r.u-r.w/2,r.v-r.d/2],[r.u+r.w/2,r.v-r.d/2],[r.u+r.w/2,r.v+r.d/2],[r.u-r.w/2,r.v+r.d/2]].map(q=>p.reg.frame.world(...q));
    for (const e of ringEdges(ring)) {
      if (o.facade && top-o.y0>5 && r.w*r.d>110) facadeQuad(sink,e,0,e.len,o.y0,top,{floorH:(top-o.y0)/Math.max(1,Math.round((top-o.y0)/o.facade.floorH)),bay:o.facade.bay,style:o.facade.style,colour:o.facade.colour,seed:p.seed},'far');
      else wall(sink,(s,y)=>e.F(s,y),[[0,o.y0],[e.len,o.y0],[e.len,top],[0,top]],o.colour,PLAIN,0,0);
    }
    cap(sink.buf('bldgFar','far',false),ring,[],top-.45,o.roof,ROOFED,true,p.reg.frame);
  }
}

/** Sloped planes and the gable walls above the eave. */
export function pitched(sink,p,floor,pitch,style,c,covering=null) {
  const place=placement(p.reg.frame,floor);
  roofFacets(sink,place,envelope(pitch.solids),covering ?? farRoof(style.roofCode,style.roof));
  for (const face of wallFaces(pitch.solids)) for (const q of face.spans) {
    // Also what a higher roof leaves open over a lower wing.
    const [b0,b1]=[q.b0,q.b1].map(b=>Math.max(q.ground?0:b-.05,pitch.eave-.02));
    if (q.t0-b0<.05 && q.t1-b1<.05) continue;
    wall(sink,place.face(face.line),[[q.s0,b0],[q.s1,b1],[q.s1,Math.max(b1,q.t1)],[q.s0,Math.max(b0,q.t0)]].filter((v,i,a)=>Math.hypot(v[0]-a[(i+3)%4][0],v[1]-a[(i+3)%4][1])>.02),c,PLAIN,0,0);
  }
}

function farBlock(sink,p,tile,plan) {
  const {kind,finish,style,reg}=p,g=gradeAlong(tile,reg.ring),edges=ringEdges(reg.ring,p),base=g.lo-.4;
  const roof=finish.roof?farRoof(finish.roof.code,finish.roof.colour):[.2,.2,.2],front=groundAtFront(tile,edges,g);
  if (p.station) {
    const floor=front+.06,{pitch,top,code,colour}=stationShell(p,floor),c=farWall(code,colour);
    block(sink,p,{base,floor,top,roofY:pitch?undefined:top-.7,roof,colour:()=>c,eps:0});
    if (pitch) pitched(sink,p,floor,pitch,style,c);
    falseFront(sink,p,edges[p.station.edge],floor,pitch,c,true);
    return;
  }
  if (p.campus?.use==='bell') return buildBellTower(sink,p,tile,farWall);
  if (kind==='greenhouse' && p.f.area>45 && buildGlasshouse(sink,p,tile,farWall)) return;
  const hall=p.campus && kind==='school'?pitchedCampus(p,tile):null;
  if (hall) {
    const c=farWall(finish.code,finish.colour);
    for (const e of hall.edges) {
      wall(sink,(s,y)=>e.F(s,y),[[0,base],[e.len,base],[e.len,hall.floor],[0,hall.floor]],c,PLAIN,0,0);
      farCampusWall(sink,hall.face(e,.1),0,hall.floor,hall.span(e),farWall);
      if (e===hall.front && e.len>4) farFront(sink,hall.face(e,.1),{s:hall.at,main:true},{look:hall.look,top:hall.top(e),floor:hall.floor,tile,forward:hall.span(e).forward},farWall);
    }
    courtWalls(sink.buf('bldgFar','far',false),p.b.holes,base,hall.floor+hall.pitch.eave,()=>c);
    pitched(sink,p,hall.floor,hall.pitch,style,c);
    roofTower(sink,p,hall.floor,hall.pitch.eave,farWall);
    return;
  }
  // Other trades use a flat shell of their own height.
  switch (p.trade?'retail':kind) {
    case 'tower': case 'midrise': case 'office': case 'hotel': {
      const s=finish,parent=p.b.part?plan.byId.get(p.b.parentId):null,gg=parent?gradeAlong(tile,parent.reg.ring):g,floor=Math.max(p.b.part?Math.max(front,gg.hi-1.5):front+.05,gg.hi-1.5);
      const y0=floor+(p.b.minHeight || 0),pitch=blockPitch(p,floor),top=pitch?floor+pitch.eave:Math.max(y0+2.6,p.b.part?floor+(p.massing.height ?? 12):wallTop({...p,massing:{...p.massing,height:p.massing.height ?? 12,seen:Boolean(p.f.seen)}},floor)),h=top-floor;
      const ground=(p.b.minHeight || 0)<1.5,podium=podiumHeight(h,ground,s.form,p.through?.length),parapet=pitch?.35:h>30?1.2:.9,body=top-parapet-.1,fs=s.style+s.clad*16;
      const levels=bodyLevels(p,body-y0-podium,podium,s.floorH,ground),fh=(body-y0-podium)/levels,ring=coarse(reg.ring,h>40?.35:.6);
      for (const e of ringEdges(ring,p)) {
        if (ground) {
          const n=Math.max(1,Math.round(e.len/4.8)),c=farWall(s.baseCode,s.baseColour);
          if (podium) polygon(sink.buf('bldgFar','far',false),[e.F(0,base),e.F(e.len,base),e.F(e.len,y0+podium),e.F(0,y0+podium)],c,(_,i)=>[i%3?n:0,((i<2?base:y0+podium)-y0)/podium],[byte(.74),byte((podium-1.1)/podium),byte(.03),e.role==='rear'?0:4]);
          else wall(sink,(q,y)=>e.F(q,y),[[0,base],[e.len,base],[e.len,y0],[0,y0]],farWall(WALL.concrete,[.25,.24,.22]),PLAIN,0,0);
        }
        bodyWall(sink,p,e,ground && !pitch?massesOf(p,e,h):[],{y0:y0+podium,y1:body,top,far:true,height:body-y0-podium-crownOf(p,h,fh,ground),floorH:fh,bay:s.bay,style:fs,colour:s.colour,seed:p.seed});
      }
      if (pitch?.partial) cap(sink.buf('bldgFar','far',false),ring,[],top-.04,roof,ROOFED,true,reg.frame);
      if (pitch) {pitched(sink,p,floor,pitch,pitchStyle(p),farWall(s.style===3?WALL.panel:s.code,s.style===3?scale(s.colour,.6):s.colour));return;}
      deckCap(sink.buf('bldgFar','far',false),p.wings,ring,p.b.holes ?? [],top-parapet,roof,ROOFED,reg.frame,wingTone(p));
      const plant=p.b.part || roofLevels(p)?.raised.length?null:penthouse(p,h);
      if (plant?.tank) drawWaterTank(sink,p,plant,top-parapet,true);
      else if (plant) {
        const r=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>reg.frame.world(plant.u+a*plant.w/2,plant.v+b*plant.d/2));
        for (const e of ringEdges(r)) wall(sink,(q,y)=>e.F(q,y),[[0,top-parapet],[e.len,top-parapet],[e.len,top+plant.rise],[0,top+plant.rise]],farWall(plant.code,plant.colour),PLAIN,0,0);
        cap(sink.buf('bldgFar','far',false),r,[],top+plant.rise,scale(roof,.9),ROOFED,true,reg.frame);
      }
      if (!p.b.part) decks(sink,p,{y0:top-parapet,colour:farWall(s.code,s.colour),roof,facade:{floorH:s.floorH,bay:s.bay,style:fs,colour:s.colour}});
      return;
    }
    case 'apartment': {
      const floor=Math.max(front+.16,g.hi-.9),{solids,eave,ST,top,storeys}=apartmentSolids(p),{lower,upper}=finish.pal;
      const c0=farWall(lower.code,lower.colour),c1=farWall(upper.code,upper.colour),look=p.flats,split=lower===upper?Infinity:ST*lowerFloors(look,storeys);
      if (solids) {
        const place=placement(reg.frame,floor);
        shell(sink,{place,solids,base:base-floor,fh:ST,floors:()=>storeys,role:side=>side===p.front?'front':side===(p.front+2)%4?'rear':'side',colour:()=>c0,split:()=>({y:split,above:c1}),spacing:()=>3.95,window:()=>1.55,gable:()=>c1});
        roofFacets(sink,place,envelope(solids),farRoof(style.roofCode,style.roof));
      } else if (look.head==='mansard') {
        const steep=farRoof(ROOF.shingle,style.roof);
        block(sink,p,{base,floor,top:floor+top+.3,roofY:floor+eave,roof,colour:()=>c0,upper:()=>steep,windows:e=>e.len>3?{bay:3.95,fh:ST,rows:storeys-.14,w:1.55,h:1.5,sill:.7}:null});
      } else block(sink,p,{base,floor,top:floor+top,roofY:floor+eave,roof,colour:()=>c0,split,above:c1,upper:()=>split<Infinity?c1:c0,windows:e=>e.len>3?{bay:3.95,fh:ST,rows:storeys,w:1.55,h:1.5,sill:.7}:null});
      // What stands before the walls of a new block, and the open stairs and balconies set into the others.
      if (look.relief && !solids || look.hall==='open') for (const e of ringEdges(reg.ring,p)) {
        const role=e.role==='other'?'side':e.role,bays=flatBays(look,e.len,{role,at:role==='front'?walkAt(p,(e.a[0]+e.b[0])/2,(e.a[1]+e.b[1])/2,e.nx,e.nz,e.len):null});
        if (look.hall==='open') for (const b of bays) if (b.kind==='hall') wall(sink,(s,y)=>e.F(s,y,.12),[[b.s-b.w/2,floor],[b.s+b.w/2,floor],[b.s+b.w/2,floor+storeys*ST-.4],[b.s-b.w/2,floor+storeys*ST-.4]],scale(c0,.42),PLAIN,0,0);
        if (look.relief && !solids) for (const q of flatRelief(look,bays,e.len)) {
          const f=finish.pal.accents[q.i%finish.pal.accents.length],c=farWall(f.code,f.colour),y0=floor+ST-.12,y1=floor+top+.4,n=Math.max(1,Math.round((q.s1-q.s0)/3.95));
          polygon(sink.buf('bldgFar','far',false),[e.F(q.s0,y0,.55),e.F(q.s1,y0,.55),e.F(q.s1,y1,.55),e.F(q.s0,y1,.55)],c,(_,i)=>[i%3?n:0,i<2?1:storeys+.3],[byte(1.7/((q.s1-q.s0)/n)),byte(1.8/ST),byte(.45/ST),1]);
          for (const [s,k] of [[q.s0,1],[q.s1,-1]]) wall(sink,(t,y)=>e.F(s,y,k>0?t:.55-t),[[0,y0],[.55,y0],[.55,y1],[0,y1]],c,PLAIN,0,0);
        }
      }
      return;
    }
    case 'parking': {
      const floor=g.mean,levels=Math.max(1,p.massing.storeys),seen=p.obs?.good?p.obs.ground+p.f.height-floor:0,fh=seen>2.5?seen/levels:3.2,top=floor+levels*fh+1.05,c=farWall(WALL.concrete,finish.colour);
      block(sink,p,{base,floor,top,roofY:top-1.05,roof,colour:()=>c,windows:()=>({bay:8.4,fh,rows:levels,w:7.6,h:fh-1.63,sill:1.08,bare:true})});
      return;
    }
    case 'mainstreet': {
      const {edges:walls,floor,top,roofY,storeys}=mainstreetMass(p,tile),{fronts,side}=finish.main,b=sink.buf('bldgFar','far',false),ring=p.b.holes?.length?reg.ring:coarse(reg.ring,.4);
      for (const e of walls) {
        const gallery=p.gallery?.find(g=>g.i===e.i);
        const shop=(gallery || e.role==='front' || busySide(p,e) || cutFace(p,e,walls)) && e.len>2.6 && !p.auditorium && p.frontUses?.[e.i]!=='closed',n=shop?frontCount(p,e,true):1,cuts=frontCuts(p,e,n);
        for (let i=0;i<n;i++) {
          const f=fronts[gallery || e.role!=='front'?0:i%fronts.length],c=farWall(shop?f.code:side.code,shop?f.colour:side.colour),s0=cuts[i],s1=cuts[i+1],w=s1-s0,up=shop && f.look!=='bracket'?f.rise:0,head=floor+Math.min(3.35,top-floor-1.35),from=Math.max(head+.95,gallery?.y ?? -Infinity),y1=top-1;
          if (!shop || touchesWall(p,e,s0+.42,s1-.42)) {wall(sink,(s,y)=>e.F(s,y),[[s0,base],[s1,base],[s1,top],[s0,top]],c,PLAIN,0,0);continue;}
          const bays=Math.max(1,Math.round(w/6.4)),quad=(a,z,rows,win,u)=>polygon(b,[e.F(s0,a),e.F(s1,a),e.F(s1,z),e.F(s0,z)],c,(_,k)=>[k%3?u:0,k<2?(a===base?(base-floor)/(head-floor):0):rows],win);
          quad(base,head,1,[byte(.8),byte(.74),byte(.16),4],bays);
          if (storeys>1 && y1-from>1.9) {
            wall(sink,(s,y)=>e.F(s,y),[[s0,head],[s1,head],[s1,from],[s0,from]],c,PLAIN,0,0);
            quad(from,y1,storeys-1,[byte(.5),byte(.55),byte(.22),1],Math.max(1,Math.round(w/(gallery?2.65:2.1))));
            wall(sink,(s,y)=>e.F(s,y),[[s0,y1],[s1,y1],[s1,top+up],[s0,top+up]],c,PLAIN,0,0);
          } else wall(sink,(s,y)=>e.F(s,y),[[s0,head],[s1,head],[s1,top+up],[s0,top+up]],c,PLAIN,0,0);
        }
      }
      const long=longCover(p,walls,{floor,top},tile);
      if (long) farLongCover(long,(pts,c)=>polygon(b,pts,c,()=>[0,0],PLAIN));
      cap(b,ring,p.b.holes ?? [],roofY,roof,ROOFED,true,reg.frame);
      courtWalls(b,p.b.holes,base,top,()=>farWall(side.code,side.colour));
      decks(sink,p,{y0:roofY,colour:farWall(side.code,side.colour),roof});
      return;
    }
    case 'strip': case 'retail': case 'pad': case 'bigbox': case 'warehouse': case 'school': case 'civic': case 'church': case 'barn': {
      const hallUse=!p.trade && (kind==='church' || kind==='school' || kind==='civic' || kind==='warehouse');
      const floor=hallUse?hallFloor(p,tile,edges,g):kind==='barn'?g.hi+.05:front+.06;
      const hall=kind==='church' && !p.trade?worshipHall(p,g,floor):null;
      const code=kind==='church'?finish.church.code:finish.pal?.code ?? finish.code,colour=kind==='church'?finish.church.colour:finish.pal?.wall ?? finish.colour,c=farWall(code,colour);
      const shopRoof=p.brand && !p.trade && /^(pad|retail|strip|bigbox)$/.test(kind)?retailRoof(p,front+.06):null;
      if (shopRoof?.skirt) {
        const {top,skirt}=shopRoof,{y1}=skirt;
        block(sink,p,{base,floor,top,colour:()=>c,eps:0});
        mansard(sink,{ring:reg.ring,holes:p.b.holes ?? [],y0:top,...skirt,roofY:y1-.8,
          tint:farRoof(ROOF.seam,finish.tint ?? finish.pal.coping),trim:c,deck:roof,far:true});
        courtWalls(sink.buf('bldgFar','far',false),p.b.holes,base,y1-.8,()=>c);
        return;
      }
      const pitch=shopRoof?shopRoof.pitch:p.trade || kind==='warehouse' && p.b.holes?.length?null:hall?hall.pitch:kind==='barn'?steepBarn(p):measuredPitch(p,floor);
      if (hall) {
        worshipTops(sink,p,hall,{farWall,farRoof});
        if (hall.nave) {
          const place=placement(reg.frame,floor);
          shell(sink,{place,solids:pitch.solids,base:base-floor,fh:3,floors:()=>0,role:()=>'side',colour:()=>c,spacing:()=>3,window:()=>0});
          roofFacets(sink,place,envelope(pitch.solids),farRoof(style.roofCode,style.roof));
          return;
        }
      }
      const top=shopRoof?shopRoof.top:hall?floor+hall.height:p.trade?tradeTop(p,floor):pitch?floor+pitch.eave:wallTop(p,floor,kind==='warehouse'?3:3.2),shop=['strip','retail','pad'].includes(kind),parapet=kind==='bigbox'?1:kind==='warehouse'?.6:.7;
      if (p.entryTower) entryTower(sink,edges[p.entryTower.edge],p.entryTower,base,0,c,true);
      const rows=isSchool(p) && p.obs?.good?schoolRows(top-floor):publicRows(p,top-floor,Math.max(1,p.massing.storeys));
      const windows=e=>shop && e.role==='front' && e.len>4?{bay:kind==='strip'?8.5:7.2,fh:Math.max(3.6,top-floor),rows:1,w:kind==='strip'?7:6,h:2.6,sill:.15,bare:true}:
        (kind==='school' || kind==='civic') && e.len>5?{bay:3.6,fh:(top-floor-.8)/rows,rows,w:2.1,h:1.6,sill:.95,bare:true}:null;
      const covering=hall && finish.painted?farRoof(p.obs?.good && p.obs.flat?ROOF.membrane:ROOF.seam,finish.painted):roof;
      // The long front of a strip keeps its steps.
      const face=kind==='strip' && !pitch && !shopRoof?.skirt && finish.pal && !p.wharf?mainFront(edges):null,row=face?.len>=15?face:null;
      block(sink,p,{base,floor,top,roofY:pitch || p.mall?undefined:top-parapet,roof:covering,wings:p.wings,ground:(e,s)=>tile.height(...e.at(s,.4)),colour:()=>c,windows,eps:kind==='bigbox'?1.2:.5,...kind==='warehouse' && !pitch && !p.trade && !p.storage && !p.wharf?{fields:e=>shedFields(shedScheme(p),e.len,top-floor,p.seed)}:{},...kind==='bigbox' && finish.pal && !p.wharf?storeWalls(p):{},skip:row});
      if (row) stripFar(sink.buf('bldgFar','far',false),p,row,edges,{floor,top,form:stripForm(p,row,edges,{floor,top,grade:s=>tile.height(...row.at(s,.4))}),pal:finish.pal,wall:farWall,roof:farRoof});
      if (p.mall && !pitch) mallRoof(sink,p,{y:top-parapet,top,colour:finish.roof.colour,seed:p.seed,tone:q=>farRoof(finish.roof.code,q)},true);
      if (p.mall && !pitch) skylit(sink,p,(x,z)=>inside(x,z,reg.ring) && !(p.b.holes ?? []).some(h=>inside(x,z,h))?top-parapet:null,true);
      if (pitch) {
        if (p.frontScreen) falseFront(sink,p,mainFront(edges),floor,pitch,c,true);
        const seam=kind==='barn' || kind==='warehouse';
        pitched(sink,p,floor,pitch,shopRoof && finish.tint?{roofCode:ROOF.seam,roof:finish.tint}:seam?{roofCode:ROOF.seam,roof:finish.seam}:style,c,hall && finish.painted?covering:null);
      } else decks(sink,p,{y0:top-parapet,colour:c,roof:covering});
      return;
    }
    case 'canopy': {
      if (p.fuel) {
        // At this distance the narrow stripe and face resolve to one colour.
        const base=g.hi+headroom('fuel',p.massing.height),top=base+.95;
        const c=mix(finish.fuel?.fascia ?? [.75,.74,.7],finish.fuel?.stripe ?? finish.band,.32);
        block(sink,p,{base,floor:top,top,roofY:top-.14,roof,colour:()=>c});
        return;
      }
      const y=p.slips?Math.max(...reg.ring.map(([x,z])=>tile.rawHeight?.(x,z) ?? g.lo))+Math.max(3.4,Math.min(5,(p.f.height || 4.4)-1))+.4:g.hi+(p.clearHeight ?? (p.f.area>60?3.1:2.6))+.32;
      block(sink,p,{base:y-.3,floor:y,top:y,roofY:y,roof,colour:()=>[.25,.23,.2]});
      return;
    }
    case 'tank': farTank(sink,p,tile);return;
    case 'garage': case 'shed': case 'strip-garage': {
      const floor=g.hi+.04,h=kind==='shed'?2.2:2.6,W=p.reg.box[2]-p.reg.box[0],D=p.reg.box[3]-p.reg.box[1],solids=pitchedSolids(p,{eave:h,slope:Math.min(p.district.pitch,2.4/(Math.min(W,D)/2)),over:.25,cover:.9});
      const c=farWall(style.code,style.wall);
      if (solids) {
        const place=placement(reg.frame,floor);
        shell(sink,{place,solids,base:base-floor,fh:2.7,floors:()=>0,role:()=>'side',colour:()=>c,spacing:()=>3,window:()=>0});
        roofFacets(sink,place,envelope(solids),farRoof(style.roofCode,style.roof));
        return;
      }
      block(sink,p,{base,floor,top:floor+h,roofY:floor+h,roof:farRoof(style.roofCode,style.roof),colour:()=>c});
      return;
    }
    default: {
      // Ring houses, rows and triple-deckers.
      const slab=isSlab(tile.region) && kind!=='rowhouse',site=houseFloor(tile,reg.ring,p.door,slab,p.raise),floor=site.floor,n=Math.max(1,Math.round(p.massing.storeys)),flat=p.flat || kind==='rowhouse' || kind==='tripledecker';
      const measured=p.obs?.good?p.obs.eave-p.lift:0,fh=p.obs?.good && p.obs.flat?Math.max(2.5,(measured-.05)/n):kind==='house'?2.74:2.95,top=flat && measured>2.6?measured+.3:n*fh+(flat?.35:.02),c=farWall(finish.code,finish.colour);
      const {ring}=block(sink,p,{base:site.lo-.4,floor,top:floor+top,roofY:flat?floor+top-.4:undefined,roof,colour:()=>c,windows:e=>e.len>2 && e.role!=='side'?{bay:kind==='house'?3:1.9,fh,rows:n,w:1.1,h:1.5,sill:.7}:null});
      if (!flat) {
        const local=ring.map(q=>reg.frame.local(...q)),span=Math.min(reg.box[2]-reg.box[0],reg.box[3]-reg.box[1]),r=polygonRoof(local,top,Math.min(p.district.pitch,3.1/(span/2)),p.district.over,triangulate,offset);
        roofFacets(sink,placement(reg.frame,floor),r.pieces,farRoof(style.roofCode,style.roof));
      }
    }
  }
}
function steepBarn(p) {
  const eave=Math.max(3.6,p.massing.height*.68);
  const solids=pitchedSolids(p,{eave,slope:.42,over:.35,cover:.9,maxRise:5});
  return solids && {solids,eave:Math.min(...solids.map(s=>s.eave))};
}

/** Distant shells of the tile's own buildings. `tile` needs vectors, region and height (or rawHeight). */
export function generateFarBuildings(input) {
  const tile=input.height?input:{...input,height:input.rawHeight,buildingPlan:input.buildingPlan};
  const plan=input.buildingPlan ?? planBuildings(input),sink=new Sink(),classes={},errors=[];
  for (const recipe of plan.buildings) {
    if (!recipe.owned || recipe.kind==='shed' && recipe.f.area<14) continue;
    const before=sink.counts().far,p=hydrate(recipe);
    try {
      if (p.parts) farParts(sink,p,tile,{farWall,farRoof});else if (p.design) farHouse(sink,p,tile);else farBlock(sink,p,tile,plan);
      arrival(sink,p,tile,true);
    } catch (error) {errors.push(`far ${p.id} ${p.kind}: ${error.stack ?? error}`);}
    const c=classes[p.kind] ??= {count:0,far:0};
    c.count++;c.far+=sink.counts().far-before;
  }
  try {farSkyways(sink,tile,plan);} catch (error) {errors.push(`far skyways: ${error.stack ?? error}`);}
  const {meshes}=sink.output();
  return {meshes,instances:[],colliders:[],meta:{classes,errors}};
}
export {createContext,SIDE,floorsFor,area};
