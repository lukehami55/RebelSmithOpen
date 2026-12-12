// A junction has one clock. The lamps, stop lines and pedestrian calls all
// read the same stage. A detector may lengthen green but never change a stage
// already past, shorten clearance, or hold the other axis indefinitely.
import {hashString} from '../../core/rng.js';

export const leftOnly=turns=>!!turns?.length && turns.every(t=>/^(left|sharp_left|reverse)$/.test(t));
const offset=node=>hashString(String(node))%1000/1000;
const mod=(t,n)=>(t%n+n)%n;
const duration=s=>s.green+s.yellow+s.clear;
const cycleOf=stages=>stages.reduce((n,s)=>n+duration(s),0);
const basic=[0,1].map(phase=>({phase,left:false,green:16,yellow:3.6,clear:1.6}));
let active=new Map();

export function stagesOf(lanes) {
  const stages=[];
  for (const phase of [0,1]) {
    const group=lanes.filter(l=>l.signal.phase===phase);
    let width=1,speed=9,volume=0;
    for (const l of group) {
      width=Math.max(width,l.count || 1);
      speed=Math.max(speed,l.speed || 0);
      volume=Math.max(volume,l.aadt || 0);
    }
    const clear=speed>17?2:1.6;
    if (group.some(l=>leftOnly(l.turns))) stages.push({phase,left:true,green:width>=3?8:6,yellow:3,clear});
    const green=Math.min(30,12+2*(width-1)+(phase?0:3)+Math.round(Math.min(5,volume/6000)));
    stages.push({phase,left:false,green,yellow:speed>17?4.5:speed>12?3.8:3,clear});
  }
  return stages;
}

function start(c,t) {
  let age=mod(t+offset(c.node)*c.cycle,c.cycle);
  c.i=0;
  while (c.i<c.stages.length-1 && age>=duration(c.stages[c.i])) age-=duration(c.stages[c.i++]);
  c.since=t-age;c.green=c.stages[c.i].green;
}
function advance(c,t) {
  if (t<c.time || t-c.time>2*c.cycle) start(c,t);
  c.time=t;
  let stage=c.stages[c.i];
  while (t>=c.since+c.green+stage.yellow+stage.clear) {
    c.since+=c.green+stage.yellow+stage.clear;
    if (++c.i===c.stages.length) {
      c.i=0;
      if (c.pending) {c.stages=c.pending;c.cycle=cycleOf(c.stages);c.pending=null;}
    }
    stage=c.stages[c.i];c.green=stage.green;
    if (!stage.left) {
      c.green=Math.max(c.green,c.calls[stage.phase]);
      c.calls[stage.phase]=0;
    }
  }
  c.stage=stage;
  const age=t-c.since;
  if (age>=c.green-2 && age<c.green && c.green<stage.green+6) {
    for (const lane of c.lanes) {
      if (lane.signal.phase!==stage.phase || leftOnly(lane.turns)!==stage.left) continue;
      const car=lane.cars[0];
      if (car && lane.length-car.s<Math.max(18,car.v*2.5) && (car.v>1 || lane.cars.length>1)) {
        c.green=Math.min(stage.green+6,c.green+2);break;
      }
    }
  }
  c.color=age<c.green?'green':age<c.green+stage.yellow?'yellow':'red';
}
function read(c,phase,left) {
  return c.stage.phase===phase && c.stage.left===left?c.color:'red';
}
// Probe the current stage and its remaining clearance without changing
// detector state. For future stages assume no additional calls.
function query(node,phase,t,left,remaining) {
  const c=active.get(node);
  const stages=c?.stages ?? basic,cycle=c?.cycle ?? cycleOf(basic);
  let age=mod(t+offset(node)*cycle,cycle),i=0;
  if (c && t>=c.since) {
    age=t-c.since;i=c.i;
    if (age>=c.green+c.stage.yellow+c.stage.clear) {
      age=mod(age-c.green-c.stage.yellow-c.stage.clear,cycle);
      i=(i+1)%stages.length;
    } else {
      if (!remaining) return c.stage.phase!==phase || c.stage.left!==left?'red':
        age<c.green?'green':age<c.green+c.stage.yellow?'yellow':'red';
      return c.stage.phase===phase && c.stage.left===left?Math.max(0,c.green+c.stage.yellow-age):0;
    }
  }
  while (age>=duration(stages[i])) {age-=duration(stages[i]);i=(i+1)%stages.length;}
  const s=stages[i];
  if (s.phase!==phase || s.left!==left) return remaining?0:'red';
  if (remaining) return Math.max(0,s.green+s.yellow-age);
  return age<s.green?'green':age<s.green+s.yellow?'yellow':'red';
}
export const signalState=(node,phase,t,left=false)=>query(node,phase,t,left,false);
export const greenLeft=(node,phase,t,left=false)=>query(node,phase,t,left,true);
export function approachState(lane,t) {
  const c=lane.controller,left=leftOnly(lane.turns);
  if (c && c.time===t) return read(c,lane.signal.phase,left);
  return signalState(lane.signal.node,lane.signal.phase,t,!!c && left);
}

export function createSignals(index) {
  const nodes=new Map(),point={};
  let version=-1,revision=0;
  function refresh(t) {
    const groups=new Map();
    for (const lane of index.list) if (lane.signal && lane.control==='signal') {
      const key=lane.signal.node;
      if (!groups.has(key)) groups.set(key,[]);
      groups.get(key).push(lane);
    }
    for (const node of nodes.keys()) if (!groups.has(node)) nodes.delete(node);
    for (const [node,lanes] of groups) {
      let c=nodes.get(node);
      const stages=stagesOf(lanes);
      if (!c) {
        c={node,stages,cycle:cycleOf(stages),calls:[0,0],time:t};
        nodes.set(node,c);start(c,t);
      } else c.pending=stages;
      c.lanes=lanes;
      for (const lane of lanes) {
        lane.controller=c;
        const s=stages.find(s=>s.phase===lane.signal.phase && s.left===leftOnly(lane.turns));
        const capacity=1800*Math.max(1,s.green-1)/cycleOf(stages);
        if (lane.signalCapacity!==capacity) lane.demandKey=null;
        lane.signalCapacity=capacity;
      }
    }
    version=index.rebuilt;revision++;
  }
  function update(t) {
    if (version!==index.rebuilt) refresh(t);
    active=nodes;
    for (const c of nodes.values()) advance(c,t);
  }
  // Match the stop bar being crossed, not the nearest node centre. The
  // opposing carriageway of a divided road can have a different node.
  function canCross(x,z,dx,dz,length,speed=1.2) {
    let nearest=null,best=12;
    for (const lane of index.nearby(x+dx*length/2,z+dz*length/2,25)) {
      if (!lane.controller) continue;
      index.at(lane,lane.stopAt || lane.length,point);
      if (Math.abs(point.dx*dx+point.dz*dz)>.65) continue;
      const u=Math.max(0,Math.min(length,(point.x-x)*dx+(point.z-z)*dz));
      const dist=Math.hypot(point.x-x-dx*u,point.z-z-dz*u);
      if (dist<best) {best=dist;nearest=lane;}
    }
    if (!nearest) return true;
    const c=nearest.controller,phase=1-nearest.signal.phase,age=c.time-c.since;
    const need=length/Math.max(.75,speed)+1;
    if (read(c,phase,false)==='green' && age<6 && c.green-age>=need) return true;
    // A long crossing gets its own clearance budget at the next WALK.
    c.calls[phase]=Math.max(c.calls[phase],Math.min(45,Math.ceil(need)+6));
    return false;
  }
  function clear() {nodes.clear();version=-1;}
  return {nodes,update,canCross,clear,get revision(){return revision;}};
}
