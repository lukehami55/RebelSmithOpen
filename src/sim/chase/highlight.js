// Keep a short history of moving actors, not video or the entire route. A
// selected incident owns its lead-in and tail even after the history rolls on.
import {clamp,lerp,wrap} from '../../game/core/math.js';

const BEFORE=1.55,LONG=3.45,AFTER=1.75;
const fields=['x','y','z','s','speed','vx','vz','yaw','pitch','roll','lift','steer','age','width','wreckTime','spin'],OFF=['x','y','z','yaw','t'];
function snapshot(car) {
  const {kind,variant,bodyType,wreck,crashed,exploded,parts,damaged,yielding,deployed,side}=car;
  const copy={id:car,kind,variant,bodyType,paint:car.paint,wreck,crashed,exploded,parts,damaged,yielding,deployed,side,
    tumbling:car.tumbling,struck:car.struck,landed:car.landed,vault:car.vault};
  for (const field of fields) copy[field]=car[field];
  if (variant==='motorcycle') {copy.looks=car.looks;copy.laid=car.laid;copy.from=car.from;copy.rider=car.rider && {act:car.rider.act,out:car.rider.out,...Object.fromEntries(OFF.map(k=>[k,car.rider[k]]))};}
  return copy;
}

export function createHighlight(onSelect=()=>{}) {
  let time=0,chosen=null;
  const recent=[];
  function mark(type,{car,speed=0}) {
    if (car?.kind!=='police') return;
    const rank={ram:1,spike:2,spill:2.6,crash:3,collision:4,explosion:car.vault?8:car.tumbling?6:4,
      roll:car.vault?7:5,landing:car.vault?7.5:5.5}[type];
    if (!rank || recent.length<2) return;
    const extended=type==='landing' || type==='explosion' && (car.tumbling || car.chain);
    const value=rank*100+Math.min(60,speed)+(extended?75:0)+(car.chain?90:0);
    if (chosen && chosen.value>=value) return;
    const approach=recent.findLast(frame=>frame.cars.some(c=>c.id===car && !c.wreck));
    const heading=approach?.cars.find(c=>c.id===car)?.yaw ?? recent.at(-1).truck.yaw;
    // Lock the camera side at the incident. Changing lanes in the lead-in
    // must not flip the entire view from one side of the road to the other.
    const frames=recent.filter(frame=>time-frame.time<=(extended?LONG:BEFORE) && frame.cars.some(c=>c.id===car));
    if (frames.length<2) return;
    chosen={value,subject:car,heading,orbit:car.side>0?1:-1,at:time,frames,spot:{x:car.x,z:car.z}};
    onSelect(chosen.spot);
  }
  function record(dt,game) {
    time+=dt;
    if (!game.result && recent.length && time-recent.at(-1).time<1/30-.0001) return;
    while (recent.length && time-recent[0].time>LONG) recent.shift();
    const frame={time,health:game.health,truck:snapshot(game.truck),cars:game.cars.map(snapshot),strips:game.strips.map(snapshot)};
    recent.push(frame);
    if (chosen && time<=chosen.at+AFTER) chosen.frames.push(frame);
  }
  return {mark,record,get clip(){return chosen;}};
}

// Rebuild poses in a separate set of objects. Never rewind the real game or
// fire another physics event (which would damage scenery and alter the score).
export function createPlayback({frames,subject,heading,orbit,at},arena) {
  const actors=new Map(),duration=frames.at(-1).time-frames[0].time;
  // Choose once, while the cut is covered. A tree crown isn't solid, but
  // can hide the whole rollover. Weight the frames around ignition most.
  if (arena) {
    function blocked(side) {
      let cost=0;
      for (let i=0;i<frames.length;i+=4) {
        const frame=frames[i],car=frame.cars.find(c=>c.id===subject);
        if (!car) continue;
        const p=(frame.time-frames[0].time)/duration;
        const {x,y,z,dx,dz,up,radius}=orbitPose(arena.view,car,p,heading,side);
        const weight=Math.abs(frame.time-at)<.6?3:1;
        if (radius<6) cost+=weight;
        for (let r=radius;r>1;r-=1.25) {
          if (arena.env.leaves(x+dx*r,y+1.2+up*r,z+dz*r)) {cost+=weight;break;}
        }
      }
      return cost;
    }
    const cost=blocked(orbit);
    if (cost && blocked(-orbit)<cost) orbit=-orbit;
  }
  let index=0,position=0;
  function pose(a,b,f) {
    let actor=actors.get(a.id);
    if (!actor) {actor={};actors.set(a.id,actor);}
    Object.assign(actor,a);
    if (b) for (const field of fields) {
      if (a[field]==null || b[field]==null) continue;
      actor[field]=field==='yaw'?a.yaw+f*wrap(b.yaw-a.yaw):lerp(a[field],b[field],f);
    }
    if (a.rider && b?.rider && a.rider.act===b.rider.act) {
      actor.rider={...a.rider};
      for (const k of OFF) actor.rider[k]=k==='yaw'?a.rider.yaw+f*wrap(b.rider.yaw-a.rider.yaw):lerp(a.rider[k],b.rider[k],f);
    }
    return actor;
  }
  return {
    step(dt,explode,land) {
      const previous=position,now=frames[0].time+position;
      position=Math.min(duration,position+dt*(Math.abs(now-at)<.55?.4:.84));
      const t=frames[0].time+position;
      while (index+1<frames.length && frames[index+1].time<=t) index++;
      const a=frames[index],b=frames[index+1],k=b?(t-a.time)/(b.time-a.time):0;
      const truck=pose(a.truck,b?.truck,k);
      const cars=a.cars.map(c=>{
        const previous=actors.get(c.id);
        const strike=previous && !previous.struck && c.struck;
        const ignite=previous && !previous.exploded && c.exploded;
        const landing=previous && !previous.landed && c.landed;
        const car=pose(c,b?.cars.find(other=>other.id===c.id),k);
        if (strike) land?.({car,strike:true});
        if (landing) land?.({car});
        if (ignite) explode({car});
        return car;
      });
      const strips=a.strips.map(s=>pose(s,b?.strips.find(other=>other.id===s.id),k));
      const focus=actors.get(subject) ?? truck;
      return {truck,cars,strips,focus,health:a.health,progress:position/duration,heading,orbit,dt:position-previous,done:position>=duration};
    },
  };
}

// Swing from the front quarter towards the side, keeping the lens on the
// original line of travel as the cruiser spins. Pull in ahead of obstructions.
function orbitPose(view,focus,progress,heading,orbit) {
  const {x,z,lift=0}=focus,angle=heading+orbit*(.37+progress*.97);
  const y=focus.y+lift*.74;
  const dx=Math.sin(angle),dz=Math.cos(angle),up=.24+.26*progress;
  const d=Math.hypot(1,up),reach=(10.8-2.1*Math.sin(progress*Math.PI)+lift*.7)*d;
  const hit=view.raycast(x,y+1.2,z,dx/d,up/d,dz/d,reach,{ground:false});
  const radius=clamp((hit?.t ?? reach)-.45,3.3,reach)/d;
  return {x,y,z,dx,dz,up,radius};
}
export function trackHighlight(camera,view,{focus,progress,heading,orbit=1}) {
  const {x,y,z,dx,dz,up,radius}=orbitPose(view,focus,progress,heading,orbit);
  camera.position.set(x+dx*radius,y+1.2+up*radius,z+dz*radius);
  camera.lookAt(x,y+1,z);
  camera.fov=47+5*progress;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
