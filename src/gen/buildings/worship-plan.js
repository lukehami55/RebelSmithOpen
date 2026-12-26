// Roof and silhouette slots shared by the close shell, distant shell and horizon.
import {edgeDistance,inside} from './poly.js';
import {decompose} from './wings.js';
import {solid,ridgeOf} from './roof.js';
import {measuredPitch,roofLevels,wallTop} from './massroof.js';
import {worshipStyle,spireEvidence,towerPart} from './worship.js';
import {ringEdges} from './flat.js';
import {massRoof} from './roofmasses.js';
import {roofSamples} from './read.js';
import {mainFront} from './frontage.js';

// Drum height and crown rise in radii. Only the mosque kit has side towers.
const crowns={
  dome:{width:.25,drum:.32,rise:1},onion:{width:.18,drum:.32,rise:1.65},
  cone:{width:.18,drum:.95,rise:1.3},saucer:{width:.25,drum:.32,rise:.45},
};
const snap=(n,min,max,step)=>Math.max(min,Math.min(max,Math.round(n/step)*step));

/** Largest safe seat sampled on a small fixed grid. Never bridge an open court. */
function seat(ring,holes,box) {
  const [w,n,e,s]=box;
  let best=null;
  for (let i=0;i<9;i++) for (let j=0;j<9;j++) {
    const x=w+(i+.5)*(e-w)/9,z=n+(j+.5)*(s-n)/9;
    if (!inside(x,z,ring) || holes.some(h=>inside(x,z,h))) continue;
    const room=Math.min(edgeDistance(x,z,ring),...holes.map(h=>edgeDistance(x,z,h)));
    const score=room-.015*Math.hypot(x-(w+e)/2,z-(n+s)/2);
    if (!best || score>best.score) best={x,z,room,score};
  }
  return best;
}

/** Metres above floor. Prefer the survey, then mapped towers, then the
 * entrance wall used by the hall itself when placing a minaret pair. */
export function topPieces(top,b,deck,solids=[],p=null,floor=0) {
  if (!top || top==='none' || top==='flat') return [];
  const ring=b.outer,span=Math.sqrt(b.area),spire=top==='cross' || top==='spire';
  if (spire && !spireEvidence(b,p?.obs)) return [];
  const slot=seat(ring,b.holes ?? [],b.box);
  if (!slot || slot.room<1.5) return [];
  const {x,z,room}=slot,peak=Math.max(deck,...solids.map(ridgeOf));
  const parts=(b.parts ?? []).filter(towerPart).map(({box:[w,n,e,s],height})=>({x:(w+e)/2,z:(n+s)/2,y:floor+height}));
  const peaks=p?.obs?.peaks ?? [],towers=peaks.length && (spire || peaks.length>=parts.length)?peaks:parts;
  if (spire) {
    const r=snap(Math.min(room*.65,span*.075),.75,2,.25);
    const tower=towers[0],tip=tower?.y-floor-(top==='cross'?1.7:0);
    // A short surveyed belfry has to fit below the return, including its finial.
    const known=Number.isFinite(tip);
    if (known && tip<peak+2) return [];
    const rise=Math.min(snap(r*5,5,10,.5),known?(tip-peak)*.76:Infinity);
    return [{kind:top,x:tower?.x ?? x,z:tower?.z ?? z,r,base:tower?-.5:deck-.8,
      y:known?tip-rise:peak+snap(r*2.2,2,4,.5),rise}];
  }
  const {width,drum,rise:ratio}=crowns[top];
  const r=snap(Math.min(room*.8,span*width),1,10,.5);
  const pieces=[{kind:top,x,z,r,base:deck-.8,y:peak+snap(r*drum,1,top==='cone'?9:3,.5),rise:snap(r*ratio,.5,15,.5)}];
  if (top!=='dome' || b.area<240) return pieces;
  const radius=snap(span*.045,.75,1.75,.25);
  const y=peak+snap(span*.38,6,18,.5),rise=snap(radius*3,2,5,.5);
  for (const q of towers) {
    if (Math.hypot(q.x-x,q.z-z)<=r+radius*1.5 || pieces.length>=3) continue;
    pieces.push({kind:'minaret',x:q.x,z:q.z,r:radius,y:q.y>floor+peak+rise?q.y-floor-rise:y,rise});
  }
  if (pieces.length>1) return pieces;
  const front=p && mainFront(ringEdges(p.reg.ring,p));
  let length=front?.len ?? 0,a=front?.a,c=front?.b;
  if (!front) ring.forEach((p,i)=>{
    const q=ring[(i+1)%ring.length],d=Math.hypot(q[0]-p[0],q[1]-p[1]);
    if (d>length) {length=d;a=p;c=q;}
  });
  if (length<8*radius) return pieces;
  for (const t of b.area>=1400 && length>14*radius?[.14,.86]:[.14]) {
    const u=a[0]+t*(c[0]-a[0]),v=a[1]+t*(c[1]-a[1]);
    if (Math.hypot(u-x,v-z)>r+radius*1.5) pieces.push({kind:'minaret',x:u,z:v,r:radius,y,rise});
  }
  return pieces;
}

/**
 * An old nave with flat wings built on to it later is read as flat, for most of its roof is. Where a good part of what was measured is
 * steep, the masses are fitted one by one: heights over the measured ground, or null.
 */
const naves=new WeakMap();
function naveAmong(p,dec) {
  if (naves.has(p)) return naves.get(p);
  const {obs,reg}=p,steep=(obs?.planes ?? []).filter(q=>q.pitch>=22 && q.pitch<62).sort((a,b)=>b.area-a.area),sum=steep.reduce((s,q)=>s+q.area,0);let out=null;
  if (obs?.good && obs.flat && dec && sum>Math.max(90,p.f.area*.16)) {
    const slope=q=>+Math.hypot(q.a,q.b).toFixed(2),slopes=[...new Set(steep.slice(0,3).map(slope))],wings=dec.wings.map(({rect})=>solid({rect,eave:Math.max(3,obs.eave),slope:0,axis:'u',type:'flat'}));
    out=massRoof(wings,wings,roofSamples(obs,(u,v)=>inside(u,v,reg.local),420),slopes,obs.ridge);
    if (out && !(out.on>.7 && out.some(s=>s.type==='gable'))) out=null;
  }
  naves.set(p,out);
  return out;
}

export function worshipHall(p,g) {
  const {reg,b}=p,top=(p.worship ?? worshipStyle(b)).top,floor=Math.max(g.mean+.3,g.hi-.5);
  const whole=!b.holes?.length && reg.orthogonal && p.f.area<=2600 && top!=='flat' && !crowns[top] && p.obs?.flat?decompose(reg.local):null,mixed=naveAmong(p,whole?.coverage>=.9?whole:null);
  const gabled=top!=='flat' && !crowns[top] && !(p.obs?.good && p.obs.flat) && b.roofShape!=='flat';
  const dec=gabled && reg.orthogonal && !b.holes?.length && p.f.area<=2200?decompose(reg.local):null;
  const nave=dec?.coverage>=.9 || Boolean(mixed),lift=floor-(p.obs?.ground ?? 0);
  let pitch=mixed?{solids:mixed.map(s=>solid({...s,eave:Math.max(3,s.eave-lift),over:s.type==='flat'?[.15,.15,.15,.15]:[.35,.4,.35,.4].map((v,k)=>k===s.buried?0:v)}))}:measuredPitch(p,floor,{over:.4,least:3});
  if (mixed) pitch.eave=Math.min(...pitch.solids.map(s=>s.eave));
  if (nave && !pitch) {
    const eave=Math.max(4.2,Math.min(8,p.massing.height*.62));
    const solids=dec.wings.map(({rect},i)=>{
      const u=rect[2]-rect[0],v=rect[3]-rect[1],slope=Math.min(.95,(i?4.2:7)/(Math.min(u,v)/2));
      return solid({rect:rect.slice(),eave:i?Math.max(3,eave*.66):eave,slope,axis:u>=v?'u':'v',type:'gable',over:[.35,.45,.35,.45],storeys:i?1:2});
    });
    pitch={solids,eave};
  }
  const height=pitch?.eave ?? wallTop(p,floor)-floor;
  const pieces=topPieces(top,b,height,pitch?.solids,p,floor);
  // A raised sanctuary can occupy just one wing. Seat the dome on that
  // measured deck if it overlaps the drum, keeping its full skirt visible.
  const crown=pieces[0];
  if (!pitch && crown && crowns[top]) {
    const [u,v]=reg.frame.local(crown.x,crown.z);
    const deck=roofLevels(p)?.raised.find(d=>Math.min(d.w,d.d)>crown.r*1.6 &&
      Math.abs(d.u-u)<d.w/2+crown.r && Math.abs(d.v-v)<d.d/2+crown.r && p.obs.ground+d.y>floor+height+.25);
    if (deck) {
      [crown.x,crown.z]=reg.frame.world(deck.u,deck.v);
      crown.y+=p.obs.ground+deck.y-floor-height;
      crown.r=Math.min(crown.r,Math.floor(Math.min(deck.w,deck.d)*.9)/2);
    }
  }
  return {floor,nave,pitch,height,pieces};
}
