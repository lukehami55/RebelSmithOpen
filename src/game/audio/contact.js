import {clamp,smoothstep} from '../core/math.js';
import {isPaved,surfaceOf} from '../physics/surfaces.js';

export function footstepKind(w) {
  if (w.wade>0) return 'water';
  if (w.surface==='ballast') return 'gravel';
  if (w.surface==='sand' || w.surface==='dirt' || w.surface==='ice') return 'step_'+w.surface;
  const kind=surfaceOf(w.surface).step;
  return kind==='wood'?'step_wood':kind;
}

// Six independently recorded contacts in each strip. Draw without
// replacement. The next strip must not begin with the previous last shoe.
export const stepPeriod=.4;
export function nextStep(state) {
  if (!state.left) state.left=63;
  let choices=state.left & ~(1<<state.last);
  if (!choices) choices=state.left;
  let n=0;
  for (let i=0;i<6;i++) if (choices & (1<<i)) {
    if (Math.random()*++n<1) state.last=i;
  }
  state.left&=~(1<<state.last);
  return state.last;
}

// Roll level and centre Hz, tread noise level and cutoff Hz, rubber squeal.
const hard=[.36,240,0,1500,1],grass=[.13,180,.11,1050,.03];
const tyres={
  hard,grass,wood:[.32,165,.03,900,.35],ballast:[.22,370,.3,1250,.05],
  parking:[.32,215,.018,1400,.92],driveway:[.3,285,.028,1700,.9],curb:[.4,160,.06,900,.8],
  gravel:[.16,320,.26,1600,.06],dirt:[.18,225,.15,1150,.05],
  sand:[.12,155,.09,750,0],ice:[.19,410,.04,2300,.12],
  water:[.08,140,.23,650,0],rubble:[.23,270,.27,1200,.08],
};

export function treadSound(surface,wet,onDeck) {
  if (surface==='gravel' || surface==='ballast') return 'gravel';
  if (surface!=='concrete' && surface!=='asphalt' && !isPaved(surface)) return null;
  if (wet>.28) return 'spray';
  return surface==='concrete' || onDeck?'joints':'asphalt';
}

// Keep the previous surface-only mix for drivers without individual wheel data.
export function tyreMix(st,out) {
  const wet=clamp(st.wet ?? 0,0,1);
  let onDeck=false,roll=0,hz=0,grit=0,cut=0,squeal=0,n=0;
  if (st.mode==='drive' && st.grounded) {
    if (st.wheels) {
      for (const w of st.wheels) {
        if (!w.contact) continue;
        if (w.last?.onDeck) onDeck=true;
        const t=tyres[w.surface] ?? tyres[surfaceOf(w.surface).step] ?? grass;
        roll+=t[0];hz+=t[1];grit+=t[2];cut+=t[3];
        // Only contacting pavement hisses as it dries. Old asphalt has a coarser tread note.
        const paved=isPaved(w.surface),film=paved?wet:0,wear=paved?clamp(w.wear ?? 0,0,1):0;
        grit+=.2*film+.08*wear;roll+=.075*wear;hz+=110*wear;cut+=550*film;
        squeal=Math.max(squeal,t[4]*(1-.45*film)*smoothstep(.22,.9,w.slide ?? st.slide));
        n++;
      }
    } else {
      const paved=st.paved?1:.35;
      roll=.36*paved;hz=240;grit=st.paved?.2*wet:(1-paved)*.3;cut=1500;
      squeal=(st.paved?1-.45*wet:.06)*smoothstep(.22,.9,st.slide);n=1;
    }
  }
  out.takeName=n?treadSound(st.surface,wet,onDeck):null;
  out.roll=n?roll/n*clamp(st.speed/38,0,1):0;
  out.hz=(n?hz/n:240)+st.speed*13;
  out.grit=n?grit/n*clamp(st.speed/16,0,1):0;
  out.cut=n?cut/n:1500;
  out.squeal=squeal*clamp(st.speed/8,0,1)*.5;
  return out;
}

export const panOf=(eye,x,z,d)=>clamp((z*eye.fx-x*eye.fz)/Math.max(4,d),-.85,.85);
const COUNT=3;

// Keep the quiet tyre bed. Rank a fixed number of close vehicles in one pass,
// then match by car, so overtaking doesn't swap two playing loops.
export function passingTraffic(cars,eye,out,dt=0,world=null,wet=0) {
  const voices=out.voices ??= Array.from({length:COUNT},()=>({car:null}));
  const nearest=out.nearest ??= Array(COUNT),scores=out.scores ??= Array(COUNT);
  scores.fill(Infinity);nearest.fill(null);
  let level=0,pan=0;
  for (const car of cars ?? []) {
    if (car.mode!=='drive' || !(car.v>=0) || car.empty) continue;
    // Heavy engines idle at the stop. Parked vehicles and ordinary stopped
    // cars stay silent, and moving traffic has priority over idling trucks.
    if (car.v<1 && !(car.heavy || car.mass>4000)) continue;
    const x=car.x-eye.x,y=car.y-eye.y,z=car.z-eye.z,d2=x*x+y*y+z*z;
    if (!(d2<32*32)) continue;
    const d=Math.sqrt(d2),k=(1-d/32)**2*clamp(car.v/16,0,1);
    level+=k;
    pan+=k*(z*eye.fx-x*eye.fz)/Math.max(4,d);
    if (d>26) continue;
    let score=d+(car.v<1?8:0);
    for (const v of voices) if (v.car===car) score-=1.5;
    if (score>=scores[COUNT-1]) continue;
    let i=COUNT-1;
    while (i>0 && score<scores[i-1]) {
      scores[i]=scores[i-1];nearest[i]=nearest[i-1];i--;
    }
    scores[i]=score;nearest[i]=car;
  }
  out.gain=.25*Math.min(1,level);
  out.pan=clamp(pan/Math.max(.08,level),-.85,.85);
  for (const v of voices) {
    if (!nearest.includes(v.car)) v.car=null;
    v.engine=v.tyre=v.diesel=v.trailer=0;
    if (!v.car) {v.charged=false;v.air=0;}
  }
  for (const car of nearest) {
    if (!car) break;
    let v=null,free=null;
    for (const slot of voices) {
      if (slot.car===car) v=slot;
      if (!slot.car) free=slot;
    }
    const x=car.x-eye.x,z=car.z-eye.z,d=Math.sqrt(x*x+z*z+(car.y-eye.y)**2);
    // Use range rate so a moving listener and a co-moving car agree.
    const closing=v && dt>0?(v.distance-d)/dt:0;
    if (!v) {v=free;v.car=car;v.probe=0;v.air=0;v.charged=false;v.coast=0;}
    if ((v.probe-=dt)<=0) {
      const ground=world?.source ?? world;
      const hit=ground?.groundAt?.(car.x,car.z,car.y+.5);
      v.surface=hit?.surface ?? 'road';v.onDeck=hit?.onDeck;
      v.probe=.16;
    }
    const heavy=car.heavy || car.mass>4000,load=clamp(.28+(car.a ?? 0)*.23,0,1);
    const near=(1-d/26)**2*smoothstep(1,5,car.v),speed=clamp(car.v/22,0,1);
    const tread=tyres[v.surface] ?? tyres[surfaceOf(v.surface).step] ?? grass;
    const film=isPaved(v.surface)?clamp(wet,0,1):0;
    v.distance=d;v.pan=panOf(eye,x,z,d);
    const shift=343/(343-clamp(closing,-55,55));
    v.takeName=treadSound(v.surface,wet,v.onDeck);
    v.treadRate=(.7+.48*speed)*shift;
    v.pitch=(heavy?.7:1.18)*(.85+speed*.92+.32*load)*shift;
    v.engine=near*(heavy?.12:.075)*(.38+load);
    v.tyre=near*speed*(.21+.5*tread[2]+.17*film);
    v.hz=tread[1]+tread[2]*2600+speed*520+film*1150;
    if (heavy) {
      v.engine*=.28;
      const pull=smoothstep(1,5,car.v);
      v.diesel=(1-d/26)**2*(.034*(1-pull)+pull*(.047+.104*load));
      v.pitch*=.79+.21*pull;
      v.air*=Math.exp(-dt*6.5);
      v.coast=Math.max(0,v.coast-dt);
      if (car.v>4 && car.a<-.7 && !v.coast) v.charged=true;
      if (car.v<1 && v.charged) {
        v.air=.32*(1-d/26)**2;
        v.charged=false;v.coast=3;
      } else if (car.a>.3 || car.v<1) v.charged=false;
      // The rolling noise stays behind the cab as the trailer swings by.
      const tr=car.trailer;
      if (tr?.mode==='towed') {
        const dx=tr.x-eye.x,dz=tr.z-eye.z,dist=Math.hypot(dx,tr.y-eye.y,dz);
        v.trailer=Math.max(0,1-dist/22)**2*speed*pull*(.23+film*.19);
        v.trailerPan=panOf(eye,dx,dz,dist);
      }
    }
  }
  return out;
}
