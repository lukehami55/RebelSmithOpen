// A junction has one clock. The lamps, stop lines and pedestrian calls all
// read the same stage. A detector may lengthen green but never change a stage
// already past, shorten clearance, or hold the other axis indefinitely.
import {hashString} from '../../core/rng.js';

export const leftOnly=turns=>!!turns?.length && turns.every(t=>/^(left|sharp_left|reverse)$/.test(t));
/** Which of its junction's two phases a lane goes on. A crossing drawn as several nodes has one clock and one count of phases. */
export const phaseOf=lane=>lane.phase ?? lane.signal.phase;
const offset=node=>hashString(String(node))%1000/1000;
const mod=(t,n)=>(t%n+n)%n;
const duration=s=>s.green+s.yellow+s.clear;
const cycleOf=stages=>stages.reduce((n,s)=>n+duration(s),0);
const basic=[0,1].map(phase=>({phase,left:false,green:16,yellow:3.6,clear:1.6}));
let active=new Map();

export function stagesOf(lanes) {
  const stages=[];
  for (const phase of [0,1]) {
    const group=lanes.filter(l=>phaseOf(l)===phase && !l.inner);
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
    // A turn nobody waits for, on wheels or on foot, is left out while somebody waits elsewhere, as detectors in the road do it.
    for (let k=0;k<c.stages.length;k++) {
      if (++c.i===c.stages.length) {
        c.i=0;
        if (c.pending) {c.stages=c.pending;c.cycle=cycleOf(c.stages);c.pending=null;}
      }
      const s=c.stages[c.i];
      if (!s.left && c.calls[s.phase]>0 || comes(c,s,s.left?30:48) || !waits(c,s)) break;
    }
    stage=c.stages[c.i];c.green=stage.green;
    if (!stage.left) {
      c.green=Math.max(c.green,c.calls[stage.phase]);
      c.calls[stage.phase]=0;
    }
  }
  c.stage=stage;
  const age=t-c.since;
  if (age>=c.green-2 && age<c.green && c.green<stage.green+(waits(c,stage)?6:40)) {
    for (const lane of c.lanes) {
      if (phaseOf(lane)!==stage.phase || leftOnly(lane.turns)!==stage.left) continue;
      const car=lane.cars[0];
      if (car && lane.length-car.s<Math.max(18,car.v*2.5) && (car.v>1 || lane.cars.length>1)) {
        c.green+=2;break;
      }
    }
  }
  // The street is empty and somebody stands at the cross street's red: give it to them, unless a walker is still on the crossing.
  else if (age>=(stage.left?4:8) && age<c.green-1 && t>(c.walk ?? 0) && waits(c,stage) && !comes(c,stage,48)) c.green=age;
  c.color=age<c.green?'green':age<c.green+stage.yellow?'yellow':'red';
}
const serves=(lane,stage)=>phaseOf(lane)===stage.phase && leftOnly(lane.turns)===stage.left;
/** Is anybody within reach of the line on the lanes a stage serves? */
const comes=(c,stage,reach)=>c.lanes.some(l=>l.cars?.length && !l.inner && serves(l,stage) && l.cars.some(q=>l.length-q.s<Math.max(reach,q.v*4)));
/** Does anybody stand at the line of a stage other than this one? */
const waits=(c,stage)=>c.lanes.some(l=>l.cars?.[0] && l.cars[0].v<1 && l.length-l.cars[0].s<22 && !l.inner && !serves(l,stage));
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
/** On the short piece between the two halves of a crossing while its own way has no green: it clears the crossing when it can. */
export const clears=lane=>!!lane.inner && !!lane.controller?.stage && !(lane.controller.stage.phase===phaseOf(lane) && !lane.controller.stage.left && lane.controller.color!=='red');
export function approachState(lane,t) {
  const c=lane.controller,left=leftOnly(lane.turns);
  if (lane.inner && c) return 'green';
  if (c && c.time===t) return read(c,phaseOf(lane),left);
  return signalState(lane.signal.node,phaseOf(lane),t,!!c && left);
}

/** Nodes a few car lengths apart are one crossing (a divided road, a jog in a street): one clock for all of them, or the piece
 *  between fills up and nobody can leave it. Each is turned so that the phases of all run the same way. */
function join(groups) {
  const root=new Map([...groups.keys()].map(k=>[k,k])),find=k=>{while (root.get(k)!==k) k=root.get(k);return k;};
  for (const lanes of groups.values()) for (const lane of lanes) {
    lane.phase=undefined;lane.inner=undefined;
    if (lane.length>48) continue;
    for (const link of lane.prevLanes ?? []) for (const from of link.isLink?link.prevLanes:[link]) if (from.signal && from.control==='signal' && from.signal.node!==lane.signal.node) {
      lane.inner=true;
      const a=find(from.signal.node),b=find(lane.signal.node);
      if (a!==b) {if (a<b) root.set(b,a); else root.set(a,b);}
    }
  }
  const axis=lanes=>{
    let x=0,z=0;
    for (const l of lanes) {const a=l.points.at(-2),b=l.points.at(-1),t=2*Math.atan2(b[2]-a[2],b[0]-a[0]),s=l.signal.phase?-1:1;x+=s*Math.cos(t);z+=s*Math.sin(t);}
    return [x,z];
  };
  for (const [node,lanes] of [...groups]) {
    const to=find(node);
    if (to===node) continue;
    const a=axis(groups.get(to)),b=axis(lanes),flip=a[0]*b[0]+a[1]*b[1]<0;
    for (const l of lanes) l.phase=flip?1-l.signal.phase:l.signal.phase;
    (groups.get(to).more??=[]).push(...lanes);
    groups.delete(node);
  }
  for (const lanes of groups.values()) if (lanes.more) {
    lanes.push(...lanes.more);
    if (lanes.every(l=>l.inner)) for (const l of lanes) l.inner=undefined; // each feeds the next: a ring, none is within
  }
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
    join(groups);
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
        const s=stages.find(s=>s.phase===phaseOf(lane) && s.left===leftOnly(lane.turns)) ?? stages[0];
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
  /** Does a way on foot from (x,z) lead over this lane, not along it? */
  function cuts(lane,x,z,dx,dz,length) {
    const p=lane.points;
    for (let i=1;i<p.length;i++) {
      const ux=p[i][0]-p[i-1][0],uz=p[i][2]-p[i-1][2],det=dx*uz-dz*ux;
      if (Math.abs(det)<.6*Math.hypot(ux,uz)) continue;
      const ax=p[i-1][0]-x,az=p[i-1][2]-z,t=(ax*uz-az*ux)/det,s=(ax*dz-az*dx)/det;
      if (t>-.5 && t<length+.5 && s>=0 && s<=1) return true;
    }
    return false;
  }
  // Match the stop bar being crossed, not the nearest node centre. The
  // opposing carriageway of a divided road can have a different node.
  // null: nobody walks over this road here at all, whatever the light says or however long they wait.
  function canCross(x,z,dx,dz,length,speed=1.2,marked=false) {
    let nearest=null,best=12,fast=0,over=false;
    for (const lane of index.nearby(x+dx*length/2,z+dz*length/2,25)) {
      if (cuts(lane,x,z,dx,dz,length)) {
        if (lane.freeway || lane.cls==='motorway' || lane.cls==='trunk') return null;
        fast=Math.max(fast,lane.speed);over ||=lane.cls==='primary';
      }
      if (!lane.controller) continue;
      index.at(lane,lane.stopAt || lane.length,point);
      if (Math.abs(point.dx*dx+point.dz*dz)>.65) continue;
      const u=Math.max(0,Math.min(length,(point.x-x)*dx+(point.z-z)*dz));
      const dist=Math.hypot(point.x-x-dx*u,point.z-z-dz*u);
      if (dist<best) {best=dist;nearest=lane;}
    }
    // Without a light: a street of 30 mph at its corner, or a mapped crossing of up to 40.
    if (!nearest) return fast>(marked?18:13.9) || over && !marked?null:true;
    const c=nearest.controller,phase=1-phaseOf(nearest),age=c.time-c.since;
    const need=length/Math.max(.75,speed)+1;
    if (read(c,phase,false)==='green' && age<6 && c.green-age>=need) {c.walk=Math.max(c.walk ?? 0,c.time+need);return true;}
    // A long crossing gets its own clearance budget at the next WALK.
    c.calls[phase]=Math.max(c.calls[phase],Math.min(45,Math.ceil(need)+6));
    return false;
  }
  function clear() {nodes.clear();version=-1;}
  return {nodes,update,canCross,clear,get revision(){return revision;}};
}
