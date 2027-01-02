// Where the player is: in the open door of a helicopter that holds off in front of the monster, low between the houses, so that it towers
// over them and over the player, and falls back as it comes on. Every stand is tried against the world that was built there (nothing within
// the rotor's reach, the whole walk in sight past houses and trees), and every way between two places is worked out before it is flown
// (passage.js): round what stands there or over it. The picture never jumps: it is one shot from the first stand to the end of the results.
import * as THREE from 'three';
import {turnTo} from './flight.js';
import {TITAN} from './figure.js';
import {BOWS,PACES,dearness,passage,planned} from './passage.js';
import {createShip,follow} from './ship.js';
import {searchStands} from './stand-plan.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k;
/** Metres between two looks at its road; the blades' room about a stand; degrees: the narrowest and the widest picture; the seconds a usual ride takes. */
const STATION=12,CLEAR=9,NARROW=36,WIDEST=64,RIDE=5.6;
const spring=()=>({x:0,v:0});
/** So far up from the middle of the picture to its edge may the top of it stand: over that is the door's upper edge, which leans as the helicopter does. */
const AIR=.5;

/** heli: the machine (helicopter.js) that is put about the eye, or null; figure(): what it must know of the monster (figure.js); calm: no sway, no jolts. */
export function createStand({camera,arena,canopy,ground,roofs,heli=null,figure=()=>TITAN,calm=false}) {
  const {view}=arena,stands=[],legs=[],pos=new THREE.Vector3(),vel=new THREE.Vector3(),was=new THREE.Vector3(),look=[spring(),spring(),spring()],aim=new THREE.Vector3(),eye=new THREE.Vector3(),ship=createShip({calm}),up=spring(),lens=spring(),gaze={...spring(),yaw:0,pitch:0,to:0,time:1};
  let cuts=0,way=null,at=0,leg=null,thinking=null,parked=false,clock=0,jolt=0,joltV=0,shock=0,wide=0,upTo=0,asked=0,over=0,watch=0,fresh=true,alt=null,hidden=0,soon=0,pace=0,lastS=null,blown={x:0,z:0},yaw=0,pitch=0,stuck=0,ask=0,tight=false;
  lens.x=44;camera.rotation.order='YXZ';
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

  // --- the ways ------------------------------------------------------------------------
  /** What a flight must keep over, with the monster where it is then (m) as one thing more that stands there. */
  function keeps(m,strip=null) {
    const {r,top:high}=figure().room;
    return (x,z)=>{
      const y=roofs.room(x,z);
      if (strip) {const on=clamp((x-strip.x)*strip.s+(z-strip.z)*strip.c,0,strip.length);if (Math.hypot(x-strip.x-strip.s*on,z-strip.z-strip.c*on)<strip.half+8) return Math.max(y,strip.y+strip.top);}
      return m && Math.hypot(x-m.x,z-m.z)<r?Math.max(y,m.y+high):y;
    };
  }
  /** What a place on the way costs when the monster is not seen from it, or is looked down on: it towers over the player. */
  const blind=(m,then=null)=>m?(p,k)=>{const f=figure(),q=then?.(k) ?? m,y=m.y+f.tall*.66;return dearness(p,q,y,sees(p.x,p.y,p.z,q.x,y,q.z)>.3);}:null;
  /** Where it will have walked to at k of a ride that takes so long: it does not wait for the helicopter. */
  const walks=seconds=>way && lastS!==null && pace>.4 && !figure().roam?k=>way.at(Math.min(way.length,lastS+pace*seconds*k)):null;
  const here=()=>({x:pos.x,y:pos.y+up.x,z:pos.z});
  /** Off: from where it is and however it moves, along a flight that has been worked out. */
  function depart(flight,then) {
    leg={film:flight.film,seconds:flight.seconds,t:0,to:flight.to,then};thinking=null;
    pos.y+=up.x;up.x=up.v=upTo=asked=over=0;hidden=soon=stuck=0;tight=false;
  }
  /** Works out the way to a place over the next few frames, and then flies it. strip: where something comes down, to be kept clear of; sight: what is not to be lost from sight on the way, where that is not m;
   *  only(way): whether the way found ({lift,unseen,seconds}, passage.js) is worth flying: else it stays where it is, and refused() is told.
   *  past(x,z): the least height over what lies there, to either end of the way. With a strip or past, m is only what is to stay in sight. */
  function fly(to,{pace:p=PACES.ride,seconds=0,bows,m=null,strip=null,past=null,sight=m,then=null,still=false,only=null,refused=null,takes=0}={}) {
    parked=still;
    const need=keeps(past || strip?null:m,strip);
    thinking={to:{x:to.x,y:to.y,z:to.z},then,m,only,refused,options:{pace:p,seconds,bows,need:past?(x,z)=>Math.max(need(x,z),past(x,z)):need,tight:past?(x,z)=>Math.max(roofs.tight(x,z),past(x,z)):roofs.tight,worth:blind(sight,takes?walks(takes):null)},search:null};
    if (bows?.length===1) think(Infinity);
  }
  function think(ms) {
    if (!thinking) return;
    const {to,then,options}=thinking,end=performance.now()+ms;
    // The way is chosen from where it hangs now; what it has drifted on by then is taken up when it leaves.
    thinking.search ??= passage({from:here(),to,...options});
    for (;;) {
      const r=thinking.search.next();
      if (r.done && thinking.only && !thinking.only(r.value)) {const {refused}=thinking;thinking=null;refused?.(r.value);return;}
      if (r.done) {depart(planned({from:here(),v:vel,to,...options,worth:null,bows:[r.value.bow]}),then);return;}
      if (performance.now()>end) return;
    }
  }

  // --- the stands ----------------------------------------------------------------------
  /** Finds the stands for a way, a few trials at a time: places all along it, how much of the walk each shows, and the few of them that together show the most (stand-plan.js). */
  function* survey(chosen) {
    way=chosen;stands.length=legs.length=0;
    const f=figure(),near=f.near+f.roam*.5,far=f.far+f.roam*.5,L=way.length,count=Math.max(4,Math.round(L/STATION))+1,step=L/(count-1),feet=[],places=[];
    for (let i=0;i<count;i++) {const s=i*step,p=way.at(s),a=f.aside(s);p.x-=p.dz*a;p.z+=p.dx*a;feet.push({...p,s,y:(ground(p.x,p.z)?.y ?? 0)+f.above(s)});}
    const beyond=s=>{const p=way.at(Math.min(L,s)),over=Math.max(0,s-L);return {...p,x:p.x+p.dx*over,z:p.z+p.dz*over};};
    for (let s=near;s<L+118;s+=24) {
      const p=beyond(s),foot=feet[Math.min(count-1,Math.max(0,Math.round((s-100)/step)))],base=ground(foot.x,foot.z)?.y ?? foot.y;
      for (const side of [0,14,-14,30,-30,48,-48,68,-68]) {
        const x=p.x-p.dz*side,z=p.z+p.dx*side,g=view.groundAt(x,z);
        yield;
        if (!g) continue;
        const floor=Math.max(g.y,base-12),roof=top(x,z),lift=Math.max(0,foot.y-f.under-floor-12);
        let tried=0,last=-Infinity;
        for (const low of [12,18,26,36,48,64,82]) { // never over its head if it can be helped: it towers over the player
          const high=low+lift,y=Math.max(floor+high,roof+9);
          if (y>floor+high+14 || y<last+4 || !roomy(x,y,z)) continue; // a tower stands there: the next height is for it
          last=y;
          const cost=new Float32Array(count).fill(Infinity),shown=new Float32Array(count);
          let any=0;
          for (let i=0;i<count;i++) {
            const q=feet[i],dx=x-q.x,dz=z-q.z,d=Math.hypot(dx,dz),front=(dx*q.dx+dz*q.dz)/(d || 1),late=i/(count-1);
            if (d<near || d>far || front<.12) continue;
            let part=0;
            for (const [h,a,w] of f.shows) part+=w*sees(x,y,z,q.x-q.dz*a,q.y+h,q.z+q.dx*a);
            shown[i]=part;any=Math.max(any,part);
            // Nearer to it each time: at the last it stands over the player.
            cost[i]=(1-part)*14+(part<.5?8:0)+Math.max(0,y-q.y-f.low)*lerp(.1,.17,late)+Math.max(0,q.y-f.under-y)*.12+Math.abs(d-lerp(f.best[0],f.best[1],late))*.035+(1-front)*2.2;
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
    // The roofs all about the way: every flight of the round is over them, and none of it is to stop for them.
    yield* roofs.survey(Array.from({length:Math.ceil((L+240)/24)},(_,k)=>k*24<L?way.at(k*24):beyond(k*24)),130);
    // A place that is reached only by a long climb over towers is worth less than one round the corner.
    const quick=[[0,1],[.12,1],[-.12,1],[.28,1],[-.28,1],[.55,1],[-.55,1]],dear=(p,q,i)=>{
      // Nor is one good that goes round the corner of a tower and loses the monster, which is there when one gives way to the other.
      const m=feet[i],{seconds,film}=planned({from:p,to:q,need:roofs.room,tight:roofs.tight,bows:quick,worth:blind(m)});
      let lost=0,steep=0;for (let k=1;k<10;k++) {const at=film.at(k/10*seconds),y=m.y+f.tall*.66;if (sees(at.x,at.y,at.z,m.x,y,m.z)<.3) lost+=seconds/9;if (at.y-y>.9*Math.hypot(at.x-m.x,at.z-m.z)) steep+=seconds/9;}
      return Math.max(0,seconds-6.5)*2.4+Math.max(0,lost-.6)*10+Math.max(0,steep-.6)*8;
    };
    for (const {place,from,to} of yield* searchStands(places,count,dear)) {
      const {x,y,z,side,shown}=places[place];
      let sight=0;for (let i=from;i<=to;i++) sight+=shown[i]/(to-from+1);
      stands.push({x,y,z,side,sight,s0:from?(from-.5)*step:0,s1:to<count-1?(to+.5)*step:L});
    }
    if (!stands.length) { // nowhere clear: well up over everything
      const p=beyond(L+110);
      stands.push({x:p.x,y:top(p.x,p.z)+34,z:p.z,sight:0,side:1,s0:0,s1:L});
    }
    // The flight from each to the next, chosen now: the monster where it will be then is kept in sight and kept away from.
    for (let i=1;i<stands.length;i++) {
      const a=stands[i-1],p=way.at(Math.min(L,a.s1+14)),m={x:p.x,z:p.z,y:(ground(p.x,p.z)?.y ?? a.y)+f.above(a.s1)},search=passage({from:a,to:stands[i],need:keeps(m),tight:roofs.tight,worth:blind(m)});
      let r;do {r=search.next();yield;} while (!r.done);
      legs.push({bow:r.value.bow,seconds:r.value.seconds,lift:r.value.lift});
    }
  }
  /** On to the next stand, or a later one. */
  function on(m,to=at+1) {
    const known=to===at+1 && !alt && legs[at];
    alt=null;at=to;
    // The one chosen beforehand first; but it is judged again with the monster where it is now.
    fly(stands[at],{m,seconds:RIDE,bows:known?[known.bow,...BOWS]:undefined,takes:known?.seconds ?? RIDE});
  }
  /** Something comes between, now or where it will be in a moment (a wall that still stands, a turn it takes): up, as little as shows it
   *  again, and down after. Where no height helps it stays low, and says so (hidden, soon): then it is another place that is wanted. */
  function clear(dt,m,s) {
    if ((watch-=dt)>0) return;
    watch=WATCH;
    const f=figure(),x=pos.x,z=pos.z,y=pos.y+up.x,p=way && s!==undefined && !f.roam?way.at(Math.min(way.length,s+AHEAD)):null,next=p && {x:p.x,z:p.z,y:(ground(p.x,p.z)?.y ?? m.y)+f.above(s+AHEAD)};
    const blocked=(q,h)=>{const l=Math.hypot(q.x-x,q.z-z) || 1,ax=(z-q.z)/l,az=(q.x-x)/l;return f.watch.reduce((n,[up_,a])=>n+(sees(x,y+h,z,q.x+ax*a,q.y+up_,q.z+az*a)<.2),0);};
    const n=blocked(m,0),k=next?blocked(next,0):0;
    hidden=n>1?hidden+WATCH:0;soon=k>1?soon+WATCH:0;
    if (n>1 || k>1) {
      canopy.forget(); // the trees it has walked over since are gone
      // Never far over it: from there it is a back between roofs.
      const rises=RISES.filter(h=>y+h<m.y+f.tall*1.05),h=rises.find(h=>blocked(m,h)<2 && (!next || blocked(next,h)<2)) ?? (n>1?rises.find(h=>blocked(m,h)<2):undefined);
      if (h!==undefined) over=Math.min(32,Math.max(over,up.x-asked+h));
    } else if (over && !blocked(m,-7) && !(next && blocked(next,-7))) over=Math.max(0,over-3);
    upTo=asked+over;
  }
  /** m: where the monster is {x,y,z}, bound: the place it is on its way to and stays at, if it says so; s: how far it has come; close: it comes near on purpose, and is not fled from; urge: it was struck;
   *  aims: something of it is open and seen from here: it stays until that is over, unless it is lost from sight. */
  function update(dt,m,s,{urge=false,close=false,bound=null,aims=false,...picture}={}) {
    const f=figure();
    if (lastS!==null && dt>0) pace+=(clamp((s-lastS)/dt,0,30)-pace)*Math.min(1,dt);
    lastS=s;
    if (!leg && !thinking && !parked && at<stands.length-1 && !ship.spinning && !(aims && hidden<.5)) {
      const h=alt ?? stands[at],near=Math.hypot(h.x-m.x,h.z-m.z),longer=Math.max(0,(legs[at]?.seconds ?? RIDE)-RIDE);
      // Thrown aside by a blow it goes on to the next stand early, but never so early that the monster is still small from there; and a way
      // that takes longer is begun sooner.
      const open=next=>Math.hypot(next.x-m.x,next.z-m.z)<f.far && [m,bound].every(q=>!q || [24,42].every(k=>sees(next.x,next.y,next.z,q.x,q.y+k/58*f.tall,q.z)>.2));
      tight=!close && near<f.near-4;
      if ((s>h.s1-longer*pace*.6 || tight || urge && s>lerp(h.s0,h.s1,.6)) && (ask-=dt)<=0) {
        ask=.15;
        // It leaves for a stand from which the monster shows now, not for one round a corner that it has yet to come to: the picture would be of
        // houses all the way there and after. Until then it stays where it sees it; if it does not, or it comes too near, another place is
        // wanted (fight.js better), and only where none is found it goes on all the same.
        let to=at+1;while (to<stands.length && (s>stands[to].s1 && to<stands.length-1 || !open(stands[to]))) to++;
        if (to<stands.length) on(m,to);else if ((tight || hidden>.2) && (stuck+=.15)>4) on(m);
      }
    }
    frame(dt,m,{...picture,s,close});
  }
  /** above {x,y,z,now}: the top of what is to keep air over it, where it will be in a moment: the picture is aimed higher for that, whatever goes
   *  out of it below; but not that itself, as high as it is now. */
  function frame(dt,m,{height,fill=.6,seek=true,s,close=false,aside=null,above=null}={}) {
    const f=figure();
    clock+=dt;
    think(3);
    if (leg) {
      leg.t=Math.min(leg.seconds,leg.t+dt);
      const p=leg.film.at(leg.t);pos.set(p.x,p.y,p.z);
      if (leg.t>=leg.seconds) {const {then}=leg;leg=null;then?.();}
    }
    // On the way too: what comes between while it flies is flown over.
    if (seek && !close && !thinking && !ship.spinning) clear(dt,m,s);
    const d=Math.max(40,Math.hypot(pos.x-m.x,pos.y+up.x-m.y-f.tall*.4,pos.z-m.z)),to=[m.x+(aside?.[0] ?? 0),m.y+f.tall*(height ?? f.middle),m.z+(aside?.[1] ?? 0)];
    if (above) {
      const y=pos.y+up.x,part=Math.atan(AIR*Math.tan(lens.x*Math.PI/360)),far=Math.hypot(above.x-pos.x,above.z-pos.z),on=Math.hypot(to[0]-pos.x,to[2]-pos.z);
      const rise=Math.min(1.2,Math.atan2(above.y-y,far)-part,Math.atan2((above.now ?? above.y)-y,far)+part*.8);
      to[1]=Math.max(to[1],y+Math.tan(rise)*on);
    }
    look.forEach((q,i)=>{if (fresh) {q.x=to[i];q.v=0;} else follow(q,to[i],dt,.5);});
    const half=Math.max(f.tall,f.wide/camera.aspect*.9)*.5,ideal=turning?.goal?.level?lens.x:clamp(2*Math.atan(half/fill/d)*180/Math.PI+wide,NARROW,WIDEST); // no wider while what is beside the picture changes
    if (fresh) {lens.x=ideal;lens.v=0;} else follow(lens,ideal,dt,.8);
    wide=Math.max(0,wide-dt*3);
    place(dt);
  }
  function place(dt) {
    const still=calm?0:1,blow=ship.thrown;
    if (fresh) {up.x=upTo;up.v=0;} else follow(up,upTo,dt,hidden>.3?.9:1.7);
    joltV+=(-jolt*260-joltV*13)*dt;jolt+=joltV*dt;shock=Math.max(0,shock-dt*1.6);
    eye.set(pos.x+Math.sin(clock*.61)*.5*still+blown.x*blow.away,pos.y+up.x+Math.sin(clock*.83+1)*.34*still+jolt*still-blow.drop,pos.z+Math.cos(clock*.53)*.5*still+blown.z*blow.away);
    if (!fresh && dt>0) {
      if (eye.distanceTo(was)>Math.max(4,240*dt)) cuts++;
      vel.copy(pos).setY(pos.y+up.x).sub(aim.set(was0.x,was0.y,was0.z)).divideScalar(dt);
    } else vel.set(0,0,0);
    was.copy(eye);was0.x=pos.x;was0.y=pos.y+up.x;was0.z=pos.z;
    const dx=look[0].x-eye.x,dy=look[1].x-eye.y,dz=look[2].x-eye.z,q=shock*shock*still;
    // What the look is of; what else the pilot turns to (the sky); and what throws it aside. In angles, so that none of it can jump.
    const own=Math.atan2(dx,dz),rise=Math.atan2(dy,Math.hypot(dx,dz)),g=follow(gaze,gaze.to,dt,gaze.time);
    // The way round to the sky is chosen once, while one of the two is all there is: else it would turn over as the other passes behind.
    let round=turnTo(own,gaze.yaw);
    if (g>.004 && g<.996) while (Math.abs(round-gaze.round)>Math.PI) round+=Math.sign(gaze.round-round)*2*Math.PI;
    gaze.round=round;
    bare.yaw=own+round*g;bare.pitch=lerp(rise,gaze.pitch,g);
    yaw=bare.yaw+(Math.sin(clock*37)*q*.0075+Math.sin(clock*.71)*.0028*still)+Math.sin(clock*41)*blow.jolt*.011*still+blow.turn;
    pitch=clamp(bare.pitch+(Math.sin(clock*43+2)*q*.007+Math.sin(clock*.97)*.0023*still)+Math.sin(clock*47+1)*blow.jolt*.013*still-blow.drop*.006,-1.35,1.35);
    if (Math.abs(camera.fov-lens.x)>1e-3) {camera.fov=lens.x;camera.updateProjectionMatrix();}
    const h=Math.tan(camera.fov*Math.PI/360),pose=ship.update(dt,{look:{yaw,pitch},speed:vel,w:h*camera.aspect,h});
    camera.up.set(0,1,0);camera.position.copy(eye);
    camera.rotation.set(pitch,yaw+Math.PI,-pose.roll-(Math.sin(clock*.47)*.0045+Math.sin(clock*31)*q*.006)*still);
    camera.updateMatrixWorld();
    heli?.about(eye,pose);
    fresh=false;
  }
  const was0={x:0,y:0,z:0},bare={yaw:0,pitch:0}; // the look without what shakes it
  /** How a place {x,y,z,r} lies to an eye: the way to it, and how much more of the picture its breadth takes. */
  const bearing=(p,x,z)=>{const dx=p.x-x,dz=p.z-z,far=Math.hypot(dx,dz);return {yaw:Math.atan2(dx,dz),far,half:Math.atan2(p.r ?? 5,Math.max(1,far))};};
  /** Is that place hidden from there by a house that stands? `solid` ones are never taken to be: what is there may move, or tower over it. */
  const behind=(p,x,y,z,far)=>!p.solid && far>50 && Boolean(view.raycast(x,y,z,(p.x-x)/Math.hypot(p.x-x,p.y-y,p.z-z),(p.y-y)/Math.hypot(p.x-x,p.y-y,p.z-z),(p.z-z)/Math.hypot(p.x-x,p.y-y,p.z-z),Math.hypot(p.x-x,p.y-y,p.z-z)-9));
  /** A look aside from over this place at the part of the town that stands as it stood, with none of `parts` in the picture, for as long as
   *  they are given back: {y,yaw,pitch}, or null where there is none. What lies deeper than the picture's lower edge is not in it: where
   *  much is wrecked all about, it rises until that is so. A few rays at a time. */
  function* level(parts) {
    const half=Math.atan(Math.tan(lens.x*Math.PI/360)*camera.aspect)+.09,deep=lens.x*Math.PI/360*1.06+.03,base=here(),low=Math.max(base.y,roofs.need(base.x,base.z)+4);
    let best=null;
    for (const rise of [0,7,16,28,44,64,88,116]) {
      const y=low+rise,tilt=-.055-rise*.0015,edge=Math.tan(tilt-deep),list=parts.map(p=>({p,...bearing(p,base.x,base.z),shut:null})).filter(({p,far})=>p.y+(p.r ?? 0)-y>edge*(far+(p.r ?? 0)));
      for (let k=0;k<24;k++) {
        const turn=(k%2?-1:1)*Math.ceil(k/2)*Math.PI/12,a=yaw+turn;
        let cost=Math.abs(turn)*.3+rise*.022;
        if (best && cost>=best.cost) continue;
        let open=true;
        for (const q of list) if (Math.abs(turnTo(a,q.yaw))<half+q.half) {if (q.shut===null) {q.shut=behind(q.p,base.x,y,base.z,q.far);yield;}if (!q.shut) {open=false;break;}}
        if (!open) continue;
        // And there has to be something to see: houses, and none of them right before the door.
        let town=0,near=0;
        for (const u of [-.8,-.4,0,.4,.8]) for (const o of [-.065,.035,.105]) {const e=o+tilt,b=a+u*half,h=view.raycast(base.x,y,base.z,Math.sin(b)*Math.cos(e),Math.sin(e),Math.cos(b)*Math.cos(e),900);if (h) {if (h.t<38) near++;else town++;}}
        yield;
        if (town<5 || near>2) continue;
        cost+=(15-town)*.05+near*.25;
        if (!best || cost<best.cost) best={y,yaw:a,pitch:tilt,cost,level:true};
      }
      if (best && best.cost<rise*.022+.5) break;
    }
    return best;
  }
  /** A look up at nothing but sky from over this place, for as long as the town is given back beneath it: {y,yaw,pitch}. A few rays at a time. */
  function* skyward(parts) {
    const half=lens.x*Math.PI/360,least=half+.13,sides=half*camera.aspect*1.1,base=here();
    let best=null;
    for (const rise of [0,9,20,34,52,76,110]) for (const lift of [.05,.22,.42]) {
      const y=Math.max(base.y,roofs.need(base.x,base.z)+4)+rise;
      for (let k=0;k<12;k++) {
        const turn=(k%2?-1:1)*Math.ceil(k/2)*Math.PI/6,a=yaw+turn,tilt=least+lift,cost=rise*.045+lift*2.4+Math.abs(turn)*.5;
        if (best && cost>=best.cost) continue;
        // Nor what is to come back beneath it, or is there now and is no house.
        let open=!parts.some(p=>{const dx=p.x-base.x,dz=p.z-base.z;return Math.atan2(p.y-y,Math.hypot(dx,dz))>tilt-half-.07 && Math.abs(turnTo(a,Math.atan2(dx,dz)))<sides*1.5+.08;});
        if (!open) continue;
        for (const u of [0,-1,1,-.5,.5]) {const e=tilt-half-.04-Math.abs(u)*.03,b=a+u*sides;if (view.raycast(base.x,y,base.z,Math.sin(b)*Math.cos(e),Math.sin(e),Math.cos(b)*Math.cos(e),1500)) {open=false;break;}}
        yield;
        if (open) best={y,yaw:a,pitch:tilt,cost};
      }
      if (best && rise*.045>best.cost) return best;
    }
    return best ?? {y:Math.max(base.y,roofs.need(base.x,base.z))+130,yaw,pitch:least+.6,cost:9};
  }
  function* away(parts) {return (yield* level(parts)) ?? (yield* skyward(parts));}
  let turning=null;
  const box=new THREE.Vector3();
  return {
    survey,update,frame,ship,
    /** How often the picture has jumped: never, or something is wrong. */
    get cuts() {return cuts;},
    get stands() {return stands;},get legs() {return legs;},get at() {return at;},get riding() {return Boolean(leg || thinking);},/** Where it goes to is not settled yet. */get choosing() {return Boolean(thinking);},get position() {return pos;},get speed() {return vel;},
    /** Seconds until it is where it flies to. */
    get left() {return leg?leg.seconds-leg.t:thinking?3:0;},
    get yaw() {return yaw;},get pitch() {return pitch;},
    /** A step or a blow is felt: less, the further off. */
    jolt(force,d=180) {if (!calm) {joltV-=force*clamp(130/Math.max(60,d),.2,1.6)*1.5;ship.rattle(clamp(force*30/Math.max(60,d),0,.6));}},
    shock(k) {if (!calm) {shock=Math.min(1,Math.max(shock,k));ship.rattle(k*.7);}},
    widen(deg) {wide=Math.max(wide,deg);},
    /** It is struck (ship.js knock): k how hard, side 1 at the tail, from {x,z}: where the blow came from. Nothing it is thrown into: as far as there is room. */
    knock({k=1,side=1,gust=false,from}) {
      const p=here(),l=Math.hypot(p.x-from.x,p.z-from.z) || 1,dx=(p.x-from.x)/l,dz=(p.z-from.z)/l,wall=view.raycast(p.x,p.y-2,p.z,dx,0,dz,CLEAR+6),below=p.y-Math.max(top(p.x,p.z),top(p.x+dx*3,p.z+dz*3));
      const did=ship.knock({k,side,gust,room:clamp(Math.min(((wall?.t ?? 99)-CLEAR)/3,(below-6)/6),.12,1)});
      if (did) {blown.x=dx;blown.z=dz;}
      return did;
    },
    /** At its beginning. stay: the picture goes on from where it is (Try Again); else the next one is a first one. */
    reset({stay=false}={}) {at=0;leg=thinking=null;parked=false;wide=upTo=asked=over=watch=hidden=soon=pace=stuck=0;tight=false;lastS=null;alt=null;turning=null;if (stay) {pos.y+=up.x;up.x=up.v=0;} else {fresh=true;jolt=joltV=shock=clock=up.x=up.v=0;gaze.x=gaze.v=gaze.to=0;ship.reset();}},
    /** Seconds something has stood between, and a place that is better until it comes on to the next stand. */
    get hidden() {return leg || thinking || parked?0:hidden;},
    /** Seconds it has been foreseen that something will. */
    get soon() {return leg || thinking || parked?0:soon;},
    /** The monster is too near, and the next stand does not show it yet. */
    get tight() {return !leg && !thinking && !parked && tight && stuck>0;},
    shift(p,m) {const lost=hidden>.6;alt={...stands[at],...p};fly(alt,{m,pace:lost?PACES.quick:PACES.ride,seconds:lost?2.4:3.6});},
    /** How much of a picture from there to a place is a roof or a wall close by, 0..1. And how much of the straight way to p (from q) loses sight of the monster at m, 0..1. */
    crowd:(x,y,z,to)=>crowded(x,y,z,to)/6,
    blind(p,m,q=here()) {const f=figure();let n=0;for (const k of [.2,.4,.6,.8]) if (sees(lerp(q.x,p.x,k),lerp(q.y,p.y,k),lerp(q.z,p.z,k),m.x,m.y+f.tall*.66,m.z)<.3) n++;return n/4;},
    /** Where it is, or will be in a moment. */
    get goal() {return leg?leg.to:thinking?thinking.to:camera.position;},
    /** The way from one place to another as it would be flown (go), a bow a step: {lift,unseen,seconds}. */
    trial:(from,to,{pace:p=PACES.ride,seconds=0,strip=null,sight=null}={})=>passage({from,to,pace:p,seconds,need:keeps(null,strip),tight:roofs.tight,worth:blind(sight)}),
    /** Flies to a place and stays there. */
    go(p,options={}) {fly(p,{...options,still:true});},
    /** Flies to the first stand; the round goes on from there. */
    home(m,options={}) {at=0;alt=null;fly(stands[0],{m,...options});},
    /** Aside, with the look at the town that still stands as it stood (only where there is none of it, into the open sky): true once nothing
     *  of parts [{x,y,z,r,solid}] is to be seen. */
    up(parts) {
      if (!turning) {turning={search:away(parts),goal:null,late:0};canopy.forget();}
      if (!turning.goal) {
        for (const end=performance.now()+4;performance.now()<end;) {const r=turning.search.next();if (r.done) {turning.goal=r.value;break;}}
        if (!turning.goal) return false;
        const {y,yaw:a,pitch:p}=turning.goal;
        gaze.yaw=a;gaze.pitch=p;gaze.to=1;gaze.time=1.15;
        fly({x:pos.x,y,z:pos.z},{pace:PACES.quick,seconds:1.6,bows:[[0,1]],still:true});
      }
      if (gaze.x<.985 || Math.abs(pitch-turning.goal.pitch)>.05) return false;
      if (!turning.goal.level) return !this.sees(parts);
      const e=camera.position,shows=p=>this.sees([p],p.r ?? 0) && !behind(p,e.x,e.y,e.z,Math.hypot(p.x-e.x,p.z-e.z)),clear=!parts.some(shows);
      // Something shows after all, and not only until it is there: then it looks elsewhere, with that in mind; and at last it is the sky.
      if (!clear && !leg && !thinking && ++turning.late>20) {
        const again=(turning.again ?? 0)+1;for (const p of parts) if (shows(p)) p.solid=true;
        turning={search:again>2?skyward(parts):away(parts),goal:null,late:0,again};
      }
      return clear;
    },
    /** Is anything of these places {x,y,z}, `high` metres tall and as wide, in the picture (whatever stands before it)? */
    sees(places,high=0) {
      camera.updateMatrixWorld();
      for (const p of places) for (const h of [0,.5,1]) for (const [a,b] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) {box.set(p.x+a*high*.6,p.y+high*h,p.z+b*high*.6).project(camera);if (box.z<1 && Math.abs(box.x)<1.05 && Math.abs(box.y)<1.05) return true;}
      return false;
    },
    /** Back again, onto what the picture is of. after: seconds. */
    down(time=1.7) {turning=null;gaze.to=0;gaze.time=time;},
    get gazing() {return gaze.x;},
    /** It looks at the town meanwhile, not into the sky. */
    get level() {return Boolean(turning?.goal?.level);},
    /** What the look comes back to is m from now on: only while it is elsewhere, and there it stays as it is. */
    onto(m) {const f=figure();if (gaze.to) {gaze.yaw=bare.yaw;gaze.pitch=bare.pitch;gaze.x=1;gaze.v=0;}[m.x,m.y+f.tall*f.middle,m.z].forEach((v,i)=>{look[i].x=v;look[i].v=0;});},
    /** Behind the loading screen only: at a place at once. */
    post(p) {pos.set(p.x,p.y,p.z);leg=thinking=null;up.x=up.v=upTo=asked=over=0;fresh=true;ship.reset();},
    /** Behind the loading screen, and for the first stand while it is flown to: there, looking its way. */
    hold(m) {this.reset();pos.copy(stands[0]);frame(.016,m,{seek:false});fresh=true;},
  };
}
