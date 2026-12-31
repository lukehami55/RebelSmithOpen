// Builds one designed house on its ground.
import {placement,emitShell,cornerBoards,houseBands,FADE} from './shell.js';
import {floorsFor,SIDE} from './houseplan.js';
import {layoutWindows,pane,casing,shutters,OPEN,MUNTIN,HEAD} from './openings.js';
import {houseFloor,neighbourClearance,roomBefore} from './site.js';
import {WALL,FINISH,ROOF,scale,mix,rgb} from './style.js';
import {polygon,box} from './mesh.js';
import {heightAt,ridgeOf,solid,topAt,within} from './roof.js';
import {bar,frontPorch,porchBeam,rearDeck,steps} from './porch.js';
import {isSlab} from './plan.js';
import {against,lettering} from './signs.js';
import {chimney,furnaceVent,planChimney,roofVents,downspouts,yardUnits} from './houseparts.js';
import {fillBlank} from './blankwalls.js';
import {bowWindow,cantedBay,fan,gables,jetty,porchWalls,turret,whole} from './fronts.js';
import {sillAt,apron} from './threshold.js';
import {rng} from '../../core/rng.js';
import {trailerDeck} from './special.js';
import {unitCuts} from './types.js';
import {dressFront} from '../homefront/dress.js';
import {hang} from './claims.js';
import {greekLetters} from './chapter.js';
import {driven} from './underfoot.js';
import {stretch} from './faces.js';
import {bareBrick,planter,stoopLook,stormDoor,wearOf} from './walkpast.js';


export function buildHouse(sink,p,tile,ctx) {
  const {style,random,reg,seed}=p,slab=isSlab(tile.region),site=houseFloor(tile,reg.ring,p.door,slab,p.raise);
  // A garage that no car can come to is a room like the others.
  const {floor,design}=settle(p,site),d=design.garage && !design.garages?.length && !driven(tile,p)?{...design,garage:null}:design;
  const place=placement(reg.frame,floor),base=site.lo-floor-.5;
  const masonry=style.code===WALL.brick || style.code===WALL.stone,stucco=style.code===WALL.stucco;
  const bricks=style.code===WALL.brick,laid=bareBrick(p);
  const reveal=masonry?.11:stucco?.12:.055;
  const {faces,edges}=emitShell(sink,{place,solids:d.solids,style,base,seed,back:(d.front+2)%4,wear:wearOf(p),fascia:.18,gutters:!['desert'].includes(p.district.group) || random()<.4,
    bandsFor:(face,s)=>houseBands(style,{front:d.front,face,solid:s,floorLow:slab?-.06:-.14}),
    cuts:(face,s)=>unitCuts(d,style,face).map(c=>({...c,bands:houseBands({...style,...c.skin},{front:d.front,face,solid:s,floorLow:slab?-.06:-.14})}))});
  const grade=(face,s,o=.3)=>{
    const l=face.line,[x,z]=reg.frame.world(l.u+l.ru*s+l.nu*o,l.v+l.rv*s+l.nv*o);
    return tile.height(x,z)-floor;
  };
  const look=p.look?.win?p.look:{},casingW=style.casing || .095,brickFront=!masonry && style.wainscot?.height>=2.6 && !style.wainscot.mass;
  const trimKind=masonry?'sill':stucco?(random()<.4?'board':'sill'):'board';
  const trimColour=masonry?scale(style.wall,1.05):stucco && trimKind==='board'?mix(style.wall,[1,1,1],.35):stucco?style.wall:style.trim;

  // Which mass a face belongs to says how its floors sit: half of a split level stands on the ground, half over a sunken floor.
  const halfUp=f=>d.form?d.form==='split' && d.solids[f.solid]?.storeys===1.5:d.storeys===1.5;
  // Lamps hang where doors and windows leave wall: asked for here, hung when all openings are in.
  const anchors=[],entries=[],lamps=[];
  // Walls that stand out before the shell: an upper floor over the lower one.
  const outs=new Map(),frontOf=face=>{
    const F=place.face(face.line),j=outs.get(face);
    return (w,floor=0)=>j && floor>=1?(s,y,o=0)=>F(s,y,o+j):F;
  };
  const faceFor=a=>faces.find(f=>f.side===a.side && Math.abs((a.u-f.line.u)*f.line.nu+(a.v-f.line.v)*f.line.nv)<.12 &&
    f.spans.some(q=>{const s=(a.u-f.line.u)*f.line.ru+(a.v-f.line.v)*f.line.rv;return q.ground && s>q.s0-.02 && s<q.s1+.02;}));
  const along=(f,a)=>(a.u-f.line.u)*f.line.ru+(a.v-f.line.v)*f.line.rv;

  const garageKind=look.garageDoor ?? p.model.garage,garageStyle=(garageKind===1 || garageKind===3?OPEN.garageLite:OPEN.garage)+32*garageKind;
  for (const G of d.garages ?? (d.garage?[d.garage]:[])) {
    const f=faceFor(G);
    if (f) {
      const F=place.face(f.line),s=along(f,G);
      let left=s-G.w/2;
      let highest=-Infinity;
      G.doors.forEach(w=>{
        const c=left+w/2;
        const y=sillAt((t,o)=>grade(f,t,o),c,w)+.015;
        const solidTop=Math.min(...[-.5,0,.5].map(k=>topOf(f,c+w*k)));
        const h=Math.max(1.95,Math.min(2.16,solidTop-y-.3));
        highest=Math.max(highest,y+h);
        // Since the eighties the door hangs behind a wall of two by sixes, faced: twice as deep in shadow.
        pane(sink,F,c,y,w,h,garageStyle,style.garage,seed,p.built?.year>=1980?.32:.16);
        casing(sink,F,c,y,w,h,{kind:trimKind==='sill'?'none':'board',colour:trimColour,width:.12,door:true});
        // Grade-following concrete lip with a dark compression seal. Stop at
        // the jambs and only extend onto the actual driveway.
        apron(sink,F,c,y,w,'garage');
        const [x,,z]=F(c,y,.35);
        if (tile.surfaceAt?.(x,z)==='driveway') {
          const b=sink.near('bldgTrim',FADE.fine),a=left+.03,r=left+w-.03;
          polygon(b,[F(a,y,.03),F(r,y,.03),F(r,y+.04,.03),F(a,y+.04,.03)],[.036,.033,.03],null,[FINISH.dark,FADE.fine]);
        }
        if (masonry) lintel(sink,F,c,y+h,w,{...style,soldier:laid && bricks});
        left+=w+.5;
      });
      anchors.push({...G,w:G.w+.3,top:highest+.15});
      for (const k of [-1,1]) if (random()<.75) lamps.push([f,[[s+k*(G.w/2+.36),highest-.38],[s+k*(G.w/2+.28),highest-.38],[s,highest+.44]]]);
    }
  }
  for (const [di,D] of (d.doors ?? (d.door?[d.door]:[])).entries()) {
    const f=faceFor(D);
    if (f) {
      const F=place.face(f.line),s=along(f,D),room=Math.min(...[s-(f.spans[0]?.s0 ?? 0),9]);
      // A raised split entry still leaves its head and casing under the eave.
      const h=2.08,local=grade(f,s,.9),limit=topOf(f,s)-h-.28;
      // A row can step uphill. Keep a shared datum for small changes, but
      // let each unit meet its own walk on a steep or terraced frontage.
      const y=d.doors?.length>1?Math.min(limit,Math.max(local+.14,Math.min(0,local+.72))):
        halfUp(f)?Math.max(0,Math.min(.75,local+.35,limit-.17)):0;
      const side=random(),lite=side<(look.type && !look.centre && p.built?.year<1980?.06:.28) && D.runLen>3?OPEN.sidelite:random()<(p.built?.year<1990?.78:.5)?OPEN.doorLite:OPEN.door,w=lite===OPEN.sidelite?1.55:.96;
      // Behind no porch the door may stand back in the wall, in a surround of its own.
      const bare=!(d.porch?.roofed && di===0) && d.solids[f.solid].walls,deep=bare && look.recess && lite!==OPEN.sidelite?look.recess:0;
      pane(sink,F,s,y,w,h,lite+32*(deep?0:stormDoor(p,di)),style.door,seed,deep || .1);
      // Room for the number over the head: under the soffit, and never under a porch roof.
      if (sink.numberDoor?.owner===sink.owner && di===0) sink.numberDoor.room=d.porch?.roofed || look.arch==='door'?0:topOf(f,s)-.32;
      const portal=bare && look.portal && topOf(f,s)-y-h>HEAD[look.portal]+.45?look.portal:null;
      casing(sink,F,s,y,w,h,{kind:!portal && (trimKind==='sill' || brickFront && masonry)?'none':'board',colour:style.trim,width:portal?.2:look.centre?.17:.11,door:true,head:portal});
      // A round head over the door, where nothing covers it.
      if ((look.arch==='door' || d.entry) && !d.porch?.roofed && topOf(f,s)-y-h>.95) fan(sink,F,s,y+h+.02,Math.min(w,1.1),{colour:style.trim,frame:style.frame,masonry,wall:style.wall,ring:.16});
      anchors.push({...D,w:w+.5,top:y+h+.3});
      if (halfUp(f) && d.solids[f.solid].eave>3.5 && !(d.porch?.roofed && di===0) && topOf(f,s)-y-h>1.25) {
        // Split entry: tall glass over the door lights the stair.
        pane(sink,F,s,y+h+.22,1.2,Math.min(1,topOf(f,s)-y-h-.75),OPEN.small,style.frame,seed,reveal);
        anchors.at(-1).top=9;
      }
      lamps.push([f,[.3,-.3].map(k=>[s+Math.sign(k)*w/2+k,y+1.75])]);
      if (d.hood && topOf(f,s)-y>3) hood(sink,F,s,y+h+.2,d.hood,style);
      if (p.number && di===0) lettering(sink,F,s+w/2+.32,y+1.42,.13,p.number,against(style.wall,[.03,.03,.03]),.5,.02,.06);
      entries.push({di,D,f,F,s,y,w,porch:entry({porch:di===0,sink,p,place,tile,face:f,F,s,y,w,site,room,floor,style,grade,faces,reveal})});
      if (di===0 && d.porch?.deck && topOf(f,s)>4.9) {
        // The way out to the balcony.
        sink.claims.storey=1;
        pane(sink,F,s,d.porch.deck+.14,.86,2.02,OPEN.doorLite,style.door,seed,.1);
        sink.claims.storey=0;
        casing(sink,F,s,d.porch.deck+.14,.86,2.02,{kind:trimKind==='sill'?'none':'board',colour:style.trim,width:.11,door:true});
        anchors.at(-1).top=4.9;
      }
    }
  }
  // Rear slider and deck or patio.
  const rear=(d.front+2)%4;
  let deck=null;
  const rearFace=faces.filter(f=>f.side===rear && f.solid===0).concat(faces.filter(f=>f.side===rear)).find(f=>f.spans.some(q=>q.ground && q.s1-q.s0>3.4));
  if (rearFace) {
    const q=rearFace.spans.filter(v=>v.ground).sort((a,b)=>b.s1-b.s0-(a.s1-a.s0))[0];
    const len=q.s1-q.s0,want=q.s0+Math.max(1.4,Math.min(len-1.4,len*(.3+random()*.4))),wide=len>5?2.4:1.8,l=rearFace.line,F=place.face(l),py=halfUp(rearFace)?1.3:0,head=py+2.06;
    let w=wide,s=sink.claims.free('patio',F,want,py,w,2.04,q.s0+.08,q.s1-.08);
    if (s===null) s=sink.claims.free('patio',F,want,py,w=1.8,2.04,q.s0+.08,q.s1-.08);
    const g=s===null?9:grade(rearFace,s,1);
    if (Math.min(q.t0,q.t1)>head+.15 && g<py+.25) {
      // A door that can have neither deck, slab nor stair is a window like the others (layoutWindows).
      if (rearDeck(sink,{place,tile,face:rearFace,s,y:py,floor,grade,style,random,region:tile.region,q,id:p.id,ctx})) {
        pane(sink,F,s,py+.02,w,2.04,OPEN.patio,style.frame,seed,reveal);
        casing(sink,F,s,py+.02,w,2.04,{kind:trimKind,colour:trimColour,door:true});
        anchors.push({side:rear,u:l.u+l.ru*s,v:l.v+l.rv*s,w:w+.3,top:head});
        deck={face:rearFace,s,y:py,g,w};
      }
    }
  }
  const attic=d.form==='cape',floors=floorsFor(d.storeys,attic),low=floorsFor(1,attic);
  const floorsOf=s=>s.dormer?[{y:0,sill:s.eave-1.15,head:s.eave-.06,dormer:true}]:s.low && !(s.storeys>=2)?low:s.storeys===d.storeys?floors:floorsFor(s.storeys);
  const muntin=style.muntins?MUNTIN:0;
  // A porch roof takes its strip of wall.
  const zones=[],brow=d.brow && d.solids.find(s=>s.brow),roof=d.porch?.roofed && d.solids.find(s=>s.porch);
  if (d.porch?.roofed) {
    const q=d.porch,[u0,v0,u1,v1]=q.rect,[nu,nv]=SIDE[q.side],strip={side:q.side,u:(u0+u1)/2-nu*(u1-u0)/2,v:(v0+v1)/2-nv*(v1-v0)/2,w:q.w+.6};
    if (q.inset) zones.push({...strip,y0:porchBeam(d)-.12,y1:30});
    else if (q.deck) zones.push({...strip,y0:q.deck-.25,y1:q.deck+.2});
    if (roof) zones.push({...strip,y0:roof.eave-.25,y1:roof.eave+roof.slope*(q.gable?q.w/2:q.depth)+.22,fall:q.gable?roof.slope:0});
  }
  const attics=d.porch?.inset?porchWalls(sink,place,d,style,seed,porchBeam(d)).map(face=>({face,over:porchBeam(d)-.3})):[];
  // The upper floor of a garrison house stands out over the lower one, under the eave.
  if (look.jetty && d.storeys>=2 && !(d.porch?.full)) for (const f of faces) {
    const s=d.solids[f.solid];
    if (f.side!==d.front || s.dormer || s.eave<4.7 || f.spans.length!==1 || !f.spans[0].ground || Math.abs(f.spans[0].t0-f.spans[0].t1)>.03) continue;
    const out=Math.min(look.jetty,s.over[f.local]-.1),q=f.spans[0];
    if (out<.15) continue;
    jetty(sink,place.face(f.line),q,{y:2.52,out,top:()=>q.t0-s.slope*out-.02,style,seed});
    outs.set(f,out);
  }
  if (d.bay) {
    const f=faceFor(d.bay),B=d.bay;
    if (f && neighbourClear(f,along(f,B))>1.6) {
      const s=along(f,B),eave=d.solids[f.solid].eave,upper=B.storeys>1 && eave>4.9,top=upper?eave-.16:Math.min(2.52,eave-.1),win=look.win ?? {tall:1.4,living:'hung'};
      cantedBay({sink,F:place.face(f.line),s,w:B.w,depth:B.depth,y0:base,top,style,seed,win,floors:floors.slice(0,upper?2:1),
        band:style.wainscot && style.wainscot.height<1.3?style.wainscot:null,code:brickFront?style.wainscot.code:style.code,colour:brickFront?style.wainscot.colour:style.wall});
      anchors.push({...B,w:B.w+.3,top:upper?9:top+B.depth*.62+.15});
      const l=f.line;
      sink.colliders.push({type:'prism',ring:[[s-B.w/2,0],[s+B.w/2,0],[s+B.w/2-B.depth,B.depth],[s-B.w/2+B.depth,B.depth]].map(([t,o])=>reg.frame.world(l.u+l.ru*t+l.nu*o,l.v+l.rv*t+l.nv*o)),y0:floor+base,y1:floor+top,kind:'porch'});
    }
  }
  if (look.turret && !d.measured && d.door && d.storeys>=2) {
    // At the front corner away from the door.
    const m=d.solids[0],[u0,v0,u1,v1]=m.rect,[nu,nv]=SIDE[d.front],a=[nu>0?u1:nu<0?u0:0,nv>0?v1:nv<0?v0:0],ends=nu?[[a[0],v0],[a[0],v1]]:[[u0,a[1]],[u1,a[1]]];
    const [c]=ends.sort((p,q)=>Math.hypot(q[0]-d.door.u,q[1]-d.door.v)-Math.hypot(p[0]-d.door.u,p[1]-d.door.v)),r=1.4,u=c[0]+(c[0]>(u0+u1)/2?-.55:.55),v=c[1]+(c[1]>(v0+v1)/2?-.55:.55);
    if (!m.rot && Math.hypot(c[0]-d.door.u,c[1]-d.door.v)>r+1.6 && !d.solids.some((s,i)=>i && s.walls && !s.dormer && s.side===d.front && !s.decor)) {
      turret(sink,place,{u,v,r,y0:base,eave:m.eave+.45,rise:3,style,seed,floors,facing:[nu,nv]});
      sink.colliders.push({type:'prism',ring:Array.from({length:8},(_,k)=>reg.frame.world(u+r*Math.cos(k*Math.PI/4),v+r*Math.sin(k*Math.PI/4))),y0:floor+base,y1:floor+m.eave,kind:'porch'});
      for (const f of faces) {const l=f.line,t=(u-l.u)*l.ru+(v-l.v)*l.rv,o=(u-l.u)*l.nu+(v-l.v)*l.nv;if (o>-r && o<.6) anchors.push({side:f.side,u:l.u+l.ru*t,v:l.v+l.rv*t,w:r*2+.2,top:9});}
    }
  }
  const flue=planChimney(p,d,faces,(f,s)=>neighbourClear(f,s),anchors);
  if (flue?.anchor) anchors.push(flue.anchor);
  if (brow && d.garage) {
    zones.push({side:d.front,u:d.garage.u,v:d.garage.v,w:d.garage.w+1.2,y0:2.3,y1:3.1});
    const f=faceFor(d.garage),t=sink.near('bldgTrim',FADE.trim);
    if (f) for (const k of [-1,1]) box(t,place.face(f.line),along(f,d.garage)+k*(d.garage.w/2+.3)-.05,along(f,d.garage)+k*(d.garage.w/2+.3)+.05,2.1,2.6,0,.45,style.trim,[FINISH.paint,FADE.trim],'b');
  }
  const windows=layoutWindows({zones,faces,solids:d.solids,front:d.front,random,old:p.era==='old',floorsOf,anchors,groundAt:grade,win:look.hood?{...look.win,drop:.1}:look.win,attics,
    centred:(f,mid)=>look.centre && d.door && faceFor(d.door)===f && Math.abs(along(f,d.door)-mid)<.7,clearance:neighbourClear});
  roomRhythm(windows,{random:rng(seed*31+7),rear,old:p.era==='old',view:p.shore});
  if (attics.length) {
    const own=new Set(attics.map(q=>q.face)),high=windows.filter(w=>own.has(w.face)),rest=windows.filter(w=>!own.has(w.face));
    clearOfRoofs(high,d.solids.map(whole));clearOfRoofs(rest,d.solids);
    windows.splice(0,windows.length,...rest,...high);
  } else clearOfRoofs(windows,d.solids);
  if (look.win?.rooms) fillBlank(windows,{faces:attics.length?faces.filter(f=>!d.solids[f.solid].inset):faces,solids:d.solids,front:d.front,win:look.win,
    holesOf:f=>anchors.filter(a=>a.side===f.side && Math.abs((a.u-f.line.u)*f.line.nu+(a.v-f.line.v)*f.line.nv)<.12).map(a=>[along(f,a)-a.w/2,along(f,a)+a.w/2,a.floor ?? 0,a.top ?? 2.6]),
    free:w=>{const one=[w];clearOfRoofs(one,d.solids);return one.length>0;}});
  gables(sink,{place,d,faces:attics.length?[...faces.filter(f=>!d.solids[f.solid].inset),...attics.map(q=>q.face)]:faces,style,look,random});
  if (look.foyer && d.storeys>=2) {
    // The hall behind the door is two floors high, and its window says so.
    const e=entries[0],w=e && windows.find(w=>w.role==='front' && w.floor===1 && !w.gable && w.face===e.f && Math.abs(w.s-e.s)<1.25);
    const low=w && (d.porch?.roofed && roof?roof.eave+(d.porch.gable?roof.slope*d.porch.w/2:roof.slope*d.porch.depth)+.3:e.y+2.75),top=w && w.y+w.h;
    if (w && w.y-low>.12 && w.w<2.2) {w.s=Math.max(w.face.spans[0].s0+w.w/2+.3,e.s);w.y=Math.max(low,top-2.35);w.h=top-w.y;w.shutterRoom=-1;}
  }
  const round=look.arch==='window' && archOver(windows);
  // The bow is the living room's: the widest window of the ground floor, where no porch stands before it.
  const bowed=look.bow && !(d.porch?.roofed && d.porch.full)?windows.filter(w=>w.role==='front' && w.floor===0 && !w.gable && w.w>1.45 && topOf(w.face,w.s)-w.y-w.h>.42).sort((a,b)=>b.w-a.w)[0]:null;
  // Moulded heads go over all the windows of a floor or over none: a wall where the eave or a porch roof leaves one of them no room does without.
  const hooded=new Set();
  if (look.hood) {
    const rows=new Map();
    for (const w of windows) {
      if (w.role==='rear' || w.gable || w.style===OPEN.louver || d.solids[w.face.solid].dormer) continue;
      const S=d.solids[w.face.solid],key=w.face.side+' '+w.floor,free=topOf(w.face,w.s)-w.y-w.h-(S.over[w.face.local]*S.slope+.2);
      if (!rows.has(key)) rows.set(key,[]);
      rows.get(key).push({w,free});
    }
    for (const row of rows.values()) if (row.every(q=>q.free>HEAD[look.hood])) for (const q of row) hooded.add(q.w);
  }
  for (let i=0;i<windows.length;i++) {
    const w=windows[i];
    if (w.style!==OPEN.louver && !d.solids[w.face.solid].dormer) {
      // Its head below the eave that hangs before it: down a little, then lower.
      const over=w.y+w.h-eaveBefore(w,d.solids);
      if (over>0) {const down=Math.min(over,.3);w.y-=down;w.h-=over-down;if (w.h<.5) {windows.splice(i--,1);continue;}}
      // Within its wall, a jamb's breadth from the corner: moved in, narrowed, or left out.
      const wall=stretch(w.face,w.s,w.y,w.y+w.h-.02),jamb=.12;
      if (!wall || wall[1]-wall[0]<w.w+jamb*2) {if (!wall || wall[1]-wall[0]<.55+jamb*2) {windows.splice(i--,1);continue;}w.w=wall[1]-wall[0]-jamb*2;if (w.w<1.1 && w.style!==OPEN.small) w.style=OPEN.hung;}
      w.s=Math.max(wall[0]+w.w/2+jamb,Math.min(wall[1]-w.w/2-jamb,w.s));
      // Laid out wall by wall: where two walls lie in one plane, or a window moved, the later one takes what is left.
      const fits=sink.claims.fit(frontOf(w.face)(w,w.floor),w.s,w.y,w.w,w.h);
      if (fits<w.w) {
        if (fits<Math.min(.55,w.w*.8)) {windows.splice(i--,1);continue;}
        w.w=fits;if (fits<1.1 && w.style!==OPEN.small) w.style=OPEN.hung;
      }
    }
    if (w.style===OPEN.louver && w.role==='front' && look.peak && look.peak!=='louver') {peakMark(sink,frontOf(w.face)(w,w.floor),w,look.peak,style);continue;}
    const F=frontOf(w.face)(w,w.floor),louver=w.style===OPEN.louver,S=d.solids[w.face.solid],sided=masonry && style.accent && S.eave>3.6 && w.y+w.h/2>(S.storeys===1.5?1.22:2.64) && ![WALL.brick,WALL.stone].includes(style.accent.code),brickHere=masonry && !sided || (brickFront || !masonry && style.wainscot?.mass && S.pop) && w.role==='front' && !w.gable && !d.solids[w.face.solid].dormer && w.y<style.wainscot.height-.3;
    if (w===bowed) {bowWindow(sink,F,w,{style,seed:seed+i,muntin});planter(sink,{p,place,F,face:w.face,w,grade,style,entries,faces});continue;}
    pane(sink,F,w.s,w.y,w.w,w.h,louver?OPEN.louver:w.style+(w.style===OPEN.patio || style.grids && w.role!=='front'?0:muntin),louver?style.trim:style.frame,(seed*7+i*37)&255,louver?.02:reveal);
    const head=hooded.has(w)?look.hood:null;
    if (look.surround) casing(sink,F,w.s,w.y,w.w,w.h,{kind:'board',colour:trimColour===style.wall?mix(style.wall,[1,1,1],.4):trimColour,width:.13});
    else casing(sink,F,w.s,w.y,w.w,w.h,{kind:brickHere && !w.gable?(laid && (bricks || !masonry && style.wainscot.code===WALL.brick)?'rowlock':'sill'):sided || trimKind==='sill' && w.gable && style.gable?'board':trimKind,colour:sided?style.trim:brickHere && !masonry?scale(style.wainscot.colour,1.05):w.gable && masonry?style.trim:trimColour,width:casingW,head});
    if (w===round) fan(sink,F,w.s,w.y+w.h+.02,w.w,{colour:style.trim,frame:style.frame,masonry,wall:style.wall});
    else if (brickHere && head) stoneHead(sink,F,w.s,w.y+w.h,w.w,masonry?style.trim:style.wainscot.colour);
    else if (brickHere && !louver && !w.gable) lintel(sink,F,w.s,w.y+w.h,w.w,{wall:masonry?style.wall:style.wainscot.colour,soldier:laid && (bricks || !masonry && style.wainscot.code===WALL.brick)});
    if (w.role==='front' && w.floor===0 && !w.gable) planter(sink,{p,place,F,face:w.face,w,grade,style,entries,faces});
    if (style.shutters && w.role==='front' && (w.style===OPEN.hung || w.style===OPEN.pair || w.style===OPEN.triple && w.floor===0) && !w.gable && w!==round) {
      const gap=!windows.some(q=>q!==w && q.face===w.face && q.floor===w.floor && Math.abs(q.s-w.s)<=(q.w+w.w)/2+.95);
      if (gap && w.s-w.w/2>.6) shutters(sink,F,w,style.shutters,seed);
    }
  }
  if (p.letters && entries.length) houseLetters(sink,entries[0],p.letters,{wall:brickFront?style.wainscot.colour:style.wall,topOf,from:d.porch?.roofed && roof?roof.eave+roof.slope*(d.porch.gable?d.porch.w/2:d.porch.depth)+.3:0});
  for (const [f,spots] of lamps) {
    const at=hang(sink,'lamp',place.face(f.line),spots,s=>f.spans.some(q=>q.ground && s>q.s0 && s<q.s1));
    if (at) lamp(sink,place,f,...at);
  }
  const sites=[];
  if (p.kind!=='mobilehome') walkout(sink,{sites,faces,place,grade,tile,style,seed,reveal,trimKind,trimColour,anchors,garage:d.garage || d.garages?.length});
  if (!masonry && !stucco) cornerBoards(sink,place,faces,d.solids,style,{base:slab?-.05:-.12});
  if (style.wainscot) wainscotCap(sink,place,faces,d,style,[...anchors,...windows.filter(w=>w.y<style.wainscot.height+.06 && w.floor===0).map(w=>({side:w.face.side,u:w.face.line.u+w.face.line.ru*w.s,v:w.face.line.v+w.face.line.rv*w.s,w:w.w+.22}))]);
  const onRoof=flue?[[flue.u,flue.v,flue.hu,flue.hv]]:[];
  if (flue) chimney(sink,{flue,place,d,style,base,seed,year:p.built?.year ?? 1975});
  else if ((p.built?.year ?? 1975)>1945) furnaceVent(sink,{place,d,seed,roof:onRoof});
  roofVents(sink,{place,d,random,roof:onRoof});
  downspouts(sink,{place,faces,d,style,grade,random,anchors,windows});
  yardUnits(sink,{p,place,faces,d,grade,random,anchors:[...anchors,...sites],windows,tile});
  for (const {di,D,f,F,s,y,w,porch} of entries) {
    // A row of units is dressed door by door, each its own stretch of the front.
    const unit=entries.length>1?[s-D.s+D.free[0],s-D.s+D.free[1]]:null,[x,z]=reg.frame.world(D.u,D.v),[nx,nz]=reg.frame.dir(D.nu,D.nv),mine=(q,t)=>!unit || q===f && t>unit[0] && t<unit[1];
    const walls=faces.filter(q=>q.side===f.side).flatMap(q=>{const W=q===f?F:place.face(q.line);return q.spans.filter(v=>v.ground && (!unit || q===f)).map(v=>({F:W,s0:Math.max(v.s0,unit?.[0] ?? v.s0),s1:Math.min(v.s1,unit?.[1] ?? v.s1),top:Math.min(v.t0,v.t1),ground:t=>grade(q,t,.2)}));}).filter(q=>q.s1-q.s0>.8);
    dressFront({sink,p:di?{...p,f:{...p.f,seed:p.f.seed+di*7919}}:p,tile,F,s,y,w,g:grade(f,s,.6),grade:(t,q)=>grade(f,t,q),porch,walls,group:p.district.group,lawn:Math.min(14,roomBefore(tile,x,z,nx,nz)),
      windows:windows.filter(q=>q.role==='front' && !q.gable && mine(q.face,q.s)).map(q=>({F:q.face===f?F:place.face(q.face.line),s:q.s,y:q.y,w:q.w,h:q.h,floor:q.floor,hung:q.style===OPEN.hung}))});
  }
  const top=Math.max(...d.solids.map(ridgeOf));
  // A porch cut from the house or found under its roof is open: the walls behind it stop a walker, not the outline.
  const solid3=d.porch?.inset || d.porch?.found?d.solids.filter(s=>s.walls && !s.dormer && !s.decor).map(s=>s.poly.map(q=>reg.frame.world(...q))):[reg.ring.map(q=>q.slice()),...d.solids.filter(s=>s.pop).map(s=>s.poly.map(q=>reg.frame.world(...q)))];
  for (const ring of solid3) sink.colliders.push({type:'prism',ring,y0:site.lo-1,y1:floor+Math.max(d.eave,top*.8),kind:'building'});
  return {floor,site,faces,edges};

  function neighbourClear(face,s) {
    const l=face.line,[x,z]=reg.frame.world(l.u+l.ru*s,l.v+l.rv*s),[dx,dz]=reg.frame.dir(l.nu,l.nv);
    return neighbourClearance(ctx,p.id,x,z,dx,dz,2.2);
  }
  /** The one window with a round head: over the door or under the largest gable, where the wall leaves room for it. */
  function archOver(list) {
    let best=null,most=0;
    for (const w of list) {
      if (w.role!=='front' || w.gable || w.style===OPEN.slider || w.w<.8 || w.w>2.4 || d.solids[w.face.solid].dormer) continue;
      const q=w.face.spans.find(v=>w.s>=v.s0 && w.s<=v.s1);
      if (!q) continue;
      const roofTop=q.t0+(q.t1-q.t0)*(w.s-q.s0)/Math.max(.01,q.s1-q.s0),free=roofTop-w.y-w.h-Math.min(.62,w.w/2);
      if (free<.4 || w.floor===0 && (d.porch?.roofed || d.storeys>=2 && free<1.3)) continue;
      const score=free+(d.solids[w.face.solid].decor?1.5:0)+w.w*.3;
      if (score>most) {most=score;best=w;}
    }
    return best;
  }
  function topOf(f,s) {
    const q=f.spans.find(v=>v.ground && s>=v.s0-.01 && s<=v.s1+.01) ?? f.spans[0];
    return q.t0+(q.t1-q.t0)*(s-q.s0)/Math.max(.01,q.s1-q.s0);
  }
}

/** Greek letters on the wall over the door of a home, or beside it: where the windows leave room for them, above the roof of the porch (from). */
function houseLetters(sink,{f,F,s,y},letters,{wall,topOf,from}) {
  for (const h of [.62,.48,.36]) for (let at=Math.max(from,y+2.62);at<9;at+=.2) {
    const w=letters.length*1.05*h,room=stretch(f,s,at,at+h),t=room && sink.claims.free('letters',F,s,at,w,h,room[0]+.15,room[1]-.15);
    if (t==null || Math.abs(t-s)>3.2 || Math.min(topOf(f,t-w/2),topOf(f,t+w/2))<at+h+.3) continue;
    sink.claims.take('letters',F,t,at,w,h);
    greekLetters(sink,F,t,at,h,letters,against(wall,[.05,.05,.055]),w,.05);
    return;
  }
}

/** What stands high in a gable instead of a louver: a half round light, or the three clay pipes of the south-west. */
function peakMark(sink,F,w,kind,style) {
  if (kind==='fan') fan(sink,F,w.s,w.y,1.05,{colour:style.trim,frame:style.trim,wall:style.wall,ring:.13});
  else if (kind==='vent') for (const [s,y] of [[-.17,0],[.17,0],[0,.28]]) box(sink.near('bldgTrim',FADE.trim),F,w.s+s-.09,w.s+s+.09,w.y+.1+y,w.y+.28+y,0,.03,[.07,.05,.04],[FINISH.dark,FADE.trim],'b');
}

/** Keeps a measured eave where it was measured: the floor shifts a little, the wall takes the rest. */
export function settle(p,site) {
  let {design,floor}={design:p.design,floor:site.floor};
  if (!design.measured) return {design:headroom(design),floor};
  const want=p.obs.ground+p.lift;
  floor=Math.max(site.doorGrade+.12,Math.min(site.floor+.45,Math.max(site.floor-.3,want)));
  const d=Math.max(-1.1,Math.min(site.hi-site.lo>.6?2.65:1.1,want-floor));
  if (Math.abs(d)>.01) design={...design,eave:design.eave+d,solids:design.solids.map(s=>s.porch && !s.found || s.brow?s:s.found?solid({...s,eave:Math.max(2.32,s.eave+d)}):raise(s,d))};
  return {design:headroom(design),floor};
}
// No wall of a home is lower than a door head, its casing and the soffit over it: a measured eave that says less
// (a low overhang read as the wall top) lifts the wall, not the door into the roof.
const LEAST_EAVE=2.45,walled=s=>s.walls && !s.decor && !s.porch && !s.brow && !s.dormer;
function headroom(design) {
  if (!design.solids.some(s=>walled(s) && s.eave<LEAST_EAVE)) return design;
  return {...design,eave:Math.max(design.eave,LEAST_EAVE),solids:design.solids.map(s=>walled(s) && s.eave<LEAST_EAVE?solid({...s,eave:LEAST_EAVE}):s)};
}
export const raise=(s,d)=>solid({...s,eave:s.eave+d});

function lintel(sink,F,s,y,w,style) {
  // Since brick became a face on a frame, the head is a course of the same bricks stood on end.
  if (style.soldier) {box(sink.near('bldgTrim',FADE.fine),F,s-w/2-.11,s+w/2+.11,y,y+.213,-.01,.012,scale(style.wall,.9),[FINISH.soldier,FADE.fine],'b');return;}
  box(sink.near('bldgTrim',FADE.fine),F,s-w/2-.16,s+w/2+.16,y,y+.2,-.01,.016,scale(style.wall,.86),[FINISH.concrete,FADE.fine],'b');
}
/** The cut stone over a window of an old brick house: a slab proud of the wall, its top a very low gable. */
function stoneHead(sink,F,s,y,w,colour) {
  const b=sink.near('bldgTrim',FADE.trim),x=[FINISH.concrete,FADE.trim],l=s-w/2-.17,r=s+w/2+.17,d=.06,top=y+.2,peak=top+.09,c=mix(colour,[.62,.59,.53],.5);
  polygon(b,[F(l,y,d),F(r,y,d),F(r,top,d),F(s,peak,d),F(l,top,d)],c,null,x);
  polygon(b,[F(l,top,d),F(s,peak,d),F(s,peak,0),F(l,top,0)],c,null,x);polygon(b,[F(s,peak,d),F(r,top,d),F(r,top,0),F(s,peak,0)],c,null,x);
  polygon(b,[F(l,y,0),F(r,y,0),F(r,y,d),F(l,y,d)],scale(c,.55),null,x);
  polygon(b,[F(l,y,0),F(l,y,d),F(l,top,d),F(l,top,0)],c,null,x);polygon(b,[F(r,y,d),F(r,y,0),F(r,top,0),F(r,top,d)],c,null,x);
}
export function lamp(sink,place,face,s,y) {
  const l=face.line,[x,z]=place.frame.world(l.u+l.ru*s+l.nu*.02,l.v+l.rv*s+l.nv*.02),[dx,dz]=place.frame.dir(l.nu,l.nv);
  sink.instance('bldgLamp',x,place.floorY+y,z,Math.atan2(dx,dz));
}
/** A small roof on brackets over the door of a town house. */
function hood(sink,F,s,y,kind,style) {
  const b=sink.buf('bldgTrim'),R=sink.buf('bldgRoof'),w=.95,d=.95,x=[style.roofCode*256+7],uv=(_,i)=>[i%3?1.9:0,i<2?0:1],paint=[FINISH.paint,0],under=scale(style.trim,.8);
  if (kind==='gable') {
    const up=y+.55;
    polygon(R,[F(s-w,y,d),F(s,up,d),F(s,up,0),F(s-w,y,0)],style.roof,uv,x);polygon(R,[F(s,up,d),F(s+w,y,d),F(s+w,y,0),F(s,up,0)],style.roof,uv,x);
    polygon(b,[F(s-w,y-.1,d),F(s+w,y-.1,d),F(s+w,y,d),F(s,up,d),F(s-w,y,d)],style.trim,null,paint);
  } else {
    polygon(R,[F(s-w,y,d),F(s+w,y,d),F(s+w,y+.5,0),F(s-w,y+.5,0)],style.roof,uv,x);
    polygon(b,[F(s-w,y-.1,d),F(s+w,y-.1,d),F(s+w,y,d),F(s-w,y,d)],style.trim,null,paint);
    for (const k of [-1,1]) {const q=[F(s+k*w,y,0),F(s+k*w,y,d),F(s+k*w,y+.5,0)];polygon(b,k>0?q.reverse():q,style.trim,null,paint);}
  }
  polygon(b,[F(s-w,y-.1,0),F(s+w,y-.1,0),F(s+w,y-.1,d),F(s-w,y-.1,d)],under,null,paint);
  for (const k of [-1,1]) {
    const q=[F(s+k*w,y-.1,0),F(s+k*w,y-.1,d),F(s+k*w,y,d),F(s+k*w,y,0)];polygon(b,k>0?q.reverse():q,style.trim,null,paint);
    box(b,F,s+k*(w-.14)-.045,s+k*(w-.14)+.045,y-.62,y-.1,0,.1,style.trim,paint,'b');
    bar(b,F,s+k*(w-.14),y-.58,.08,s+k*(w-.14),y-.14,d-.16,style.trim,paint,.035);
  }
}
function entry(o) {
  const {sink,p,place,face,F,s,y,w,style,grade,floor,tile}=o,d=p.design;
  const g=grade(face,s,1.1);
  if (d.porch && o.porch) return frontPorch(sink,{...o,g});
  if (p.kind==='mobilehome') return trailerDeck(sink,{...o,g});
  // Stoop: a landing and steps down to the walk.
  const drop=y-g;
  if (drop<.1) return null;
  const step=stoopLook(p,style),b=sink.buf('bldgTrim'),x=[step.finish,0],c=step.colour;
  const depth=drop>.75?1.35:1.05,half=Math.max(w/2+.04,sink.claims.narrow(F,s,Math.max(.85,w/2+.3),depth+drop*1.6,y));
  box(b,F,s-half,s+half,g-.8,y-.03,0,depth,c,x,'bd');
  const ring=[[s-half,0],[s+half,0],[s+half,depth],[s-half,depth]].map(([t,d])=>{
    const [x,,z]=F(t,0,d);return [x,z];
  });
  sink.colliders.push({type:'prism',ring,y0:floor+g-.8,y1:floor+y-.03,kind:'porch'});
  steps(sink,{F,s,half:Math.min(half,.8),from:y-.03,to:(o2)=>grade(face,s,o2),start:depth,colour:c,finish:step.finish,rail:drop>(p.built?.year<1990?.38:.65)});
  return null;
}

// Doors and windows in an exposed lower storey on sloping sites.
function walkout(sink,{sites,faces,place,grade,tile,style,seed,reveal,trimKind,trimColour,anchors,garage}) {
  for (const face of faces) for (const q of face.spans) {
    if (!q.ground || q.s1-q.s0<3) continue;
    const n=Math.max(1,Math.round((q.s1-q.s0)/3.6)),F=place.face(face.line),l=face.line;
    for (let i=0;i<n;i++) {
      const s=q.s0+(q.s1-q.s0)*(i+.5)/n,g=Math.max(grade(face,s-.6),grade(face,s+.6));
      if (g>-.8) continue;
      if (g>-1.35) {
        // A basement half out of the ground has a row of small hopper windows under the floor.
        const y=Math.max(g+.2,-.82),h=-.4-y;
        if (h<.26 || anchors.some(a=>a.side===face.side && Math.abs((a.u-l.u)*l.ru+(a.v-l.v)*l.rv-s)<a.w/2+.7)) continue;
        sites.push({side:face.side,u:l.u+l.ru*s,v:l.v+l.rv*s,w:.8,top:-.3});
        pane(sink,F,s,y,.8,h,OPEN.slider,style.frame,seed,reveal);
        continue;
      }
      const full=g<-2.15,y=full?Math.max(g+.05,-2.5):Math.max(g+.45,-1.25),top=-.38,h=full?Math.min(2.02,top-y):top-y;
      if (h<.4) continue;
      if (anchors.some(a=>a.side===face.side && Math.abs((a.u-l.u)*l.ru+(a.v-l.v)*l.rv-s)<a.w/2+.9 && (a.top ?? 0)<1)) continue;
      // A drive cutting into the hill under the house is stronger evidence
      // than the garden doors we would otherwise put on a daylight basement.
      if (!garage && g< -2.56 && g> -3.3 && (q.s1-q.s0)/n>3.15 && tile.surfaceAt &&
          [1,3].every(d=>[-1,0,1].every(offset=>{
            const [x,,z]=F(s+offset,0,d);
            return tile.surfaceAt(x,z)==='driveway';
          })) && Math.abs(grade(face,s-1.36)-grade(face,s+1.36))<.22) {
        // One continuous apron can wrap a corner or pass a second bay.
        garage=true;
        const sill=Math.max(grade(face,s-1.36),grade(face,s+1.36))+.04;
        sites.push({side:face.side,u:l.u+l.ru*s,v:l.v+l.rv*s,w:2.72,top:-.25});
        pane(sink,F,s,sill,2.72,2.1,OPEN.garage,style.trim,seed,.12);
        apron(sink,F,s,sill,2.72,'garage');
        continue;
      }
      const slider=full && i===Math.floor(n/2),w=slider?1.8:full?1:.85,hh=slider?h:Math.min(h,full?1.15:.7),yy=slider?y:y+h-hh;
      sites.push({side:face.side,u:l.u+l.ru*s,v:l.v+l.rv*s,w,top:-.3});
      pane(sink,F,s,yy,w,hh,slider?OPEN.patio:full?OPEN.hung:OPEN.slider,style.frame,seed,reveal);
      casing(sink,F,s,yy,w,hh,{kind:trimKind,colour:trimColour,door:slider});
    }
  }
}

function wainscotCap(sink,place,faces,d,style,anchors) {
  const b=sink.near('bldgTrim',FADE.trim),x=[FINISH.concrete,FADE.trim],h=style.wainscot.height;
  if (h>1.6) return;
  for (const face of faces) {
    if (face.side!==d.front) continue;
    const F=place.face(face.line),l=face.line;
    for (const q of face.spans) {
      if (!q.ground) continue;
      const cuts=anchors.filter(a=>a.side===face.side && Math.abs((a.u-l.u)*l.nu+(a.v-l.v)*l.nv)<.12).map(a=>{
        const c=(a.u-l.u)*l.ru+(a.v-l.v)*l.rv;
        return [c-a.w/2+.02,c+a.w/2-.02];
      }).sort((m,n)=>m[0]-n[0]);
      let from=q.s0;
      for (const [m,n] of [...cuts,[q.s1,q.s1]]) {
        const to=Math.min(m,q.s1);
        if (to-from>.2) box(b,F,from,to,h-.02,h+.045,0,.05,scale(style.wainscot.colour,1.25).map(v=>Math.min(.7,v+.05)),x,'bd');
        from=Math.max(from,n);
      }
    }
  }
}
export {SIDE,ROOF,rgb,heightAt,polygon};

// Rooms show through the walls the street does not see: a kitchen window over the counter at the back, a family room's
// wide window and a main bedroom's pair, a small bath window upstairs, so a long rear or side wall is not one row of the
// same window. Toward a lake the back rooms open up most. Its own random stream.
function roomRhythm(windows,{random,rear,old,view=false}) {
  const rows=new Map();
  for (const w of windows) if (!w.gable && w.role!=='front' && w.floor!==undefined && w.style!==OPEN.patio && w.style!==OPEN.louver) {
    const k=w.face.side+':'+w.face.solid+':'+w.floor;
    if (!rows.has(k)) rows.set(k,[]);
    rows.get(k).push(w);
  }
  let kitchen=false;
  for (const list of rows.values()) {
    list.sort((a,b)=>a.s-b.s);
    const {floor,face}=list[0];
    if (!kitchen && floor===0 && face.side===rear && list.length>=2) {
      kitchen=true;
      const k=list[Math.floor(random()*list.length)],head=k.y+k.h,h=old?1.05:.92;
      if ((k.style===OPEN.hung || k.style===OPEN.pair) && k.h>h+.25) {k.y=head-h;k.h=h;if (!old && k.w>1.1) k.style=OPEN.slider;}
    }
    // The widest room at the back: a picture window (ground) or a pair (upstairs), where its neighbours leave room.
    if (face.side===rear && list.length>=3 && !old && random()<(view?1:.55)) {
      const k=list[1+Math.floor(random()*(list.length-2))],i=list.indexOf(k),w=floor===0?2.35:1.8,head=k.y+k.h;
      const fits=[list[i-1],list[i+1]].every(q=>!q || Math.abs(q.s-k.s)-(q.w+w)/2>.55);
      if (fits && k.style!==OPEN.small && k.h>1) {k.w=w;k.style=floor===0?OPEN.triple:OPEN.pair;if (floor===0) {k.y=Math.max(k.y-.3,head-1.85);k.h=head-k.y;}k.shutterRoom=-1;}
    }
    if (floor>0 && list.length>=3 && random()<.65) {
      const b=list[1+Math.floor(random()*(list.length-2))],head=b.y+b.h;
      if (b.style!==OPEN.small && b.h>.9) {b.w=Math.min(b.w,old?.62:.72);b.h=old?.9:.62;b.y=head-b.h;b.style=OPEN.small;b.shutterRoom=-1;}
    }
  }
}

// Nothing of the house's own roof passes in front of a window: a lower wing, pent, porch or brow that reaches over its
// sill raises the sill or leaves the window out, and a gable vent stays under its own rake. Windows are in place.
/** The underside of the lowest roof edge that hangs before the upper part of a window; Infinity where none does. */
function eaveBefore({face:{line:l},s,w,y},solids) {
  let low=Infinity;
  for (const t of [s-w/2+.05,s,s+w/2-.05]) for (const q of solids) {
    const u=l.u+l.ru*t+l.nu*.2,v=l.v+l.rv*t+l.nv*.2,h=within(q,u,v,.22)?heightAt(q,u,v)-.23:0;
    if (h>y+.4) low=Math.min(low,h);
  }
  return low;
}
/** The highest overhang of a roof that passes before a wall under the height `top`: what stands over a window's head shades it only. */
function overhang(solids,u,v,top) {
  let h=-Infinity;
  for (const s of solids) if (!within(s,u,v,1e-3) && s.edge.every(p=>p[0]*u+p[1]*v+p[2]>-1e-3)) {const y=heightAt(s,u,v);if (y<top) h=Math.max(h,y);}
  return h;
}
function clearOfRoofs(windows,solids) {
  const keep=windows.filter(w=>{
    const l=w.face.line;
    let front=-Infinity,rake=Infinity;
    for (const s of [w.s-w.w/2+.06,w.s,w.s+w.w/2-.06]) {
      const u=l.u+l.ru*s,v=l.v+l.rv*s;
      // The roof of a porch over its head leaves a window alone.
      for (const o of [.12,.35]) front=Math.max(front,topAt(solids.filter(q=>q.walls || q.eave<w.y+w.h+.02),u+l.nu*o,v+l.nv*o,-1,false),overhang(solids,u+l.nu*o,v+l.nv*o,w.y+w.h-.04));
      if (w.gable) rake=Math.min(rake,topAt(solids,u-l.nu*.06,v-l.nv*.06));
    }
    // No room for shutters where a roof meets the wall beside it.
    for (const s of [w.s-w.w/2-.45,w.s+w.w/2+.45]) for (const o of [.12,.35]) {
      const u=l.u+l.ru*s+l.nu*o,v=l.v+l.rv*s+l.nv*o,h=Math.max(topAt(solids,u,v),overhang(solids,u,v,w.y+w.h));
      if (h>w.y+.1 && h<w.y+w.h) w.shutterRoom=-1;
    }
    const top=w.y+w.h;
    if (w.gable && Number.isFinite(rake) && top>rake-.3) {w.y-=top-(rake-.3);if (w.y<front+.08) return false;}
    if (front<=w.y+.04) return true;
    // A sill can rise a little; past that the window would read as a slot, so it goes.
    const y=front+.12,h=top-y;
    if (h<(w.style===OPEN.small || w.gable?.42:.75) || y-w.y>.6) return false;
    w.y=y;w.h=h;
    return true;
  });
  windows.splice(0,windows.length,...keep);
}
