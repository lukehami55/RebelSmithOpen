// Plan: a playground as puzzle pieces. Blobs become slots where they exist; the rest is an
// ordinary arrangement for the area. Use zones never overlap and stay inside the border.
import {planDeck} from './build-play.js';
import {gamePaint} from './play-paint.js';
import {fixedOf} from '../../core/fixed.js';
import {hashPoint,rng} from '../../core/rng.js';
import {boundsOf,wholeBoxInside,boxesOverlap,cut,depthInside,grow,insideShape,lineDistance,makeFrame,yawX,yawZ,areaOf} from './geometry.js';
import {schemeSlot} from './read-play-pieces.js';
import {schemeFor} from './read-playground.js';
import {runFence} from './fence.js';
import {planMeasured,planStructure,structurePieces} from './plan-structure.js';

/** Stand-alone pieces: half sizes of the body and the clear use zone round it. */
export const PLAY={
  swing:{hu:1.75,hv:1.1,zone:[.9,2.4]},monkeyBars:{hu:.55,hv:1.6,zone:[1.4,1.4]},dome:{hu:1.8,hv:1.8,zone:[1.5,1.5]},netTower:{hu:2.1,hv:2.1,zone:[1.4,1.4]},
  spinner:{hu:1.1,hv:1.1,zone:[1.6,1.6]},springRider:{hu:.4,hv:.6,zone:[1,1]},seesaw:{hu:.35,hv:1.65,zone:[1.1,1.1]},balanceBeam:{hu:.2,hv:1.3,zone:[1,1]},
  basketSwing:{hu:1.85,hv:1.1,zone:[.9,2.2]},boulder:{hu:1.05,hv:.9,zone:[1.3,1.3]},music:{hu:.75,hv:.15,zone:[.8,.8]},
  sandbox:{hu:1.6,hv:1.6,zone:[.7,.7]},playHouse:{hu:1.0,hv:.95,zone:[.9,.9]},
};

// Count independent groups, not towers, seats or individual slides. A neighbourhood
// pad grows mainly by adding decks and a longer beam. Leave room for circulation.
export function program(area) {
  const span=Math.sqrt(area);
  return {groups:Math.min(9,Math.max(1,Math.round(span/4.7))),
    decks:Math.min(7,Math.max(2,Math.round(span/4))),
    bays:area<100?0:area<300?1:area<850?2:3};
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

/** Things the survey measured keep their real distances, whatever the rules for new grounds ask. */
const MEASURED=[.3,.3];
/** Square metres: a ground with room for more than one group of things, and the least a set of decks takes up. */
const LARGE=500,SET=22;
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

export function planPlayground(obs,tile) {
  if (obs.measured) return planDeck(obs);
  const {shape,frame,area}=obs,site=hashPoint(...fixedOf(frame.x,frame.z,obs.origin),61),random=rng(site),observed=schemeFor(obs.hues,random());
  // A patch of tan chips beside a shadow is not a brown play roof.
  // Keep a muted school set only with a positive apparatus observation.
  const vivid=obs.school && [1,7,20,21,23].includes(observed) &&
    !obs.survey?.wishes?.some(q=>q.equipment && /brown|tan|green/.test(q.hue));
  const scheme=vivid?[0,2,3,4,5,6][(site>>>0)%6]:observed;
  // Pick one activity insert per pad to keep the existing number of instance batches.
  const activity=site&1?'panelTicTacToe':'beadPanel';
  const access=obs.access ?? [],surfaces=[...(obs.accessZones ?? []),...obs.zones];
  // The surface crosses tiles, but only the tile containing the centre
  // assembles the set. Its neighbours may have different laser returns.
  // A second layout there would reserve space for pieces never built.
  const ground=playSurface(obs,surfaces,access,scheme);
  // A stable mix of finishes across sites. The seed describes variation,
  // not the year a particular school bought its equipment.
  ground.wear=.16+.81*((site>>>7)%101)/100;
  const metal=hue=>hue?/^(silver|grey|gray|white|metal)$/.test(hue):(site>>>18)%5===0;
  if (tile?.bounds && obs.home) {
    const [w,n,e,s]=tile.bounds,[x,z]=obs.home;
    if (x<w || x>=e || z<n || z>=s) return {...ground,pieces:[],fences:[],placed:[],counts:{}};
  }
  const slabs=surfaces.filter(z=>z.access || z.finish==='concrete').map(z=>z.shape);
  const beds=obs.beds?.length?obs.beds:[shape];
  const safe=beds.flatMap(b=>slabs.length?cut(b,...slabs):[b]).flatMap(s=>grow(s,-.55)).filter(s=>areaOf(s)>12);
  const pieces=[],placed=[],used=safe.reduce((s,q)=>s+areaOf(q),0);
  // Dry uplands need not be hot. Reserve the shade draw for warm climates
  // so an aridity change alone cannot reshuffle a cool site's equipment.
  const warm=obs.region.arid && obs.region.warm || ['desert','florida','california','texas'].includes(obs.region.biome);
  const shade=warm && random()<.6;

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
    return safe.some(s=>wholeBoxInside(body,s,.15));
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
        if (fits(b.body,b.zone) && (!b.travel || safe.some(s=>wholeBoxInside(b.travel,s,.15)))) {placed.push({...b.body,zone:b.zone});const id=`set${placed.length}`;pieces.push(...b.pieces().map(p=>({...p,id})));return true;}
      }
      return false;
    };
    // Site evidence is always the first candidate. Avoid sorting the
    // entire pad for a retry when the measured position already fits.
    if (wish && tryAt(wish.x,wish.z)) return true;
    if (!reach) return false;
    for (const [x,z] of spots(wish,reach)) if (tryAt(x,z)) return true;
    return false;
  };
  const axesOf=blob=>{
    if (blob?.kind==='structure') return [[blob.ux,blob.uz],[-blob.uz,blob.ux]];
    if ((blob?.equipment || blob?.edge || blob?.kind==='swing') && blob.ux!=null) return [[blob.ux,blob.uz]];
    const base=blob?.ux!==undefined?snap(blob.ux,blob.uz):[frame.ux,frame.uz];
    return [base,[-base[1],base[0]]];
  };
  function place(slot,wish=null,reach=Infinity) {
    const [kind,n=1,toddler=false]=slot,axes=axesOf(wish);
    const hue=kind==='structure' && !wish?.equipment && obs.hues[wish?.hue]<8?null:wish?.hue;
    const localScheme=obs.school && !wish?.equipment && /brown|black|green/.test(hue)?
      scheme:schemeSlot(hue,kind==='swing'?0:2,scheme);
    if (kind==='structure' && wish?.kind) {
      // As long, as wide and as high as the survey measured it; where that finds no room between its neighbours, smaller.
      for (const part of [1,.8,.62]) {
        const s=planMeasured({activity,observed:Boolean(wish.hue),long:(wish.long+.6)*part,short:(wish.short+.6)*part,top:wish.top,decks:Math.round((wish.long+.6)*(wish.short+.6)*part*part/8),random,rng});
        const cu=(s.box.u0+s.box.u1)/2,cv=(s.box.v0+s.box.v1)/2,hu=(s.box.u1-s.box.u0)/2,hv=(s.box.v1-s.box.v0)/2;
        if (attempt((x,z,ux,uz)=>({body:{x,z,ux,uz,hu,hv,structure:true},zone:MEASURED,pieces:()=>structurePieces(s,makeFrame(x,z,ux,uz).shift(-cu,-cv),localScheme)}),wish,axes,reach)) return true;
      }
      return false;
    }
    if (kind==='structure' && !wish && !toddler && used<300 && metal(hue)) {
      // A separate ladder sits 1.59 m behind the top of the chute.
      if (attempt((x,z,ux,uz)=>({body:{x,z,ux,uz,hu:2.94,hv:.47,structure:true},zone:[1.2,1],
        pieces:()=>[{kind:'play.steelSlide',x:x-ux*1.3,z:z-uz*1.3,yaw:yawZ(ux,uz),box:[.36,.62],h:2.16}]}),wish,axes,reach)) return true;
    }
    if (kind==='structure') {
      for (let size=n,tries=0;size>=2;tries++,size-=tries%3?0:1) {
        const seed=Math.floor(random()*1e9);
        const s=planStructure({activity,linked:used>=400 && size>=4,observed:Boolean(wish?.hue),decks:size,aspect:wish?.long?Math.max(1,Math.min(3,wish.long/wish.short)):1.7,toddler,shaded:shade,random:rng(seed),limit:wish?.long && n>3?[Math.max(2.6,wish.long*.6),Math.max(2.6,wish.short*.7)]:null});
        const cu=(s.box.u0+s.box.u1)/2,cv=(s.box.v0+s.box.v1)/2,hu=(s.box.u1-s.box.u0)/2,hv=(s.box.v1-s.box.v0)/2;
        const ok=attempt((x,z,ux,uz)=>{
          return {body:{x,z,ux,uz,hu,hv,structure:true},zone:[1.1,1.1],pieces:()=>structurePieces(s,makeFrame(x,z,ux,uz).shift(-cu,-cv),localScheme)};
        },wish,axes,reach);
        if (ok) return true;
      }
      return false;
    }
    if (kind==='swing') {
      for (let bays=n;bays>=(wish?.edge?n:1);bays--) {
        const spec=wish?.kind?{...PLAY.swing,zone:MEASURED}:PLAY.swing,sx=wish?.long?Math.max(.82,Math.min(1.3,wish.long/(3.4*bays))):1;
        const sz=wish?.short?Math.max(.8,Math.min(1.3,wish.short/2.2)):1,hu=spec.hu*bays*sx+.05;
        if (attempt((x,z,ux,uz)=>({body:{x,z,ux,uz,hu,hv:spec.hv*sz},travel:wish?.equipment==='swing' || wish?.kind==='swing'?null:{x,z,ux,uz,hu,hv:spec.hv*sz+spec.zone[1]},zone:spec.zone,
          pieces:()=>Array.from({length:bays},(_,k)=>{
            const [px,pz]=makeFrame(x,z,ux,uz).at((k-(bays-1)/2)*3.4*sx,0);
            const pipe=bays>=2 && bays<=3 && (!wish?.seats || hue) && metal(hue);
            const last=k===bays-1;
            const kind=pipe?(last?'play.swingPipeEnd':'play.swingPipe'):(bays>1 && last?'play.swingToddler':'play.swingBay');
            return {kind,x:px,z:pz,yaw:yawX(ux,uz),variant:localScheme,sx,sz,box:[1.7*sx,.2*sz],h:pipe?2.51:2.4,open:true};
          })}),wish,axes,reach)) return true;
      }
      return false;
    }
    const spec=wish?.kind?{...PLAY[kind],zone:MEASURED}:PLAY[kind],k=kind==='sandbox'?3.2:1,observed=wish?.long && /monkeyBars|dome|netTower|balanceBeam/.test(kind);
    const longZ=spec.hv>spec.hu,sx=observed && (!longZ || wish.short)?Math.max(.78,Math.min(1.35,(longZ?wish.short:wish.long)/(spec.hu*2))):1;
    const sz=observed && (longZ || wish.short)?Math.max(.78,Math.min(1.35,(longZ?wish.long:wish.short)/(spec.hv*2))):1;
    if (observed && longZ) axes.reverse();
    return attempt((x,z,ux,uz)=>({body:{x,z,ux,uz,hu:spec.hu*sx,hv:spec.hv*sz},zone:spec.zone,pieces:()=>[{kind:'play.'+kind,x,z,yaw:yawX(ux,uz),extra:kind==='dome' && metal(hue)?-2:undefined,variant:localScheme,sx:k*sx,sz:k*sz,box:[spec.hu*.8*sx,spec.hv*.8*sz],h:kind==='boulder'?1.1:1.4,open:!/spinner|boulder|playHouse/.test(kind),r:/springRider|seesaw/.test(kind)?.35:0}]}),wish,axes,reach);
  }

  const counts={};
  const note=kind=>{counts[kind]=(counts[kind] ?? 0)+1;};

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
  for (const slide of slides) {
    const {length,width,ux,uz,hue}=slide,height=Math.min(2.2,Math.max(.9,length*.42));
    const body={x:slide.x-ux*.85,z:slide.z-uz*.85,ux,uz,hu:length/2+1.87,hv:Math.max(.69,width/2)*(length>4.7 && width<=1.05?1.18:1)};
    if (!fits(body,[1.2,1])) continue;
    placed.push({...body,zone:[1.2,1]});
    const x=slide.x-ux*(length/2+.6),z=slide.z-uz*(length/2+.6),yaw=yawZ(ux,uz),variant=schemeSlot(hue,2,scheme),id='slide'+placed.length;
    if (width<=1 && length>=3.6 && length<=5.2 && metal(hue)) {
      pieces.push({kind:'play.steelSlide',x:x+ux*.6,z:z+uz*.6,yaw,sx:width/.72,sz:length/4.18,sy:height/2.16,id,box:[width/2,.61],h:height});
      note('structure');
      continue;
    }
    const chute=width>1.05?'slideDouble':length>4.7?'slideBanked':length>3.6?'slideWave':'slideStraight';
    pieces.push({kind:'play.posts',x,z,yaw,sy:height+1,variant,id},{kind:'play.deck',x,z,yaw,dy:height,box:[.6,.6],h:height,id,variant},
      {kind:'play.'+chute,x:x+ux*.6,z:z+uz*.6,yaw,sx:width/(chute==='slideDouble'?1.3:chute==='slideBanked'?.94:.72),sz:length/2.5,sy:height/1.2,variant,id},
      {kind:'play.stairs',x:x-ux*.6,z:z-uz*.6,yaw:yaw+Math.PI,sz:1,sy:height/1.2,variant,id});
    for (const s of [-1,1]) pieces.push({kind:'play.rail',x:x-uz*s*.6,z:z+ux*s*.6,yaw:yaw+s*Math.PI/2,dy:height,id,variant});
    note('structure');
  }
  // What the laser survey measured stands where it stands, and where it looked and saw nothing, nothing is made up.
  const survey=obs.survey,before=placed.length;
  for (const w of survey?.wishes ?? []) {
    if (obs.mapped.some(m=>Math.hypot(m.x-w.x,m.z-w.z)<Math.max(2.4,w.long*.55))) continue;
    if (place([w.kind,w.bays ?? 1],w,obs.beds?5:w.kind==='swing'?3:2.2)) note(w.kind);
  }
  const told=placed.length>before;
  for (const c of survey?.canopies ?? []) {
    const n=Math.max(1,Math.round(c.long/7)),m=Math.max(1,Math.round(c.short/7)),f=makeFrame(c.x,c.z,c.ux,c.uz);
    for (let i=0;i<n;i++) for (let j=0;j<m;j++) {
      const [x,z]=f.at(((i+.5)/n-.5)*c.long,((j+.5)/m-.5)*c.short);
      pieces.push({kind:'play.shadeSail',x,z,yaw:yawX(c.ux,c.uz),variant:schemeSlot(c.hue,3,scheme),sx:Math.max(.5,(c.long+.4)/n/6),sz:Math.max(.5,(c.short+.4)/m/6),sy:Math.max(.75,Math.min(1.5,c.top/3.7)),h:3,r:0});
    }
    note('canopy');
  }
  // A coloured run on its own may be part of a composite. Only a mapped
  // chute gets a standalone platform. Place explicit evidence before any inference.
  const {groups:usual,decks,bays}=program(used),groups=told || obs.beds && !obs.beds.length?0:usual;
  const hints=obs.blobs.filter(b=>b.area<=area*.4 && !(b.dark>.75 && b.area>20) &&
    (b.confidence==null || b.confidence>=.3) && !obs.mapped.some(m=>Math.hypot(m.x-b.x,m.z-b.z)<Math.max(2.4,b.long*.55)));
  const beam=hints.find(b=>b.long>=5 && b.short<=3 && b.long/b.short>2.2);
  // The equipment itself can hide the edge of a safety bed. If the
  // measured footprint did not fit, try a smaller set on that same bed.
  for (const bed of obs.beds ?? []) {
    if (placed.some(p=>insideShape(p.x,p.z,bed))) continue;
    const signals=obs.blobs.filter(b=>b.area>5 && b.short>1.4 && b.dark<.86 && insideShape(b.x,b.z,bed));
    const weight=b=>b.area*Math.min(1,depthInside(b.x,b.z,bed)/3);
    const signal=signals.sort((a,b)=>weight(b)-weight(a))[0];
    if (!signal) continue;
    const row=signal.long>5 && signal.short<3 && signal.long>2.5*signal.short;
    if (!row && areaOf(bed)>125 && signals.some(b=>b.area>=12)) {
      // The picture may show only a roof and a chute. A full bed
      // accommodates several linked decks in the measured cluster.
      const decks=Math.min(6,Math.max(4,Math.round(Math.sqrt(areaOf(bed))/3)));
      if (place(['structure',decks],signal,6.5)) {note('structure');continue;}
    }
    const target={...signal,kind:row?'swing':'structure',long:Math.min(row?11:7,signal.long),short:Math.min(5,signal.short),top:3.1};
    if (place([target.kind,row?Math.round(target.long/3.4):2],target,4)) note(target.kind);
  }
  // An observed beam has a location and direction that the composite can
  // accommodate on a large pad. On small pads the composite has first claim.
  const observedRow=()=>beam && place(['swing',Math.max(1,Math.min(4,Math.round(beam.long/3.4)))],beam,1);
  if (!counts.swing && placed.length<groups && used>=300 && observedRow()) note('swing');
  const main=hints.find(b=>b!==beam && b.area>=10 && b.short>=2.5);
  // Swings alone are rare. The set may stand under the trees, where the survey could not see it, or have come after the survey;
  // and on a large ground with swings a lone climber is not the whole of it.
  const hidden=!obs.beds && told && counts.swing && !survey.canopies.length && (main || survey.shade>.12 || used>=LARGE);
  if (!placed.some(p=>p.structure && (!hidden || used<LARGE || p.hu*p.hv*4>=SET)) && (placed.length<groups || hidden)) {
    const n=main?Math.min(decks+1,Math.max(2,Math.round(main.area/8)),7):decks;
    if (main && place(['structure',n],main,3) || place(['structure',decks])) note('structure');
  }

  // One beam parallel to an actual edge. Prefer the longest clear side, and
  // test the full swing travel against the inset, holes and walks.
  // Four in ten of the grounds sorted by hand have swings: without a beam to go by, no more than that get them.
  if (!counts.swing && placed.length<groups && (beam || bays && (site>>>5)%100<40)) {
    const edges=shape.outer.map(([x,z],i)=>{
      const [a,b]=shape.outer[(i+1)%shape.outer.length],l=Math.hypot(a-x,b-z);
      return {x,z,l,ux:(a-x)/l,uz:(b-z)/l};
    }).filter(e=>e.l>3).sort((a,b)=>b.l-a.l);
    const row=()=>{
      if (used<300 && observedRow()) return true;
      for (let n=bays;n>=1;n--) {
        for (const {x,z,l,ux,uz} of edges) {
          if (l<3.4*n) continue;
          for (const t of [.5,.3,.7]) for (const d of [4.3,-4.3]) {
            const wish={x:x+t*l*ux-d*uz,z:z+t*l*uz+d*ux,ux,uz,edge:true};
            if (place(['swing',n],wish,0)) return true;
          }
        }
      }
      return false;
    };
    if (row()) note('swing');
  }

  // Never refill every missing type. Prefer a second, smaller cluster and
  // isolated pieces where contrast was observed. Blank areas stay open.
  for (const b of hints) {
    if (placed.length>=groups) break;
    if (b===main || b===beam || b.area<1.75 || b.dark>.7) continue;
    const slot=slotFor(b,random),kind=slot[0];
    if (kind==='swing') continue;
    if (kind==='structure') {
      if (used<360 || placed.some(p=>p.structure && Math.hypot(p.x-b.x,p.z-b.z)<8) ||
          placed.filter(p=>p.structure).length>=2) continue;
      slot[1]=Math.min(slot[1],Math.ceil(decks*.6));slot[2]=true;
    } else if ((counts[kind] ?? 0)>=(kind==='springRider'?2:1)) continue;
    if (place(slot,b,2.4)) note(kind);
  }
  if (!obs.seen && !obs.mapped.length && !told) {
    if (groups>=5 && place(['structure',3,true])) note('structure');
    const extras=['springRider','spinner','balanceBeam','dome','seesaw','monkeyBars'];
    while (placed.length<groups && extras.length) {
      const [kind]=extras.splice(Math.floor(random()*extras.length),1);
      if (place([kind])) note(kind);
    }
  }
  if (shade && !obs.canopy && !survey) {
    const s=placed.find(p=>p.structure);
    if (s) pieces.push({kind:'play.shadeSail',x:s.x,z:s.z,yaw:yawX(s.ux,s.uz),variant:scheme,h:3,r:0});
  }

  // Benches just inside the border look at the middle.
  const bench=Math.min(4,1+Math.floor(area/220)),ring=shape.outer;
  let made=0;
  for (let k=0;k<ring.length*3 && made<bench;k++) {
    const i=k%ring.length,a=ring[i],b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (l<3) continue;
    const t=.3+.4*random(),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l;
    for (const [nx,nz] of [[-dz,dx],[dz,-dx]]) {
      const x=a[0]+(b[0]-a[0])*t+nx*.95,z=a[1]+(b[1]-a[1])*t+nz*.95;
      if (depthInside(x,z,shape)<.6 || access.some(w=>lineDistance(x,z,w.points)<w.half+1.2)) continue;
      const body={x,z,ux:dx,uz:dz,hu:1,hv:.4};
      if (!safe.some(s=>wholeBoxInside(body,s)) || !placed.every(p=>!boxesOverlap(body,{...p,hu:p.hu+.7,hv:p.hv+.7}))) continue;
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
      const s=depthInside(best.x+best.n[0]*.5,best.z+best.n[1]*.5,shape)>0?1:-1;
      pieces.push({kind:'play.ramp',x:best.x+best.n[0]*s*.75,z:best.z+best.n[1]*s*.75,yaw:yawZ(best.n[0]*s,best.n[1]*s),r:0});
    }
  }
  const near=obs.street<24 && random()<.4,fenced=survey?.fenced ?? null;
  if (fenced ?? near) {
    const g=grow(shape,fenced?Math.max(.3,Math.min(3.5,fenced.offset)):1.6)[0];
    if (g) {
      const colour=random()<.6?'black':'galv',run=runFence({points:[...g.outer,g.outer[0]],style:'chain',height:fenced?Math.round(fenced.height*10)/10:1.22,colour,gate:obs.entry?{at:nearestAlong(g.outer,obs.entry),width:1.5}:{at:.1,width:1.5},skip:obs.blocked});
      if (run) fences.push(run);
    }
  }
  for (const p of pieces) if (p.kind.startsWith('play.')) p.extra ??= -ground.wear;
  return {...ground,pieces,fences,placed,counts};
}

function playSurface(obs,surfaces,access,scheme) {
  const {shape}=obs,ring=shape.outer;
  // Zones in order, each minus those before it, so the surfaces are a partition.
  const regions=[],zones=[];
  for (const z of surfaces) {
    if (!z.finish) continue;
    for (const q of zones.length?cut(z.shape,...zones):[z.shape]) {
      if (areaOf(q)<(z.access?.1:3)) continue;
      regions.push({kind:'playground',...q,finish:z.finish});zones.push(q);
    }
  }
  for (const q of zones.length?cut(shape,...zones):[shape]) regions.push({kind:'playground',...q,finish:obs.paved ?? obs.finish});
  const style=looseFill(obs.finish)?'timber':'curb';
  const borders=obs.beds?obs.beds.map(b=>({ring:b.outer,style:'timber',access,
    chips:surfaces.some(z=>z.shape===b && /^woodchips/.test(z.finish))})):[{ring,style,access,chips:/^woodchips/.test(obs.finish)}];
  return {kind:'playground',id:obs.id,regions,paint:gamePaint(obs.games ?? [],obs.origin),borders,
    scheme,level:true,outline:shape,home:obs.home};
}
