import {publicRows,entryTower} from './town-fronts.js';
import {archStyle,churchLight,churchLights,churchSteps,pediment} from './sanctuary.js';
import {schoolWarning} from './school-warning.js';
import {civicFlag} from './civic-flag.js';
import {classrooms,isSchool,schoolRows,schoolDoors,schoolRack} from './classrooms.js';
import {falseFront} from './false-front.js';
import {plain} from '../brands/names.js';
// Warehouses, schools, civic buildings, churches, barns, canopies, outbuildings, tanks.
import {ringEdges,wallQuad,facadeQuad,courtyards,flatRoof,copingEdge,rooftopUnits,roofBox,cap} from './flat.js';
import {pane,casing,OPEN} from './openings.js';
import {emitShell,placement,FADE} from './shell.js';
import {solid,heightAt,within} from './roof.js';
import {runs} from './faces.js';
import {decompose} from './wings.js';
import {domeOver} from './dome.js';
import {gradeAlong} from './site.js';
import {sillAt} from './threshold.js';
import {driven} from './underfoot.js';
import {flight,layFlight,MAX_RISE} from './stairs.js';
import {box,polygon,post} from './mesh.js';
import {WALL,ROOF,FINISH,rgb,scale,mix,luminance} from './style.js';
import {hallFloor,mainFront,plinth} from './retail.js';
import {against,lettering,number,ownName} from './signs.js';
import {putSign} from './shopfront.js';
import {Face,band as region} from '../brands/fit.js';
import {hasMark,emblem,marks,printMark} from '../brands/emblems.js';
import {hex,recordSign} from '../brands/pieces.js';
import {loadingBank,serviceBay,trailerDoors} from '../industry/loading.js';
import {canopyCeiling,canopyDetails,clearApproach} from '../brands/forecourt.js';
import {coverFrame,coverHeight,coveredAt} from './covers.js';
import {island,fuelSpots,forecourtExtras} from './fuel.js';
import {spaceOf,insideRing} from '../../world/clearance.js';
import {area,centroid} from './poly.js';
import {worshipHall} from './worship-plan.js';
import {worshipTops} from './worship-tops.js';
import {storageDoors} from './special.js';
import {nameTop,shedScheme,shedWall} from './shedwall.js';
import {warehouseOffice} from './frontage.js';
import {courtStock} from './service-courts.js';
import {wharfWall} from './waterfront.js';
import {courtPrisms} from './parts-roof.js';
import {barnSolids,emitPitch,tintedPitch,measuredPitch,outbuildingFloor,outbuildingSolids,raisedDecks,wallTop} from './massroof.js';

export function buildWarehouse(sink,p,tile) {
  const {reg,random,seed,b}=p,ring=reg.ring,g=gradeAlong(tile,ring),edges=ringEdges(ring,p),floor=hallFloor(p,tile,edges,g);
  const A=Math.abs(area(ring)),top=wallTop(p,floor),h=top-floor,{code,colour,metal,pal,roof}=p.finish;
  const W=reg.box[2]-reg.box[0],D=reg.box[3]-reg.box[1];
  const measured=!b.holes?.length && measuredPitch(p,floor,{over:.15,least:3}),pitchedRoof=measured || metal && !b.holes?.length && !p.f.courts && !p.obs?.good && reg.orthogonal && reg.local.length<=8 && Math.min(W,D)<38;
  const scheme=p.storage || p.wharf?null:shedScheme(p),accent=scheme?scale(scheme.kind==='ribbed'?scheme.paint:scheme.wall,.55):scale(colour,.5);
  if (pitchedRoof) {
    const place=placement(reg.frame,floor),dec=decompose(reg.local);
    const rise=.083,solids=measured?.solids ?? dec.wings.map(w=>{
      const r=w.rect,u=r[2]-r[0],v=r[3]-r[1];
      return solid({rect:r.slice(),eave:h-.4,slope:rise,axis:u>=v?'u':'v',type:'gable',over:[.12,.12,.12,.12],storeys:1});
    });
    emitShell(sink,{place,solids,seed,base:g.lo-floor-.5,style:{...p.style,roof:p.finish.seam,roofCode:ROOF.seam,trim:accent,metalGutter:accent},fascia:.22,
      bandsFor:()=>[{to:.0,code:WALL.concrete,colour:rgb('#8a867f')},{to:scheme?.foot || p.finish.band?1.1:undefined,code:scheme?.foot?WALL.block:code,colour:scheme?.foot ?? scale(colour,.8)},{code,colour}].filter((v,i,a)=>!(i===1 && v.to===undefined))});
  } else {
    flatRoof(sink,{ring,holes:b.holes ?? [],y:top-.6,parapet:.6,code:roof.code,colour:roof.colour,coping:scale(colour,.6),seed,frame:reg.frame,inner:scale(colour,.8),wings:p.wings});
    courtyards(sink,b.holes,{y0:g.lo-.4,top:top-.6,code,colour,seed});
    rooftopUnits(sink,p,ring,top-.6,random,{per:700,max:24,avoid:raisedDecks(sink,p,{y0:top-.6,code,colour,roof})});
    const front0=mainFront(edges);
    for (const e of edges) {
      plinth(sink,e,tile,g.lo-.6,floor,code,code===WALL.metal?colour:scale(colour,.78),seed,top);
      if (scheme) {
        const office=e===front0 && e.len>6?warehouseOffice(p,e):null;
        shedWall(sink,e,0,e.len,{y0:floor,y1:top,code,seed,scheme,high:!(office && ownName(p)),clear:office && [office.s0,office.s0+office.w]});
      } else {
        const band=floor+Math.min(2.4,h*.3);
        wallQuad(sink,e,0,e.len,floor,band,code,code===WALL.metal?colour:scale(colour,.78),seed,{top,floor});
        wallQuad(sink,e,0,e.len,band,top,code,colour,seed,{top,floor});
      }
      copingEdge(sink,e,top,accent);
    }
  }
  const front=mainFront(edges),long=edges.filter(e=>e.len>10).sort((m,n)=>(p.lots?.[n.side] ?? 0)-(p.lots?.[m.side] ?? 0));
  for (const e of edges) {
    const grade=s=>{const [x,z]=e.at(s,.5);return tile.height(x,z);};
    if (p.storage) storageDoors(sink,p,e,{floor,top,grade,seed});
    else if (e===front && e.len>6) officeCorner(sink,e,{floor,top,seed,pal,p,scheme:pitchedRoof?null:scheme});
    else if (p.wharf && wharfWall(sink,p,e,tile,{floor,top:pitchedRoof?top-.4:top,seed,colour,code,shell:true})) continue;
    else if (e.len>7) {
      const measured=trailerDoors(e,tile.industryPlan?.parts ?? []);
      if (measured.length || e.role==='rear' && e.len>12 || e.role==='side' && e.len>30 && e===long[0])
        loadingBank(sink,p,e,tile,{floor,top,pal,random,seed,grade,share:A>3000?.6:.3,measured});
      else if ((metal || scheme?.kind==='works') && h>4.2) {
        const s=e.len*(.3+random()*.4),y=Math.max(grade(s)+.02,floor-.1);
        serviceBay(sink,p,e,tile,{s,y,top,seed,colour});
      }
    }
  }
  courtStock(sink,p,tile);
  for (const footprint of b.holes?.length?courtPrisms(ring,b.holes):[ring]) sink.colliders.push({type:'prism',ring:footprint.map(q=>q.slice()),y0:g.lo-1,y1:top,kind:'building'});
}
function officeCorner(sink,e,{floor,top,seed,pal,p,scheme}) {
  const {w,n,s0}=warehouseOffice(p,e),left=s0<(e.len-w)/2,rows=top-floor>(scheme?.kind==='works'?8.6:7)?2:1,high=scheme?floor+nameTop(scheme,top-floor):top-.4,face=new Face(e);
  face.block(s0-.1,s0+w+.1,floor,floor+2.9+(rows-1)*3.2);
  for (let k=0;k<rows;k++) for (let i=0;i<n;i++) {
    const s=s0+w*(i+.5)/n;
    if (!k && i===0) pane(sink,e.F,s,floor+.02,1.9,2.4,OPEN.entrance,pal.frame,seed,.12);
    else pane(sink,e.F,s,floor+.95+k*3.4,1.7,1.5,OPEN.punched,pal.frame,seed+i&255,.12);
  }
  box(sink.buf('bldgTrim'),e.F,s0+w/n*.5-1.5,s0+w/n*.5+1.5,floor+2.65,floor+2.85,0,1.2,scale(pal.wall,.4),[FINISH.metal,0],'b');
  if (p.number) number(sink,face,p.number,{s:left?Math.min(e.len-1,s0+w+1):Math.max(1,s0-1),y0:floor+2.2,y1:floor+2.8,h:.3,wall:p.finish.colour});
  const name=ownName(p);
  if (name && top-floor>4.2) putSign(sink,face,{text:name,brand:''},[region(.3,e.len-.3,floor+2.7,high,{wall:scheme?.wall ?? p.finish.colour,at:.8,panel:null,maxW:e.len*.5})],{h:.7,seed});
}

export function schoolGym(p,random) {
  const dec=p.reg.orthogonal?decompose(p.reg.local):null,r=dec?.wings[0]?.rect;
  if (!r || Math.min(r[2]-r[0],r[3]-r[1])<=16) return null;
  return {w:Math.min(30,(r[2]-r[0])*.45),d:Math.min(24,(r[3]-r[1])*.7),u:r[0]+(r[2]-r[0])*(random()<.5?.27:.73),v:(r[1]+r[3])/2};
}

// Finish a short rise beyond the portico. Stop before a curb, another
// building or a parking space. The landing and treads belong to the shell.
export function entranceSteps(sink,e,s,half,y,tile) {
  const start=1.18,from=y-.025,to=d=>tile.height(...e.at(s,d));
  if (from-to(start)<.23) return;
  const layout=layFlight(from,to,start);
  if (!layout.n || layout.n>7 || layout.rise>MAX_RISE) return;
  half=Math.min(1.4,half+.12);
  for (const x of [s-half,s,s+half]) for (const d of [.5,start,layout.end+.2]) {
    const point=e.at(x,d);
    if (Math.abs(tile.height(...point)-to(d))>.24 ||
        /^(road|curb|parking|water|building|driveway)$/.test(tile.surfaceAt?.(...point))) return;
  }
  const colour=rgb('#b4b0a6'),low=Math.min(to(.35),layout.foot)-.24;
  box(sink.buf('bldgTrim'),e.F,s-half,s+half,low,from,.01,start,colour,[FINISH.concrete,0],'b');
  sink.colliders.push({kind:'stairs',type:'prism',y0:low,y1:from,ring:[e.at(s-half),e.at(s+half),e.at(s+half,start),e.at(s-half,start)]});
  flight(sink,{F:e.F,s,half,from,to,start,layout,colour,rail:layout.n>=2});
  return true;
}

/** Schools and civic blocks: brick, ribbon or punched windows, a taller gym or hall, marked entry. */
export function buildCivic(sink,p,tile,ctx,hall=null) {
  const {reg,random,seed,b}=p,ring=reg.ring,g=gradeAlong(tile,ring),edges=ringEdges(ring,p),floor=hall?.floor ?? hallFloor(p,tile,edges,g);
  const full=wallTop(p,floor),pitch=hall?hall.pitch:measuredPitch(p,floor) ?? tintedPitch(p,full-floor),top=pitch?floor+pitch.eave:full,h=top-floor,A=Math.abs(area(ring)),{code,colour,trim,painted}=p.finish,roof=painted?{colour:painted,code:p.obs?.good && p.obs.flat?ROOF.membrane:ROOF.seam}:p.finish.roof;
  const floors=isSchool(p) && p.obs?.good?schoolRows(h):publicRows(p,h,Math.max(1,Math.min(p.massing.storeys,Math.round(h/3.2)))),fh=(h-(pitch?.3:1))/floors;
  if (pitch) emitPitch(sink,p,floor,pitch,{style:painted?{...p.style,roof:painted,roofCode:ROOF.seam}:p.style,code,colour,seed});
  else flatRoof(sink,{ring,holes:b.holes ?? [],y:top-.7,parapet:.7,code:roof.code,colour:roof.colour,coping:scale(trim,.75),seed,frame:reg.frame,inner:scale(colour,.8),wings:p.wings});
  if (!pitch || pitch.partial) courtyards(sink,b.holes,{y0:g.lo-.4,floor,top:top-.7,code,colour,seed,facade:{floorH:fh,bay:2.8,style:1+(code===WALL.brick?16:0)}});
  if (pitch && p.dome) domeOver(sink,p,floor,pitch);
  const avoid=pitch?[]:raisedDecks(sink,p,{y0:top-.7,code,colour:scale(colour,.97),roof});
  if (A>1800 && p.kind==='school' && !p.obs?.good && !pitch) {
    // The gym rises out of the block.
    const gym=schoolGym(p,random);
    if (gym) {
      const {u,v,w,d}=gym;
      roofBox(sink,p,u,v,w,d,top-.7,top+3.4,code,scale(colour,.95),roof.colour,roof.code,seed);
      avoid.push([u,v,Math.hypot(w,d)/2+1]);
    }
  }
  if (hall) for (const q of hall.pieces) avoid.push([...reg.frame.local(q.x,q.z),q.r+1]);
  if (!pitch) rooftopUnits(sink,p,ring,top-.7,random,{per:240,max:20,avoid});
  const front=edges[p.portalEdge] ?? mainFront(edges),ribbon=random()<.55 || p.clinic,face=front && new Face(front);
  let entry=null;
  // Classrooms and offices of some size have their glass in groups, floor over floor; a lodge or a small town hall keeps single windows.
  const school=isSchool(p),church=hall && p.worship?.top==='cross',arch=church && archStyle(p);
  const readingRoom=floors===1 && h>5.4 && (p.branch==='library' || b.kind==='library');
  const date=p.f.year || p.built?.year;
  const oldCivic=!pitch && (date?date<1940:p.era==='old') && (p.b.kind==='post_office' || p.biz?.anchor?.place?.category==='post_office'?4:
    p.branch==='library' || p.b.kind==='library'?2:0);
  const year=date || 1970,look=church || p.kind==='school' || p.branch || p.clinic && A>1000 || A>620 && !p.clinic && seed%3?groupLook(p,year,code):null;
  for (const e of edges) {
    const grouped=look && e.len>7 && fh>=(school?2.5:2.7) && [.1,.35,.65,.9].every(k=>tile.height(...e.at(e.len*k,.4))<floor+.5);
    // On level ground raise the existing plinth to meet the water table.
    // Keep the stepped foundation on slopes and the full grouped window grid.
    const skirt=!grouped && p.finish.skirt && floor-g.lo<.65;
    const sill=skirt?floor+.63:floor;
    if (skirt) wallQuad(sink,e,0,e.len,g.lo-.6,sill,WALL.stone,p.finish.skirt,seed,{top,floor});
    else plinth(sink,e,tile,g.lo-.6,floor,code,colour,seed,top);
    if (!grouped) wallQuad(sink,e,0,e.len,sill,top,code,colour,seed,{top,floor});
    const cornice=oldCivic && e===front && h>4.8 && p.f.seed%5<oldCivic;
    if (cornice) {
      const light=mix(trim,rgb('#e1d6bc'),.72);
      copingEdge(sink,e,top,light,{h:.32,o:.41});
      copingEdge(sink,e,top-.45,light,{h:.16,o:.18});
    } else if (!pitch) copingEdge(sink,e,top,scale(trim,.8),{h:.3,o:.05});
    // On a slope keep a bay centred on the landing sampled by hallFloor.
    const count=Math.max(1,Math.round(e.len/(ribbon?4.2:3.2)));
    const n=e===front && (g.hi-g.lo>.6 || p.entryTower) && count>=4?count|1:count,w=e.len/n,mid=Math.floor(n/2);
    const main=e===front && (n>2 || (church || p.branch || p.clinic) && e.len>=8),service=!main && e.role==='rear' && e.len>9;
    const lobbyBank=main && school && grouped && e.len>12 && fh>=2.5 && !coveredAt(p,e,e.len/2);
    const centre=main && (p.entryTower || grouped && (church || lobbyBank) || p.clinic && n%2===1);
    const door=main?centre?e.len/2:w*(mid+.5):service?e.len*.12+.7:null;
    const half=lobbyBank?(e.len>24?3:2):centre?1.24:main?Math.min(w*.45,1.9):.95;
    // Return the projecting water table at each jamb, clear of the doors.
    if (e.len>1) {
      const bt=sink.buf('bldgTrim','all',false),x=[FINISH.concrete,0];
      if (door===null) box(bt,e.F,0,e.len,floor+.62,floor+.78,0,.04,trim,x,'bdlr');
      else {
        box(bt,e.F,0,door-half-.03,floor+.62,floor+.78,0,.04,trim,x,'bdl');
        box(bt,e.F,door+half+.03,e.len,floor+.62,floor+.78,0,.04,trim,x,'bdr');
      }
    }
    if (grouped) {
      const gap=lobbyBank?half+.2:2.32;
      const blank=centre?[door-gap,door+gap]:main?[w*mid,w*(mid+1)]:service?[0,Math.min(e.len,door+half+.5)]:null,rows=floor+floors*fh;
      for (const [a,c] of blank?[[0,blank[0]],[blank[1],e.len]]:[[0,e.len]]) {
        if (church && fh>=3.4) {
          wallQuad(sink,e,a,c,floor,rows,code,colour,seed,{top,floor});
          if (c-a>=2.5) churchLights(sink,e,a,c,floor,floors,fh,seed,trim,arch,e===front);
        } else if (school && c-a>=4 && !(floors>1 && look.style%16===11)) {
          // Keep the existing spandrel panels on multi-storey glazed wings.
          wallQuad(sink,e,a,c,floor,rows,code,colour,seed,{top,floor});
          classrooms(sink,e,a,c,floor,floors,fh,p);
        } else facadeQuad(sink,e,a,c,floor,rows,{floorH:fh,bay:look.bay,style:look.style,colour,seed});
        if (e===front) face.block(a,c,floor,rows);
      }
      if (blank) wallQuad(sink,e,blank[0],blank[1],floor,rows,code,colour,seed,{top,floor});
      wallQuad(sink,e,0,e.len,rows,top,code,colour,seed,{top,floor});
    }
    if (e.len<5) continue;
    // Storeys share jamb positions. Sample the finished grade once for
    // each occupied column, even on sloping school and civic sites.
    const grades=[];
    for (let k=0;k<floors;k++) for (let i=0;i<n;i++) {
      const s=centre && i===mid?door:w*(i+.5);
      if (main && i===mid && k===0) {
        const lintel=Math.min(2.9,Math.max(2.05,fh-.5)),y=floor+lintel+.15;
        if (lobbyBank) schoolDoors(sink,e,s,floor+.02,half*2,lintel,seed);
        else pane(sink,e.F,s,floor+.02,half*2,lintel,OPEN.entrance,[.06,.06,.06],seed,.2);
        const porch=church && centre && h>=4.15,bt=sink.buf('bldgTrim');
        if (!porch && g.hi-g.lo>.6) {
          const sill=sink.lastPane?.F===e.F && sink.lastPane.s===s?sink.lastPane.y:floor+.02;
          entranceSteps(sink,e,s,half,sill,tile);
        }
        if (p.entryTower) {
          entry=entryTower(sink,e,p.entryTower,g.lo-.4,y,colour);
          continue;
        }
        const formal=porch && meetingHouse(p,hall);
        const fullPortico=porch && (formal || e.i===p.portalEdge && arch!=='pointed' && !hall.pieces.some(q=>!q.inferred)) &&
          h>=4.9 && e.len>=(formal?9.6:12) && e.len<=24;
        let hw=lobbyBank?Math.min(e.len*.38,5.55):fullPortico?Math.min(e.len*.42,7):porch?Math.min(e.len*.4,3.6):Math.min(w*.95,4.2);
        const tight=tile.surfaceAt && [-1,0,1].some(q=>[1.5,2.8].some(d=>
          /^(road|building|driveway|parking|water)$/.test(tile.surfaceAt(...e.at(s+q*hw,d)))));
        const covered=coveredAt(p,e,s);
        let depth=covered?.18:tight?1.1:3;
        const lodge=p.clinic || Boolean(p.publicUse);
        const drop=lodge && pitch && !covered && h<6.5 && e.len>11 && clinicDepth(e,s,hw,tile,floor);
        if (drop) depth=drop.depth;
        // A low portico may have less than a metre of rise. Keep its
        // soffit over the lintel and the ridge below the measured eave.
        const columns=fullPortico && !covered && porticoFeet(e.F,s,hw,floor,tile);
        if (columns) depth=columns.depth;
        // Without four safe feet this is the original short canopy.
        if (fullPortico && !columns) hw=Math.min(e.len*.4,3.6);
        const cap=columns?top-.56:porch && !covered?Math.max(y,Math.min(top-2.05,y+Math.min(2,h*.18))):y;
        const clinicGable=lodge && pitch && !covered && h<6.5 && e.len>11;
        const fascia=clinicGable?.68:.45;
        const frame=porch || lobbyBank || lodge?rgb('#e5e1d6'):trim;
        box(bt,e.F,s-hw,s+hw,cap,cap+fascia,0,depth,frame,[FINISH.concrete,0],'b');
        if (lobbyBank || lodge) {
          const flashing=rgb('#49555d');
          box(bt,e.F,s-hw,s+hw,cap-.085,cap,0,depth,flashing,[FINISH.metal,0],'bu');
          if (clinicGable || !tight && !covered && pitch && e.len>14 && pitch.eave>3.3)
            pediment(bt,e.F,s,cap+fascia,hw,depth,frame,clinicGable?hw*.61:1.45,clinicGable?flashing:undefined);
          // A short porch can still bear on two piers close to the wall.
          if (clinicGable && !drop.feet && hw>half+.9) {
            // On a paved forecourt return the canopy to the jambs
            // with two corbels, leaving the drive free of posts.
            for (const k of [-1,1]) {
              const u=s+k*(half+.32);
              const bracket=(a,y,o)=>e.F(a,y,.02+o*(.18+(y-cap+.85)*(depth-.56)));
              box(bt,bracket,u-.18,u+.18,cap-.85,cap-.085,0,1,frame,[FINISH.concrete,0],'bu');
            }
          }
        }
        if (porch && !covered) {
          pediment(bt,e.F,s,cap+.45,hw,depth,frame,columns?porchRise(p,hw):top-cap-.5);
          if (cap-y>.86) churchLight(sink,e.F,s,y+.02,1.64,cap-y-.2,seed,frame,arch);
          churchSteps(bt,e,s,floor,depth,tile);
          if (!columns && formal && pitch && h>=4.8 && e.len>=9.6 && e.len<=24) {
            // Where a full porch won't stand, finish only the existing
            // gable end. Sample its own roof, never the adjoining wing.
            const w=e.len*.42,at=u=>p.reg.frame.local(...e.at(s+u,-.16));
            for (const q of pitch.solids) {
              if (!within(q,...at(-w)) || !within(q,...at(w))) continue;
              const centre=heightAt(q,...at(0)),l=heightAt(q,...at(-w)),r=heightAt(q,...at(w));
              if (Math.abs(l-r)>.8 || centre-Math.max(l,r)<1.45) continue;
              gableEnd(bt,e.F,s,floor+Math.min(l,r)-.44,w,centre-Math.max(l,r),frame);
              break;
            }
          }
        }
        if (columns) porticoColumns(bt,e.F,columns.feet,depth,cap,frame);
        else if (depth>=2 && (!drop || drop.feet)) for (const q of [-1,1]) {
          const u=s+q*(hw-.4);
          const footing=g.hi-g.lo>.6?Math.min(floor-.6,tile.height(...e.at(u,depth-.44))-.22):floor-.6;
          box(bt,e.F,u-.22,u+.22,footing,cap+.01,depth-.7,depth-.25,porch || lobbyBank || lodge?frame:colour,[FINISH.concrete,0],'ud');
          if (porch) {
            box(bt,e.F,u-.3,u+.3,floor-.5,floor+.38,2.22,2.83,frame,[FINISH.concrete,0],'d');
            box(bt,e.F,u-.32,u+.32,cap-.21,cap,2.2,2.85,frame,[FINISH.concrete,0],'u');
          }
        }
        face.block(s-hw,s+hw,floor,cap+fascia+.05);
        entry={s,hw,depth,frame,fascia,top:cap+fascia,porch:porch && !covered,lobbyBank};
        continue;
      }
      if (grouped || main && p.entryTower && Math.abs(s-door)<2.42+w*.39 || (p.kind==='school' && i%5===4) || random()<.04) continue;
      const lobby=p.clinic && main && k===0 && Math.abs(i-mid)===1;
      const sill=lobby?.86:p.clinic?1.25:.95;
      // A bank rising along a reading room should lift the sill, not
      // erase every window in its sole row. Leave space for the head.
      const ww=readingRoom?w*.68:ribbon?w*.78:Math.min(1.7,w*.6);
      const y=readingRoom?Math.max(floor+.85,(grades[i] ??= tile.height(...e.at(s,.4)))+.72):floor+k*fh+sill;
      const hh=readingRoom?Math.min(2.75,floor+fh-y-.55):Math.min(lobby?2.05:1.75,fh-sill-.45);
      if (hh<(readingRoom?1.3:.6) || service && !k && Math.abs(s-door)<half+ww/2+.12) continue;
      if ((grades[i] ??= tile.height(...e.at(s,.4)))>y-.2) continue;
      pane(sink,e.F,s,y,ww,hh,lobby?OPEN.lobby:OPEN.punched,[.1,.1,.1],(seed+i*13+k*41)&255,.15);
      if (e===front) face.block(s-ww/2-.08,s+ww/2+.08,y-.1,y+hh+.05);
      casing(sink,e.F,s,y,ww,hh,{kind:'sill',colour:trim});
    }
    if (service) {
      // A rear exit on a bank can open at the upper walk. Leave it out
      // when its lintel would cut through the windows above.
      const y=g.hi-g.lo>.6?sillAt((s,d)=>tile.height(...e.at(s,d)),door,1.9)+.035:floor+.02;
      if (y>=floor-.45 && y+2.2<Math.min(top-.15,floor+fh+.65))
        pane(sink,e.F,door,y,1.9,2.2,OPEN.service,[.1,.1,.11],seed,.06);
    }
  }
  falseFront(sink,p,front,floor,pitch,colour);
  // On clear wall over the way in, or standing on the edge of its canopy.
  // A pin for a meeting or tenant does not rename a mapped branch.
  const branch=p.branch==='library' || b.kind==='library' || b.kind==='post_office';
  const publicOffice=/^(post_office|townhall|courthouse)$/.test(b.kind) ||
    /^(post_office|city_hall|town_hall|courthouse)$/.test(p.biz?.anchor?.place?.category);
  if ((school || publicOffice) && entry && !coveredAt(p,front,entry.s)) civicFlag(sink,p,tile,front,entry.s,h,entry.depth);
  const name=church?plain(b.name):entry?((branch || school) && plain(b.name) || ownName(p)):'';
  if (school && entry) {
    const [x,z]=front.at(entry.s);
    schoolWarning(sink,tile,{x,z,dirX:front.nx,dirZ:front.nz});
  }
  if (entry?.lobbyBank) schoolRack(sink,p,front,entry,tile);
  if ((entry?.lobbyBank || entry?.tower || (p.clinic || p.publicUse) && entry) && name) {
    // Place letters on the fascia itself, below any gable or upper sash.
    const ink=against(entry.frame,p.clinic || p.publicUse?rgb('#102c48'):[.05,.06,.07]),y=entry.top-entry.fascia+.06;
    const h=lettering(sink,front.F,entry.s,y,entry.fascia-.12,name,ink,entry.hw*2-.42,entry.depth+.035,.14);
    if (h) recordSign(sink,front.F,entry.s-entry.hw+.16,entry.s+entry.hw-.16,y,entry.top-.06,entry.depth+.035,0,name);
    else nameBoard(sink,front,{s:entry.s,w:entry.hw*2,y:entry.top,o:entry.depth},name,trim);
  } else if (entry?.porch && name) {
    const h=lettering(sink,front.F,entry.s,entry.top-.36,.26,name,against(entry.frame,[.075,.072,.065]),2*entry.hw-.35,entry.depth+.035,.14);
    if (h) recordSign(sink,front.F,entry.s-entry.hw+.16,entry.s+entry.hw-.16,entry.top-.36,entry.top-.10,entry.depth+.035,0,name);
  } else if (entry && name) {
    const o={wall:colour,panel:null},q=putSign(sink,face,{text:name,brand:''},[region(entry.s-entry.hw,entry.s+entry.hw,entry.top+.05,top-.35,{...o,s:entry.s,at:.1}),region(.4,front.len-.4,entry.top+.05,top-.35,{...o,s:entry.s,at:.1,maxW:Math.min(front.len*.7,16)})],{h:.55,min:.34,seed});
    if (!q) nameBoard(sink,front,{s:entry.s,w:entry.hw*2,y:entry.top,o:entry.depth},name,trim);
  }
  sink.colliders.push({type:'prism',ring:ring.map(q=>q.slice()),y0:g.lo-1,y1:top,kind:'building'});
}

const CLADS={[WALL.brick]:16,[WALL.panel]:32,[WALL.concrete]:48,[WALL.stone]:48};
/** How a school's or an office wing's glass is grouped, by its years: tall pairs, walls of windows over coloured panels, bands, groups. */
function groupLook(p,year,code) {
  if (p.branch==='library' || p.b.kind==='library') return {style:1+(CLADS[code] ?? 0),bay:4.2};
  const k=p.seed%5,school=p.kind==='school',style=year<1948?1:year<1986?(school?k<3?11:2:k<3?2:11):k<2?2:1;
  return {style:style+(CLADS[code] ?? 0),bay:style===11?5.6:style===2?3.6:year<1948?3.1:4.2};
}

/** A board along the front edge of a canopy with a name on it. */
export function nameBoard(sink,e,{s,w,y,o},text,colour,most=.5) {
  // Never against what is built close before it: a neighbour's wall, a wing of its own, its own footing down a slope.
  if (sink.ground && [-.5,0,.5].some(k=>[1.2,3].some(d=>sink.ground(...e.at(s+k*w,o+d))==='building'))) return null;
  const f=new Face(e),h=Math.min(.95,most*1.7);
  const q=f.place(text,[{poly:[[s-w/2,y],[s+w/2,y],[s+w/2,y+h],[s-w/2,y+h]],o:o+.02,margin:.1}],{h:most,min:.16});
  if (!q) return null;
  const top=Math.max(y+.4,q.y+q.plate.hi+.14),x=[FINISH.paint,0],ink=against(colour,[.06,.06,.065]);
  box(sink.buf('bldgTrim'),e.F,s-w/2,s+w/2,y-.02,top,o-.14,o,colour,x,'');
  q.lines.forEach((t,i)=>lettering(sink,e.F,q.s,q.y+q.layout.tall*q.k/2-q.k-i*1.42*q.k,q.k,t,ink,99,o+.02,.1));
  recordSign(sink,e.F,q.s-q.plate.hw,q.s+q.plate.hw,q.y-q.plate.lo,q.y+q.plate.hi,o+.02,0,text);
  return q;
}

export function buildChurch(sink,p,tile,ctx) {
  const {reg,seed}=p,g=gradeAlong(tile,reg.ring),hall=worshipHall(p,g,hallFloor(p,tile,ringEdges(reg.ring,p),g)),{floor,height:eave}=hall;
  worshipTops(sink,p,hall);
  if (!hall.nave) return buildCivic(sink,{...p,finish:{...p.finish,...p.finish.church}},tile,ctx,hall);
  // The shared roadside monument planner owns detached congregation signs.
  const arch=archStyle(p);
  const {code,colour}=p.finish.church,solids=hall.pitch.solids,place=placement(reg.frame,floor);
  const style={...p.style,wall:colour,code,trim:rgb('#e6e2d8')};
  const daylight=floor-g.lo>1 && g.hi-g.lo>.6;
  const footing=daylight?{to:-.1,code:WALL.block,colour:mix(colour,rgb('#98948c'),.6)}:{to:-.1,code:WALL.concrete,colour:style.foundation};
  const {faces}=emitShell(sink,{place,solids,seed,base:g.lo-floor-.5,style,fascia:.24,bandsFor:()=>[footing,{code,colour}]});
  // A projecting vestibule can own the entire ground floor of the
  // gable. Find a continuous exposed wall at the end of the walk.
  let entry=null;
  for (const f of faces) if (f.side===p.front) for (const run of runs(f)) {
    const len=run.s1-run.s0,c=(run.s0+run.s1)/2;
    if (len<3 || Math.min(run.topAt(c-1.1),run.topAt(c+1.1))<2.85) continue;
    const [x,,z]=place.face(f.line)(c,0),gap=p.door?Math.hypot(x-p.door.x,z-p.door.z):f.solid;
    if (!entry || gap<entry.gap) entry={f,run,c,len,gap};
  }
  for (const f of faces) {
    const F=place.face(f.line),s=solids[f.solid];
    const door=entry?.f===f?entry:null;
    for (const q of f.spans) {
      if (!q.ground || q.s1-q.s0<3) continue;
      const n=Math.max(1,Math.round((q.s1-q.s0)/3.6));
      for (let i=0;i<n;i++) {
        const c=q.s0+(q.s1-q.s0)*(i+.5)/n,h=Math.min(s.eave-1.9,3.4);
        if (door && Math.abs(c-door.c)<2.45) continue;
        // The nave uses the house shell. Keep basement lights in the
        // same bays as the tall windows above and clear of both jambs.
        if (daylight) {
          const drop=k=>{
            const [x,,z]=F(c+k,0,.35);
            return floor-tile.height(x,z);
          };
          const clear=Math.min(drop(0),drop(-.54),drop(.54));
          if (clear>1) {
            const h=Math.min(1.12,clear-.65);
            pane(sink,F,c,-.34-h,.96,h,h>.78?OPEN.punched:OPEN.slider,style.trim,seed,.15);
          }
        }
        if (h>.8 && arch) churchLight(sink,F,c,1.1,1.12,h,(seed+i*7)&255,style.trim,arch);
        else if (h>.8) {pane(sink,F,c,1.1,.95,h,OPEN.casement+32,[.12,.1,.09],(seed+i*7)&255,.18);casing(sink,F,c,1.1,.95,h,{kind:'sill',colour:[.5,.48,.43]});}
      }
    }
    if (door) {
      const {c,run,len}=door,height=Math.min(run.topAt(c-.75),run.topAt(c+.75));
      const gable=run.parts.some(q=>Math.abs(q.t0-q.t1)>1);
      pane(sink,F,c,.02,2.1,2.7,OPEN.entrance,rgb('#4a2d20'),seed,.25);
      const porch=gable && p.worship?.top==='cross' && height>4.3 && len>4 &&
        churchPorch(sink,F,c,tile,floor,s.eave,len,p,hall,arch);
      const panel=porch && porch<s.eave && len>=9.6 && len<=24 && height>s.eave+1.8 &&
        meetingHouse(p,hall) && gableEnd(sink.buf('bldgTrim'),F,c,s.eave-.15,len*.42,(height-s.eave)*.82,style.trim);
      // The main roof's eaves can cross a flush vestibule. Keep the
      // light in the pediment clear of the fascia and porch below it.
      const vestibule=gable && f.solid!==0;
      const sill=Math.max(porch?porch+.25:3.3,vestibule?Math.max(s.eave,solids[0].eave)+.32:0);
      if (!panel && height>sill+.75) pane(sink,F,c,sill,1.5,Math.min(vestibule?1.05:2.4,height-sill-.25),OPEN.casement+32,[.12,.1,.09],seed+3&255,.2);
    }
  }
  sink.colliders.push({type:'prism',ring:reg.ring.map(q=>q.slice()),y0:g.lo-1,y1:floor+eave,kind:'building'});
}

// Give a low clinic a covered drop-off. Cars may pass under the roof
// but the two piers must land clear of the parking and approach lanes.
function clinicDepth(e,s,w,tile,floor) {
  let overhang=1.1;
  for (const depth of [4.6,3,2.1]) {
    let feet=true;
    const clear=[-1,0,1].every(k=>[1,depth-.45,depth].every(d=>{
      const pt=e.at(s+k*(w-.4),d),surface=tile.surfaceAt?.(...pt);
      if (k && d===depth-.45 && (/^(driveway|parking)$/.test(surface) || Math.abs(tile.height(...pt)-floor)>=.65)) feet=false;
      return !/^(water|road|building|curb)$/.test(surface);
    }));
    if (clear && feet) return {depth,feet};
    if (clear && depth<=3) overhang=Math.max(overhang,depth);
  }
  return {depth:overhang,feet:false};
}

// A spire also occurs above a columned meeting house. Use the gable
// beneath it, the congregation where mapped and the regional tradition.
function meetingHouse(p,hall) {
  const place=p.biz?.anchor?.place;
  const form=p.b.denomination || [p.b.name,place?.category,place?.name].join(' ');
  if (/anglican|episcopal|lutheran|catholic/i.test(form)) return false;
  if (/baptist|congregational|presbyterian/i.test(form)) return true;
  if (hall.pitch && hall.pieces.length) return true;
  return /^(south|southeast|texas|florida)$/.test(p.f.region?.biome) &&
    (p.obs?.peaks?.length || p.obs?.good && !p.obs.flat && p.obs.ridge-p.obs.eave>2);
}
// A shallow boarded tympanum fixed to the gable, with a projecting
// sill. It needs no feet, and stays under the rafters.
function gableEnd(T,F,s,y,w,rise,cream) {
  box(T,F,s-w-.04,s+w+.04,y-.17,y,0,.3,cream,[FINISH.paint,0],'b');
  pediment(T,F,s,y,w,.21,cream,rise);
  return true;
}

function porchRise(p,hw) {
  const rise=p.obs?.good && !p.obs.flat?(p.obs.ridge-p.obs.eave)*.75:hw*.49;
  return Math.max(1.45,Math.min(hw*.74,rise));
}

// Check all four feet at the final setback. F can be in the nave's
// floor frame or the street wall's world frame.
function porticoFeet(F,s,w,base,tile) {
  for (const depth of [3,2.2,1.65]) {
    const feet=clearFeet(F,s,w,depth,base,tile);
    if (feet) return {feet,depth};
  }
}
function clearFeet(F,s,w,d,base,tile) {
  const feet=[];
  for (const v of [-w,0,w]) for (const o of [1,d]) {
    const [x,,z]=F(s+v,base,o);
    if (/^(water|road|building)$/.test(tile.surfaceAt?.(x,z))) return;
  }
  const inner=Math.max(.4,1.85/(w-.43));
  for (const t of [-1,-inner,inner,1]) {
    const u=s+t*(w-.43),[x,y,z]=F(u,base,d-.42),g=tile.height(x,z);
    if (Math.abs(g-y)>.65 || /^(water|road|driveway|parking|building)$/.test(tile.surfaceAt?.(x,z))) return;
    feet.push({u,base:base+g-y});
  }
  return feet;
}
function porticoColumns(T,F,feet,d,cap,cream) {
  const stone=[FINISH.concrete,0];
  for (const {u,base} of feet) {
    const [x,y,z]=F(u,base,d-.42),top=F(u,cap,d-.42)[1],r=Math.min(.27,(top-y)*.037);
    box(T,F,u-.32,u+.32,base-.24,base+.34,d-.74,d-.1,cream,stone,'d');
    post(T,x,z,y+.32,top-.21,r,r*.82,8,cream,stone,false);
    box(T,F,u-.32,u+.32,cap-.22,cap+.01,d-.74,d-.1,cream,stone,'u');
  }
}

function churchPorch(sink,F,s,tile,floor,eave,len,p,hall,arch) {
  const w=1.77,d=1.65,T=sink.buf('bldgTrim'),cream=rgb('#ede9db'),stone=[FINISH.concrete,0];
  const formal=meetingHouse(p,hall);
  if ((formal || arch!=='pointed' && !hall.pieces.some(q=>!q.inferred)) && eave>=4.8 && len>=(formal?9.6:12) && len<=24) {
    const hw=Math.min(len*.42,7),cols=porticoFeet(F,s,hw,0,tile);
    if (cols) {
      porticoColumns(T,F,cols.feet,cols.depth,eave-.56,cream);
      box(T,F,s-hw,s+hw,eave-.56,eave-.11,0,cols.depth,cream,stone,'b');
      const rise=porchRise(p,hw);
      pediment(T,F,s,eave-.11,hw,cols.depth,cream,rise);
      return eave-.11+rise;
    }
  }
  const at=(u,h,o)=>F(s+u,h,o);
  const feet=[];
  for (const k of [-1,0,1]) {
    const [x,,z]=at(k*1.5,0,d-.18);
    const base=tile.height(x,z)-floor;
    if (Math.abs(base)>.65 || /^(water|road|driveway|parking|building)$/.test(tile.surfaceAt?.(x,z))) return;
    if (k) feet.push([k*1.5,base]);
  }
  for (const [u,base] of feet) {
    box(T,at,u-.12,u+.12,base-.15,2.89,d-.32,d-.08,cream,stone,'du');
    box(T,at,u-.18,u+.18,base-.15,.32,d-.38,d-.02,cream,stone,'d');
  }
  box(T,at,-w,w,2.83,3.04,0,d,cream,stone,'bu');
  polygon(T,[at(-w,3.04,d),at(w,3.04,d),at(0,3.8,d)],cream,null,stone);
  for (const [a,b,h,j] of [[-w,0,3.04,3.8],[0,w,3.8,3.04]]) {
    polygon(T,[at(a,h,d),at(b,j,d),at(b,j,0),at(a,h,0)],rgb('#686663'),null,[FINISH.metal,0]);
  }
  return 3.8;
}

export function buildBarn(sink,p,tile) {
  const {reg,random,seed}=p;
  const solids=barnSolids(p);
  if (!solids) return buildWarehouse(sink,p,tile);
  const g=gradeAlong(tile,reg.ring),floor=g.hi+.05,place=placement(reg.frame,floor);
  const {code,colour,seam:roof}=p.finish;
  const h=solids[0].eave;
  const {faces}=emitShell(sink,{place,solids,seed,base:g.lo-floor-.5,style:{...p.style,roof,roofCode:ROOF.seam,trim:rgb('#e0dccf')},fascia:.18,
    bandsFor:()=>[{to:.1,code:WALL.concrete,colour:rgb('#8a867f')},{code,colour}]});
  for (const f of faces) {
    const q=f.spans.find(v=>v.ground),F=place.face(f.line);
    if (!q || f.solid) continue;
    const len=f.spans.filter(v=>v.ground).reduce((s,v)=>s+v.s1-v.s0,0),mid=q.s0+len/2;
    if (f.side===p.front && len>5) pane(sink,F,mid,.02,Math.min(4.2,len*.5),Math.min(3.4,h-.4),OPEN.dock,rgb('#d9d5c9'),seed,.06);
    else if (len>7) for (const k of [.25,.75]) pane(sink,F,q.s0+len*k,1.2,1,1,OPEN.slider,rgb('#e0dccf'),seed,.05);
  }
  sink.colliders.push({type:'prism',ring:reg.ring.map(q=>q.slice()),y0:g.lo-1,y1:floor+h+1,kind:'building'});
}

/** Open roofs: fuel canopies, carports, shelters. Posts and islands come from covers.js, as the ground knows them. */
export function buildCanopy(sink,p,tile,plan) {
  const {reg}=p,ring=reg.ring,g=gradeAlong(tile,ring),A=Math.abs(area(ring)),fuel=p.fuel,look=p.finish.fuel,kind=fuel?'fuel':A>60?'shelter':'carport';
  const y0=g.hi+coverHeight(p,g.hi),y1=y0+(fuel?.95:.32);
  const plain=rgb('#8a8378'),colour=fuel?look?.fascia ?? rgb('#e4e2dc'):plain,band=fuel?look?.stripe ?? p.finish.band:plain;
  const b=sink.buf('bldgTrim'),x=[FINISH.metal,0],thin=sink.buf('bldgTrim','all',false),edges=ringEdges(ring);
  cap(sink.buf('bldgRoof'),ring,[],fuel?y1-.14:y1,p.finish.roof.colour,[p.finish.roof.code*256+p.seed],true,reg.frame);
  // The soffit is lit by its own lamps.
  cap(b,ring,[],y0,fuel?[.5,.5,.48]:[.72,.72,.7],fuel?[FINISH.sign,0]:x,false);
  for (const e of edges) {
    polygon(b,[e.F(0,y0,0),e.F(e.len,y0,0),e.F(e.len,y1,0),e.F(0,y1,0)],colour,null,fuel?[FINISH.sign,0]:x);
    if (!fuel) continue;
    polygon(b,[e.F(e.len,y1-.14,-.02),e.F(0,y1-.14,-.02),e.F(0,y1,-.02),e.F(e.len,y1,-.02)],scale(colour,.7),null,x);
    box(thin,e.F,0,e.len,y0+.04,y0+.34,0,.025,band,[FINISH.sign,0],'b');
    if (look?.second) box(thin,e.F,0,e.len,y0+.36,y0+.48,0,.025,look.second,[FINISH.sign,0],'b');
  }
  const {o,f,posts,islands}=coverFrame(p),t=fuel?.22:Math.max(.07,Math.min(.24,(y0-g.hi)*.018));
  for (const [px,pz] of posts) {
    const [u,v]=f.local(px,pz),gy=tile.height(px,pz),F=(s,y,q)=>{const [X,Z]=f.world(u+s,v+q);return [X,y,Z];};
    box(b,F,-t,t,gy-.3,y0,-t,t,fuel?rgb('#d5d3cc'):plain,x,'ud');
    if (fuel) {
      box(b,F,-t-.03,t+.03,gy-.1,gy+1.05,-t-.03,t+.03,scale(band,.8),x,'d');
      // Flared post collars terminate at the underside of the soffit.
      const collar=(u,y,v)=>F(u*(1+3*(y-y0+.22)),y,v*(1+3*(y-y0+.22)));
      box(sink.near('bldgTrim',FADE.trim),collar,-t,t,y0-.22,y0,-t,t,rgb('#aaaead'),[FINISH.metal,FADE.trim],'ud');
    }
    sink.colliders.push({type:'cylinder',x:px,z:pz,r:t*1.4,y0:gy-.3,y1:y0,kind:'post'});
  }
  if (!fuel) return;
  // Lamps in the soffit, and the name on the long sides.
  canopyDetails(sink,ring,f,o,y1,posts);
  canopyCeiling(sink,ring,f,o,y0,posts);
  if (look?.text) for (const e of edges.filter(q=>q.len>6)) {
    if (hasMark(p.brand)) {
      const kwik=p.brand==='kwiktrip',span=Math.min(e.len*.58,kwik?6:4.8);
      const k=Math.min((span-.14)/(marks[p.brand][0]+1.68),kwik?.71:.52);
      const s=e.len*.5,mid=(y1+y0)/2;
      // Wide stepped badge over the red/white/red pump band. The lower
      // edge never hangs below the soffit or reduces vehicle clearance.
      const h=Math.max(.85,k*1.7),y=y0+.05+h/2;
      box(thin,e.F,s-span*.5,s+span*.5,y-h/2,y+h/2,-.06,.105,hex(marks[p.brand][1]),[FINISH.sign,0]);
      printMark(sink,e.F,p.brand,s,y,.13,k);
      if (e.len>14) emblem(sink,e.F,p.brand,1.2,mid,.06,.84);
      recordSign(sink,e.F,s-span*.5,s+span*.5,y-h/2,y+h/2,.13,.19,look.text);
      continue;
    }
    const q=new Face(e).place(look.text,[region(.3,e.len-.3,y0+(look.second?.48:.34),y1-.02,{o:.05,margin:.05,maxW:e.len*.4})],{h:.4,min:.16}),ink=against(hex(look.fascia),hex(contrastOn(look.fascia,look)));
    if (q) {lettering(sink,e.F,q.s,q.y-q.k/2,q.k,q.lines.join(' '),ink,99,.05);recordSign(sink,e.F,q.s-q.plate.hw,q.s+q.plate.hw,q.y-q.plate.lo,q.y+q.plate.hi,.05,0,look.text);}
  }
  // Islands and dispensers, each dispenser a thing of its own; then what stands about a forecourt.
  const id=`b:${p.id}`,cover={frame:f,o};
  let pumpNumber=1;
  islands.forEach((i,k)=>{
    island(sink,i,tile,look,`${id}:p${k}`,p.seed+k*3,pumpNumber);
    pumpNumber+=i.pumps.length;
    (sink.fuel ??=[]).push(...fuelSpots(i,`${id}:p${k}`).map(q=>({...q,canopy:id,y:tile.height(q.x,q.z)})));
  });
  const space=spaceOf(tile),shop=storeOf(p,plan);
  // Rebuild the same fittings when adding near trim. The second pass sees
  // all of the first pass's claims, including these fittings themselves.
  const reserved=tile.stage===3?tile.forecourtClaims?.get(id):null,placed=[];
  const free=(x,z,r,shape={x,z,r})=>{
    if (reserved) return reserved.some(q=>q.x===x && q.z===z && q.r===r);
    if (!space.known(x,z) || !clearApproach(islands,shop,x,z,r) || insideRing(ring,x,z) || space.blocker('equipment',shape,{gap:.3,soft:shape.r==null?0:.2})) return false;
    space.claim('equipment',shape,{id,owner:id,y1:4.1});
    placed.push({x,z,r});
    return true;
  };
  forecourtExtras(sink,{cover,tile,store:shop,free,seed:p.seed});
  if (tile.stage===2) (tile.forecourtClaims ??=new Map()).set(id,placed);
  sink.own('');
}
/** The station's shop and its wall that faces the pumps: {e, floor} or null. */
function storeOf(p,plan) {
  const [cx,cz]=centroid(p.reg.ring);
  let best=null;
  for (const q of plan?.buildings ?? []) {
    if (q===p || q.kind==='canopy' || !q.biz?.fuel || q.f.area>1500 || p.brand && q.biz.anchor?.brand!==p.brand) continue;
    const [x,z]=q.center,d=Math.hypot(x-cx,z-cz);
    if (d<70 && (!best || d<best.d)) best={q,d};
  }
  if (!best) return null;
  const edges=ringEdges(best.q.reg.ring).filter(e=>e.len>5),[x,z]=best.q.center;
  const e=edges.map(e=>({e,k:((cx-x)*e.nx+(cz-z)*e.nz)/Math.hypot(cx-x,cz-z)*Math.min(1,e.len/12)})).sort((a,b)=>b.k-a.k)[0];
  return e && e.k>.3?{e:e.e,floor:best.q.floor ?? Infinity,door:best.q.door}:null;
}
const contrastOn=(fascia,look)=>Math.abs(Math.sqrt(luminance(fascia))-Math.sqrt(luminance(look.ink)))>.2?look.ink:look.panel ?? look.stripe;

/** Rooms over the cars, where the walls are high enough for them: a board at their floor and a row of sash windows to each. */
function roomsAbove(sink,F,s0,s1,h,style,seed) {
  // A second floor only where both are full ones; the first may have its windows right under the eave.
  const floors=h>=7.85?2:h>=4.8?1:0,each=(h-2.65)/Math.max(1,floors),len=s1-s0,trim={kind:'board',colour:style.trim};
  if (floors<1 || len<2) return;
  const n=Math.max(1,Math.min(4,Math.round(len/3))),w=Math.min(.95,len/n-.7);
  box(sink.buf('bldgTrim','all',false),F,s0,s1,2.5,2.66,0,.03,style.trim,[FINISH.paint,0],'ud');
  for (let k=0;k<floors;k++) for (let i=0;i<n;i++) {
    const s=s0+len*(i+.5)/n,y=2.65+each*k+Math.min(.8,each-1.7),tall=Math.min(1.35,each-.95);
    pane(sink,F,s,y,w,tall,OPEN.hung,style.frame,seed+i*5+k*11,.05);casing(sink,F,s,y,w,tall,trim);
  }
}
/** Detached garages, sheds, long garage rows. */
export function buildOutbuilding(sink,p,tile) {
  const {reg,random,seed,style,kind}=p;
  const g=gradeAlong(tile,reg.ring),floor=outbuildingFloor(p,tile,g),solids=outbuildingSolids(p,floor);
  if (!solids) return false;
  const place=placement(reg.frame,floor),shed=kind==='shed',row=kind==='strip-garage',{front}=p,h=solids[0].eave;
  const code=style.code===WALL.brick && shed?WALL.lap:style.code;
  const {faces}=emitShell(sink,{place,solids,style:solids[0].type==='flat'?{...style,roofCode:ROOF.membrane}:style,seed,base:g.lo-floor-.4,fascia:shed?.1:.15,gutters:!shed,
    bandsFor:()=>[{to:.02,code:WALL.concrete,colour:style.foundation},{code,colour:style.wall}]});
  for (const f of faces) {
    const q=f.spans.filter(v=>v.ground),F=place.face(f.line);
    if (!q.length || f.solid) continue;
    // Each wall by its own height: under a long and a short slope they differ.
    if (kind==='garage') roomsAbove(sink,F,q[0].s0,q.at(-1).s1,solids[f.solid]?.lift?Math.min(...q.flatMap(v=>[v.t0,v.t1])):h,style,seed);
    const s0=q[0].s0,s1=q.at(-1).s1,len=s1-s0,mid=(s0+s1)/2,at=s=>{const l=f.line,[x,z]=reg.frame.world(l.u+l.ru*s+l.nu*.3,l.v+l.rv*s+l.nv*.3);return tile.height(x,z)-floor;};
    if (shed) {
      if (f.side===front && len>1.3) pane(sink,F,mid,.03,Math.min(1.5,len-.4),1.75,len>2?OPEN.service:OPEN.service,scale(style.trim,.9),seed,.03);
      continue;
    }
    if (f.side===front) {
      const y=Math.max(at(mid),-.5)+.02;
      if (row) {
        // Each on the ground before it: a row down a slope steps with the slope.
        const n=Math.max(1,Math.floor(len/3.1));
        for (let i=0;i<n;i++) {const s=s0+len*(i+.5)/n,sill=Math.max(at(s-1),at(s),at(s+1))+.02;if (sill<h-2.2) pane(sink,F,s,sill,2.45,2.1,OPEN.garage,style.garage,seed,.1);}
      }
      else if (p.garage && !driven(tile,p)) {
        // No way in for a car: a workshop, with double doors to the garden and a window beside them.
        const w=Math.min(1.7,len-.5),side=len>4.2?len*.2:0,sill=Math.max(at(mid-side),0)+.02;
        pane(sink,F,mid-side,sill,w,2.05,OPEN.service,style.door,seed,.06);casing(sink,F,mid-side,sill,w,2.05,{kind:'board',colour:style.trim,door:true});
        if (side) {pane(sink,F,mid+len*.24,1.05,.95,.95,OPEN.hung,style.frame,seed,.05);casing(sink,F,mid+len*.24,1.05,.95,.95,{kind:'board',colour:style.trim});}
      } else if (p.garage) {
        pane(sink,F,mid,y,p.garage.width,2.14,random()<.3?OPEN.garageLite:OPEN.garage,style.garage,seed,.12);
        casing(sink,F,mid,y,p.garage.width,2.14,{kind:'board',colour:style.trim,door:true,width:.12});
      }
    } else if (f.side===(front+1)%4 && len>3 && at(mid-len*.2)<.12) {
      pane(sink,F,mid-len*.2,.03,.9,2.03,OPEN.door,style.door,seed,.07);casing(sink,F,mid-len*.2,.03,.9,2.03,{kind:'board',colour:style.trim,door:true});
      if (len>4.5) {pane(sink,F,mid+len*.2,1.05,.85,.95,OPEN.hung,style.frame,seed,.05);casing(sink,F,mid+len*.2,1.05,.85,.95,{kind:'board',colour:style.trim});}
    } else if (len>4) {pane(sink,F,mid,1.05,.85,.95,OPEN.hung,style.frame,seed,.05);casing(sink,F,mid,1.05,.85,.95,{kind:'board',colour:style.trim});}
  }
  sink.colliders.push({type:'prism',ring:reg.ring.map(q=>q.slice()),y0:g.lo-1,y1:floor+h+.5,kind:'building'});
  return true;
}
export {facadeQuad};
