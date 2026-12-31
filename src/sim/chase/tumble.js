import {clamp,damp} from '../../game/core/math.js';
import {SPECS} from '../../game/vehicles/specs.js';

const G=9.81;
export const policeBodies={patrol:'police',interceptor:'coupe',unmarked:'sedann',pickup:'pickup',suv:'cuvl',motorcycle:'motorcycle'};

// A brief sideways skid loads one side of the suspension before it trips.
// Pick the outcome once, independently of the number of frames rendered.
export function prepareTumble(car,variation,first) {
  if (car.kind!=='police' || car.speed<16) return;
  const energy=clamp((car.speed-16)/17,0,1);
  const tall=car.variant==='suv' || car.variant==='pickup';
  const trip=first || variation<.32+.38*energy+(tall?.14:0)+(car.attacking?.12:0);
  car.tripAt=trip?.21+.13*(1-energy):Infinity;
  car.launchSpeed=3.65+energy*1.65+variation*.55;
  const double=energy>.36 && variation<.4;
  car.halfTurns=double?4:variation>.72?3:2;
  if (energy>.65 && variation>=.18 && variation<.27) car.halfTurns=5;
}

export function trip(car,emit,impact=0,vault=false) {
  if (car.tripAt===undefined || car.tumbling) return;
  if (!vault && car.wreckTime<car.tripAt && impact<(Number.isFinite(car.tripAt)?14:21)) return;
  if (car.exploded || car.speed<12) return;
  // A bumper catching another body pitches the nose down as the rear
  // comes over. Keep the original momentum and time the rotation to gravity.
  car.vault=vault && impact>=10;
  if (vault && impact>=13) car.halfTurns=Math.max(car.halfTurns,impact>20?5:4);
  const vy=car.vault?Math.max(7.6,car.launchSpeed+2.25):car.launchSpeed+(impact>0?.45:0);
  const sign=Math.sign(car.spin) || 1;
  car.tumbling=true;
  car.lift=0;
  car.vy=vy;
  // Only part of the rotation is airborne. The shell catches the road
  // broadside, bounces, then keeps turning over its roof or wheels.
  car.restAngle=sign*car.halfTurns*Math.PI;
  car.restPitch=car.vault?2*Math.PI:0;
  const carry=car.halfTurns>=4?1.35:.72;
  car.rollRate=(car.restAngle-sign*carry*Math.PI-car.roll)*G/(2*vy);
  car.pitchRate=car.vault?(car.restPitch-car.pitch)*G/(2*vy):sign*.42;
  car.spin*=.55;
  emit('roll',{car,x:car.x,y:car.y,z:car.z,speed:car.speed});
}

// Vertical support of the rotating body above the pavement. The car's
// position is its road contact point, lift is measured at the body centre.
export function support(car) {
  const {height,width,length}=SPECS[policeBodies[car.variant] ?? 'police'];
  const {roll,pitch}=car;
  return Math.max(0,(Math.abs(Math.cos(pitch))*(height*Math.abs(Math.cos(roll))+
    width*Math.abs(Math.sin(roll)))+length*Math.abs(Math.sin(pitch))-height)*.5);
}

export function tumble(car,dt,rise,emit) {
  if (car.settled) return;
  if (!car.struck) {
    car.roll+=car.rollRate*dt;
    car.pitch+=car.pitchRate*dt;
    if (!car.vault) car.pitchRate-=car.pitch*5*dt;
  } else if (!car.landed) {
    // Let angular momentum carry the next corner down. The changing
    // support height pivots the body against the road between bounces.
    const left=car.restAngle-car.roll;
    car.roll+=clamp(car.rollRate*dt,Math.min(left,0),Math.max(left,0));
    car.rollRate*=Math.exp(-.32*dt);
    car.pitch=damp(car.pitch,car.restPitch,5,dt);
  } else {
    // Rock on the final roof or wheel contact.
    car.rollRate+=(car.restAngle-car.roll)*92*dt;
    car.rollRate*=Math.exp(-9*dt);
    car.roll+=car.rollRate*dt;
    car.pitch=damp(car.pitch,car.restPitch,7,dt);
  }
  car.lift+=(car.vy-.5*G*dt)*dt-rise;
  car.vy-=G*dt;
  const floor=support(car);
  if (car.lift>floor) return;
  car.lift=floor;
  if (car.vy>=0) return;
  if (!car.struck) {
    // A bounce off another roof or a drop to a lower road can extend
    // flight beyond the planned rotation. Keep turning in the same direction.
    const sign=Math.sign(car.rollRate);
    const turns=Math.ceil((car.roll*sign+1.2)/Math.PI);
    if (turns>car.halfTurns) {
      car.halfTurns=turns;
      car.restAngle=sign*turns*Math.PI;
    }
    if (car.vault) car.restPitch=Math.round(car.pitch/(2*Math.PI))*2*Math.PI;
    car.struck=true;
    car.strikeSpeed=-car.vy;
    car.rollRate*=.86;
    car.spin*=.55;
    car.vx*=.78;car.vz*=.78;car.speed*=.78;
    car.vy=car.strikeSpeed*.42;
    emit('strike',{car,x:car.x,y:car.y,z:car.z,speed:car.strikeSpeed});
    return;
  }
  if (!car.landed && Math.abs(car.restAngle-car.roll)<.48) {
    car.landed=true;
    car.landedAt=car.wreckTime;
    car.rollRate*=.37;
    car.spin*=.36;
    car.vx*=.70;car.vz*=.70;car.speed*=.70;
    emit('landing',{car,x:car.x,y:car.y,z:car.z,speed:-car.vy});
  }
  car.vy=car.vy<-.95?-car.vy*.31:0;
  if (!car.vy && Math.abs(car.rollRate)<.09 && Math.abs(car.restAngle-car.roll)<.02 && Math.abs(car.pitch-car.restPitch)<.01) {
    car.roll=car.restAngle;car.pitch=car.restPitch;car.lift=0;car.settled=true;
  }
}
