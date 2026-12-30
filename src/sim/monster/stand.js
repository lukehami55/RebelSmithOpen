// Where the player stands: at the open side of a helicopter that holds off in front of the monster, low between the houses, so that it
// towers over them and over the player, and falls back as it comes on. Every stand is tried against the world that was built
// there (nothing within the rotor's reach, the whole walk in sight past houses and trees), and the way between two clears the roofs.
import * as THREE from 'three';
import {chooseStands} from './stand-plan.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,smooth=k=>k*k*k*(k*(k*6-15)+10);
const TALL=58,STATION=12,NEAR=66,FARTHEST=172,RIDE=5.6,CLEAR=9,LOW=26,LIFT=26,POINTS=[[9,0,.04],[24,0,.12],[40,0,.22],[54,0,.26],[38,-13,.18],[38,13,.18]]; // what of it should show: how high, how far to a side, how much it matters

/** fill: the share of the picture's height the monster takes; calm: no sway, no jolts. */
export function createStand({camera,arena,canopy,ground,calm=false}) {
  const {view}=arena,stands=[],pos=new THREE.Vector3(),look=new THREE.Vector3(),aim=new THREE.Vector3(),want=new THREE.Vector3(),v=new THREE.Vector3(),Z=new THREE.Vector3(0,0,1);
  let cuts=0,way=null,at=0,ride=null,parked=false,clock=0,jolt=0,joltV=0,shock=0,fov=40,wide=0,up=0,upTo=0,asked=0,over=0,watch=0,fresh=true,alt=null,hidden=0,soon=0;
  /** How far on along its road it is looked for, metres: what comes between there is seen to in time, before it does. */
  const AHEAD=16,WATCH=.25,RISES=[4,8,13,19,26];

  const sees=(ax,ay,az,bx,by,bz)=>{
    const dx=bx-ax,dy=by-ay,dz=bz-az,l=Math.hypot(dx,dy,dz),h=view.raycast(ax,ay,az,dx/l,dy/l,dz/l,l-11);
    return h?0:canopy.shows(ax,ay,az,bx,by,bz);
  };
  const top=(x,z)=>arena.topAt(x,z)?.y ?? view.groundAt(x,z)?.y ?? 0;
  /** Nothing within the blades' reach, beside it or under it. */
  function roomy(x,y,z) {
    for (let k=0;k<8;k++) {const a=k*.785;if (view.raycast(x,y-2,z,Math.cos(a),0,Math.sin(a),CLEAR+3) || top(x+Math.cos(a)*CLEAR,z+Math.sin(a)*CLEAR)>y-5) return false;}
    return top(x,z)<y-6 && !canopy.near(x,y,z,CLEAR-3);
  }
  /** A roof close under the eye or a wall close before it fills the picture with nothing to see. */
  function crowded(x,y,z,to) {
    const a=Math.atan2(to.x-x,to.z-z);
    let n=0;
    for (const turn of [-.42,0,.42]) for (const [dip,far] of [[-.05,48],[-.26,36]]) if (view.raycast(x,y,z,Math.sin(a+turn)*Math.cos(dip),Math.sin(dip),Math.cos(a+turn)*Math.cos(dip),far)) n++;
    return n;
  }
  /** Finds the stands for a way, a few trials at a time: places all along it, how much of the walk each shows, and the few of them that together show the most (stand-plan.js). */
  function* survey(chosen) {
    way=chosen;stands.length=0;
    const L=way.length,count=Math.max(4,Math.round(L/STATION))+1,step=L/(count-1),feet=[],places=[];
    for (let i=0;i<count;i++) {const s=i*step,p=way.at(s);feet.push({...p,s,y:ground(p.x,p.z)?.y ?? 0});}
    const beyond=s=>{const p=way.at(Math.min(L,s)),over=Math.max(0,s-L);return {...p,x:p.x+p.dx*over,z:p.z+p.dz*over};};
    for (let s=NEAR;s<L+118;s+=24) {
      const p=beyond(s),foot=feet[Math.min(count-1,Math.max(0,Math.round((s-100)/step)))];
      for (const side of [0,14,-14,30,-30,48,-48,68,-68]) {
        const x=p.x-p.dz*side,z=p.z+p.dx*side,g=view.groundAt(x,z);
        yield;
        if (!g) continue;
        const floor=Math.max(g.y,foot.y-12),roof=top(x,z);
        let tried=0,last=-Infinity;
        for (const high of [12,18,26,36,48,64,82]) { // never over its head if it can be helped: it towers over the player
          const y=Math.max(floor+high,roof+9);
          if (y>floor+high+14 || y<last+4 || !roomy(x,y,z)) continue; // a tower stands there: the next height is for it
          last=y;
          const cost=new Float32Array(count).fill(Infinity),shown=new Float32Array(count);
          let any=0;
          for (let i=0;i<count;i++) {
            const f=feet[i],dx=x-f.x,dz=z-f.z,d=Math.hypot(dx,dz),front=(dx*f.dx+dz*f.dz)/(d || 1),late=i/(count-1);
            if (d<NEAR || d>FARTHEST || front<.12) continue;
            let part=0;
            for (const [h,a,w] of POINTS) part+=w*sees(x,y,z,f.x-f.dz*a,f.y+h,f.z+f.dx*a);
            shown[i]=part;any=Math.max(any,part);
            // Nearer to it each time: at the last it stands over the player.
            cost[i]=(1-part)*14+(part<.5?8:0)+Math.max(0,y-f.y-LOW)*lerp(.1,.17,late)+Math.abs(d-lerp(106,84,late))*.035+(1-front)*2.2;
          }
          if (any<.4) continue;
          const full=crowded(x,y,z,foot)*.22;
          for (let i=0;i<count;i++) cost[i]+=full;
          places.push({x,y,z,cost,shown,side:Math.sign(side) || 1});
          if (++tried>2) break;
          yield;
        }
      }
    }
    // A stretch that shows from nowhere (deep between towers) is still walked: from anywhere before it, at a price.
    for (let i=0;i<count;i++) if (places.length && !places.some(p=>p.cost[i]<Infinity)) for (const p of places) p.cost[i]=60+Math.abs(Math.hypot(p.x-feet[i].x,p.z-feet[i].z)-100)*.2;
    yield;
    for (const {place,from,to} of chooseStands(places,count,(p,q)=>route(p,q).lift>LIFT?14:0)) {
      const {x,y,z,side,shown}=places[place];
      let sight=0;for (let i=from;i<=to;i++) sight+=shown[i]/(to-from+1);
      stands.push({x,y,z,side,sight,s0:from?(from-.5)*step:0,s1:to<count-1?(to+.5)*step:L});
    }
    if (!stands.length) { // nowhere clear: well up over everything
      const p=beyond(L+110);
      stands.push({x:p.x,y:top(p.x,p.z)+34,z:p.z,sight:0,side:1,s0:0,s1:L});
    }
  }
  /** To the next place: flown, or, where the flight would have to climb high over towers and look down on it, a cut. */
  function leave(b,seconds=RIDE) {
    const r=route(pos,b);
    if (r.lift<=LIFT) {r.seconds=seconds;return r;}
    pos.set(b.x,b.y,b.z);fresh=true;cuts++;
    return null;
  }
  function route(a,b) {
    // As high over the middle as the roofs on the way ask for.
    let lift=0;
    for (let k=1;k<10;k++) {const t=k/10,e=smooth(t);lift=Math.max(lift,(top(lerp(a.x,b.x,e),lerp(a.z,b.z,e))+11-lerp(a.y,b.y,e))/Math.max(.25,Math.sin(Math.PI*t)));}
    return {a:{...a},b,lift:Math.max(3,lift),t:0,seconds:RIDE};
  }
  /** Something comes between, now or where it will be in a moment (a wall that still stands, a turn it takes): up, as little as shows it
   *  again, and down after. Where no height helps it stays low, and says so (hidden, soon): then it is another place that is wanted. */
  function clear(dt,m,s) {
    if ((watch-=dt)>0) return;
    watch=WATCH;
    const x=pos.x,z=pos.z,y=pos.y+up,p=way && s!==undefined?way.at(Math.min(way.length,s+AHEAD)):null,next=p && {x:p.x,z:p.z,y:ground(p.x,p.z)?.y ?? m.y};
    const blocked=(q,h)=>{const l=Math.hypot(q.x-x,q.z-z) || 1,ax=(z-q.z)/l*11,az=(q.x-x)/l*11;return [[24,0],[42,0],[38,1],[38,-1]].reduce((n,[up_,a])=>n+(sees(x,y+h,z,q.x+ax*a,q.y+up_,q.z+az*a)<.2),0);};
    const n=blocked(m,0),k=next?blocked(next,0):0;
    hidden=n>1?hidden+WATCH:0;soon=k>1?soon+WATCH:0;
    if (n>1 || k>1) {
      canopy.forget(); // the trees it has walked over since are gone
      const h=RISES.find(h=>blocked(m,h)<2 && (!next || blocked(next,h)<2)) ?? (n>1?RISES.find(h=>blocked(m,h)<2):undefined);
      if (h!==undefined) over=Math.min(32,Math.max(over,up-asked+h));
    } else if (over && !blocked(m,-7) && !(next && blocked(next,-7))) over=Math.max(0,over-3);
    upTo=asked+over;
  }
  /** m: where the monster is {x,y,z}, s: how far it has come, look: what to look at besides (a fall, the landmark) with a weight. */
  function update(dt,m,s,{urge=false,...view}={}) {
    clock+=dt;
    if (!ride && !parked && at<stands.length-1) {
      const h=alt ?? stands[at],near=Math.hypot(h.x-m.x,h.z-m.z);
      // Thrown aside by a blow it goes on to the next stand early, but never so early that the monster is still small from there.
      const next=stands[at+1],open=()=>Math.hypot(next.x-m.x,next.z-m.z)<FARTHEST && [24,42].every(k=>sees(next.x,next.y,next.z,m.x,m.y+k,m.z)>.2);
      if (s>h.s1 || near<NEAR-4 || urge && s>lerp(h.s0,h.s1,.6) && open()) {alt=null;hidden=soon=0;pos.y+=up;up=upTo=over=0;ride=leave(stands[at+1]);at++;}
    }
    if (ride) {
      ride.t=Math.min(1,ride.t+dt/ride.seconds);
      const e=smooth(ride.t);
      pos.set(lerp(ride.a.x,ride.b.x,e),lerp(ride.a.y,ride.b.y,e)+Math.sin(Math.PI*ride.t)**2*ride.lift,lerp(ride.a.z,ride.b.z,e));
      if (ride.t>=1) ride=null;
    } else if (fresh && !parked) pos.copy(alt ?? stands[at]);
    frame(dt,m,{...view,s});
  }
  function frame(dt,m,{height=.5,fill=.6,seek=true,s}={}) {
    if (seek && !ride) clear(dt,m,s);
    const d=Math.hypot(pos.x-m.x,pos.z-m.z),k=fresh?1:1-Math.exp(-dt*2.6);
    want.set(m.x,m.y+TALL*height,m.z);
    look.lerp(want,fresh?1:1-Math.exp(-dt*4));
    const ideal=2*Math.atan(TALL*.5/fill/Math.max(40,d))*180/Math.PI;
    fov=lerp(fov,clamp(ideal+wide,26,64),k);
    wide=Math.max(0,wide-dt*3);
    place(dt);
    fresh=false;
  }
  function place(dt) {
    const still=calm?0:1;
    up+=(upTo-up)*Math.min(1,dt*(hidden>.3?2:1.1));
    joltV+=(-jolt*260-joltV*13)*dt;jolt+=joltV*dt;shock=Math.max(0,shock-dt*1.6);
    camera.position.set(pos.x+Math.sin(clock*.61)*.5*still,pos.y+up+Math.sin(clock*.83+1)*.34*still+jolt*still,pos.z+Math.cos(clock*.53)*.5*still);
    aim.copy(look);
    const away=camera.position.distanceTo(aim)/190,q=shock*shock*still;
    aim.x+=(Math.sin(clock*37)*q*1.5+Math.sin(clock*.71)*.55*still)*away;aim.y+=(Math.sin(clock*43+2)*q*1.4+Math.sin(clock*.97)*.45*still)*away;
    camera.up.set(0,1,0);
    camera.lookAt(aim);
    camera.rotateOnAxis(Z,(Math.sin(clock*.47)*.0045+Math.sin(clock*31)*q*.006+(ride?Math.sin(Math.PI*ride.t)*.022*(ride.b.side ?? 1):0))*still);
    if (Math.abs(camera.fov-fov)>1e-3) {camera.fov=fov;camera.updateProjectionMatrix();}
    camera.updateMatrixWorld();
  }
  return {
    survey,update,frame,
    /** How many times it has cut rather than flown. */
    get cuts() {return cuts;},
    get stands() {return stands;},get at() {return at;},get riding() {return Boolean(ride);},get position() {return pos;},
    /** A step or a blow is felt: less, the further off. */
    jolt(force,d=180) {if (!calm) {joltV-=force*clamp(130/Math.max(60,d),.2,1.6)*1.5;}},
    shock(k) {if (!calm) shock=Math.min(1,Math.max(shock,k));},
    widen(deg) {wide=Math.max(wide,deg);},
    reset() {at=0;ride=null;parked=false;fresh=true;jolt=joltV=shock=wide=up=upTo=asked=over=watch=hidden=soon=0;alt=null;clock=0;},
    /** Seconds something has stood between, and a place that is better until it comes on to the next stand. */
    get hidden() {return ride || parked?0:hidden;},
    /** Seconds it has been foreseen that something will. */
    get soon() {return ride || parked?0:soon;},
    shift(p) {const lost=hidden>.6;alt={...stands[at],...p};hidden=soon=0;pos.y+=up;up=upTo=asked=over=0;ride=leave(alt,lost?2.4:3.6);},
    /** Where it is, or will be in a moment. */
    get goal() {return ride?ride.b:camera.position;},
    /** Flies to a place and stays there. */
    go(p,seconds=RIDE) {pos.y+=up;up=upTo=asked=over=0;ride=leave(p,seconds);parked=true;},
    /** At a place of the film's choosing, at once. */
    post(p) {pos.set(p.x,p.y,p.z);ride=null;up=upTo=asked=over=0;fresh=true;},
    /** Back at its stand at once, from wherever the picture was. */
    cut() {pos.copy(alt ?? stands[at]);fresh=true;},
    /** At the first stand, looking its way. */
    hold(m) {this.reset();pos.copy(stands[0]);frame(.016,m,{seek:false});fresh=true;},
  };
}
