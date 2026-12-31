// One of everything a chase can show, set out before the eye while the loading screen still covers it: every cruiser and what it carries, the
// motorcycle and its officer up and down, the traffic, the people, a strip, smoke, sparks, fire and whatever a crash breaks. None of it is met
// for the first time in play. Nothing of the place is touched, and nothing is heard.
import {rehearse as breaking} from '../sandbox/rehearse.js';

const POLICE=['patrol','interceptor','suv','unmarked','pickup','motorcycle'],TRAFFIC=['sedann','cuvm','hatch','sedan','minivan','cuvs','coupe','cuvl','suv'];

/** Gives {step(dt), end()}. */
export function rehearse({stage,visuals,impacts,cast,ground}) {
  const {camera}=stage,yaw=camera.rotation.y,fx=-Math.sin(yaw),fz=-Math.cos(yaw);
  const at=(ahead,left)=>{const x=camera.position.x+fx*ahead+fz*left,z=camera.position.z+fz*ahead-fx*left;return {x,z,y:ground(x,z)};};
  const still={yaw,pitch:0,roll:0,lift:0,speed:0,vx:0,vz:0,steer:0,s:0,side:0,age:0,wreckTime:1,cooldown:0};
  const car=(more,i,row)=>({...still,...more,...at(16+row*7,(i-3.5)*3.4)});
  const cars=[...POLICE.map((variant,i)=>car({kind:'police',variant},i,0)),...TRAFFIC.map((bodyType,i)=>car({kind:'civilian',bodyType},i-1,1)),
    // On its roof, with parts gone.
    car({kind:'police',variant:'patrol',wreck:true,tumbling:true,struck:true,damaged:true,roll:Math.PI,lift:.4,halfTurns:2,parts:63},6,0)];
  const truck=car({kind:'truck'},7.4,0),strip={...at(12,0),yaw,width:3.1,age:2,flight:.4,deployed:true},flying={...at(12,4),yaw,width:.38,age:.1,flight:.4,deployed:false};
  const game={truck,cars,strips:[strip,flying],focus:cars[0],health:12},people=[...cast.all(...Object.values(at(11,-3)))];
  const undo=breaking({stage,destruct:impacts.destruct,discView:{show() {},broke() {},trail:{add() {}}},ring:1});
  const bang={...cars[0],...at(20,-9),vx:4,vz:0,paint:[.01,.01,.02],bodyType:'police',parts:9};
  impacts.rehearse(bang);
  // Two of the officers' own poses, on the machine and off it.
  for (const [i,clip] of [[7,cast.clips.RIDE],[8,cast.clips.SPILL_L]]) if (people[i]) cast.act(people[i],clip,.4,.016);
  return {
    step(dt) {
      visuals.update(dt,game,null,1,false);
      impacts.updateReplay(dt,game);
      cast.crowd.draw(people,camera);
    },
    end() {undo();visuals.reset();impacts.clearTransient();impacts.updateReplay(.016,{cars:[],health:100});cast.crowd.draw([],camera);},
  };
}
