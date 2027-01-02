// Mid-rise, office and tower blocks with shader-drawn window grids, plus parking decks.
import {ringEdges,wallQuad,facadeQuad,flatRoof,copingEdge,roofBox,roofSpots,cap} from './flat.js';
import {pane,shopPane,OPEN} from './openings.js';
import {towerUse} from './finishes.js';
import {coveredAt} from './covers.js';
import {gradeAlong} from './site.js';
import {buildGarage} from '../garages/build.js';
import {box,polygon,post} from './mesh.js';
import {WALL,ROOF,FINISH,rgb,scale,mix,luminance} from './style.js';
import {awning,groundAtFront,mainFront} from './retail.js';
import {against,lettering,ownName} from './signs.js';
import {recipeById} from '../brands/catalogue.js';
import {raised,recordSign} from '../brands/pieces.js';
import {Face,band as region} from '../brands/fit.js';
import {putSign,supportedBays} from './shopfront.js';
import {shopOpening,shopGlass,shopSign} from './storefront.js';
import {area,centroid,inside,offset} from './poly.js';
import {blockPitch,emitPitch,pitchStyle,raisedDecks,wallTop} from './massroof.js';
import {lobbyBay} from './frontage.js';
import {fits,rectangle} from '../rooftop/geometry.js';
import {emitPlant} from '../rooftop/plant.js';
import {courtPrisms} from './parts-roof.js';
import {fillShops} from './shop-trades.js';
import {bodyWall,massesOf} from './bodyform.js';
import {paved,secondFront} from './corner-shop.js';
import {marquee,theatreName} from './landmark-fronts.js';

export function baseGround(p,tile,plan) {
  const parent=p.b.part?plan?.byId.get(p.b.parentId):null;
  const ring=parent?.reg.ring ?? p.reg.ring,g=gradeAlong(tile,ring);
  return {...g,parent};
}

/** Rows of windows over the podium: the planned storeys, less the one the podium is, where that gives a floor height
 *  a building has (2.3..5.5 m); else as many as the finish's floor height fills. */
export function bodyLevels(p,span,podium,floorH,ground) {
  const planned=(p.massing.storeys ?? 0)-(podium?1:0),fh=span/planned;
  return ground && planned>=1 && fh>=2.3 && fh<=5.5?planned:Math.max(1,Math.round(span/floorH));
}

export function podiumHeight(height,ground,form,corner=false) {
  if (!ground) return 0;
  if (height>9) return Math.min(5.2,height*.4);
  if ((form==='suburban' || form==='medical') && height>=7.5 || form==='punched' && corner && height>=7.4) return 3.7;
  return 0;
}

export function buildHighrise(sink,p,tile,plan,ctx) {
  const {reg,seed}=p,ring=reg.ring,s=p.finish,{random}=p,g=baseGround(p,tile,plan),edges=ringEdges(ring,p);
  const floor=Math.max(groundAtFront(tile,edges,g)+.05,g.hi-1.5),min=p.b.minHeight || 0,y0=floor+min;
  const pitch=blockPitch(p,floor);
  const top=pitch?floor+pitch.eave:Math.max(y0+2.6,p.b.part?floor+(p.massing.height ?? 12):wallTop({...p,massing:{...p.massing,height:p.massing.height ?? 12,seen:Boolean(p.f.seen)}},floor)),height=top-floor,parapet=pitch?.35:height>30?1.2:.9,roofY=top-parapet;
  const A=Math.abs(area(ring)),fs=s.style+s.clad*16;
  const ground=min<1.5,lowOffice=s.form==='suburban' || s.form==='medical';
  const podium=podiumHeight(height,ground,s.form,p.through?.length),code=s.code;
  const bodyTop=roofY-.1,levels=bodyLevels(p,bodyTop-y0-podium,podium,s.floorH,ground),fh=(bodyTop-y0-podium)/levels;
  const {baseCode,baseColour}=s,roof=s.roof.colour;
  if (pitch) emitPitch(sink,p,floor,pitch,{style:pitchStyle(p),code:s.style===3?WALL.panel:code,colour:s.style===3?scale(s.colour,.6):s.colour,seed});
  else flatRoof(sink,{ring,holes:p.b.holes ?? [],y:roofY,parapet,code:s.roof.code,colour:roof,coping:scale(s.colour,.55),seed,frame:reg.frame,inner:scale(s.colour,.75),wings:p.wings,thick:Math.min(.35,Math.sqrt(A)*.04)});
  const hall=p.b.part || p.campus?'':theatreName(p);
  let name=ownName(p);
  const front=mainFront(edges),shut=[],brand=p.brand?recipeById(p.brand):null;
  const crown=crownOf(p,height,fh,ground);
  let door=null;
  for (const e of edges) {
    const cut=crown;
    if (ground) wallQuad(sink,e,0,e.len,g.lo-.6,y0,WALL.concrete,rgb('#8a867f'),seed,{top,floor:y0});
    if (podium) {const r=streetLevel({sink,p,e,y0,podium,baseCode,baseColour,random,seed,s,main:e===front,tile,top,hall});if (e===front && r) {door=r.door;shut.push(...r.shut);if (r.named) name='';}}
    if (ground && lowOffice && !podium && e===front && bodyTop-y0>=3.15) {
      streetLevel({sink,p,e,y0,podium:bodyTop-y0,baseCode,baseColour,random,seed,s,main:true,tile,top});
    } else {
      const masses=ground && !pitch?massesOf(p,e,height):[];
      bodyWall(sink,p,e,masses,{y0:y0+podium,y1:bodyTop-cut,top,floorH:fh,bay:s.bay,style:fs,colour:s.colour,seed});
      if (e===front) for (const m of masses) shut.push([m.s0-.1,m.s1+.1,y0+podium,top+m.up+.2]);
    }
    wallQuad(sink,e,0,e.len,bodyTop-cut,top,s.style===3?WALL.panel:code,s.style===3?scale(s.colour,.6):s.colour,seed,{top,floor:y0});
    if (!pitch) copingEdge(sink,e,top,s.age==='old'?s.baseColour:scale(s.colour,.5),s.age==='old'?{h:.75,o:.42}:{h:.28,o:.05});
    // A belt of the same stone under the top floor.
    if (s.age==='old' && levels>4 && bodyTop-cut-fh>y0+podium+fh) box(sink.buf('bldgTrim','all',false),e.F,0,e.len,bodyTop-cut-fh-.16,bodyTop-cut-fh+.08,0,.1,s.baseColour,[FINISH.concrete,0],'b');
    if (podium) {
      box(sink.buf('bldgTrim','all',false),e.F,-.1,e.len+.1,y0+podium-.18,y0+podium+.16,0,.16,mix(baseColour,[.6,.58,.54],.3),[FINISH.concrete,0],'b');
    }
    if (s.residential && s.style===8 && e.len>6 && height<75) towerBalconies(sink,e,y0+podium,fh,cut?Math.floor((bodyTop-cut-y0-podium)/fh):levels,s,random);
    if (s.style===4 && e.len>4) piers(sink,e,y0+podium,bodyTop-cut,s);
  }
  for (const h of p.b.holes ?? []) {
    const r=area(h)>0?h.slice().reverse():h;
    for (const e of ringEdges(r)) facadeQuad(sink,e,0,e.len,y0,top,{floorH:fh,bay:s.bay,style:fs,colour:s.colour,seed});
  }
  if (!ground) cap(sink.buf('bldgTrim'),ring,p.b.holes ?? [],y0,scale(s.colour,.6),[FINISH.concrete,0],false);
  // Plant: a screened penthouse on taller blocks, units on the rest.
  const first=sink.colliders.length;
  const avoid=p.b.part || pitch?[]:raisedDecks(sink,p,{y0:roofY,code,colour:s.colour,roof:s.roof,facade:{floorH:s.floorH,bay:s.bay,style:fs}});
  const plant=avoid.length || pitch?null:penthouse(p,height);
  if (plant?.tank) drawWaterTank(sink,p,plant,roofY);
  else if (plant) {
    roofBox(sink,p,plant.u,plant.v,plant.w,plant.d,roofY,top+plant.rise,plant.code,plant.colour,scale(roof,.9),ROOF.gravel,seed);
  }
  const blocks=plant?[rectangle(plant.u,plant.v,plant.w,plant.d).map(q=>reg.frame.world(...q))]:sink.colliders.slice(first).map(q=>q.ring);
  if (!pitch) emitPlant(sink,p,{outer:ring,holes:[...(p.b.holes ?? []),...blocks],y:roofY},reg.frame,6);
  if (crown && front?.len>12) {
    const F=new Face(front),k=Math.min(3.2,crown*.5);
    putSign(sink,F,{text:brand?.text || name,brand:brand?.id ?? ''},[region(.8,front.len-.8,bodyTop-crown+.35,bodyTop-.25,{o:.06,wall:s.style===3?scale(s.colour,.6):s.colour,panel:null,margin:.2,maxW:front.len*.8})],{h:k,min:1,seed});
  } else if (name && front && front.len>8 && ground && clearBefore(front,tile)) {
    const F=new Face(front),o={panel:null,maxW:front.len*.5},dark=luminance(s.colour)>.3;
    if (brand && front.len>11 && height>7) {
      // Inns carry their name on a blank tower over the way in, standing a little proud of the windows.
      const w=Math.max(4.6,Math.min(8,front.len*.24)),up=top+1,n=Math.max(1,Math.round(front.len/(s.residential?5.2:4.6))),c=Math.max(w/2+.3,Math.min(front.len-w/2-.3,podium?front.len/n*(lobbyBay(p,front,n)+.5):front.len/2)),low=y0+podium;
      const accent=s.style===3?[.3,.31,.32]:mix(s.colour,dark?[.2,.18,.16]:[.75,.72,.66],.35);
      raised(sink,front,c-w/2,c+w/2,{y0:low,top,up,d:.45,code:WALL.eifs,colour:accent,coping:scale(accent,.6),seed});
      polygon(sink.buf('bldgTrim'),[front.F(c-w/2,low,0),front.F(c+w/2,low,0),front.F(c+w/2,low,.45),front.F(c-w/2,low,.45)],scale(accent,.7),null,[FINISH.paint,0]);
      putSign(sink,F,{text:brand.text || name,brand:brand.id},[region(c-w/2,c+w/2,Math.max(low+.4,up-Math.min(6.5,(up-low)*.6)),up-.35,{o:.5,wall:accent,at:.8,margin:.25})],{h:1.1,seed});
    } else if ((height>14 || pitch) && podium) { // under eaves there is no parapet to letter
      for (const q of shut) F.block(...q);
      putSign(sink,F,{text:name,brand:''},[region(.3,front.len-.3,y0+podium-.93,y0+podium-.2,{...o,o:.06,wall:baseColour,margin:.06})],{h:.5,seed});
    } else {
      for (const q of shut) F.block(...q);
      putSign(sink,F,{text:name,brand:''},[region(.3,front.len-.3,bodyTop+.02,top-.29,{...o,o:.06,wall:s.colour,margin:.06})],{h:.6,seed});
    }
  }
  // The number is on the edge of the entrance canopy.
  if (p.number && front && ground && podium && door) {
    const o=door.depth+.02,Q=new Face(front).place(p.number,[region(door.s-door.w,door.s+door.w,door.y0,door.y1,{o,margin:.02})],{h:.2,min:.12});
    if (Q) {lettering(sink,front.F,Q.s,Q.y-Q.k/2,Q.k,p.number,against(door.frame,[.85,.84,.8]),9,o,.1);recordSign(sink,front.F,Q.s-Q.plate.hw,Q.s+Q.plate.hw,Q.y-Q.plate.lo,Q.y+Q.plate.hi,o,0,p.number);}
  }
  for (const outline of p.b.holes?.length?courtPrisms(ring,p.b.holes):[ring.map(q=>q.slice())])
    sink.colliders.push({type:'prism',ring:outline,y0:ground?g.lo-1:y0,y1:top,kind:'building'});
}

/** Nothing built stands just before a face (a neighbour, a wing of its own, its own footing down a slope): its name may go on it. */
const clearBefore=(e,tile)=>[.15,.35,.5,.65,.85].every(f=>[1.6,3.2].every(o=>tile.surfaceAt?.(...e.at(e.len*f,o))!=='building'));

/** A named tower carries its name at the top, on a solid band in place of its highest windows, clear of coping and piers: its depth (0: none). */
export function crownOf(p,height,fh,ground) {
  const brand=p.brand?recipeById(p.brand):null;
  return (brand?.text || ownName(p)) && ground && height>=45?Math.min(7,Math.max(3.4,fh*1.6)):0;
}

/** Screened plant on taller blocks. */
export function penthouse(p,height) {
  const {reg}=p,ring=reg.ring,c=centroid(ring);
  if (Math.abs(area(ring))<260 || height<16 || !inside(...c,ring)) return null;
  const [u,v]=reg.frame.local(...c),w=Math.min((reg.box[2]-reg.box[0])*.4,20),d=Math.min((reg.box[3]-reg.box[1])*.4,14);
  if (p.waterTank && fits(...c,5,5,reg.frame.angle,ring,p.b?.holes,1))
    return {u,v,w:5,d:5,rise:6,tank:true};
  if (!fits(...c,w,d,reg.frame.angle,ring,p.b?.holes,.75)) return null;
  return {u,v,w,d,rise:2.2+Math.min(3,height*.03),code:(p.seed&1)?WALL.metal:WALL.panel,colour:mix(p.finish.colour,[.4,.4,.4],.5)};
}

// The deck planner reserves the same square as the tank is drawn on.
// Stave barrel with compression hoops, four steel legs and a conical cap.
export function drawWaterTank(sink,p,plant,y) {
  const [x,z]=p.reg.frame.world(plant.u,plant.v);
  const mesh=sink.buf('bldgTrim');
  const metal=[FINISH.metal,0],wood=[FINISH.wood,0];
  const iron=[.09,.095,.096],base=y+1.65,top=y+5.75;
  for (const dx of [-1,1]) for (const dz of [-1,1])
    post(mesh,x+dx,z+dz,y,base,.12,.12,4,iron,metal,false);
  post(mesh,x,z,base-.18,base,1.92,1.92,12,iron,metal,false);
  post(mesh,x,z,base,top,1.82,1.82,12,[.27,.175,.105],wood,false);
  post(mesh,x,z,top,top+.96,2.02,0,12,iron,metal,false);
  for (const h of [.22,1.27,2.52,3.91]) post(mesh,x,z,base+h,base+h+.07,1.85,1.85,12,iron,metal,false);
  sink.colliders.push({type:'prism',ring:rectangle(x,z,3.6,3.6),y0:base-.18,y1:top+.96,kind:'building'});
}

// In the middle of a city the street wall is shops from corner to corner, whatever is upstairs, with the lobby between
// them. A tenant the map puts there keeps its bay; the others are open fronts without a name.
const cityHead=podium=>Math.min(3.25,podium-1.05);
function cityShops({p,e,use,main,quiet,shopWing,held,podium,seed,n,w,mid,tile,y0,old}) {
  const units=new Map(),named=held.some(Boolean);
  if (quiet || shopWing || podium<4.1 || w<3.4 || !p.f?.downtown || !(p.f.near?.count>=5) || /^(medical|public|hotel)$/.test(use) ||
      !(main || p.corner?.includes(e.side) && e.role!=='front') || !named && (p.seed*7+3)%10>6) return units;
  for (let i=0;i<n;i++) {
    if (main && i===mid) continue;
    const s0=w*i+.12,s1=w*(i+1)-.12,c=w*(i+.5);
    if (![s0+.3,c,s1-.3].every(s=>paved(tile,e,s,.9))) continue;
    const left=(seed+i)%2,q=shopOpening({s0,s1,s:left?s0+1.15:s1-1.15,width:1.05},{seed:seed+i*41,old});
    if (q) units.set(i,{q:{...q,old},top:y0+cityHead(podium),reach:[s0,c,s1].every(s=>paved(tile,e,s,1.5)) && !coveredAt(p,e,c)?1.2:0});
  }
  return units;
}

// Lobby, shopfronts and service doors at the sidewalk.
function streetLevel({sink,p,e,y0,podium,baseCode,baseColour,random,seed,s,main,tile,top,hall=''}) {
  const wall=(a,b,y,z)=>wallQuad(sink,e,a,b,y,z,baseCode,baseColour,seed,{top,floor:y0}),[mx,mz]=e.at(e.len/2,3);
  if (e.len<3.5 || tile.surfaceAt?.(mx,mz)==='building') {wall(0,e.len,y0,y0+podium);return;}
  const head=podium-.95,second=secondFront(p,e,tile),quiet=e.role==='rear' && !second,n=Math.max(1,Math.round(e.len/(s.residential?5.2:4.6))),w=e.len/n;
  // A tall block with shops recorded in it has them all along its streets, whatever is upstairs.
  const shops=(second || e.role==='front') && p.biz?.tenants?.length>1 && !/^(medical|public)$/.test(s.use ?? towerUse(p));
  // Street-level names only for what trades at street level.
  const out={door:null,shut:[]},face=new Face(e);
  const mid=main?lobbyBay(p,e,n):Math.floor(n/2),use=s.use ?? towerUse(p),held=[];
  // A pin in a tower may be many floors up. Only a customer-facing business
  // with a unique projection onto this stretch of wall gets a storefront.
  let shopWing=false;
  if ((main || e.role==='front' && use==='hotel') && p.biz?.tenants?.length) {
    const street=p.biz.tenants.filter(t=>!recipeById(t.brand)?.hotel && !/^(hotel|lodging|motel)$/.test(t.place?.category) &&
      (t.food || t.brand || /(?:^|_)(?:store|pharmacy|shop|boutique|market|grocery|retail|cafe)(?:_|$)/.test(t.place?.category)));
    if (main) for (const {item,i} of supportedBays(street,e,n)) if (i!==mid) held[i]=item;
    // One continuous frontage may be split between several mapped
    // volumes. Carry display glazing along the public walk, but never
    // repeat the entrance or assign a tenant to two walls.
    if (use==='hotel' && e.role==='front' && street.length>=3) {
      const pins=street.filter(t=>{
        const x=t.x-e.b[0],z=t.z-e.b[1],a=x*e.rx+z*e.rz,d=x*e.nx+z*e.nz;
        return t.place?.confidence>=.8 && d>=-12 && d<=3.5 && a>=-22 && a<=e.len+22;
      });
      shopWing=pins.some(a=>pins.some(b=>Math.abs((a.x-b.x)*e.rx+(a.z-b.z)*e.rz)>4));
    }
  }
  const retailRow=(shopWing || held.filter(Boolean).length>=2) && podium>=4.3 && use!=='medical' && use!=='public' && !s.residential;
  const units=cityShops({p,e,use,main,quiet,shopWing,held,podium,seed,n,w,mid,tile,y0,old:baseCode===WALL.brick || baseCode===WALL.stone});
  if (units.size) fillShops(p,e,Array.from({length:n},(_,i)=>({s0:units.has(i)?w*i:-99,s1:units.has(i)?w*(i+1):-99})),new Map(held.flatMap((t,i)=>t?[[i,t]]:[]))).forEach((t,i)=>{if (units.has(i)) held[i]=t;});
  // The wall is cut open for each shop.
  let from=0;
  for (const {q,top:lintel} of units.values()) {wall(from,q.in0,y0,lintel);from=q.in1;}
  if (units.size) wall(from,e.len,y0,y0+cityHead(podium));
  wall(0,e.len,y0+(units.size?cityHead(podium):0),y0+podium);
  for (const [i,{q,top:lintel,reach}] of units) {
    const t=held[i] ?? null,a=w*i+.12,b=w*(i+1)-.12,trim=scale(baseColour,luminance(baseColour)>.3?.6:1.4);
    shopGlass(sink,e.F,q,{y0,head:lintel,old:q.old,seed,tenant:t,wall:scale(baseColour,.8),code:baseCode});
    const r=shopSign(sink,e.F,{s0:a+.2,s1:b-.2,head:lintel,y1:y0+podium-.24,y0,t,seed,k:q.k,old:q.old,trim,wall:baseColour,reach,mix:[34,66,90],bare:true});
    out.shut.push([a,b,lintel-.6,Math.max(lintel,r.y)+.05]);
  }
  for (let i=0;i<n;i++) {
    const c=w*(i+.5),gw=w-1.1;
    if (gw<1 || units.has(i)) continue;
    if (retailRow && i!==mid && tile.surfaceAt?.(...e.at(c,.7))==='building') continue;
    if (quiet) {
      if (i%4===1) pane(sink,e.F,c,y0+.03,Math.min(3,gw),Math.min(3.1,head),OPEN.dock,[.4,.4,.39],seed+i&255,.15);
      else if (i%4===3) pane(sink,e.F,c,y0+.03,1,2.15,OPEN.service,[.1,.1,.1],seed,.08);
      continue;
    }
    if (main && i===mid) {
      pane(sink,e.F,c,y0+.02,Math.min(3.6,gw),head,OPEN.entrance,s.frame,seed,.35);
      const publicEntry=use==='hotel' || use==='medical',reach=[2.6,2,1.5].find(d=>paved(tile,e,c,d));
      if (hall && reach && !coveredAt(p,e,c)) {
        const half=Math.min(c-.2,e.len-c-.2,4.4);
        marquee(sink,p,e,{s:c,w:half,y:y0+3.1,depth:reach,top,name:hall,seed});
        out.named=true;
        out.shut.push([c-half,c+half,y0+3,y0+4.5]);
        continue;
      }
      const cw=Math.min(c,e.len-c,publicEntry?5.4:Math.min(3,gw*.75)),cy=y0+Math.min(3.3,head+.1);
      const clear=d=>!tile.surfaceAt || [-1,0,1].every(k=>
        !/road|building|water|driveway|parking/.test(tile.surfaceAt(...e.at(c+k*cw,d))));
      const h=publicEntry?.42:.25,depth=coveredAt(p,e,c) || !clear(1.1)?.18:!clear(1.9)?1.05:publicEntry && clear(2.85)?2.85:1.9;
      const frame=publicEntry?scale(baseColour,.52):[.07,.07,.07];
      box(sink.buf('bldgTrim'),e.F,c-cw,c+cw,cy,cy+h,0,depth,frame,[FINISH.metal,0],'b');
      out.door={s:c,w:cw,y0:cy,y1:cy+h,depth,frame};
      out.shut.push([c-cw,c+cw,cy-.05,cy+h+.05]);
      continue;
    }
    const sill=s.residential && random()<.5 && !shops?.7:.12,unit=(seed+i*11)&255;
    if (retailRow && (!main || Math.abs(i-mid)>1) && (held[i] || held[i-1] && held[i+1] ||
        shopWing && tile.surfaceAt?.(...e.at(c,1.1))==='sidewalk')) {
      const t=held[i],left=c-gw/2,right=c+gw/2,signY=y0+podium-1.02;
      const frame=scale(baseColour,.22),tint=t?.food?[.16,.036,.022]:mix(frame,[.024,.076,.068],.66);
      const display=shopPane(sink,e.F,y0,unit,t?.food,t);
      const door=t && gw>2.7 && paved(tile,e,left+.6,.75);
      const start=door?left+1.23:left;
      if (door) display(left+.55,y0+.025,1.1,2.78,OPEN.entrance,frame,unit,.24);
      display((start+right)*.5,y0+.34,right-start,2.47,OPEN.store,frame,unit,.28);
      const shade=!coveredAt(p,e,c) && [left,c,right].every(a=>paved(tile,e,a,1.4));
      const rise=Math.min(.98,signY-y0-3.06);
      if (shade) awning(sink,e,left-.23,right+.23,y0+3.02,tint,rise,1.35);
      const low=shade?y0+3.1+rise:y0+2.87,high=t?signY-.07:y0+podium-.28;
      if (high-low>.4) pane(sink,e.F,c,low,gw,high-low,OPEN.small,frame,unit,.13);
      if (t) {
        box(sink.buf('bldgTrim'),e.F,left-.23,right+.23,signY,y0+podium-.19,0,.095,tint,[FINISH.paint,0],'b');
        putSign(sink,face,t,[region(left,right,signY+.04,y0+podium-.23,{o:.12,wall:tint,margin:.04,panel:null})],{h:.45});
      }
      out.shut.push([left-.23,right+.23,shade?y0+2.82:low,y0+podium-.18]);
    } else if (held[i]) {
      shopPane(sink,e.F,y0,unit,held[i].food,held[i])(c,y0+.32,gw,head-.32,OPEN.store,s.frame,unit,.25);
      const q=putSign(sink,face,held[i],[region(c-gw/2,c+gw/2,y0+head+.03,y0+podium-.2,{o:.06,wall:baseColour,margin:.05,panel:null})],{h:.42});
      if (q) out.shut.push([q.s-q.plate.hw,q.s+q.plate.hw,q.y-q.plate.lo,q.y+q.plate.hi]);
    } else if (!(main && Math.abs(i-mid)<=1) &&
        (use==='medical' || use==='public' || s.residential && !shops || use==='hotel' && !main && !second || e.role==='side' && s.style!==3 && !second)) {
      // Screened work rooms and private bays sit on a wall, above eye-level
      // furnishings. Keep full-height glass around the actual way in.
      pane(sink,e.F,c,y0+.94,gw*.78,Math.min(1.86,head-1.08),OPEN.punched,s.frame,unit,.24);
    } else {
      // Where the walk falls away along the wall the glass goes down with it.
      const drop=!main && !second?0:y0-tile.height?.(...e.at(c,.6))-.3,low=drop>.6?-Math.min(3,drop):sill;
      pane(sink,e.F,c,y0+low,gw,head-low,OPEN.lobby,s.frame,unit,.25);
    }
  }
  return out;
}
function towerBalconies(sink,e,y0,fh,levels,s,random) {
  const n=Math.max(1,Math.round(e.len/s.bay)),w=e.len/n,b=sink.buf('bldgTrim','all',true),rail=sink.buf('bldgTrim','all',false),F=e.F;
  // The slabs of the sixties and seventies have solid guards.
  const glass=[s.age==='slab'?FINISH.concrete:FINISH.glass,0],cap=s.age==='slab'?scale(s.colour,.7):[.08,.09,.1],metal=[FINISH.metal,0];
  const every=s.every ?? 3,odd=Math.floor(random()*every);
  if (levels<2) return;
  for (let i=0;i<n;i++) {
    if ((i+odd)%every) continue;
    // The stack shares a guard finish and cantilever. Shallow Juliet
    // guards leave the door protected without another full projecting deck.
    const stack=Math.floor((i+odd)/every),shallow=s.age!=='slab' && (stack+odd)%3===1;
    const c=w*(i+.5),half=shallow?Math.min(w*.46,1.12):w*.46,l=c-half,r=c+half,reach=shallow?.38:1.4;
    const pane=s.age==='slab'?mix(s.colour,[.5,.48,.44],.5):shallow?[.32,.35,.36]:stack%2?[.21,.26,.26]:[.16,.19,.2];
    for (let k=0;k<levels;k++) {
      const y=y0+k*fh;
      box(b,e.F,l,r,y-.16,y+.02,0,reach,[.45,.44,.42],[FINISH.concrete,0],'b');
      sink.claims?.stand(e.F,l,r,reach,y+.02);
      // Set the glass into the slab. Trade the buried edges for a continuous
      // folded metal rail with a highlight across the top and both returns.
      let bottom=F(l,y+.02,0),head=F(l,y+1.04,0),top=F(l,y+1.1,0),inside=F(l+.07,y+1.1,0);
      for (let j=0;j<3;j++) {
        const edge=j?r:l,depth=j===2?0:reach-.02;
        const foot=F(edge,y+.02,depth),joint=F(edge,y+1.04,depth),outer=F(edge,y+1.1,depth),inner=F(edge+(j?-.07:.07),y+1.1,j===2?0:depth-.07);
        polygon(rail,[bottom,foot,joint,head],pane,null,glass);
        polygon(rail,[head,joint,foot,bottom],pane,null,glass);
        polygon(rail,[head,joint,outer,top],cap,null,metal);
        polygon(rail,[top,outer,inner,inside],cap,null,metal);
        bottom=foot;head=joint;top=outer;inside=inner;
      }
    }
  }
}
function piers(sink,e,y0,y1,s) {
  const n=Math.max(1,Math.round(e.len/s.bay)),b=sink.buf('bldgTrim'),w=e.len/n;
  const span=n%3===0?3:2;
  for (let i=0;i<=n;i++) {
    const primary=i===n || i%span===0,half=primary?Math.min(.32,w*.15):.18;
    box(b,e.F,Math.max(-.02,w*i-half),Math.min(e.len+.02,w*i+half),y0,y1,0,primary?.46:.14,s.colour,[FINISH.concrete,0],'bd');
  }
}

export function buildParking(sink,p,tile) {
  const {reg,seed,random}=p,ring=reg.ring,g=gradeAlong(tile,ring),edges=ringEdges(ring,p),floor=g.mean;
  const levels=Math.max(1,p.massing.storeys),seen=p.obs?.good?p.obs.ground+p.f.height-floor:0,fh=seen>2.5?seen/levels:3.2,top=floor+levels*fh+1.05,roofY=top-1.05,{colour,roof}=p.finish;
  // Open decks you can drive up, where the footprint holds a ramped garage (gen/garages).
  if (buildGarage(sink,p,tile,floor,fh,colour)) return;
  levelDeck();
  function levelDeck() {
    flatRoof(sink,{ring,holes:p.b.holes ?? [],y:roofY,parapet:1.05,thick:.22,code:roof.code,colour:roof.colour,coping:scale(colour,.9),seed,frame:reg.frame,inner:colour});
    const front=mainFront(edges);
    for (const e of edges) {
      wallQuad(sink,e,0,e.len,g.lo-.6,floor,WALL.concrete,colour,seed,{top,floor});
      facadeQuad(sink,e,0,e.len,floor,roofY,{floorH:fh,bay:8.4,style:6+48,colour,seed});
      wallQuad(sink,e,0,e.len,roofY,top,WALL.concrete,colour,seed,{top,floor});
      const b=sink.buf('bldgTrim','all',false),n=Math.max(1,Math.round(e.len/8.4));
      const pier=scale(colour,1.06);
      for (let i=0;i<=n;i++) {
        const s=e.len*i/n;
        // Keep the vehicle opening free of intermediate piers.
        if (e===front && e.len>9 && Math.abs(s-e.len/2)<3.8) continue;
        box(b,e.F,s-.3,s+.3,floor-.5,top-.4,0,.14,pier,[FINISH.concrete,0],'bd');
      }
      if (e===front && e.len>9) {
        pane(sink,e.F,e.len/2,floor+.02,7,2.6,OPEN.dock,[.015,.015,.015],seed,.3);
        lettering(sink,e.F,e.len/2,floor+2.75,.5,'PARKING',against(colour,[.85,.84,.8]),6,.2);
      }
    }
    // Stair towers.
    for (const q of roofSpots(ring,reg.frame,random,{count:2,margin:4})) roofBox(sink,p,q.u,q.v,5,4,roofY,top+2.6,WALL.concrete,colour,rgb('#77736c'),ROOF.gravel,seed);
    sink.colliders.push({type:'prism',ring:ring.map(q=>q.slice()),y0:g.lo-1,y1:roofY,kind:'building'});
  }
}
export {offset,streetLevel,towerBalconies,piers};
