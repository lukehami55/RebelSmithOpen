import {clamp,smoothstep} from '../core/math.js';
import {surfaceOf} from '../physics/surfaces.js';

export function footstepKind(w) {
  if (w.wade>0) return 'water';
  if (w.surface==='sand' || w.surface==='dirt' || w.surface==='ice') return 'step_'+w.surface;
  const kind=surfaceOf(w.surface).step;
  return kind==='wood'?'step_wood':kind;
}

// Roll level and centre Hz, tread noise level and cutoff Hz, rubber squeal.
const hard=[.36,240,0,1500,1],grass=[.13,180,.11,1050,.03];
const tyres={
  hard,grass,wood:[.32,165,.03,900,.35],
  gravel:[.16,320,.26,1600,.06],dirt:[.18,225,.15,1150,.05],
  sand:[.12,155,.09,750,0],ice:[.19,410,.04,2300,.12],
  water:[.08,140,.23,650,0],rubble:[.23,270,.27,1200,.08],
};

// Keep the previous surface-only mix for drivers without individual wheel data.
export function tyreMix(st,out) {
  let roll=0,hz=0,grit=0,cut=0,squeal=0,n=0;
  if (st.mode==='drive' && st.grounded) {
    if (st.wheels) {
      for (const w of st.wheels) {
        if (!w.contact) continue;
        const t=tyres[w.surface] ?? tyres[surfaceOf(w.surface).step] ?? grass;
        roll+=t[0];hz+=t[1];grit+=t[2];cut+=t[3];
        squeal=Math.max(squeal,t[4]*smoothstep(.22,.9,w.slide ?? st.slide));
        n++;
      }
    } else {
      const paved=st.paved?1:.35;
      roll=.36*paved;hz=240;grit=(1-paved)*.3;cut=1500;
      squeal=(st.paved?1:.06)*smoothstep(.22,.9,st.slide);n=1;
    }
  }
  out.roll=n?roll/n*clamp(st.speed/38,0,1):0;
  out.hz=(n?hz/n:240)+st.speed*13;
  out.grit=n?grit/n*clamp(st.speed/16,0,1):0;
  out.cut=n?cut/n:1500;
  out.squeal=squeal*clamp(st.speed/8,0,1)*.5;
  return out;
}

// A single moving wash of tyres. Blend by distance and speed so crossing
// vehicles exchange sides smoothly, without creating a voice for each car.
export function passingTraffic(cars,eye,out) {
  let level=0,pan=0;
  for (const car of cars ?? []) {
    if (car.mode!=='drive' || car.v<1) continue;
    const x=car.x-eye.x,y=car.y-eye.y,z=car.z-eye.z,d2=x*x+y*y+z*z;
    if (d2>=32*32) continue;
    const d=Math.sqrt(d2),k=(1-d/32)**2*clamp(car.v/16,0,1);
    level+=k;
    pan+=k*(z*eye.fx-x*eye.fz)/Math.max(4,d);
  }
  out.gain=.25*Math.min(1,level);
  out.pan=clamp(pan/Math.max(.08,level),-.85,.85);
  return out;
}
