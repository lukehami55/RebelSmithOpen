// Engine torque and automatic gearbox. Pure.
import {clamp,damp} from '../core/math.js';

export const ENGINE={
  idle:850,redline:7000,ratios:[3.5,2.2,1.56,1.17,.94,.79],reverse:3.2,final:3.7,efficiency:.88,
  // rpm, newton metres
  curve:[[0,250],[1000,330],[2000,400],[3200,455],[4600,470],[5800,430],[6600,375],[7000,330],[7400,0]],
};

export function torqueAt(rpm,engine=ENGINE) {
  const c=engine.curve;
  if (rpm<=c[0][0]) return c[0][1];
  for (let i=1;i<c.length;i++) if (rpm<=c[i][0]) {
    const t=(rpm-c[i-1][0])/(c[i][0]-c[i-1][0]);
    return c[i-1][1]+(c[i][1]-c[i-1][1])*t;
  }
  return 0;
}

export function createGearbox(engine=ENGINE,radius=.36) {
  const top=engine.redline/7000; // shift points follow the engine's own range
  const state={gear:1,rpm:engine.idle,shift:0,reverse:false};
  const rpmIn=(speed,gear)=>Math.abs(speed)/radius*(gear<0?engine.reverse:engine.ratios[gear-1])*engine.final*9.5493;
  return {
    state,
    reset() {state.gear=1;state.rpm=engine.idle;state.shift=0;state.reverse=false;},
    /** Advance and return the drive force at the wheels for throttle 0..1. `slip` is the driven wheels' extra spin, m/s. */
    step(dt,speed,throttle,reverse,slip=0) {
      state.shift=Math.max(0,state.shift-dt);
      if (reverse!==state.reverse) {state.reverse=reverse;state.gear=1;state.shift=.12;}
      const gear=reverse?-1:state.gear;
      if (!reverse && state.shift===0) {
        // Shift by load: late at full throttle, early when cruising.
        const now=rpmIn(speed,state.gear),up=(2900+3700*throttle)*top,down=(1250+1700*throttle)*top;
        if (state.gear<engine.ratios.length && now>up && slip<3) {state.gear++;state.shift=.2;}
        else if (state.gear>1 && rpmIn(speed,state.gear-1)<up-900*top && now<down) {state.gear--;state.shift=.14;}
      }
      const wheel=rpmIn(Math.abs(speed)+slip,gear);
      // The clutch slips at a standstill so the engine can make launch torque.
      const launch=engine.idle+throttle*2300*top,target=clamp(Math.max(wheel,launch*(1-Math.min(1,Math.abs(speed)/9))),engine.idle,engine.redline+250*top);
      state.rpm=damp(state.rpm,state.shift>.06?target*.86:target,(state.shift>0?22:16)*(engine.lively ?? 1),dt);
      if (state.rpm>engine.redline && wheel>engine.redline) state.rpm=engine.redline-140*top;
      const cut=state.shift>.05?.25:1,ratio=gear<0?engine.reverse:engine.ratios[gear-1];
      const torque=wheel>engine.redline+200*top?0:torqueAt(Math.max(state.rpm,1400*top),engine)*throttle*cut;
      return torque*ratio*engine.final*engine.efficiency/radius*(reverse?-.62:1);
    },
  };
}
