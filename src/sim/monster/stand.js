// Where the player stands: at the open side of a helicopter that holds off in front of the monster, low between the houses, so that it
// towers over them and over the player, and falls back as it comes on. Every stand is tried against the world that was built
// there (nothing within the rotor's reach, the whole walk in sight past houses and trees), and the way between two clears the roofs.
import * as THREE from 'three';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,smooth=k=>k*k*k*(k*(k*6-15)+10);
const TALL=58,SPAN=118,RIDE=5.6,CLEAR=9,LOW=26,LIFT=26,POINTS=[[9,0,.04],[24,0,.12],[40,0,.22],[54,0,.26],[38,-13,.18],[38,13,.18]]; // what of it should show: how high, how far to a side, how much it matters

/** fill: the share of the picture's height the monster takes; calm: no sway, no jolts. */
export function createStand({camera,arena,canopy,ground,calm=false}) {
  const {view}=arena,stands=[],pos=new THREE.Vector3(),look=new THREE.Vector3(),aim=new THREE.Vector3(),want=new THREE.Vector3(),v=new THREE.Vector3(),Z=new THREE.Vector3(0,0,1);
  let cuts=0,way=null,at=0,ride=null,parked=false,clock=0,jolt=0,joltV=0,shock=0,fov=40,wide=0,up=0,upTo=0,asked=0,over=0,watch=0,fresh=true,alt=null,hidden=0;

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
  /** Finds the stands for a way to a landmark, a few trials at a time. */
  function* survey(chosen,landmark) {
    way=chosen;stands.length=0;
    const L=way.length,count=clamp(Math.round(L/SPAN),3,8),step=L/count;
    const spans=Array.from({length:count},(_,k)=>[k*step,(k+1)*step]);
    for (let n=0;n<spans.length;n++) {
      const [s0,s1]=spans[n],whole=s1-s0>step*.6,feet=[0,.25,.5,.75,1].map(k=>lerp(s0,s1,k)).map(s=>{const p=way.at(s);return {...p,y:ground(p.x,p.z)?.y ?? 0};});
      // Nearer to it each time: at the last it stands over the player.
      const late=clamp(s0/Math.max(1,L-step),0,1),near=lerp(104,80,late);
      const k=stands.length;
      let best=null;
      for (const ahead of [near,near+18,near-14,near+38]) {
        // Beyond the end of its road the way goes on straight, over the landmark.
        const s=s1+ahead,p=way.at(Math.min(L,s)),over=Math.max(0,s-L),cx=p.x+p.dx*over,cz=p.z+p.dz*over;
        for (const side of [0,14,-14,28,-28,44,-44,64,-64]) {
          const x=cx-p.dz*side,z=cz+p.dx*side,g=view.groundAt(x,z);
          if (!g) continue;
          const floor=Math.max(g.y,feet[4].y-12),roof=top(x,z);
          for (const high of [11,16,22,29,38,48]) { // never over its head: it towers over the player
            const y=Math.max(floor+high,roof+9);
            if (y>floor+high+14) continue; // a tower stands there: the next height is for it
            if (!roomy(x,y,z)) continue;
            // As much of it as shows all the way, and above all never a moment with a house before it.
            let seen=0,least=1;
            for (const f of feet) {let part=0;for (const [h,a,w] of POINTS) part+=w*sees(x,y,z,f.x-f.dz*a,f.y+h,f.z+f.dx*a);seen+=part/feet.length;least=Math.min(least,part);}
            // The landmark belongs in the last pictures, before it.
            const sight=(seen+least)/2,score=sight*14-Math.max(0,y-floor-LOW)*lerp(.17,.3,late)-crowded(x,y,z,feet[2])*.22-Math.abs(Math.abs(side)-20)*.01-Math.abs(ahead-near)*.01-(stands[k-1] && Math.sign(side)!==stands[k-1].side?.25:0);
            if (!best || score>best.score) best={x,y,z,score,sight,side:Math.sign(side),s0,s1};
            if (sight>.9) break;
          }
          yield;
        }
        if (best?.sight>.86) break;
      }
      // Round a bend or between towers no one place sees it all the way: two, each for its half.
      if (whole && (best?.sight ?? 0)<.78) {spans.splice(n,1,[s0,(s0+s1)/2],[(s0+s1)/2,s1]);n--;continue;}
      if (!best) { // nowhere clear: well up over everything
        const p=way.at(Math.min(L,s1+110));
        best={x:p.x,y:top(p.x,p.z)+34,z:p.z,score:0,sight:0,side:1,s0,s1};
      }
      stands.push(best);
      yield;
    }
    street=yield* findStreet();
  }
  // --- the first sight of it, from the street ---
  let street=null;
  function* findStreet() {
    let best=null;
    for (const s of [88,102,118,74]) for (const side of [0,4,-4,8,-8,13,-13]) {
      const p=way.at(Math.min(way.length,s)),x=p.x-p.dz*side,z=p.z+p.dx*side,g=view.floorAt(x,z);
      if (!g) continue;
      const y=g.y+2.1;
      if (arena.topAt(x,z)?.y>g.y+.6 || arena.env.leaves(x,y+1,z)) continue;
      let seen=0,close=0;
      for (const [f,w] of [[-12,.5],[12,1],[34,1.4]]) {const q=way.at(f),gy=ground(q.x,q.z)?.y ?? y;for (const h of [12,30,50]) seen+=w*sees(x,y,z,q.x,gy+h,q.z);}
      for (let k=0;k<6;k++) if (view.raycast(x,y,z,Math.cos(k*1.05),0,Math.sin(k*1.05),3)) close++;
      const score=seen-close*.7-Math.abs(side)*.03;
      if (!best || score>best.score) best={x,y,z,score};
      yield;
    }
    return best && best.score>4.2?best:null;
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
  /** Something has come between all the same (a wall that still stands, a turn it took): up, until it is seen again, and down after. */
  function clear(dt,m) {
    if ((watch-=dt)>0) return;
    watch=.3;
    const x=pos.x,z=pos.z,y=pos.y+up,l=Math.hypot(m.x-x,m.z-z) || 1,ax=(z-m.z)/l*11,az=(m.x-x)/l*11,blocked=h=>[[24,0],[42,0],[38,1],[38,-1]].reduce((n,[p,a])=>n+(sees(x,y+h,z,m.x+ax*a,m.y+p,m.z+az*a)<.2),0);
    const n=blocked(0);
    hidden=n>1?hidden+.3:0;
    if (n>1) {over=Math.min(12,over+4);canopy.forget();} // the trees it has walked over since are gone
    else if (over && !blocked(-9)) over=Math.max(0,over-3);
    upTo=asked+over;
  }
  /** m: where the monster is {x,y,z}, s: how far it has come, look: what to look at besides (a fall, the landmark) with a weight. */
  function update(dt,m,s,{urge=false,...view}={}) {
    clock+=dt;
    if (!ride && !parked && at<stands.length-1) {
      const h=alt ?? stands[at],near=Math.hypot(h.x-m.x,h.z-m.z);
      // Thrown aside by a blow it goes on to the next stand early, but never so early that the monster is still small from there.
      if (s>h.s1 || near<lerp(80,66,at/stands.length) || urge && s>lerp(h.s0,h.s1,.6)) {alt=null;hidden=0;pos.y+=up;up=upTo=over=0;ride=leave(stands[at+1]);at++;}
    }
    if (ride) {
      ride.t=Math.min(1,ride.t+dt/ride.seconds);
      const e=smooth(ride.t);
      pos.set(lerp(ride.a.x,ride.b.x,e),lerp(ride.a.y,ride.b.y,e)+Math.sin(Math.PI*ride.t)**2*ride.lift,lerp(ride.a.z,ride.b.z,e));
      if (ride.t>=1) ride=null;
    } else if (fresh && !parked) pos.copy(alt ?? stands[at]);
    frame(dt,m,view);
  }
  function frame(dt,m,{height=.5,fill=.6,seek=true}={}) {
    if (seek && !ride) clear(dt,m);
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
    up+=(upTo-up)*Math.min(1,dt*.9);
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
    get street() {return street;},get stands() {return stands;},get at() {return at;},get riding() {return Boolean(ride);},get position() {return pos;},
    /** Low in the street, looking up at it: the reveal. rise 0..1 goes from its feet to its head. */
    streetShot(dt,m,rise) {
      clock+=dt;
      pos.copy(street);look.set(m.x,Math.max(m.y+lerp(17,36,smooth(clamp(rise,0,1))),pos.y+.07*Math.hypot(m.x-pos.x,m.z-pos.z)),m.z); // under water yet: the place it comes out at, not its feet
      fov=lerp(50,55,smooth(clamp(rise,0,1)));
      place(dt);
      fresh=true;
    },
    /** A step or a blow is felt: less, the further off. */
    jolt(force,d=180) {if (!calm) {joltV-=force*clamp(130/Math.max(60,d),.2,1.6)*1.5;}},
    shock(k) {if (!calm) shock=Math.min(1,Math.max(shock,k));},
    widen(deg) {wide=Math.max(wide,deg);},
    reset() {at=0;ride=null;parked=false;fresh=true;jolt=joltV=shock=wide=up=upTo=asked=over=watch=hidden=0;alt=null;clock=0;},
    /** Seconds something has stood between, and a place that is better until it comes on to the next stand. */
    get hidden() {return ride || parked?0:hidden;},
    shift(p) {alt={...stands[at],...p};hidden=0;pos.y+=up;up=upTo=asked=over=0;ride=leave(alt,3.6);},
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
