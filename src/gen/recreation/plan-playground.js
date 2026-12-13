// Plan: a playground as puzzle pieces. Blobs become slots where they exist; the rest is an
// ordinary arrangement for the area. Use zones never overlap and stay inside the border.
import {fixedOf} from '../../core/fixed.js';
import {hashPoint,rng} from '../../core/rng.js';
import {boundsOf,boxInside,boxesOverlap,cut,depthInside,grow,insideShape,lineDistance,makeFrame,yawX,yawZ,areaOf} from './geometry.js';
import {schemeSlot} from './read-play-pieces.js';
import {schemeFor} from './read-playground.js';
import {runFence} from './fence.js';
import {planStructure,structurePieces} from './plan-structure.js';

/** Stand-alone pieces: half sizes of the body and the clear use zone round it. */
export const PLAY={
  swing:{hu:1.75,hv:1.1,zone:[.9,2.4]},monkeyBars:{hu:.55,hv:1.6,zone:[1.4,1.4]},dome:{hu:1.8,hv:1.8,zone:[1.5,1.5]},netTower:{hu:2.1,hv:2.1,zone:[1.4,1.4]},
  spinner:{hu:1.1,hv:1.1,zone:[1.6,1.6]},springRider:{hu:.4,hv:.6,zone:[1,1]},seesaw:{hu:.35,hv:1.65,zone:[1.1,1.1]},balanceBeam:{hu:.2,hv:1.3,zone:[1,1]},
  basketSwing:{hu:1.85,hv:1.1,zone:[.9,2.2]},boulder:{hu:1.05,hv:.9,zone:[1.3,1.3]},music:{hu:.75,hv:.15,zone:[.8,.8]},
  sandbox:{hu:1.6,hv:1.6,zone:[.7,.7]},playHouse:{hu:1.0,hv:.95,zone:[.9,.9]},
};

/** Ordinary contents by free area. */
export function program(area,random) {
  const list=[];
  if (area<110) list.push(['structure',random()<.5?2:3],['springRider'],['swing',1]);
  else if (area<260) list.push(['structure',4],['swing',1],['springRider'],['spinner'],['springRider']);
  else if (area<520) list.push(['structure',5],['swing',2],['structure',2,true],['dome'],['spinner'],['springRider'],['seesaw'],['springRider'],['boulder']);
  else list.push(['structure',6],['swing',2],['structure',3,true],['netTower'],['monkeyBars'],['spinner'],['dome'],['seesaw'],['sandbox'],['springRider'],['springRider'],['playHouse'],['basketSwing'],['boulder'],['music'],['swing',1],['balanceBeam']);
  return list;
}

/** What a blob of this size and shape most likely is. */
export function slotFor(blob,random) {
  const ratio=blob.long/Math.max(.5,blob.short);
  if (blob.area>15 || blob.long>7 && blob.short>3) return ['structure',Math.max(2,Math.min(7,Math.round(blob.area/8)))];
  if (ratio>1.9 && blob.long>5) return ['swing',Math.max(1,Math.min(3,Math.round((blob.long-1.5)/3.4)))];
  if (ratio>1.8 && blob.long>2.8) return [random()<.6?'monkeyBars':'balanceBeam'];
  if (blob.area>8) return [['dome','netTower','structure'][Math.floor(random()*3)],2];
  if (blob.area>3.4) return [['spinner','playHouse','dome'][Math.floor(random()*3)]];
  return [['springRider','springRider','seesaw'][Math.floor(random()*3)]];
}

const looseFill=f=>/chips|sand|gravel/.test(f);
/** Where along a closed ring (0..1) it comes nearest a point. */
function nearestAlong(ring,p) {
  let total=0,best=[Infinity,0];
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),t=Math.max(0,Math.min(1,((p.x-a[0])*(b[0]-a[0])+(p.z-a[1])*(b[1]-a[1]))/(l*l || 1))),d=Math.hypot(a[0]+(b[0]-a[0])*t-p.x,a[1]+(b[1]-a[1])*t-p.z);
    if (d<best[0]) best=[d,total+l*t];
    total+=l;
  }
  return Math.max(.02,Math.min(.98,best[1]/total));
}

const MAPPED={climbingframe:'dome',seesaw:'seesaw',springy:'springRider',spring_rider:'springRider',
  basket_swing:'basketSwing',nest_swing:'basketSwing',sandpit:'sandbox',sandbox:'sandbox',balancebeam:'balanceBeam',
  balance_beam:'balanceBeam',roundabout:'spinner',spinner:'spinner',playhouse:'playHouse',monkey_bars:'monkeyBars',
  climbing_net:'netTower',climbing_dome:'dome',boulder:'boulder',musical_instrument:'music'};

export function planPlayground(obs) {
  const {shape,frame,area}=obs,site=hashPoint(...fixedOf(frame.x,frame.z,obs.origin),61),random=rng(site),scheme=schemeFor(obs.hues,random(),obs.region);
  // Pick one activity insert per pad to keep the existing number of instance batches.
  const activity=site&1?'panelTicTacToe':'beadPanel';
  const access=obs.access ?? [],surfaces=[...(obs.accessZones ?? []),...obs.zones];
  const plants=obs.zones.filter(z=>!z.finish).map(z=>z.shape),slabs=surfaces.filter(z=>z.access || z.finish==='concrete').map(z=>z.shape),open=plants.length?cut(shape,...plants).filter(s=>areaOf(s)>25):[shape];
  const room=(open.length?open:[shape]).slice().sort((a,b)=>areaOf(b)-areaOf(a)),safe=room.flatMap(s=>slabs.length?cut(s,...slabs):[s]).flatMap(s=>grow(s,-.55)).filter(s=>areaOf(s)>12);
  const pieces=[],placed=[],used=safe.reduce((s,q)=>s+areaOf(q),0),warm=obs.region.arid || ['florida','california','texas','hawaii'].includes(obs.region.biome),shade=warm && random()<.6;

  // Candidates that hit equipment need no distance checks against every edge of the pad.
  const expanded=(b,u,v)=>({x:b.x,z:b.z,ux:b.ux,uz:b.uz,hu:b.hu+u,hv:b.hv+v});
  const occupied=[];
  const fits=(body,zone)=>{
    while (occupied.length<placed.length) {
      const p=placed[occupied.length];
      occupied.push({body:expanded(p,.1,.1),zone:expanded(p,...p.zone)});
    }
    const use=expanded(body,...zone),solid=expanded(body,.1,.1);
    for (const p of occupied) if (boxesOverlap(use,p.body) || boxesOverlap(p.zone,solid)) return false;
    return safe.some(s=>boxInside(body,s,.15));
  };
  const snap=(ux,uz)=>{
    // To the pad's own axes unless the blob is clearly skewed from both.
    const a=Math.atan2(uz,ux)-Math.atan2(frame.uz,frame.ux),q=Math.round(a/(Math.PI/2))*(Math.PI/2),t=Math.atan2(frame.uz,frame.ux)+(Math.abs(a-q)<.5?q:a);
    return [Math.cos(t),Math.sin(t)];
  };
  // Reuse the safe grid across retries. Only a new placement can change the nearest
  // equipment distance. Keep the original scan order for seeded tie breaking.
  const grid=[],[x0,z0,x1,z1]=boundsOf(shape.outer),step=Math.max(.7,Math.sqrt(area)/13);
  for (let z=z0+.6;z<z1;z+=step) for (let x=x0+.6;x<x1;x+=step) {
    if (safe.some(s=>insideShape(x,z,s))) grid.push({x,z,away:18,centre:Math.hypot(x-frame.x,z-frame.z)*.18});
  }
  let checked=0;
  const spots=(wish,reach)=>{
    if (wish) {
      const near=[];
      for (const {x,z} of grid) {
        const dx=x-wish.x,dz=z-wish.z;
        if (Math.abs(dx)>reach || Math.abs(dz)>reach) continue;
        const d=Math.hypot(dx,dz);
        if (d<=reach) near.push([x,z,d]);
      }
      return near.sort((a,b)=>a[2]-b[2]).slice(0,59);
    }
    while (checked<placed.length) {
      const p=placed[checked++];
      for (const q of grid) q.away=Math.min(q.away,Math.hypot(p.x-q.x,p.z-q.z));
    }
    const out=grid.map(({x,z,away,centre})=>[x,z,-away*.55+centre+random()*2]);
    return out.sort((a,b)=>a[2]-b[2]).slice(0,150);
  };
  const attempt=(make,wish,axes,reach=Infinity)=>{
    const tryAt=(x,z)=>{
      for (const [ux,uz] of axes) {
        const b=make(x,z,ux,uz);
        if (fits(b.body,b.zone)) {placed.push({...b.body,zone:b.zone});const id=`set${placed.length}`;pieces.push(...b.pieces().map(p=>({...p,id})));return true;}
      }
      return false;
    };
    // Site evidence is always the first candidate. Avoid sorting the
    // entire pad for a retry when the measured position already fits.
    if (wish && tryAt(wish.x,wish.z)) return true;
    for (const [x,z] of spots(wish,reach)) if (tryAt(x,z)) return true;
    return false;
  };
  const axesOf=blob=>{
    if (blob?.equipment && blob.ux!=null) return [[blob.ux,blob.uz]];
    const base=blob?.ux!==undefined?snap(blob.ux,blob.uz):[frame.ux,frame.uz];
    return [base,[-base[1],base[0]]];
  };
  function place(slot,wish=null,reach=Infinity) {
    const [kind,n=1,toddler=false]=slot,axes=axesOf(wish);
    const localScheme=wish?.hue?schemeSlot(wish.hue,kind==='swing'?0:2,scheme):scheme;
    if (kind==='structure') {
      for (let size=n,tries=0;size>=2;tries++,size-=tries%3?0:1) {
        const seed=Math.floor(random()*1e9);
        const s=planStructure({activity,observed:Boolean(wish?.hue),decks:size,aspect:wish?.long?Math.max(1,Math.min(3,wish.long/wish.short)):1.7,toddler,shaded:shade,random:rng(seed),limit:wish?.long && n>3?[Math.max(2.6,wish.long*.6),Math.max(2.6,wish.short*.7)]:null});
        const cu=(s.box.u0+s.box.u1)/2,cv=(s.box.v0+s.box.v1)/2,hu=(s.box.u1-s.box.u0)/2,hv=(s.box.v1-s.box.v0)/2;
        const ok=attempt((x,z,ux,uz)=>{
          return {body:{x,z,ux,uz,hu,hv,structure:true},zone:[1.1,1.1],pieces:()=>structurePieces(s,makeFrame(x,z,ux,uz).shift(-cu,-cv),localScheme)};
        },wish,axes,reach);
        if (ok) return true;
      }
      return false;
    }
    if (kind==='swing') {
      for (let bays=n;bays>=1;bays--) {
        const spec=PLAY.swing,sx=wish?.long?Math.max(.82,Math.min(1.3,wish.long/(3.4*bays))):1;
        const sz=wish?.short?Math.max(.8,Math.min(1.3,wish.short/2.2)):1,hu=spec.hu*bays*sx+.05;
        if (attempt((x,z,ux,uz)=>({body:{x,z,ux,uz,hu,hv:spec.hv*sz},zone:spec.zone,pieces:()=>Array.from({length:bays},(_,k)=>{
          const [px,pz]=makeFrame(x,z,ux,uz).at((k-(bays-1)/2)*3.4*sx,0);
          return {kind:bays>1 && k===bays-1?'play.swingToddler':'play.swingBay',x:px,z:pz,yaw:yawX(ux,uz),variant:localScheme,sx,sz,box:[1.7*sx,.2*sz],h:2.4,open:true};
        })}),wish,axes,reach)) return true;
      }
      return false;
    }
    const spec=PLAY[kind],k=kind==='sandbox'?3.2:1,observed=wish?.long && /monkeyBars|dome|netTower|balanceBeam/.test(kind);
    const longZ=spec.hv>spec.hu,sx=observed && (!longZ || wish.short)?Math.max(.78,Math.min(1.35,(longZ?wish.short:wish.long)/(spec.hu*2))):1;
    const sz=observed && (longZ || wish.short)?Math.max(.78,Math.min(1.35,(longZ?wish.long:wish.short)/(spec.hv*2))):1;
    if (observed && longZ) axes.reverse();
    return attempt((x,z,ux,uz)=>({body:{x,z,ux,uz,hu:spec.hu*sx,hv:spec.hv*sz},zone:spec.zone,pieces:()=>[{kind:'play.'+kind,x,z,yaw:yawX(ux,uz),variant:localScheme,sx:k*sx,sz:k*sz,box:[spec.hu*.8*sx,spec.hv*.8*sz],h:kind==='boulder'?1.1:1.4,open:!/spinner|boulder|playHouse/.test(kind),r:/springRider|seesaw/.test(kind)?.35:0}]}),wish,axes,reach);
  }

  const counts={};
  const note=kind=>{counts[kind]=(counts[kind] ?? 0)+1;};
  const most={structure:area>520?3:area>240?2:1,swing:area>400?2:1,springRider:3,spinner:1,dome:1,basketSwing:1,boulder:2,music:1,netTower:1,playHouse:1,seesaw:2,monkeyBars:1,balanceBeam:1};
  // A point is the chute centre, a line also tells its length and
  // downhill direction. A nearby coloured run can supply missing data.
  // Consume it only once, including when it is really a swing beam.
  const slides=[];
  for (const m of obs.mapped) {
    if (m.equipment==='slide') {
      const seen=(obs.slides ?? []).find(s=>Math.hypot(s.x-m.x,s.z-m.z)<2.4);
      slides.push({x:m.x,z:m.z,ux:m.ux ?? seen?.ux ?? frame.ux,uz:m.uz ?? seen?.uz ?? frame.uz,
        length:Math.max(1.8,Math.min(8,m.long ?? seen?.length ?? 2.5)),width:Math.max(.6,Math.min(1.7,m.short ?? seen?.width ?? .72)),hue:m.hue ?? seen?.hue});
      continue;
    }
    const swing=m.equipment==='swing',kind=swing?'swing':MAPPED[m.equipment];
    const n=swing?Math.min(4,Math.max(1,m.seats?Math.ceil(m.seats/2):Math.round((m.long ?? 3.4)/3.4))):1;
    if (kind && place([kind,n],m,2)) note(kind);
  }
  for (const s of obs.slides ?? []) if (!obs.mapped.some(m=>Math.hypot(m.x-s.x,m.z-s.z)<2.4)) slides.push(s);
  for (const slide of slides) {
    const {length,width,ux,uz,hue}=slide,height=Math.min(2.2,Math.max(.9,length*.42));
    const body={x:slide.x-ux*.85,z:slide.z-uz*.85,ux,uz,hu:length/2+1.87,hv:Math.max(.69,width/2)*(length>4.7 && width<=1.05?1.18:1)};
    if (!fits(body,[1.2,1])) continue;
    placed.push({...body,zone:[1.2,1]});
    const x=slide.x-ux*(length/2+.6),z=slide.z-uz*(length/2+.6),yaw=yawZ(ux,uz),variant=schemeSlot(hue,2,scheme),id='slide'+placed.length;
    const chute=width>1.05?'slideDouble':length>4.7?'slideBanked':length>3.6?'slideWave':'slideStraight';
    pieces.push({kind:'play.posts',x,z,yaw,sy:height+1,variant,id},{kind:'play.deck',x,z,yaw,dy:height,box:[.6,.6],h:height,id,variant},
      {kind:'play.'+chute,x:x+ux*.6,z:z+uz*.6,yaw,sx:width/(chute==='slideDouble'?1.3:chute==='slideBanked'?.94:.72),sz:length/2.5,sy:height/1.2,variant,id},
      {kind:'play.stairs',x:x-ux*.6,z:z-uz*.6,yaw:yaw+Math.PI,sz:1,sy:height/1.2,variant,id});
    for (const s of [-1,1]) pieces.push({kind:'play.rail',x:x-uz*s*.6,z:z+ux*s*.6,yaw:yaw+s*Math.PI/2,dy:height,id,variant});
    note('structure');
  }
  // On a small pad the structure is the playground: it goes down before anything can crowd it out.
  if (!counts.structure && area<170 && (place(['structure',3],obs.blobs[0] ?? null) || place(['structure',2]))) note('structure');
  for (const b of obs.blobs) {
    if (obs.mapped.length && (b.confidence<.45 || obs.mapped.some(m=>Math.hypot(m.x-b.x,m.z-b.z)<Math.max(2.4,b.long*.55)))) continue;
    const slot=slotFor(b,random);
    // Over-large dark blobs are tree shade, not equipment.
    if (b.area>area*.45 || b.dark>.85 && b.area>30) continue;
    if ((counts[slot[0]] ?? 0)>=(most[slot[0]] ?? 1)) continue;
    if (place(slot,b,3.2)) note(slot[0]);
  }
  const crowded=()=>placed.reduce((s,p)=>s+(p.hu*2+p.zone[0])*(p.hv*2+p.zone[1]),0)>used*.62;
  const requested=program(used,random),wanted={};
  for (const [kind] of requested) wanted[kind]=(wanted[kind] ?? 0)+1;
  for (const slot of requested) {
    const have=counts[slot[0]] ?? 0;
    if (have>=wanted[slot[0]] || have && crowded()) continue;
    if (place(slot)) note(slot[0]);
  }
  if (shade && !obs.canopy) {
    const s=placed.find(p=>p.structure);
    if (s) pieces.push({kind:'play.shadeSail',x:s.x,z:s.z,yaw:yawX(s.ux,s.uz),variant:scheme,h:3,r:0});
  }

  // Benches just inside the border look at the middle.
  const bench=Math.min(4,1+Math.floor(area/220)),ring=room[0].outer;
  let made=0;
  for (let k=0;k<ring.length*3 && made<bench;k++) {
    const i=k%ring.length,a=ring[i],b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (l<3) continue;
    const t=.3+.4*random(),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l;
    for (const [nx,nz] of [[-dz,dx],[dz,-dx]]) {
      const x=a[0]+(b[0]-a[0])*t+nx*.95,z=a[1]+(b[1]-a[1])*t+nz*.95;
      if (depthInside(x,z,room[0])<.6 || access.some(w=>lineDistance(x,z,w.points)<w.half+1.2)) continue;
      const body={x,z,ux:dx,uz:dz,hu:1,hv:.4};
      if (!placed.every(p=>!boxesOverlap(body,{...p,hu:p.hu+.7,hv:p.hv+.7}))) continue;
      placed.push({...body,zone:[.2,.2]});
      pieces.push({kind:'site.bench',x,z,yaw:yawZ(nx,nz),variant:8+Math.floor(random()*3),box:[.9,.3],h:.9});
      made++;
      break;
    }
  }
  // A ramp over the border where the path arrives, and a fence where a street is close.
  const fences=[];
  if (!access.length && obs.entry && looseFill(obs.finish)) {
    let best=null;
    for (let i=0;i<ring.length;i++) {
      const a=ring[i],b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if (l<2.2) continue;
      const t=Math.max(.9/l,Math.min(1-.9/l,((obs.entry.x-a[0])*(b[0]-a[0])+(obs.entry.z-a[1])*(b[1]-a[1]))/(l*l))),x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,d=Math.hypot(x-obs.entry.x,z-obs.entry.z);
      if (!best || d<best.d) best={d,x,z,n:[-(b[1]-a[1])/l,(b[0]-a[0])/l]};
    }
    if (best && best.d<14) {
      const s=depthInside(best.x+best.n[0]*.5,best.z+best.n[1]*.5,room[0])>0?1:-1;
      pieces.push({kind:'play.ramp',x:best.x+best.n[0]*s*.75,z:best.z+best.n[1]*s*.75,yaw:yawZ(best.n[0]*s,best.n[1]*s),r:0});
    }
  }
  if (obs.street<24 && random()<.4) {
    const g=grow(shape,1.6)[0];
    if (g) {
      const colour=random()<.6?'black':'galv',run=runFence({points:[...g.outer,g.outer[0]],style:'chain',height:1.22,colour,gate:obs.entry?{at:nearestAlong(g.outer,obs.entry),width:1.5}:{at:.1,width:1.5},skip:obs.blocked});
      if (run) fences.push(run);
    }
  }
  // Zones in order, each minus those before it, so the surfaces are a partition.
  const regions=[],zones=[];
  for (const z of surfaces) {
    if (!z.finish) continue;
    const others=z.access?zones:[...plants,...zones];
    for (const q of others.length?cut(z.shape,...others):[z.shape]) {
      if (areaOf(q)<(z.access?.1:3)) continue;
      regions.push({kind:'playground',...q,finish:z.finish});zones.push(q);
    }
  }
  for (const s of room) for (const q of zones.length?cut(s,...zones):[s]) regions.push({kind:'playground',...q,finish:obs.finish});
  const style=looseFill(obs.finish)?'timber':'curb';
  return {kind:'playground',id:obs.id,regions,paint:[],pieces,fences,borders:room.map(s=>({ring:s.outer,style,access})),
    scheme,placed,counts,level:true,outline:shape};
}
