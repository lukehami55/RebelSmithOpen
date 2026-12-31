// The street front of a house built since about 1980. What tells such a street from the car: the garage stands before the rooms, each gable
// has its own wall a step before the next, one gable is set into another, the door sits in a tall piece of its own, stone or brick covers
// what faces the street and stops round the corner, and in the south-west the roofs are tile over arched stucco. The roof's own pieces come
// from the survey (rooffit.js, frontgables.js); here they get walls that stand out, and what the survey is silent about is composed.
import {solid,ridgeOf} from './roof.js';

const reachOf=(r,f)=>[r[2],r[3],-r[0],-r[1]][f],span=(r,f)=>f%2?[r[0],r[2]]:[r[1],r[3]];
const over=(a,b,c,d)=>Math.min(b,d)-Math.max(a,c);
/** A rectangle whose front edge moves out by d. */
const forward=(r,f,d)=>{const o=r.slice();if (f<2) o[f+2]+=d;else o[f-2]-=d;return o;};

/** Where a door or a garage stands: along the front, how far out, half its width with its casing. */
const spot=(p,f,half)=>p && p.run.side===f && !p.run.rot?{p,t:f%2?p.run.u0+p.run.ru*p.s:p.run.v0+p.run.rv*p.s,R:(f%2?p.run.v0:p.run.u0)*(f<2?1:-1),half}:null;

/**
 * plan: the design so far (solids, front, eave, slope); garage, door: what chooseEntry found ({run, s, ...}). Moves both with the walls they
 * are in, and leaves `pop` on the pieces that stand out. look.front: {out (m), nest (share), entry (share with a door piece of its own)}.
 */
export function composeFront(plan,look,garage,door,random) {
  const f=plan.front,k=f%2?0:1,{solids}=plan,want=look.front,g=spot(garage,f,garage && garage.w/2+.36),d=spot(door,f,.95);
  const clear=(a,b,R,skip)=>!solids.some((s,i)=>i!==skip && s.walls && !s.rot && !s.dormer && over(a,b,...span(s.rect,f))>.05 && reachOf(s.rect,f)>R+.04);
  /** Lets a piece stand out over a to b, with the door and garage in it. */
  const push=(i,a,b,out)=>{
    const s=solids[i],R=reachOf(s.rect,f),rect=forward(s.rect,f,out),was=span(s.rect,f),rise=s.slope*(was[1]-was[0])/2;
    rect[k]=a;rect[k+2]=b;
    solids[i]=solid({...s,rect,slope:rise/((b-a)/2),pop:true});
    for (const q of [g,d]) if (q && Math.abs(q.R-R)<.12 && q.t>a && q.t<b) {
      const {run}=q.p,ru=f%2?run.ru:run.rv,left=ru>0?a:b,u0=f%2?left:run.u0+run.nu*out,v0=f%2?run.v0+run.nv*out:left;
      q.p.run={...run,u0,v0,len:b-a,solid:i,reach:run.reach+out};q.p.s=Math.abs(q.t-left);q.R+=out;
      if (q.p.free) q.p.free=[.3,b-a-.3];
    }
    // The way in beside a garage of the same piece keeps to its own side of it.
    if (g && d && Math.abs(g.R-d.R)<.05 && d.p.free && d.p.run.solid===g.p.run.solid) {
      const m=garage.w/2+.55;
      d.p.free=d.p.s>g.p.s?[g.p.s+m,b-a-.3]:[.3,g.p.s-m];
    }
  };
  /** The ends of a piece moved so that no door or garage is cut by its corner; null where that takes too much. */
  const fitted=(a,b,R,lo,hi,most=.95)=>{
    for (const q of [g,d]) {
      if (!q || Math.abs(q.R-R)>.12) continue;
      const m=q.t-q.half,n=q.t+q.half;
      if (n<=a || m>=b || m>=a && n<=b) continue;
      if (m<a) {if (m>=lo && a-m<=most) a=m;else if (n-a<=most) a=n;else return null;}
      if (n>b) {if (n<=hi && n-b<=most) b=n;else if (b-m<=most) b=m;else return null;}
    }
    return b-a>2.2?[a,b]:null;
  };
  const masses=[];
  for (const [i,s] of [...solids.entries()]) {
    if (!s.decor || s.dormer || s.rot || s.side!==f || !s.walls || s.type!=='gable' || (s.axis==='v')!==(f%2===1)) continue;
    const host=solids[s.parent] ?? solids[0],R=reachOf(s.rect,f),[lo,hi]=span(host.rect,f);
    if (Math.abs(R-reachOf(host.rect,f))>.12) continue;
    const at=fitted(...span(s.rect,f),R,lo,hi);
    if (!at || !clear(at[0],at[1],R,i)) continue;
    push(i,...at,want.out);masses.push(i);
  }
  // The door in a piece of its own, two floors high under a steep gable. Where single returns were at hand and showed none there is none.
  const wall=d && solids[door.run.solid];
  if (d && wall && !wall.pop && !wall.low && !wall.lift && wall.type==='gable' && !(plan.measured && plan.dotted) && plan.storeys>=2 && random()<want.entry) {
    const w=2.7+random()*.7,R=d.R,[lo,hi]=span(wall.rect,f),at=fitted(Math.max(lo,d.t-w/2),Math.min(hi,d.t+w/2),R,lo,hi,.5);
    const deep=(wall.rect[3-k]-wall.rect[1-k])/2,free=at && !masses.some(i=>over(at[0]-.25,at[1]+.25,...span(solids[i].rect,f))>0) && clear(at[0],at[1],R,-1);
    if (free && Math.abs(R-reachOf(wall.rect,f))<.12) {
      const rect=wall.rect.slice(),slope=Math.min(1.1,Math.max(.8,plan.slope*1.25),(ridgeOf(wall)-wall.eave)*.92/((at[1]-at[0])/2));
      rect[k]=at[0];rect[k+2]=at[1];
      if (f<2) rect[1-k]=rect[3-k]-deep;else rect[3-k]=rect[1-k]+deep;
      const ov=[.3,.3,.3,.3];ov[(f+2)%4]=0;
      solids.push(solid({rect,eave:wall.eave,slope,axis:f%2?'v':'u',type:'gable',hip:[false,false],over:ov,storeys:wall.storeys,decor:true,parent:door.run.solid,side:f,walls:true}));
      push(solids.length-1,...at,.42);
      plan.entry=true;
    }
  }
  // A narrower gable a step before a wide one. Too shallow for a survey from the air to tell from the wide one alone.
  for (const i of masses) {
    const s=solids[i],[a,b]=span(s.rect,f),w=b-a,R=reachOf(s.rect,f);
    if (w<5.2 || random()>=want.nest) continue;
    const inside=[g,d].filter(q=>q && Math.abs(q.R-R)<.05 && q.t>a && q.t<b);
    let c=0,n=0;
    if (inside.includes(g)) {n=garage.w+.95;c=g.t;}
    else {n=w*.56;c=random()<.5?a+n/2+.3:b-n/2-.3;}
    const at=[Math.max(a+.02,c-n/2),Math.min(b-.02,c+n/2)];
    if (w-(at[1]-at[0])<.8 || at[1]-at[0]<2.4 || inside.some(q=>q!==g && over(...at,q.t-q.half,q.t+q.half)>0) || !clear(at[0],at[1],R,i)) continue;
    const rect=s.rect.slice();rect[k]=at[0];rect[k+2]=at[1];
    solids.push(solid({...s,rect,eave:s.eave-.3,seen:false,parent:i,pop:false}));
    push(solids.length-1,...at,.36);
  }
}
