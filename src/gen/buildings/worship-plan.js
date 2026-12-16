// Roof and silhouette slots shared by the close shell, distant shell and horizon.
import {edgeDistance,inside} from './poly.js';
import {decompose} from './wings.js';
import {solid,ridgeOf} from './roof.js';
import {measuredPitch,roofLevels,wallTop} from './massroof.js';
import {worshipStyle} from './worship.js';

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

/** Metres above floor. Towers straddle a side wall near its ends, never a detached
 * prop in the street. Only a long, uninterrupted side can take a pair. */
export function topPieces(top,b,deck,solids=[]) {
  if (!top || top==='none' || top==='flat') return [];
  const ring=b.outer,span=Math.sqrt(b.area),spire=top==='cross' || top==='spire';
  const slot=seat(ring,b.holes ?? [],b.box);
  if (!slot || slot.room<1.5) return [];
  const {x,z,room}=slot,peak=Math.max(deck,...solids.map(ridgeOf));
  if (spire) {
    const r=snap(Math.min(room*.65,span*.075),.75,2,.25);
    return [{kind:top,x,z,r,base:deck-.8,y:peak+snap(r*2.2,2,4,.5),rise:snap(r*5,5,10,.5)}];
  }
  const {width,drum,rise:ratio}=crowns[top];
  const r=snap(Math.min(room*.8,span*width),1,10,.5);
  const pieces=[{kind:top,x,z,r,base:deck-.8,y:peak+snap(r*drum,1,top==='cone'?9:3,.5),rise:snap(r*ratio,.5,15,.5)}];
  if (top!=='dome' || b.area<240) return pieces;
  let length=0,a,c;
  ring.forEach((p,i)=>{
    const q=ring[(i+1)%ring.length],d=Math.hypot(q[0]-p[0],q[1]-p[1]);
    if (d>length) {length=d;a=p;c=q;}
  });
  const radius=snap(span*.045,.75,1.75,.25);
  if (length<8*radius) return pieces;
  const y=peak+snap(span*.38,6,18,.5),rise=snap(radius*3,2,5,.5);
  for (const t of b.area>=1400 && length>14*radius?[.14,.86]:[.14]) {
    const u=a[0]+t*(c[0]-a[0]),v=a[1]+t*(c[1]-a[1]);
    if (Math.hypot(u-x,v-z)>r+radius*1.5) pieces.push({kind:'minaret',x:u,z:v,r:radius,y,rise});
  }
  return pieces;
}

export function worshipHall(p,g) {
  const {reg,b}=p,top=(p.worship ?? worshipStyle(b)).top,floor=Math.max(g.mean+.3,g.hi-.5);
  const gabled=top!=='flat' && !crowns[top] && !(p.obs?.good && p.obs.flat) && b.roofShape!=='flat';
  const dec=gabled && reg.orthogonal && !b.holes?.length && p.f.area<=2200?decompose(reg.local):null;
  const nave=dec?.coverage>=.9;
  let pitch=measuredPitch(p,floor,{over:.4,least:3});
  if (nave && !pitch) {
    const eave=Math.max(4.2,Math.min(8,p.massing.height*.62));
    const solids=dec.wings.map(({rect},i)=>{
      const u=rect[2]-rect[0],v=rect[3]-rect[1],slope=Math.min(.95,(i?4.2:7)/(Math.min(u,v)/2));
      return solid({rect:rect.slice(),eave:i?Math.max(3,eave*.66):eave,slope,axis:u>=v?'u':'v',type:'gable',over:[.35,.45,.35,.45],storeys:i?1:2});
    });
    pitch={solids,eave};
  }
  const height=pitch?.eave ?? wallTop(p,floor)-floor;
  const pieces=topPieces(top,b,height,pitch?.solids);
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
