// Strip centres, big boxes, pads. Main-street blocks are in mainstreet.js.
import {ringEdges,wallQuad,facadeQuad,courtyards,flatRoof,copingEdge,rooftopUnits,roofBox} from './flat.js';
import {pane,OPEN,shopPane} from './openings.js';
import {box,polygon,post} from './mesh.js';
import {garden,gardenEnd} from './garden.js';
import {gradeAlong,neighbourClearance} from './site.js';
import {ownName} from './signs.js';
import {FADE} from './shell.js';
import {WALL,FINISH,rgb,scale,mix} from './style.js';
import {area as ringArea,inside} from './poly.js';
import {asStore,blockAt,doorLevel,gate,gateOn,mallRoof,skylit,storeFronts} from './mall.js';
import {emitPitch,measuredPitch,raisedDecks,wallTop} from './massroof.js';
import {tenantsOn,shopWall,soleFront,driveWindow,putSign,skirt2,supportedBays} from './shopfront.js';
import {soloTrade} from './shop-trades.js';
import {stripForm,stripFront,walkRing} from './stripfront.js';
import {cutFace,secondFront,sideWindows,toFront} from './corner-shop.js';
import {stationPiers,stationPosts} from './stationfront.js';
import {Face,band as region} from '../brands/fit.js';
import {recipeById} from '../brands/catalogue.js';
import {emblem,hasMark,marks,printMark} from '../brands/emblems.js';
import {mansard,stripes} from '../brands/pieces.js';
import {mainFront} from './frontage.js';
import {promenadeFront} from './promenade-front.js';
import {wharfWall} from './waterfront.js';

// Both shells use the same eave, rise and setback. The skirt wraps a
// recessed deck, including on sites with no measured pitched roof.
export function retailRoof(p,floor) {
  const form=p.brand?p.finish.form:'',full=wallTop(p,floor,3.6);
  if (form!=='mansard') {
    const pitch=form==='parapet' && p.obs?.flat!==false?null:measuredPitch(p,floor);
    return {pitch,top:pitch?floor+pitch.eave:full};
  }
  const high=p.obs?.good?p.obs.ground+Math.max(p.obs.ridge,p.obs.p95 ?? 0)-floor:Math.max(5,full-floor);
  const top=floor+Math.max(2.7,Math.min(3.5,p.obs?.good && p.obs.eave>2.4?p.obs.ground+p.obs.eave-floor+.15:3));
  const {rise}=skirt2(high,top,floor),[w,n,e,s]=p.reg.box;
  const crown=p.brand==='pizzahut' && p.reg.ring.length===4 && p.f.wid>=9 && !p.b.holes?.length && !p.obs?.good;
  return {top,high,skirt:{y1:top+rise,over:crown?.95:.6,crown,inset:Math.min(Math.min(e-w,s-n)*.2,rise*(crown?1.22:.75))}};
}

export function buildRetail(sink,p,tile,ctx) {
  const {random,reg,seed,kind}=p,ring=reg.ring,g=gradeAlong(tile,ring),edges=ringEdges(ring,p),r=p.brand?recipeById(p.brand):null;
  const floor=groundAtFront(tile,edges,g)+.06,form=r?p.finish.form:'';
  const {skirt,pitch,high,top}=retailRoof(p,floor);
  const parapet=kind==='bigbox'?1:.75,roofY=top-parapet;
  const base=g.lo-.6,{pal,roof}=p.finish,holes=p.b.holes ?? [],tint=p.finish.tint ?? pal.coping;
  let deck=roofY;
  if (skirt) {
    deck=skirt.y1-.8;
    mansard(sink,{ring,holes,y0:top,...skirt,roofY:deck,tint,trim:rgb('#e6e2d8'),deck:roof.colour,seed,frame:reg.frame});
    if (!skirt.crown) rooftopUnits(sink,p,ring,deck,random,{per:110,max:8,avoid:[]});
  } else if (pitch) emitPitch(sink,p,floor,pitch,{style:p.finish.tint?{...p.style,roof:tint,roofCode:2}:p.style,code:pal.code,colour:pal.wall,seed});
  else {
    if (p.mall) mallRoof(sink,p,{y:roofY,top,code:roof.code,colour:roof.colour,seed});
    else flatRoof(sink,{ring,holes,y:roofY,parapet,code:roof.code,colour:roof.colour,coping:pal.coping,seed,frame:reg.frame,inner:scale(pal.wall,.8),wings:p.wings});
    courtyards(sink,holes,{y0:base,top:roofY,code:pal.code,colour:pal.wall,seed});
    // Glass over a mall's walk; the units keep off it.
    if (p.mall) p.roofGlass=skylit(sink,p,(x,z)=>inside(x,z,ring) && !holes.some(h=>inside(x,z,h))?roofY:null);
    const lead=kind==='bigbox' && mainFront(edges),plot=lead && p.door?.s!=null && gardenEnd(p,lead,p.door.s);
    if (plot) p.roofGlass=[4,12,20,28].map(d=>{const [x,z]=lead.at((plot.s0+plot.s1)/2,-d);return {x,z,r:(plot.s1-plot.s0)/2+1};});
    const avoid=raisedDecks(sink,p,{y0:roofY,code:pal.code,colour:pal.wall,roof});
    rooftopUnits(sink,p,ring,roofY,random,{per:kind==='bigbox'?420:150,max:kind==='bigbox'?26:14,avoid});
  }
  let ringIn=ring;
  const stores=p.mall?storeFronts(p,edges):null,gates=[];
  const main=mainFront(edges),sole=kind==='pad' || kind==='retail' && p.biz?.anchor && (p.biz.tenants.length<2 || p.biz.storefront),drive=edges[p.driveThrough?.edge];
  for (const e of edges) {
    const grade=s=>{const [x,z]=e.at(s,.4);return tile.height(x,z);},o={floor,top,roofY,pal,random,seed,kind,pitch,grade,form,high,roofSkirt:skirt};
    const front=e.role==='front' && e.len>4.2,visibleSide=e.role==='side' && e.len>4 && (kind==='pad' || kind==='retail') && (p.lots?.[e.side] ?? 0)>.1,
      // A second street with a walk is a front too; a station shows it its side.
      street=!visibleSide && !front && kind!=='bigbox' && !p.wharf && !r?.fuel && !p.biz?.fuel && (e.role==='other'?cutFace(p,e,edges):secondFront(p,e,tile));
    const walk=!front && e!==drive && !r?.bays && p.wharf!=='tickets' && promenadeFront(tile,e);
    const shop=front || walk || (visibleSide || street) && e!==drive && p.wharf!=='tickets';
    if (!pitch && !skirt && !shop && kind!=='bigbox') copingEdge(sink,e,top,pal.coping);
    const under=(s0,s1,to)=>plinth(sink,e,tile,base,floor,kind==='bigbox'?WALL.block:pal.base?.code ?? pal.code,pal.base?.colour ?? pal.wall,seed,top,{s0,s1,to});
    // A row of shops stands each on its own stretch of a sloping walk, and lays its own foot.
    const row=shop && !walk && !sole && kind!=='bigbox' && !p.wharf && !(r?.bays && front && e.len>=7.4);
    if (!row) under(0,e.len,floor);
    if (p.wharf==='tickets' && !drive && top-floor>=3.1 && e.len>1) {
      if (front && e===main) ticketCounter(sink,p,e,tile,o);
      else ticketSideWall(sink,e,tile,o);
    }
    else if (p.wharf && !shop && e!==drive && kind!=='bigbox' && wharfWall(sink,p,e,tile,{floor,top,seed,colour:pal.wall,code:pal.code,cap:false})) continue;
    else if (walk) shopWall(sink,p,e,edges,{...o,primary:false,walk:true});
    else if (kind==='bigbox' && !p.mall && e===main && !r && !p.wharf && centre(p,e,edges)) {
      const [x,z]=e.at(e.len/2);
      stripFront(sink,p,e,edges,{...o,form:'steps',open:neighbourClearance(ctx,p.id,x,z,e.nx,e.nz,5)});
    } else if (p.mall) mallWall(sink,p,e,o,{stores,gates});
    else if (kind==='bigbox') bigBoxWall(sink,p,e,{...o,main:main===e,edges});
    else if (shop && r?.bays && front && e.len>=7.4) serviceBays(sink,p,e,{...o,r});
    else if (shop && street && !sole && e.len>12 && !p.through.includes(e.side)) {
      // The end shop of a row turns the corner; the wall behind it is a side wall.
      const end=toFront(p,e),cut=end?e.len-8:8;
      for (const [a,b,back] of [[0,cut,end],[cut,e.len,!end]]) {
        const w={...e,len:b-a,b:e.at(a),a:e.at(b),F:(s,y,q)=>e.F(s+a,y,q),at:(s,q)=>e.at(s+a,q)},q={...o,grade:s=>grade(s+a),under:(u,v,to)=>under(u+a,v+a,to),primary:false};
        if (back) {under(a,b,floor);backWall(sink,p,w,q);} else shopWall(sink,p,w,edges,q);
      }
    }
    else if (shop && sole) soleFront(sink,p,e,{...o,primary:front && e===main,ground:Math.min(floor,grade(e.len/2))});
    else if (front && e===main && kind==='strip' && !pitch && !skirt && e.len>=15) {
      const form=stripForm(p,e,edges,o),[x,z]=e.at(e.len/2);
      if (form!=='steps') ringIn=walkRing(ring,e);
      stripFront(sink,p,e,edges,{...o,under,form,open:neighbourClearance(ctx,p.id,x,z,e.nx,e.nz,5)});
    } else if (shop) shopWall(sink,p,e,edges,{...o,under,primary:front,open:neighbourClearance(ctx,p.id,...e.at(e.len/2),e.nx,e.nz,5)});
    else backWall(sink,p,e,{...o,pickup:e===drive});
    if (e===drive) driveWindow(sink,p,e,o);
    if (r?.piers && !pitch && !skirt) {
      const half=(r.entryWidth ?? 6)/2+.45,skip=[...(e===main && p.door?.s!=null?[[p.door.s-half,p.door.s+half]]:[]),...(e===drive?[[p.driveThrough.s-1.8,p.driveThrough.s+1.8]]:[])];
      stationPiers(sink,e,{floor,ground:Math.min(floor,grade(0),grade(e.len)),top,stone:pal.base ?? {code:WALL.stone,colour:rgb('#8a7a68')},timber:rgb(r.piers),seed,skip});
    }
    if (e===main && sole && (r?.fuel || p.biz?.fuel)) stationPosts(sink,p,e,tile,{floor,colour:rgb(['#e4b51c','#b3202a','#2b2d30'][seed%3])});
    // One return sign per exposed side. No branding on a neighbour's
    // party wall, shared strip, service door or unsupported tenant bay.
    if ((sole || kind==='bigbox') && hasMark(p.brand) && e!==main && !skirt && !pitch && !walk &&
        e.len>=9 && e.facing>.91 && e.role==='side' &&
        (visibleSide || e===drive || p.corner?.includes(e.side) || p.brand==='mcdonalds' ||
          p.score?.[e.side]>.1 || kind==='bigbox' && (p.lots?.[e.side]>.1 || p.score?.[e.side]>.02)) &&
        !edges.some(q=>q.side===e.side && (q.len>e.len || q.len===e.len && q.i<e.i))) {
      const nearest=t=>{const [x,z]=e.at(t);return Math.hypot(x-(p.door?.x ?? p.f.x),z-(p.door?.z ?? p.f.z));};
      const large=kind==='bigbox' && e.len>26 && top-floor>5.6;
      const d=large?Math.min(12,e.len*.32):Math.min(3.25,e.len*.28),s=nearest(0)<nearest(e.len)?d:e.len-d;
      const arches=p.brand==='mcdonalds';
      const size=Math.min(large?2.1:1.85,top-floor-(arches?2.22:2.95)),y=top-size*.5+(arches?.63:-.12);
      const width=large?(marks[p.brand][0]+2)*1.17:size;
      if (size>.69 && (arches || !shop || !r?.awning && !r?.stripes) && (!drive || drive!==e || Math.abs(s-p.driveThrough.s)>4.9) &&
          [s-width/2,s,s+width/2].every(t=>tile.surfaceAt?.(...e.at(t,.65))!=='building')) {
        const panel=marks[p.brand][1];
        box(sink.buf('bldgTrim','all',false),e.F,s-width*.5,s+width*.5,y-size*.5,y+size*.5,arches?-.14:0,.24,rgb(panel),[FINISH.sign,0],arches?'':'b');
        if (large) printMark(sink,e.F,p.brand,s,y,.27,1.17);
        else emblem(sink,e.F,p.brand,s,y,.27,size*.94);
      }
    }
  }
  sink.colliders.push({type:'prism',ring:ringIn.map(q=>q.slice()),y0:g.lo-1,y1:skirt?skirt.y1+(skirt.crown?.86:0):top,kind:'building'});
  return {floor,top};
}

/** A large shell shared by several shops shows each its own piece of front. */
const centre=(p,e,edges)=>e.len>30 && tenantsOn(p,e,edges,Math.max(3,Math.round(e.len/16))).length>2;

// Give the operator a view of the berth. Keep a solid back for storage
// and carry the water table and eave trim around the side windows.
function ticketSideWall(sink,e,tile,{floor,top,pal,seed}) {
  wallQuad(sink,e,0,e.len,floor,top,pal.code,pal.wall,seed,{top,floor});
  if (e.len<3) return;
  const b=sink.near('bldgTrim',FADE.trim),finish=[FINISH.paint,FADE.trim];
  for (const y of [floor+.73,top-.23])
    box(b,e.F,0,e.len,y,y+.14,0,.055,pal.coping,finish,'blr');
  if (e.role!=='side') return;
  const bays=Math.min(5,Math.max(1,Math.round(e.len/3.1))),span=e.len/bays;
  for (let i=0;i<bays;i++) {
    const s=span*(i+.5);
    if (tile.surfaceAt?.(...e.at(s,.48))==='building') continue;
    pane(sink,e.F,s,floor+1.05,Math.min(1.85,span*.68),1.3,OPEN.pair,pal.frame,(seed+i)&255,.12);
  }
}

// A staff door and high transaction sills face the queue.
function ticketCounter(sink,p,e,tile,{floor,top,pal,seed,pitch}) {
  const s=p.door?.s ?? e.len/2,trim=pal.coping;
  wallQuad(sink,e,0,e.len,floor,top,pal.code,pal.wall,seed,{top,floor});
  if (!pitch) copingEdge(sink,e,top,trim);
  const clear=(t,d)=>!/^(road|building|water|pool)$/.test(tile.surfaceAt?.(...e.at(t,d)));
  if (!clear(s,.65)) return;
  pane(sink,e.F,s,floor+.025,1.1,2.16,OPEN.entrance,pal.frame,seed,.12);
  const b=sink.near('bldgTrim',FADE.trim);
  for (const [l,r] of [[.32,s-.78],[s+.78,e.len-.32]]) {
    const w=Math.min(2.9,r-l),c=(l+r)*.5;
    if (w<.76 || !clear(c,.65)) continue;
    pane(sink,e.F,c,floor+.99,w,1.15,OPEN.lobby,pal.frame,seed,.11);
    box(b,e.F,c-w*.5-.05,c+w*.5+.05,floor+.91,floor+.99,0,.2,trim,[FINISH.metal,FADE.trim],'b');
  }
  if ([.4,s,e.len-.4].every(t=>clear(t,.8))) {
    box(b,e.F,.1,e.len-.1,floor+2.41,floor+2.56,0,.8,trim,[FINISH.metal,FADE.trim],'b');
    box(b,e.F,s-.55,s+.55,floor+2.37,floor+2.41,.4,.55,[.92,.86,.72],[FINISH.lamp,FADE.trim],'u');
  }
  putSign(sink,new Face(e),p.biz?.anchor,[region(.26,e.len-.26,floor+2.6,top-.25,{wall:pal.wall})],{h:.49,seed});
}
/** Oil and tyre shops: a row of service doors and an office. */
function serviceBays(sink,p,e,{floor,top,pal,seed,random,r,grade}) {
  const band=pal.base?floor+.9:floor,n=Math.max(1,Math.min(r.bays,Math.floor((e.len-3.2)/4.2))),office=Math.max(2.6,e.len-n*4.2),left=random()<.5;
  if (pal.base) wallQuad(sink,e,0,e.len,floor,band,pal.base.code,pal.base.colour,seed,{top,floor});
  wallQuad(sink,e,0,e.len,band,top,pal.code,pal.wall,seed,{top,floor});
  copingEdge(sink,e,top,pal.coping);
  const o0=left?0:e.len-office,b0=left?office:0;
  pane(sink,e.F,o0+office/2,floor+.02,Math.min(office-.8,3),2.55,OPEN.entrance,pal.frame,seed,.16);
  for (let i=0;i<n;i++) pane(sink,e.F,b0+4.2*(i+.5),Math.min(floor,grade(b0+4.2*(i+.5)))+.03,3.2,Math.min(3.1,top-floor-1.2),OPEN.garageLite+32*4,[.62,.62,.6],seed+i&255,.14);
  if (r.stripes) stripes(sink,e,0,e.len,top-.2,r.stripes,.2);
  const face=new Face(e),heads=floor+Math.min(3.1,top-floor-1.2)+.2;
  face.block(0,e.len,floor,heads);
  if (r.stripes) face.block(0,e.len,top-.25-r.stripes.length*.2,top);
  putSign(sink,face,{text:r.text || ownName(p),brand:r.id},[region(.2,e.len-.2,heads,top-.26,{wall:pal.wall,s:o0+office/2,maxW:Math.max(office+1,e.len*.5)})],{h:.6,seed});
}
/** Concrete to just above grade, then the wall's own finish up to the floor, or up to a shop's own lower doorstep. */
export function plinth(sink,e,tile,base,floor,code,colour,seed,top,{s0=0,s1=e.len,to=floor}={}) {
  let hi=-Infinity,lo=Infinity;
  for (let i=0;i<=4;i++) {
    const h=tile.height(...e.at(s0+(s1-s0)*i/4,.3));
    hi=Math.max(hi,h);lo=Math.min(lo,h);
  }
  if (to-lo>.8 && s1-s0>2.6) {
    // Course the foundation in level runs. The siding steps down with it.
    const n=Math.max(1,Math.round((s1-s0)/4.2)),w=(s1-s0)/n;
    const stone=rgb('#97928a'),at=s=>tile.height(...e.at(s,.35));
    let left=at(s0);
    for (let i=0;i<n;i++) {
      const a=s0+w*i,b=a+w,s=(a+b)/2,right=at(b),ground=at(s);
      const lower=Math.min(left,right,ground);
      left=right;
      const cap=Math.min(to,Math.max(base+.05,lower+.57));
      wallQuad(sink,e,a,b,base,cap,WALL.block,stone,seed,{top,floor});
      if (cap>=to) continue;
      wallQuad(sink,e,a,b,cap,to,code,colour,seed,{top,floor});
      if (w<2.6 || to-ground<1.15 || e.role==='front' && Math.abs(s-e.len/2)<2.2) continue;
      const grade=Math.max(ground,at(s-.75),at(s+.75)),drop=to-grade;
      if (drop<1.15) continue;
      const entry=e.role==='rear' && i===Math.floor(n/2) && drop>2.54 && drop<3.4 &&
        Math.abs(grade-ground)<.16 && !/building|road|water/.test(tile.surfaceAt?.(...e.at(s,1.2)));
      const h=entry?2.08:drop>2?1.08:.42;
      pane(sink,e.F,s,entry?grade+.04:to-.37-h,entry?1.03:1.24,h,
        entry?OPEN.service:drop>2?OPEN.punched:OPEN.slider,[.135,.137,.13],seed,.13);
    }
    return;
  }
  const y=Math.max(base+.05,Math.min(to,hi+.22));
  wallQuad(sink,e,s0,s1,base,y,WALL.concrete,rgb('#8f8b84'),seed,{top,floor});
  if (to>y) wallQuad(sink,e,s0,s1,y,to,code,colour,seed,{top,floor});
}
export {mainFront};
// A hall on a bank can be entered at one end and open a storey lower
// at the other. The public door determines which grade the floor follows.
export function hallFloor(p,tile,edges,g) {
  const church=p.kind==='church',shed=p.kind==='warehouse',up=p.campus,rise=church?.3:shed?.08:up?.age==='old'?.4+up.scheme*.5:up?.age==='mid'?.12+up.scheme*.4:.12;
  const f=edges[p.portalEdge] ?? mainFront(edges);
  if (!f || g.hi-g.lo<=.6 || p.wharf || p.storage || p.parts || p.trade) {
    return church?Math.max(g.mean+rise,g.hi-.5):Math.max(groundAtFront(tile,edges,g)+rise,g.hi-.8);
  }
  const mid=f.len/2,s=shed && p.door?.s!=null?p.door.s:mid;
  const jamb=Math.min(.95,s,f.len-s),at=u=>tile.height(...f.at(u,.4)),walk=at(s);
  const landing=Math.min(walk+.15,Math.max(walk,at(s-jamb),at(s+jamb)));
  // An unmeasured roof still needs clearance above the uphill wall.
  const cut=p.obs?.good?Infinity:Math.max(1.5,p.massing.height-1.35);
  return Math.max(g.hi-cut,landing+rise);
}

export function groundAtFront(tile,edges,g) {
  const f=mainFront(edges);
  if (!f) return g.mean;
  let m=-Infinity;
  for (let i=0;i<5;i++) {const [x,z]=f.at(f.len*(i+.5)/5,.8);m=Math.max(m,tile.height(x,z));}
  return Math.max(Math.min(m,g.hi),g.hi-1.1);
}

export function awning(sink,e,s0,s1,y,colour,h=.75,d=1.05) {
  const b=sink.buf('bldgTrim'),x=[FINISH.dark,0];
  polygon(b,[e.F(s0,y,d),e.F(s1,y,d),e.F(s1,y+h,.03),e.F(s0,y+h,.03)],colour,null,x);
  polygon(b,[e.F(s0,y-.2,d),e.F(s1,y-.2,d),e.F(s1,y,d),e.F(s0,y,d)],scale(colour,.9),null,x);
  polygon(b,[e.F(s0,y,d),e.F(s0,y+h,.03),e.F(s0,y,.03)],scale(colour,.8),null,x);
  polygon(b,[e.F(s1,y,.03),e.F(s1,y+h,.03),e.F(s1,y,d)],scale(colour,.8),null,x);
  polygon(b,[e.F(s1,y,d),e.F(s0,y,d),e.F(s0,y+h,.02),e.F(s1,y+h,.02)],scale(colour,.5),null,x);
}

function access(sink,e,s,half,reach) {
  if (!sink.ground) return true;
  const offsets=reach>2?[.8,reach*.5,reach]:[.8,reach];
  for (const t of [s-half,s,s+half]) for (const d of offsets) {
    const surface=sink.ground(...e.at(t,d));
    if (surface==='building' || surface==='water' || surface==='pool' || reach>2 && surface==='road') return false;
  }
  return true;
}

export function backWall(sink,p,e,{floor,top,pal,random,seed,grade,kind,pickup}) {
  const band=pal.base && (e.role!=='rear' || pickup)?Math.min(top,floor+(pickup ? .76 : .95)):floor;
  if (band>floor) wallQuad(sink,e,0,e.len,floor,band,pal.base.code,pal.base.colour,seed,{top,floor});
  wallQuad(sink,e,0,e.len,band,top,e.role==='rear' && pal.code===WALL.eifs?WALL.block:pal.code,pal.wall,seed,{top,floor});
  // Pull the base course round the service corner. Break long blind
  // elevations into structural bays without manufacturing shop entrances.
  if ((pickup || e.role==='side') && e.len>8 && top-floor>2.55) {
    const b=sink.near('bldgTrim',FADE.trim),metal=[FINISH.metal,FADE.trim];
    const colour=mix(pal.coping,pal.wall,.35),n=Math.min(16,Math.ceil(e.len/6.6));
    const sill=band>floor?band:floor+.68;
    if (band===floor) wallQuad(sink,e,.02,e.len-.02,floor,sill,pal.code,scale(pal.wall,.53),seed,{top,floor,o:.008});
    // The pickup window can start below the continuous sill on a slope.
    const ledge=(a,z)=>{if (z-a>.04) box(b,e.F,a,z,sill-.04,sill+.035,0,.065,colour,metal,'b');};
    if (pickup) {ledge(.02,p.driveThrough.s-1);ledge(p.driveThrough.s+1,e.len-.02);}
    else ledge(.02,e.len-.02);
    const pier=mix(pal.wall,colour,.42);
    for (let i=0;i<=n;i++) {
      const at=.19+i*(e.len-.38)/n;
      if (pickup && Math.abs(at-p.driveThrough.s)<1.95) continue;
      box(b,e.F,at-.125,at+.125,floor,top-.09,0,.10,pier,[FINISH.concrete,FADE.trim],'bud');
      if (i>0 && i<n) {
        const [x,z]=e.at(at,.111);
        sink.instance('bldgWallPack',x,Math.min(top-.33,sill+2.16),z,Math.atan2(e.nx,e.nz));
      }
    }
  }
  const looked=()=>{if (!pickup && !p.biz?.fuel && !p.wharf && p.corner?.includes(e.side)) sideWindows(sink,p,e,{floor,top,colour:pal.coping,seed,grade});};
  if (pickup || e.role!=='rear' || e.len<5) {looked();return;}
  const n=Math.max(1,Math.round(e.len/(kind==='pad'?12:9))),keep=[];
  for (let i=0;i<n;i++) {
    const s=e.len*(i+.4+random()*.2)/n,y=grade(s)+.03,meter=random()<.4;
    if (y+2.85>=top || !access(sink,e,s,.65,1.6)) continue;
    keep.push(s);
    pane(sink,e.F,s,y,.98,2.12,OPEN.service,scale(pal.wall,.55),seed,.05);
    const [x,z]=e.at(s,.02);
    sink.instance('bldgWallPack',x,y+2.65,z,Math.atan2(e.nx,e.nz));
    if (meter) {const at=Math.min(e.len-.4,s+1.5),[mx,mz]=e.at(at,.01);keep.push(at);sink.instance('bldgMeter',mx,y+1.4,mz,Math.atan2(e.nx,e.nz));}
  }
  // Scuppers and leaders.
  const b=sink.near('bldgTrim',FADE.fine),m=Math.max(1,Math.round(e.len/11));
  for (let i=0;i<m;i++) {
    const centre=e.len*(i+.5)/m;
    const s=[centre,centre-1.2,centre+1.2].find(t=>t>.25 && t<e.len-.25 && keep.every(a=>Math.abs(a-t)>.91));
    if (s==null) continue;
    box(b,e.F,s-.06,s+.06,floor+.1,top-1.15,0,.12,scale(pal.wall,.8),[FINISH.metal,FADE.fine],'bud');
    box(b,e.F,s-.17,s+.17,top-1.15,top-.8,0,.2,scale(pal.wall,.8),[FINISH.metal,FADE.fine],'b');
  }
  looked();
}

export function bigBoxWall(sink,p,e,{floor,top,roofY,pal,random,seed,grade,main,store=false}) {
  const r=p.brand?recipeById(p.brand):null,code=r?pal.code:pal.code===WALL.brick?WALL.block:WALL.tilt,H=top-floor,low=floor+Math.min(1.2,H*.15),hi=top-Math.min(1.6,H*.18);
  wallQuad(sink,e,0,e.len,floor,low,pal.base?.code ?? code,pal.base?.colour ?? scale(pal.wall,.72),seed,{top,floor});
  wallQuad(sink,e,0,e.len,low,hi,code,pal.wall,seed,{top,floor});
  wallQuad(sink,e,0,e.len,hi,top,code,pal.upper,seed,{top,floor});
  const n=Math.max(1,Math.round(e.len/9.2)),b=sink.buf('bldgTrim','all',false),x=[FINISH.concrete,0],pier=mix(pal.wall,pal.upper,.5);
  const portal=main && e.len>14,w=portal?Math.min(e.len*.36,r?.entryWidth ?? 20):0;
  const c=portal?Math.max(w/2+1,Math.min(e.len-w/2-1,p.door?.s ?? e.len*(.3+.4*random()))):0;
  if (e.role!=='rear') for (let i=0;i<=n;i++) {
    const s=e.len*i/n;
    if (portal && Math.abs(s-c)<w/2+.4) continue;
    box(b,e.F,Math.max(0,s-.4),Math.min(e.len,s+.4),floor,hi-.1,0,.16,pier,x,'bud');
  }
  box(b,e.F,0,e.len,hi-.1,hi+.1,0,.2,pal.upper,x,'b');
  if (portal) {
    const foot=doorLevel(floor,grade?.(c));
    // Entrance portal standing proud of the box.
    const d=1.6,up=top+(r?.entryLift ?? 1.3),B=sink.buf('bldgWall');
    const G=e.F,a=c-w/2,z=c+w/2,head=foot+3.6,gap=Math.min(w*.62,9);
    const quad=(pts,u)=>polygon(B,pts,pal.accent,(_,i)=>u[i],[1,WALL.eifs*256+seed]);
    const uv=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
    const fl=foot-.4;
    quad([G(a,fl,d),G(c-gap/2,fl,d),G(c-gap/2,head,d),G(a,head,d)],uv(a,fl,c-gap/2,head));
    quad([G(c+gap/2,fl,d),G(z,fl,d),G(z,head,d),G(c+gap/2,head,d)],uv(c+gap/2,fl,z,head));
    quad([G(a,head,d),G(z,head,d),G(z,up,d),G(a,up,d)],uv(a,head,z,up));
    quad([G(a,fl,0),G(a,fl,d),G(a,up,d),G(a,up,0)],uv(0,fl,d,up));
    quad([G(z,fl,d),G(z,fl,0),G(z,up,0),G(z,up,d)],uv(0,fl,d,up));
    quad([G(z,top-.5,-.5),G(a,top-.5,-.5),G(a,up,-.5),G(z,up,-.5)],uv(0,top,w,up));
    quad([G(a,top-.5,-.5),G(a,top-.5,0),G(a,up,0),G(a,up,-.5)],uv(0,top,.5,up));
    quad([G(z,top-.5,0),G(z,top-.5,-.5),G(z,up,-.5),G(z,up,0)],uv(0,top,.5,up));
    polygon(sink.buf('bldgTrim'),[G(a,up,d),G(z,up,d),G(z,up,-.5),G(a,up,-.5)],pal.coping,null,[FINISH.metal,0]);
    // Soffit and inner cheeks of the recess.
    polygon(sink.buf('bldgTrim'),[G(c-gap/2,head,0),G(c+gap/2,head,0),G(c+gap/2,head,d),G(c-gap/2,head,d)],pal.upper,null,[FINISH.paint,0]);
    quad([G(c-gap/2,fl,d),G(c-gap/2,fl,0),G(c-gap/2,head,0),G(c-gap/2,head,d)],uv(0,fl,d,head));
    quad([G(c+gap/2,fl,0),G(c+gap/2,fl,d),G(c+gap/2,head,d),G(c+gap/2,head,0)],uv(0,fl,d,head));
    // Keep both sidelights entirely inside the opening between the cheeks.
    // The linear soffit light, door and glass share one shop's closing time.
    const display=shopPane(sink,G,foot,seed),door=Math.min(4.2,gap*.5),lite=Math.min(2.12,(gap-door)*.5-.14);
    display(c,foot+.02,door,3,OPEN.entrance,pal.frame,seed,.1);
    for (const k of [-1,1]) display(c+k*(gap+door)*.25,foot+.15,lite,2.87,OPEN.store,pal.frame,(seed+k*9)&255,.14);
    box(b,G,c-gap*.39,c+gap*.39,head-.018,head,.8,.96,[.82,.77,.63],[-513-(seed&255),0],'bflru');
    // Bollards guard the doors.
    const N=sink.near('bldgTrim',FADE.trim);
    if (access(sink,e,c,gap*.5,3)) for (let i=0,m=Math.max(3,Math.round(gap/1.7));i<m;i++) {const [px,pz]=e.at(c-gap*.5+gap*(i+.5)/m,d+1.25);post(N,px,pz,Math.min(foot,grade?.(c) ?? foot)-.2,foot+.95,.1,.1,7,[.72,.53,.06],[FINISH.paint,FADE.trim],true);}
    const plot=!store && gardenEnd(p,e,c);
    if (plot) garden(sink,p,e,plot,{floor,top,pal,hi,roofY:roofY ?? top-1});
    // A coffee counter inside does not name the hall: a chain far too small for it has its sign beside the doors.
    const anchor=p.biz?.anchor,within=!r && recipeById(anchor?.brand)?.fit?.[1]*2.5<p.f?.area,name=r?.text || (within?p.b.name || '':ownName(p)) || (store?'':soloTrade(p)?.text ?? '');
    if (name) putSign(sink,new Face(e),{text:name,brand:r?.id ?? ''},[region(a,z,head+.1,up-.2,{o:d+.07,wall:pal.accent,at:.45,maxW:w*.88})],{h:Math.min(2.2,(up-head)*.4),seed});
    if (r?.stripes) {stripes(sink,e,0,a,hi+.02,r.stripes,.32);stripes(sink,e,z,e.len,hi+.02,r.stripes,.32);}
    // A bank, a coffee shop or a pharmacy within carries its own small name beside the doors.
    const side=new Face(e);
    side.block(a-.2,z+.2,floor,top+9);
    if (r?.stripes) side.block(0,e.len,hi-r.stripes.length*.32-.05,hi+.1);
    for (const {item:t,s:at} of supportedBays((p.biz?.tenants ?? []).filter(t=>within || t!==anchor),e,Math.max(1,Math.floor(e.len/8))).slice(0,2)) {
      if (at>3 && at<e.len-3 && (at<a-1 || at>z+1)) putSign(sink,side,t,[region(Math.max(.5,at-4),Math.min(e.len-.5,at+4),floor+(hi-floor)*.5,hi-.3,{o:.23,wall:pal.wall,s:at})],{h:.75,seed});
    }
    sink.colliders.push({type:'prism',ring:[[a,0],[c-gap/2,0],[c-gap/2,d],[a,d]].map(([q,o])=>e.at(q,o)),y0:foot-1,y1:up,kind:'building'},
      {type:'prism',ring:[[c+gap/2,0],[z,0],[z,d],[c+gap/2,d]].map(([q,o])=>e.at(q,o)),y0:foot-1,y1:up,kind:'building'});
  } else if (e.role==='front' && e.len>12 && r?.stripes) stripes(sink,e,0,e.len,hi+.02,r.stripes,.32);
  else if (e.role==='rear' && e.len>12) docks(sink,p,e,{floor,top,pal,random,seed,grade,share:.45});
}

/** One wall of a mall: a big store's own, or the hall's with its gate. */
export function mallWall(sink,p,e,o,{stores,gates}) {
  const b=blockAt(p,...e.at(e.len/2,-1));
  if (b) {bigBoxWall(sink,asStore(p,b),e,{...o,top:o.top+(o.massed?0:b.lift),pal:b.pal,main:stores.get(b)===e.key || stores.get(b)===e,store:true});return;}
  bigBoxWall(sink,{...p,biz:null},e,{...o,main:false});
  const g=o.top-o.floor>4.2 && gateOn(p,e,gates);
  if (g) gate(sink,e,g.s,g.w,{...o,floor:doorLevel(o.floor,o.grade?.(g.s)),name:p.mall.name,colour:p.finish.pal.wall});
}

/** A bank of dock doors with seals, and man doors. */
export function docks(sink,p,e,{floor,top,pal,random,seed,grade=()=>floor,share=.5}) {
  const n=Math.max(1,Math.min(14,Math.floor(e.len*share/4.2))),gap=e.len-n*4.2;
  const left=random()<.5,starts=[left?.15:.85,.5,left?.85:.15];
  // Prefer the stretch with a clear apron. A short shed gets a grade door
  // where a raised seal would project above its eaves.
  let best=null;
  for (const shift of starts) {
    const start=gap*shift,spots=[];
    for (let i=0;i<n;i++) {
      const s=start+4.2*(i+.5);
      if (access(sink,e,s,1.68,5.5)) spots.push(s);
    }
    if (!best || spots.length>best.spots.length) best={start,spots};
    if (spots.length===n) break;
  }
  const {start,spots}=best;
  for (const [i,s] of spots.entries()) {
    const g=grade(s),sill=g+1.15;
    if (sill+3.6>top) {
      if (top-g>3.2) pane(sink,e.F,s,g+.035,3.15,Math.min(3.6,top-g-.35),OPEN.dock,[.48,.49,.49],seed+i&255,.12);
      continue;
    }
    pane(sink,e.F,s,sill,2.7,3,OPEN.dock,[.62,.62,.6],seed+i&255,.12);
    const [x,z]=e.at(s);
    sink.instance('bldgDockGear',x,sill,z,Math.atan2(e.nx,e.nz),1,1,1);
  }
  const s=[start+n*4.2+1.4,start-1.4].find(t=>t>.8 && t<e.len-.8 && access(sink,e,t,.65,1.6));
  const ground=s!=null?grade(s):Infinity;
  if (ground+2.8<top) {
    const y=ground+.035,[x,z]=e.at(s,.02);
    pane(sink,e.F,s,y,1,2.12,OPEN.service,scale(pal.wall,.5),seed,.05);
    sink.instance('bldgWallPack',x,y+2.53,z,Math.atan2(e.nx,e.nz));
  }
}

export {ringArea,roofBox};
