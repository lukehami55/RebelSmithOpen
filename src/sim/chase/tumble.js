import {clamp,damp} from '../../game/core/math.js';
import {SPECS} from '../../game/vehicles/specs.js';

const G=9.81;
export const policeBodies={patrol:'police',interceptor:'coupe',unmarked:'sedan',pickup:'pickup',suv:'suv'};

// A brief sideways skid loads one side of the suspension before it trips.
// Pick the outcome once, independently of the number of frames rendered.
export function prepareTumble(car,variation,first) {
  if (car.kind!=='police' || car.speed<16) return;
  const energy=clamp((car.speed-16)/17,0,1);
  const tall=car.variant==='suv' || car.variant==='pickup';
  const trip=first || variation<.32+.38*energy+(tall?.14:0)+(car.attacking?.12:0);
  car.tripAt=trip?.16+.14*(1-energy):Infinity;
  car.launchSpeed=4.8+energy*1.65+variation*.75;
  const double=energy>.36 && variation<.4;
  car.halfTurns=double?4:variation>.72?3:2;
  if (energy>.65 && variation>=.18 && variation<.27) car.halfTurns=5;
  car.corkscrew=trip && energy>.44 && (variation<.23 || first && tall);
}

export function trip(car,emit,impact=0,vault=false) {
  if (car.tripAt===undefined || car.tumbling) return;
  if (!vault && car.wreckTime<car.tripAt && impact<(Number.isFinite(car.tripAt)?14:21)) return;
  if (car.exploded || car.speed<12) return;
  // A bumper catching another body pitches the nose down as the rear
  // comes over. Keep the original momentum and time the rotation to gravity.
  car.vault=vault && impact>=10 || car.corkscrew;
  if (vault && impact>=13) car.halfTurns=Math.max(car.halfTurns,impact>20?5:4);
  const vy=car.vault?Math.max(7.8,car.launchSpeed+1.75):car.launchSpeed+(impact>0?.45:0);
  const angle=Math.sign(car.spin)*car.halfTurns*Math.PI;
  car.tumbling=true;
  car.lift=0;
  car.vy=vy;
  car.rollRate=(angle-car.roll)*G/(2*vy);
  car.pitchRate=car.vault?(Math.PI*2-car.pitch)*G/(2*vy):Math.sign(car.spin)*.42;
  car.spin*=.55;
  // Leave the silhouette visible through the extra revolutions. A sideways
  // double roll burns on landing, a twisting vault bursts on the way down.
  const long=car.halfTurns>=4;
  const delay=long?(car.vault?.85:Infinity):car.halfTurns===3?.82:.68;
  car.fireAt=car.wreckTime+(2*vy/G)*delay;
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
  if (!car.landed) {
    car.roll+=car.rollRate*dt;
    car.pitch+=car.pitchRate*dt;
    if (!car.vault) car.pitchRate-=car.pitch*5*dt;
  } else {
    // The first strike takes out most of the spin. Rock about the nearest
    // roof or wheel contact while the smaller vertical bounces die away.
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
  if (!car.landed) {
    car.landed=true;
    car.restAngle=Math.round(car.roll/Math.PI)*Math.PI;
    car.restPitch=Math.round(car.pitch/(2*Math.PI))*2*Math.PI;
    car.rollRate*=.37;
    car.spin*=.36;
    car.vx*=.68;car.vz*=.68;car.speed*=.68;
    emit('landing',{car,x:car.x,y:car.y,z:car.z,speed:-car.vy});
  }
  car.vy=car.vy<-.95?-car.vy*.31:0;
  if (!car.vy && Math.abs(car.rollRate)<.09 && Math.abs(car.restAngle-car.roll)<.02 && Math.abs(car.pitch-car.restPitch)<.01) {
    car.roll=car.restAngle;car.pitch=car.restPitch;car.lift=0;car.settled=true;
  }
}
