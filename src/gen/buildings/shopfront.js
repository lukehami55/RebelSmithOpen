// Street walls of shops: one bay per tenant, each with the sign its record supports and nothing where none does.
import {wallQuad,copingEdge,ringEdges} from './flat.js';
import {walkDisplay,shadeDepth} from './promenade-kit.js';
import {OPEN,shopPane} from './openings.js';
import {box,polygon} from './mesh.js';
import {number} from './signs.js';
import {FADE} from './shell.js';
import {FINISH,rgb,scale,mix,luminance} from './style.js';
import {frontRecipe} from '../brands/generation.js';
import {commercialType,recipeById} from '../brands/catalogue.js';
import {hasMark,marks,markLayout,emblem} from '../brands/emblems.js';
import {drawSign,hangingSign,raised,stripes,blade,gableEntry,entryShade,readable,hex} from '../brands/pieces.js';
import {Face,band,gable} from '../brands/fit.js';
import {hashString} from '../../core/rng.js';
import {joinsOn} from './skyways.js';
import {awning} from './retail.js';
import {shopOpening,shopGlass,shopSign,storeAnchor} from './storefront.js';
import {mainFront,nearestDoor,diningBay} from './frontage.js';
import {fillShops,measuredShops,soloTrade} from './shop-trades.js';
import {glassRoom,roomFor} from './glassroom.js';
import {stationGlass} from './stationfront.js';

// A directory can list a whole centre. A wall sign needs a projection into this
// actual unit. Where several names fall in one unit the surest keeps it, and the
// next takes the free unit beside it if its point lies near that one's wall.
export function supportedBays(tenants,e,n,bays=null) {
  if (e.role!=='front' || !(n>0)) return [];
  const width=e.len/n,held=new Map(),margin=Math.min(.65,width*.10),span=i=>bays?[bays[i].s0,bays[i].s1]:[i*width,(i+1)*width],rest=[];
  const surer=(a,b)=>(b.brand?1:0)-(a.brand?1:0) || (b.place?.confidence ?? 0)-(a.place?.confidence ?? 0) || (a.text<b.text?-1:a.text>b.text?1:0);
  for (const item of tenants) {
    const x=item.x-e.b[0],z=item.z-e.b[1],s=x*e.rx+z*e.rz,depth=x*e.nx+z*e.nz;
    const i=bays?bays.findIndex(b=>s>=b.s0 && s<b.s1):Math.floor(s/width);
    if (!(i>=0 && i<n && depth>=-10 && depth<=3.5) || !item.text || item.place?.confidence<.65) continue;
    if (Math.min(s-(bays?.[i].s0 ?? i*width),(bays?.[i].s1 ?? (i+1)*width)-s)<margin) continue;
    const was=held.get(i),q={item,i,s},twin=[...held.values()].find(h=>h.item.text===item.text);
    // Two records of one business: one bay.
    if (twin) {if (surer(twin.item,item)<=0) continue;held.delete(twin.i);}
    if (was && surer(was.item,item)<=0) {rest.push(q);continue;}
    if (was) rest.push(was);
    held.set(i,q);
  }
  for (const q of rest.sort((a,b)=>a.s-b.s || surer(a.item,b.item))) {
    if ([...held.values()].some(h=>h.item.text===q.item.text)) continue;
    let to=-1,near=Math.min(4,width*.45);
    for (const i of [q.i-1,q.i+1]) if (i>=0 && i<n && !held.has(i)) {
      const [a,b]=span(i),d=i<q.i?q.s-b:a-q.s;
      if (d<near) {near=d;to=i;}
    }
    if (to>=0) held.set(to,{item:q.item,i:to,s:(span(to)[0]+span(to)[1])/2});
  }
  return [...held.values()].sort((a,b)=>a.i-b.i);
}

export function tenantsOn(p,e,edges,n,bays=null) {
  if (!p.biz?.tenants?.length || e.role!=='front') return [];
  const walls=edges.filter(q=>q.role==='front' && q.len>4.2);
  const candidates=(p.biz?.tenants ?? []).filter(t=>{
    let best=null,least=Infinity,next=Infinity;
    for (const q of walls) {
      const dx=t.x-q.b[0],dz=t.z-q.b[1],s=dx*q.rx+dz*q.rz;
      if (s<0 || s>q.len) continue;
      const d=Math.abs(dx*q.nx+dz*q.nz);
      if (d<least) {next=least;least=d;best=q;}
      else next=Math.min(next,d);
    }
    return best===e && next-least>.75;
  });
  return supportedBays(candidates,e,n,bays);
}

// Keep entrance positions independent of roof equipment and sign choices.
export function shopBays(p,e,edges,primary) {
  const single=e.len<9,unit=(p.kind==='strip'?7:8)*(1+(p.seed%31)/60);
  let n=single?1:Math.max(1,Math.round(e.len/unit));
  const shown=p.biz?.tenants?.length ?? 0;
  if (primary && shown>1) {
    const front=edges.filter(q=>q.role==='front' && q.len>4.2).reduce((s,q)=>s+q.len,0);
    n=Math.max(n,Math.min(Math.floor(e.len/5),Math.ceil(shown*e.len/Math.max(1,front))));
  }
  // Reserve a wide end unit nearest the mapped large tenant. The seed
  // chooses an end only where no anchor is mapped.
  const pin=p.biz?.tenants?.find(t=>/^(big-box|discount|grocery)$/.test(commercialType(t.place) || t.brand));
  const along=pin?(pin.x-e.b[0])*e.rx+(pin.z-e.b[1])*e.rz:null;
  // On a single frontage include recovered names in the minimum. Where a
  // measured majority fits, prefer their count to a speculative extra bay.
  // Close to a rounding boundary, allow 35 cm of give in the usual width.
  if (primary && !pin && !p.brand && !single && p.confirmed?.some(t=>t.edge===e.i) &&
      !edges.some(q=>q.i!==e.i && q.role==='front' && q.len>4.2)) {
    const known=shown+p.confirmed.length;
    if (known>n) n=Math.max(n,Math.min(known,Math.floor(e.len/5)));
    else if (known>=3 && known<n && known*2>n) {
      if (e.len/known<=unit*1.25) n=known;
      else if (e.len/(n-1)-unit<=unit-e.len/n+.35) n--;
    }
  }
  const strip=primary && p.kind==='strip' && n>=3;
  const row=primary && !pin && !p.brand && measuredShops(p,e,n);
  const end=strip?((pin?along<e.len/2:p.seed&1)?0:n-1):-1;
  const weights=Array.from({length:n},(_,i)=>!strip?1:i===end?1.85:.88+((i*7+p.seed)%5)*.06);
  const module=e.len/weights.reduce((a,b)=>a+b,0);
  let start=0;
  return weights.map((weight,i)=>{
    const s0=start,s1=row?row[i].end:i===n-1?e.len:start+weight*module;
    start=s1;
    const pier=single?.9:.55,width=Math.min(1.9,(s1-s0-2*pier)*.4),doorLeft=((p.seed>>2)+i)%2===0;
    return {s0,s1,s:doorLeft?s0+pier+width/2+.1:s1-pier-width/2-.1,width,doorLeft,pier,anchor:i===end,...(row?{tenant:row[i].t}:{})};
  });
}

export function stripDoor(p,paths) {
  const edges=ringEdges(p.reg.ring,p),e=mainFront(edges);
  if (!(e?.len>4.2)) return null;
  const bays=shopBays(p,e,edges,true);
  const names=bays[0]?.tenant?bays.map((b,i)=>({i,item:b.tenant})):
    p.biz?.tenants?.some(t=>t.food)?tenantsOn(p,e,edges,bays.length,bays):[];
  for (const {i,item} of names) {
    const d=bays[i];
    diningBay(p,e,item,d.s,d.width,d.s0+d.pier,d.s1-d.pier);
  }
  return nearestDoor(p,e,paths,bays);
}

const glazing=(sink,e,pal,seed,{s0,s1,floor,head,pier,doorLeft,sill,primary,i,s:ds,width:doorW,walk,tenant,food})=>{
  const g0=doorLeft?s0+pier+doorW+.2:s0+pier,g1=doorLeft?s1-pier:s1-pier-doorW-.2;
  const display=shopPane(sink,e.F,floor,seed+i*31,food,tenant);
  if (primary || walk || i%2===0) display(ds,floor+.02,doorW,head-floor-.02,OPEN.entrance,pal.frame,seed+i*3&255,.16);
  if (g1-g0>.6) display((g0+g1)/2,floor+sill,g1-g0,head-floor-sill,OPEN.store,pal.frame,seed+i*7&255,.16);
  return walk && walkDisplay(sink,e,g0,g1,floor,head,(seed+i*37)&255,food,awning);
};

/** Lit cabinets, [letters, field], and the colours raised letters are ordered in: red and white above all. */
const CABINETS=[['#1d1d1f','#efece4'],['#a8262b','#efece4'],['#1f3f7a','#efece4'],['#1f5a3c','#efece4'],['#f6f1e4','#a8262b'],['#f6f1e4','#1f4a86'],['#f3ecd6','#1f5338'],['#1d1d1f','#e9bd2b']];
const LETTERS=['#b3161c','#f2efe6','#b3161c','#f2efe6','#1b4690','#1d1d1f','#f2efe6','#17623a','#d8641c','#5b2f7a'];
/** How a business letters itself on a wall of a colour: {text, ink, panel}. */
export function styleOfSign(t,wall,seed=0) {
  const r=t.brand?recipeById(t.brand):null,k=hashString(t.text);
  if (r) return {text:r.text || t.text,ink:r.ink,panel:r.panel && luminance(hex(r.panel))>0?r.panel:contrast(r.ink,wall)?null:r.panel2 ?? '#2a2a2c'};
  // Ordinary tenants: raised letters on the wall, or a lit cabinet.
  if (k%5<2) {const [ink,panel]=CABINETS[k%CABINETS.length];return {text:t.text,ink,panel};}
  const ink=LETTERS[(k>>>4)%LETTERS.length];
  return {text:t.text,ink:contrast(ink,wall)?ink:readable(wall,k+seed),panel:null};
}
/** Puts one business's name on the best region of a face that holds it; smaller, barer, or hung out from the wall before it is left off. */
export function putSign(sink,face,t,regions,{h,maxW=Infinity,min=.2,seed=0,hang=null}={}) {
  const list=regions.filter(Boolean);
  if (!t?.text || !list.length && !hang) return null;
  // Nothing is lettered where a skyway goes into the wall.
  if (sink.keepOff?.length) for (const b of joinsOn(face.e,sink.keepOff)) face.block(...b);
  const dressed=list.map(r=>({...r,panel:r.panel!==undefined?r.panel:styleOfSign(t,r.wall,seed).panel})),text=styleOfSign(t,list[0]?.wall ?? [.5,.5,.5],seed).text;
  let q=null;
  if (hasMark(t.brand)) {
    const id=t.brand,layout=markLayout(id,text,t.wordOnly);
    const fields=dressed.map(r=>({...r,margin:Math.min(.06,r.margin ?? .06),
      panel:(id==='culvers' || id==='target' || id==='mcdonalds') && !r.keep?null:marks[id][1]}));
    q=face.place(text,fields,{h:Math.min(1.2,h),maxW,min,layout});
  }
  q??=face.place(text,dressed,{h,maxW,min});
  // Bare letters take less room than a cabinet.
  if (!q || q.k<h*.45) {
    const bare=dressed.filter(r=>r.panel && !r.keep).map(r=>({...r,panel:null}));
    if (!q && bare.length) q=face.place(text,bare,{h,maxW,min});
  }
  if (q) {
    const look=styleOfSign(t,q.region.wall,seed),ink=q.panel || contrast(look.ink,q.region.wall)?look.ink:readable(q.region.wall,seed);
    drawSign(sink,face.e.F,q,{ink,back:q.region.back?.(q.y+q.plate.hi) ?? 0});
    return q;
  }
  if (hang && text.length<15) hangingSign(sink,face,hang,styleOfSign(t,[.5,.5,.5],seed),text);
  return null;
}
const contrast=(ink,wall)=>Math.abs(Math.sqrt(luminance(hex(ink)))-Math.sqrt(luminance(wall)))>.22;

/** Rise, run and lettering height of a roof skirt over its eave. */
export function skirt2(high,top,floor) {
  const rise=Math.max(1.5,Math.min(3.2,floor+high-.1-top));
  return {rise,up:Math.min(rise*.8,1.5),run:.6+rise*.75};
}

// Folded triangular section, sloped to shed water with both ends closed.
export function dripEdge(T,F,l,r,y,depth,below,above,colour,finish) {
  const a=F(l,y,depth),b=F(r,y,depth),c=F(l,y+above,0),d=F(r,y+above,0);
  const p=F(l,y-below,0),q=F(r,y-below,0);
  polygon(T,[a,b,d,c],colour,null,finish);
  polygon(T,[p,q,b,a],colour,null,finish);
  polygon(T,[p,a,c],colour,null,finish);
  polygon(T,[b,q,d],colour,null,finish);
}

/** A row of bays: piers, glazing, sign band, canopy. */
export function shopWall(sink,p,e,edges,{floor,top,pal,random,seed,kind,primary,pitch,walk=false,under=null,open=5}) {
  const H=top-floor,single=e.len<9,bays=shopBays(p,e,edges,primary),n=bays.length;
  const continuous=kind==='strip' && primary && !walk && !pitch && n>=3,head=floor+Math.min(H-1.5,H>5.4?3.1:2.75),named=new Map(tenantsOn(p,e,edges,n,bays).map(q=>[q.i,q.item])),held=primary && !walk?fillShops(p,e,bays,named):named;
  const b=sink.near('bldgTrim',FADE.trim),x=[FINISH.metal,FADE.trim],face=new Face(e);
  // Gutters and downpipes hang below a sloped roof's eave; piers and lamps stand out from the wall.
  for (let i=0;i<n && !single;i++) {const a=bays[i].s0;face.block(a-.3,a+.3,floor,top+2);if (i) face.block(a+.12,a+.5,head+.25,head+.8);}
  if (!single) face.block(e.len-.3,e.len+.3,floor,top+2);
  if (continuous) {
    const depth=Math.min(...bays.map(({s0,s1})=>shadeDepth(sink,p,e,s0,s1,1.65)));
    box(sink.buf('bldgTrim'),e.F,.08,e.len-.08,head+.02,head+.23,0,depth,pal.coping,[FINISH.metal,0],'b');
  }
  if (p.number && primary && e.len>5) number(sink,face,p.number,{s:1.1,y0:head+.22,y1:top-.3,h:.32,wall:pal.wall});
  for (let i=0;i<n;i++) {
    const {s0,s1,pier,anchor}=bays[i],w=s1-s0,t=held.get(i) ?? null,raisedBay=continuous && anchor;
    const colour=raisedBay?pal.upper:i%3===1 && kind==='strip'?mix(pal.wall,pal.upper,.5):pal.wall,up=raisedBay?top+.9:top;
    // A row can descend with the walk beneath a common parapet. Lower
    // the complete display and hood with the door, keeping the sign band.
    const [gx,gz]=e.at(bays[i].s,.5);
    const base=sink.grade && /^(path|hard|sidewalk|parking|driveway)$/.test(sink.ground?.(gx,gz))?
      Math.max(floor-3.5,Math.min(floor,sink.grade(gx,gz)+.04)):floor;
    const lintel=Math.min(head,base+3.1),q=walk || continuous?null:shopOpening({s0:s0+pier-.44,s1:s1-pier+.44,s:bays[i].s,width:bays[i].width},{seed:seed+i*31,old:false});
    const foot=q?Math.min(base,floor):floor,bandTo=pal.base?foot+.95:foot,wall=(a,b,y0,y1,c=pal.code,k=colour)=>wallQuad(sink,e,a,b,y0,y1,c,k,seed,{top:up,floor});
    under?.(s0,s1,foot);
    // The wall stands open where a shop front is set into it.
    for (const [a,b] of q?[[s0,q.in0],[q.in1,s1]]:[[s0,s1]]) {
      if (pal.base) wall(a,b,foot,bandTo,pal.base.code,pal.base.colour);
      wall(a,b,bandTo,q?lintel:up);
    }
    if (q) wall(s0,s1,lintel,up);
    if (!raisedBay && !pitch) copingEdge(sink,{F:(s,y,o)=>e.F(s0+s,y,o),len:w},top,pal.coping);
    if (raisedBay) {
      const B=sink.buf('bldgWall'),ex=[.5,pal.code*256+seed],uv=(_,k)=>[k%3?1:0,k<2?0:1];
      polygon(B,[e.F(s1,top,-.5),e.F(s0,top,-.5),e.F(s0,up,-.5),e.F(s1,up,-.5)],colour,uv,ex);
      polygon(B,[e.F(s0,top,-.5),e.F(s0,top,0),e.F(s0,up,0),e.F(s0,up,-.5)],colour,uv,ex);
      polygon(B,[e.F(s1,top,0),e.F(s1,top,-.5),e.F(s1,up,-.5),e.F(s1,up,0)],colour,uv,ex);
      polygon(sink.buf('bldgTrim'),[e.F(s0,up,0),e.F(s1,up,0),e.F(s1,up,-.5),e.F(s0,up,-.5)],pal.coping,null,[FINISH.metal,0]);
      box(b,e.F,s0-.03,s1+.03,up-.22,up+.02,0,.06,pal.coping,x,'b');
    }
    if (!single) box(sink.buf('bldgTrim','all',false),e.F,s0-.28,s0+.28,floor,up-.25,0,.12,mix(colour,pal.upper,.4),[FINISH.concrete,0],'bd');
    const [lx,lz]=e.at(s0+.3,.12);
    if (i) sink.instance('bldgWallPack',lx,head+.5,lz,Math.atan2(e.nx,e.nz));
    if (q) {
      const reach=open>1.6?Math.min(1.15,open-.5):0;
      shopGlass(sink,e.F,q,{y0:base,low:foot,head:lintel,old:false,seed,tenant:t,colour:null,wall:pal.base?.colour,code:pal.base?.code,primary:primary || i%2===0});
      const sign=shopSign(sink,e.F,{s0:s0+(single?.2:.42),s1:s1-(single?.2:.42),head:lintel+.1,y1:up-(pitch?.42:.28),y0:base,t,seed,k:seed+i*31,old:false,trim:pal.coping,wall:colour,reach,mix:[14,t?46:34,76],bare:true,size:Math.max(1,Math.min(2,(up-lintel)/1.9))});
      if (!sign.cover && reach) box(sink.buf('bldgTrim'),e.F,s0+pier-.2,s1-pier+.2,lintel-.02,lintel+.13,0,shadeDepth(sink,p,e,s0+pier,s1-pier,reach),pal.coping,[FINISH.metal,0],'b');
      continue;
    }
    const r=t?.brand?recipeById(t.brand):null,awned=!continuous && (r?Boolean(r.awning) && (!hasMark(r.id) || up-head>2.27):random()<.4 && up-head>1.75),signY=head+(awned?.95:.28);
    const shaded=glazing(sink,e,pal,seed,{s0,s1,floor:base,head:lintel,...bays[i],sill:random()<.35?.55:.04,primary,i,walk,tenant:t,food:t?.food});
    const cap=storeAnchor(t,w)?Math.min(1.8,w*.1):.62;
    if (t) putSign(sink,face,t,[band(s0+.12,s1-.12,signY,up-(raisedBay?.3:.26),{wall:colour,at:.4,margin:.1})],{h:Math.min(cap,(up-signY)*(hasMark(t.brand)?.55:.42)),hang:{s:s0+.45,y:floor+2.75,top:up-.3}});
    else if (!walk && primary && up-signY>.9) {
      // A painted sign field under a folded, sloping metal cap.
      const T=sink.buf('bldgTrim','all',false),l=s0+w*.18,r=s1-w*.18,y=signY+Math.min(.7,(up-signY)*.5);
      const F=e.F;
      polygon(T,[F(l,signY+.1,.012),F(r,signY+.1,.012),F(r,y,.012),F(l,y,.012)],mix(colour,pal.upper,.6),null,[FINISH.paint,0]);
      dripEdge(T,F,l,r,y,.09,0,.04,pal.coping,[FINISH.metal,0]);
    }
    if (!shaded && !continuous) {
      const depth=shadeDepth(sink,p,e,s0+pier,s1-pier,awned?1.05:1.25);
      if (awned) awning(sink,e,s0+pier-.15,s1-pier+.15,lintel+.05,r?.awning?hex(r.awning):pal.accent,.75,depth);
      else {
        const T=sink.buf('bldgTrim');
        box(T,e.F,s0+pier-.2,s1-pier+.2,lintel+.02,lintel+.2,0,depth,pal.coping,[FINISH.metal,0],'b');
        if (primary && !walk && !t && up-signY>.9) {
          const s=bays[i].s,unit=(seed+i*31)&255;
          box(T,e.F,s-.68,s+.68,lintel+.01,lintel+.02,.38,.51,[.85,.77,.62],[-513-unit,0],'bflru');
        }
      }
    }
  }
}

/** Counter restaurants built or last dressed between about 1980 and 2000. */
const lounge=p=>p.finish?.generation==='earlier' && p.brand!=='tacobell' && p.f.area>210 || p.brand==='fast-food' && p.f.year>=1976 && p.f.year<2000 && p.f.area>180;
/** The customers' side of a building with one business: an entrance piece, long glazing, its name. */
export function soleFront(sink,p,e,{floor,top,pal,random,seed,primary,pitch,ground,form,high,roofSkirt}) {
  const r=frontRecipe(p),H=top-floor,t=p.biz?.anchor ?? soloTrade(p),name=r?.text || t?.text || '';
  const food=Boolean(t?.food || r?.food),station=Boolean(r?.fuel || p.biz?.fuel);
  const display=shopPane(sink,e.F,floor,seed,food,t);
  // A raised cabinet can bridge the shallow painted bands. Keep a
  // dedicated band above the glazing even on a low single-storey pad.
  const cabinet=hasMark(r?.id) && r.stripes && form!=='mansard' && !pitch;
  const wing=r?.profile==='wing' && form!=='mansard' && !pitch;
  const skirt=form==='mansard',head=floor+Math.min(skirt?H-.35:cabinet?Math.max(2.24,H-1.84):H-1.45,2.85),bandTo=pal.base?Math.min(floor+.9,head):floor;
  if (pal.base) wallQuad(sink,e,0,e.len,floor,bandTo,pal.base.code,pal.base.colour,seed,{top,floor});
  wallQuad(sink,e,0,e.len,bandTo,top,pal.code,pal.wall,seed,{top,floor});
  if (!pitch && !skirt) copingEdge(sink,e,top,pal.coping);
  // A tower or a blade stands up through a parapet; under a sloped roof's eave only a gable or a plain canopy fits.
  const wanted=primary && !skirt || primary && r?.entry==='gable'?r?.entry ?? (H>4.4?'tower':'plain'):'plain',entry=pitch && wanted!=='gable'?'plain':wanted;
  const s=primary && p.door?.s!=null?p.door.s:e.len<9?e.len/2:e.len*(.34+.32*random());
  // Centre the wider signed pediment on the actual threshold, retaining
  // the same end margins on an off-centre approach or a cut ground span.
  const gabled=entry==='gable' && hasMark(r?.id);
  const w=gabled?Math.min(r.entryWidth,e.len*.58,2*Math.min(s,e.len-s)-.8):
    Math.min(e.len*.42,r?.entryWidth ?? (entry==='gable'?8:5.6),Math.max(3.4,e.len*(r?.entryWidth?.38:.3)));
  const c=Math.max(w/2+.4,Math.min(e.len-w/2-.4,s)),text=skirt?Math.min(1,(floor+high-top)*.4):Math.min(r?.signHeight ?? .85,H*(r?.signHeight?.19:.16));
  // Narrow fascia on low walls leaves a readable sign band.
  const stripeH=Math.min(r?.stripeHeight ?? .2,H<4.6?.12:.2);
  const face=new Face(e),regions=[],low=head+.24,eave=skirt?floor+Math.min(3.1,H):Math.min(top-.2,floor+3.2),crest=cabinet?.15:r?.stripes && !skirt?r.stripes.length*stripeH+.3:.26;
  if (!skirt && !cabinet && r?.stripes) face.block(0,e.len,top-.3-r.stripes.length*stripeH,top);
  if (pitch) face.block(0,e.len,top-.3,top+1);
  let tall=text,wordOnly=false;
  if (primary && e.len>5) {
    if (entry==='tower' || entry==='portal') {
      const up=top+Math.min(r?.entryLift ?? 1.5,H*.31);
      if (r?.id==='walgreens') {
        // Deep pharmacy vestibule with splayed brick returns, transom
        // and wrapping cap. Leave the central doorway on its planned axis.
        const T=sink.buf('bldgTrim'),a=c-w/2,b=c+w/2,metal=[FINISH.metal,0];
        for (const side of [-1,1]) {
          const x=c+side*w/2,run=Math.min(.8,w*.13);
          const G=(s,y,d)=>e.F(x+s,y,d+.56-side*s*.8);
          box(T,G,side>0?-run:.02,side>0?-.02:run,ground-.2,up-.2,0,.11,pal.accent,metal);
          box(T,e.F,x-.1,x+.1,ground-.2,up-.2,.49,.79,pal.coping,metal);
        }
        box(T,e.F,a-.15,b+.15,up-.26,up+.02,-.2,1.39,pal.coping,metal);
        box(T,e.F,a+.15,b-.15,head-.02,head+.11,.48,1.44,pal.coping,metal);
        box(T,e.F,c-w*.26,c+w*.26,head-.38,head-.05,.53,.65,pal.frame,[FINISH.glass,0]);
      }
      raised(sink,e,c-w/2,c+w/2,{y0:ground-.4,top,up,d:.55,code:pal.code,colour:pal.accent,coping:pal.coping,seed,open:{s:c,w:Math.min(3,w*.7),y:head}});
      tall=Math.min(text*1.1,(up-head)*.36);
      face.block(c-w/2-.06,c+w/2+.06,floor,top+3);
      const inset=r?.id==='walgreens'?.9:0;
      regions.push({...band(c-w/2+inset,c+w/2-inset,head+.1,up-.3,{o:.6,wall:pal.accent,at:.45}),own:true});
    } else if (entry==='gable') {
      const slope=pitch?.solids?.[0]?.slope ?? 0,rise=Math.max(1.2,Math.min(3,w*(r?.entryRise ?? .36),skirt?floor+high-eave+.2:9,pitch?top-eave+1.4*slope-.15:9)),g=gableEntry(sink,e,c,w,{floor,eave,rise,depth:1.7,tint:p.finish.tint ?? pal.coping,wall:pal.upper,code:pal.code,trim:rgb('#e6e2d8'),seed,ground,base:pal.base?.colour,baseCode:pal.base?.code,back:skirt?2.2:1.4,profile:r?.profile});
      sink.colliders.push(...g.colliders);
      // Finish the sheltered return. Sidelights flank the public threshold,
      // leaving the posts, accessible approach and clear door width intact.
      const T=sink.near('bldgTrim',FADE.trim),metal=[FINISH.metal,FADE.trim];
      const jamb=Math.min(1,w*.25)+.075,glass=Math.min(1.15,w*.5-jamb-.85);
      if (glass>.46 && head-floor>2) for (const k of [-1,1]) {
        const at=c+k*(jamb+glass*.5);
        display(at,floor+.18,glass,head-floor-.21,OPEN.store,pal.frame,(seed+k*7)&255,.12);
        box(T,e.F,at-glass*.5,at+glass*.5,floor+.13,floor+.18,0,.1,pal.coping,metal,'b');
      }
      for (const k of [-1,1]) {
        const at=c+k*(w*.5-.22);
        box(T,e.F,at-.28,at+.28,floor+.9,floor+.98,1.25,1.83,pal.coping,metal);
        box(T,e.F,at-.09,at+.09,eave-.75,eave-.37,1.69,1.785,pal.frame,metal,'b');
        box(T,e.F,at-.061,at+.061,eave-.69,eave-.43,1.78,1.805,[.82,.71,.53],[-513-(seed&255)-(food?256:0),FADE.trim],'b');
      }
      face.block(c-w/2-.4,c+w/2+.4,floor,eave+rise+.1);
      // Inside the rakes, above the beam.
      regions.push({...gable(c,w/2*(rise-.22)/rise,eave,rise-.22,{o:1.73,wall:pal.upper,margin:.12}),own:true,h:Math.min(.8,rise*.4)});
    } else if (entry==='blade') {
      const at=Math.max(.47,c-w/2-.4),width=Math.min(.9,2*(c-w*.25-at-.065));
      blade(sink,e,at,width,floor,top+1.1,pal.accent,seed,r?.profile);
      if (wing && at>=1.03 && e.len-at>1.03) {
        wordOnly=true;
        // The tower carries its own large arches above the line of glass.
        const size=Math.min(1.94,top-head+.68);
        box(sink.buf('bldgTrim'),e.F,at-size/2,at+size/2,top+.95-size,top+.95,.32,.53,hex('#c51823'),[FINISH.paint,0]);
        emblem(sink,e.F,r.id,at,top+.95-size/2,.555,size*.87);
        face.block(at-size/2,at+size/2,top+.95-size,top+1);
      }
      face.block(at-.5,at+.5,floor,top+2);
      regions.push(band(at+(wing?1.14:.5),Math.min(e.len-.2,at+10),low,top-crest,{wall:pal.wall,at:.5}));
    }
    display(c,floor+.02,Math.min(2,w*.5),head-floor-.05,OPEN.entrance,pal.frame,seed+3&255,.2);
    if (entry!=='tower' && entry!=='portal' && entry!=='gable') {entryShade(sink,e,c,head,shadeDepth(sink,p,e,c-1.8,c+1.8,1.3),pal,r?.profile);face.block(c-1.8,c+1.8,head,head+.22);}
  }
  if (station && primary && !skirt && !pitch && entry!=='gable') {
    const depth=shadeDepth(sink,p,e,.5,e.len-.5,1.15);
    for (const [a,b] of entry==='tower' || entry==='portal'?[[.4,c-w/2-.05],[c+w/2+.05,e.len-.4]]:[[.4,c-1.85],[c+1.85,e.len-.4]]) if (b-a>1) box(sink.buf('bldgTrim'),e.F,a,b,head+.02,head+.2,0,depth,pal.coping,[FINISH.metal,0],'b');
    face.block(0,e.len,head,head+.22);
  }
  // Dining-room glazing either side of the door; a working end stays solid.
  const gap=primary && e.len>5?[c-w/2-(entry==='blade'?1:.35),c+w/2+.35]:[e.len*.5,e.len*.5],sill=.75,runs=[[.7,gap[0]],[gap[1],e.len-.7]];
  // The glazed lean-to of an earlier generation stands before the longer run.
  const lean=primary && food && lounge(p) && !pitch && !station && e.len>11?runs[0][1]-runs[0][0]>=runs[1][1]-runs[1][0]?0:1:-1;
  for (const [k,[a,b]] of runs.entries()) {
    const len=b-a;
    if (k===lean && len>=4 && roomFor(sink,e,a,Math.min(b,a+10))) {glassRoom(sink,e,a,Math.min(b,a+10),{floor,head:skirt?head+.1:head+.3,pal,seed:seed+k*29});face.block(a,b,head,head+.35);continue;}
    if (station) {
      // Under a low eave the glass goes up beside the sign, which hangs over the door.
      const over=Math.max(head,Math.min(floor+2.35,top-.5));
      if (primary && len>=1.6) {stationGlass(sink,e,a,b,{floor,head:over,pal,seed:seed+k*3,display});if (over>head) face.block(a,b,head,over+.05);}
      continue;
    }
    if (len<1.6 || !primary && k===1 && e.len>16) continue;
    const m=Math.max(1,Math.round(len/2.6)),ww=len/m;
    if (r?.visor && !skirt && !pitch) {
      const depth=shadeDepth(sink,p,e,a,b,1.12);
      box(sink.buf('bldgTrim'),e.F,a,b,head+.02,head+.22,0,depth,hex(r.visor),[FINISH.metal,0],'b');
      face.block(a,b,head,head+.24);
    }
    for (let i=0;i<m;i++) {
      display(a+ww*(i+.5),floor+sill,ww-.45,head-floor-sill-.05,OPEN.store,pal.frame,(seed+i*11+k*29)&255,.14);
      if (r?.awning && !skirt) {awning(sink,e,a+ww*i+.1,a+ww*(i+1)-.1,head+.02,hex(r.awning));face.block(a+ww*i,a+ww*(i+1),head,head+.8);}
    }
  }
  if (r?.stripes && !skirt && !wing) stripes(sink,e,0,e.len,top-.28,r.stripes,stripeH);
  if (p.number && primary) number(sink,face,p.number,{s:.36,y0:floor+1.6,y1:floor+2.1,h:.2,wall:pal.wall,room:.31});
  if (primary && name) {
    const who={text:name,wordOnly,brand:r?.id ?? t?.brand ?? ''},edge=.2;
    if (skirt) {
      const q=skirt2(high,top,floor);
      if (roofSkirt) q.run=roofSkirt.over+roofSkirt.inset;
      regions.push({...band(edge+1.2,e.len-edge-1.2,top+.04,top+q.up,{o:(roofSkirt?.over ?? .6)+.02,wall:p.finish.tint ?? pal.coping,at:0,margin:.06,h:text*(primary?1:.85)}),panel:r?.panel ?? r?.panel2 ?? '#2a2a2c',keep:true,back:y=>(y-top)/q.rise*q.run+.02});
    }
    if (cabinet && !wing) regions.push(band(edge,e.len-edge,low,top-.15,{o:.1,wall:pal.wall,s:c,margin:.045}));
    if (!skirt) for (const [a,b] of entry==='plain' || !primary?[[edge,e.len-edge]]:[[c+w/2+.1,e.len-edge],[edge,c-w/2-.1]]) regions.push(band(a,b,low,top-crest,{wall:pal.wall,at:.5,margin:.085,maxW:(b-a)*.8}));
    // A region that stands off the wall is its own face.
    const proud=regions.filter(q=>q?.own),flush=regions.filter(q=>q && !q.own);
    const on=proud.length?putSign(sink,new Face(e),who,proud,{h:tall,seed,min:.3}):null;
    if (!on) putSign(sink,face,who,flush,{h:primary?text:text*.85,seed,hang:skirt?null:{s:.5,y:floor+2.75,top:top-.2}});
  }
}
/** Pick-up window, shelf and roof on the lane's wall. */
export function driveWindow(sink,p,e,{floor,top,pal,seed,grade}) {
  const food=Boolean(p.biz?.anchor?.food || recipeById(p.brand)?.food);
  const s=p.driveThrough.s,T=sink.buf('bldgTrim'),F=e.F,unit=(seed&255)+(food?256:0);
  const ground=grade(s);
  if (top-ground<2.25) return;
  const y=Math.min(top-1.54,ground+1.02);
  // A projecting pharmacy or collection canopy needs a mapped lane,
  // clear headroom and space on both sides of the window. Inferred
  // pickup windows keep the small weather hood.
  const {pickup,laneCover}=frontRecipe(p) ?? {},gap=p.driveThrough.laneGap;
  const cover=laneCover && gap>=1.75 && gap<=3.8 && top-ground>3.65 && Math.min(s,e.len-s)>laneCover/2+.2;
  const canopy=Math.min(top-.215,ground+(cover?3.36:2.84)),head=Math.min(y+1.35,canopy-.12);
  const metal=[FINISH.metal,0],frame=mix(pal.frame,rgb('#17212a'),.52),accent=pickup?hex(pickup):p.finish.tint ?? pal.accent;
  shopPane(sink,F,floor,seed,food)(s,y,1.7,head-y,OPEN.punched,frame,seed+5&255,.08);
  // Sliding sash, worktop and drip edge. A low eave gets a close hood
  // instead of a canopy hanging out into the queue at vehicle height.
  const trim=(a,b,lo,hi,d,colour,skip='b')=>box(T,F,s+a,s+b,lo,hi,0,d,colour,metal,skip);
  trim(-1,1,y-.09,y,.31,frame);
  trim(-.98,.98,y-.025,y+.012,.335,rgb('#9da4a4'));
  for (const x of [-.895,.895]) trim(x-.055,x+.055,y,canopy,.12,frame,'bud');
  trim(-.94,.94,head,canopy,.13,accent,'bu');
  // Two staggered tracks and a stainless pull on the sliding panel.
  for (const x of [-.36,.36]) trim(x-.024,x+.024,y,head,x<0?.056:.085,frame,'bud');
  box(T,F,s+.345,s+.375,y+.28,y+.55,.084,.13,[.48,.5,.51],metal,'b');
  const outer=cover && p.driveThrough.outerGap,half=cover?laneCover/2:1.63;
  const double=outer && [s-half,s,s+half].every(at=>[gap,outer,outer+1.35].every(d=>
    !/^(building|water|pool)$/.test(sink.ground?.(...e.at(at,d)))));
  const projection=double?outer+1.35:cover?Math.min(4.25,gap+.95):canopy-ground>=2.52?1.23:.32;
  if (double) {
    // One cantilever over both paths with separate red lane headers
    // and soffit lights. No support posts in vehicle swept paths.
    for (const d of [gap,outer]) {
      box(T,F,s-half,s+half,canopy-.045,canopy,d-.12,d+.12,[.86,.79,.61],[-513-unit,0]);
      for (const at of [s-half,s+half])
        box(T,F,at-.05,at+.05,canopy-.09,canopy+.18,d-1.24,d+1.24,hex('#c8102e'),metal);
    }
    box(T,F,s-half,s+half,canopy-.08,canopy+.15,projection-.06,projection+.09,hex('#c8102e'),metal);
  }
  trim(-half,half,canopy,canopy+.16,projection,accent,'bu');
  trim(-half-.03,half+.03,canopy+.145,canopy+.19,projection+.035,pal.coping);
  box(T,F,s-.78,s+.78,canopy-.018,canopy,.15,Math.min(projection-.025,.45),[.86,.79,.61],[-513-unit,0],'bflru');
  // Keep any dining windows on the entrance end of a food outlet. Reuse
  // the blind wall's module, leaving a solid bay beside the kitchen.
  if (!p.door || !food || e.len<12 || top-floor<2.7) return;
  const dist=at=>{const [x,z]=e.at(at);return Math.hypot(x-p.door.x,z-p.door.z);};
  const start=dist(0),end=dist(e.len),fromStart=start<end;
  if (Math.abs(start-end)<2) return;
  const n=Math.min(16,Math.ceil(e.len/6.6)),step=(e.len-.38)/n;
  const display=shopPane(sink,F,floor,seed,true);
  for (let i=0;i<Math.min(2,Math.ceil(n*.35));i++) {
    const at=.19+(i+.5)*step,c=fromStart?at:e.len-at;
    if (Math.abs(s-c)<step*.5+2.4) break;
    const w=Math.min(4.25,step-.92),h=Math.min(1.65,top-floor-1.28);
    display(c,floor+.92,w,h,OPEN.store,frame,(seed+13*i)&255,.14);
    box(T,F,c-w*.5-.09,c+w*.5+.09,floor+.84,floor+.92,0,.13,pal.coping,metal,'b');
  }
}
