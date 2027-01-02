// From the choosing to the first stand in one unbroken picture: round the building and out to where the ground is cracked while the
// player chooses; then down to a helicopter that waits by the building or on its roof, across to it, in at its open side, and away to
// where the monster comes. The ways are worked out in flight.js; here is what they are flown with, and the place the helicopter waits.
// The player stays in it from then on: at the end its own way goes over into that of the stand (stand.js), with nothing seen of it.
import * as THREE from 'three';
import {SITS,aboard,bearing,createDescent,createFlight,createTour,cruise,ease,film,lift,turnTo} from './flight.js';
import {LEAN,MAST,ROTOR,SEAT,WATCH,createHelicopter} from './helicopter.js';
import {PACES,planned} from './passage.js';
import {follow} from './ship.js';
import {createRoofs} from './roofs.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k;
/** The eyes of someone standing; how far from the machine they come down; the pictures' widths, degrees. */
const EYES=1.68,OFF=7.4,WIDE={tour:46,ground:58,flight:56};
/** Seconds: across to it and in; before the flight's end that the picture begins to go over into the stand's, and that the ground breaks. */
const CROSS=5.6,JOIN=2.6,BREAK=2.2;
/** In a hurry: how many times as fast the crossing and the flight go; the seconds the machine flies ahead when the player is still in the air. */
const HURRY={cross:2.2,flight:3.6,ahead:4.4};
/** No further up than this in a hurry, radians: the roofs stay in the picture. */
const UPMOST=.2;

/**
 * Across to it, up into it and round to face out of the door again: a film in the machine's own measures, {x left,y up,z ahead,yaw,pitch}
 * with yaw 0 its own way ahead. steps: how much the walk is felt, 0 none.
 */
export function createCrossing({from=OFF,seconds=CROSS,steps=1,step=.05}={}) {
  const marks=[[from,EYES,LEAN[2]],[2.1,EYES,LEAN[2]],[1.5,1.8,LEAN[2]],[.95,1.87,-.12],[.55,1.83,-.12],SEAT],curve=new THREE.CatmullRomCurve3(marks.map(p=>new THREE.Vector3(...p)),false,'centripetal'),n=Math.round(seconds/step),list=[];
  for (let i=0;i<=n;i++) {
    const u=i/n,k=cruise(u,.28),p=curve.getPointAt(k),walking=Math.max(0,1-Math.abs(u-.36)/.34);
    // It is looked at until the door is reached; then the eye goes round by the front seats and out over the left side.
    const turn=ease((u-.5)/.48),yaw=lerp(-Math.PI/2,SITS,turn),pitch=lerp(-.05,-.1,turn)-.16*Math.sin(Math.PI*clamp((u-.36)/.34,0,1));
    list.push({x:p.x,y:p.y+Math.abs(Math.sin(u*seconds*5.9))*.026*walking*steps,z:p.z,yaw,pitch});
  }
  return film(list,step);
}

export function createBoarding({scene,camera,arena,canopy,effects,world,calm=false,roofs=createRoofs({arena}),heli=createHelicopter(scene)}) {
  const {view}=arena,{need,wide}=roofs,CELL=5,q=new THREE.Quaternion(),p3=new THREE.Vector3(),look=new THREE.Vector3(),hint={x:0,y:0,z:0};
  let place=null,pad=null,tour=null,crossing=null,flight=null,down=null,phase='',t=0,at=0,held=null,shown=0,dust=0,facts={},over=null,rate=1,hurried=false,dash=null;
  const p4=new THREE.Vector3(),q2=new THREE.Quaternion(),rot=new THREE.Euler(0,0,0,'YXZ');

  const own=(x,z)=>view.colliders(x,z,8).some(c=>!c.gone && c.kind!=='building' && Number.isFinite(c.x) && Math.hypot(c.x-x,c.z-z)<ROTOR+1.4+(c.r ?? 1));
  /** Can it stand here, and with which way ahead can its left side be walked up to? {y,yaws} or null. */
  function fits(x,z,roof) {
    const g=arena.topAt(x,z);
    if (!g || g.water || g.roof!==roof) return null;
    for (const [d,n,over] of [[2.4,6,.35],[4.8,10,.5],[ROTOR+1.2,14,1.1],[ROTOR+3,14,2.6]]) for (let k=0;k<n;k++) {
      const h=arena.topAt(x+Math.cos(k/n*6.283)*d,z+Math.sin(k/n*6.283)*d);
      if (!h || h.y>g.y+over || d<5 && (h.y<g.y-over || h.water)) return null;
    }
    if (own(x,z) || canopy.near(x,g.y+MAST,z,ROTOR+.6,5)) return null;
    const yaws=[];
    for (let k=0;k<12;k++) {
      const yaw=k/12*Math.PI*2,h={x,y:g.y,z,yaw};let good=true;
      for (const l of [1.3,3,4.6,6,OFF,OFF+.9]) {const p=aboard(h,[l,0,LEAN[2]]),f=arena.topAt(p.x,p.z);if (!f || f.water || Math.abs(f.y-g.y)>(l<4?.4:.75)) {good=false;break;}}
      if (good && !own(aboard(h,[OFF,0,0]).x,aboard(h,[OFF,0,0]).z) || good && roof) yaws.push(yaw);
    }
    return yaws.length?{y:g.y,yaws}:null;
  }
  /** Where it waits: on the roof of what is to be protected if one can stand there, else in the open near it. A few trials at a time. */
  function* find({x,z,rings,r}) {
    let best=null;
    const take=(px,pz,roof,worth)=>{
      const f=fits(px,pz,roof);
      if (!f) return;
      for (const yaw of f.yaws) {
        // Best with the building behind it as the player stands before it, and its nose not at the houses across.
        const eye=aboard({x:px,y:f.y,z:pz,yaw},[OFF,0,0]),behind=roof?0:Math.cos(turnTo(bearing(eye,{x:px,y:0,z:pz}).yaw,bearing(eye,{x,y:0,z}).yaw)),score=worth+behind*.55;
        if (!best || score>best.score) best={x:px,y:f.y,z:pz,yaw,score,roof};
      }
    };
    const inside=(px,pz)=>rings.some(ring=>{let on=false;for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const [ax,az]=ring[j],[bx,bz]=ring[i];if (az>pz!==bz>pz && px<(bx-ax)*(pz-az)/(bz-az)+ax) on=!on;}return on;});
    if (r>ROTOR+6) {
      const step=Math.max(3.5,r/6);
      for (let a=-r;a<=r;a+=step) for (let b=-r;b<=r;b+=step) if (inside(x+a,z+b)) {take(x+a,z+b,true,2.4-Math.hypot(a,b)/r*.4);yield;}
    }
    if (best) return best;
    for (let d=r+ROTOR+4;d<240;d+=d<90?7:14) {
      const n=Math.max(10,Math.round(d*.42));
      for (let k=0;k<n;k++) {const a=(k+.5*(Math.round(d)%2))/n*6.283;take(x+Math.cos(a)*d,z+Math.sin(a)*d,false,1.4-Math.abs(d-r-28)*.012);if (k%3===0) yield;}
      if (best && best.score>1.35-Math.max(0,d-r-28)*.012) break;
    }
    return best;
  }

  /** Everything for this place, while it is loaded. building {x,z,r,rings,base,height}; spot {x,y,z} where it will come out; stand {x,y,z}. */
  function* prepare({building,spot,stand}) {
    clear();
    place={building,spot,stand};
    pad=yield* find(building);
    // What the tour asks of the roofs is read a few cells at a time, so that the loading screen goes on moving.
    const far=Math.hypot(spot.x-building.x,spot.z-building.z)+130;
    let n=0;for (let a=-130;a<=far;a+=CELL*2) for (let b=-130;b<=130;b+=CELL*2) {const l=far-130 || 1,ux=(spot.x-building.x)/l,uz=(spot.z-building.z)/l;need(building.x+ux*a-uz*b,building.z+uz*a+ux*b);if (++n%14===0) yield;}
    tour=createTour({building,spot,need:wide});
    yield;
    if (pad) {
      crossing=createCrossing({steps:calm?0:1});
      flight=createFlight({pad,stand,spot:{x:spot.x,y:spot.y+24,z:spot.z},seat:SEAT,lean:WATCH,need,protect:{x:building.x,y:building.base+building.height*.5,z:building.z}});
      {const e=flight.at(flight.seconds);place.goal={x:e.x,y:e.y,z:e.z,yaw:e.yaw};}
      const eye=aboard(pad,[OFF,0,LEAN[2]]);
      place.eye={...eye,y:(arena.topAt(eye.x,eye.z)?.y ?? pad.y)+EYES};place.face=aboard(pad,[0,1.6,LEAN[2]]);
      heli.place(pad);heli.power(0,true);
    }
    facts={roof:pad?.roof ?? null,pad:pad && Math.round(Math.hypot(pad.x-building.x,pad.z-building.z)),flight:flight && +flight.seconds.toFixed(1),tour:+tour.seconds.toFixed(0),of:[building.r,building.height].map(Math.round)};
  }

  function put(x,y,z,yaw,pitch,fov,roll=0) {
    camera.up.set(0,1,0);camera.position.set(x,y,z);
    const c=Math.cos(pitch);look.set(x+Math.sin(yaw)*c,y+Math.sin(pitch),z+Math.cos(yaw)*c);camera.lookAt(look);
    if (roll) camera.rotateZ(roll);
    if (Math.abs(camera.fov-fov)>1e-3) {camera.fov=fov;camera.updateProjectionMatrix();}
    camera.updateMatrixWorld();
  }
  const touring=s=>tour.at(s);
  /** The machine and its light: seen from afar already, it idles. */
  function machine(dt,day,sun) {
    if (!pad) return;
    // Until it takes off it stands on its pad, wherever the stand that is being got ready has had it.
    if (['tour','down','cross'].includes(phase)) heli.place(pad);
    heli.update(dt,day,sun);
    const s=heli.object.position;world.castersNear?.(s.x,s.y+1.5,s.z,9);
  }
  function wash(dt,h,k) {
    // The air it stands on drives the dust out over the ground.
    const g=arena.topAt(h.x,h.z)?.y ?? h.y,over=h.y-g;
    if (over>16) return;
    for (dust+=dt*26*k*(1-over/16);dust>1;dust--) {const a=Math.random()*6.283,v=7+Math.random()*6;effects.smoke({x:h.x+Math.cos(a)*3.4,y:g+.25,z:h.z+Math.sin(a)*3.4,vx:Math.cos(a)*v,vy:.3+Math.random()*.6,vz:Math.sin(a)*v,size:.6,sizeEnd:2.6+Math.random()*1.6,r:.47,g:.45,b:.41,alpha:.13,life:.9+Math.random()*.7,drag:1.7,spin:Math.random()-.5,wind:.3,fadeIn:.12});}
  }

  function clear() {
    phase='';t=0;rate=1;hurried=false;place=pad=tour=crossing=flight=down=held=dash=null;shown=dust=0;heli.show(false);
  }
  return {
    heli,prepare,clear,need,
    get pad() {return pad;},get phase() {return phase;},get facts() {return facts;},get tour() {return tour;},get flight() {return flight;},
    /** 0 the building … 1 the spot: which of the two the picture is of now. */
    get near() {return shown;},
    /** The first picture while the player chooses, for the arrival to come down to. */
    get first() {return touring(0);},
    /** Back to the choosing, from its beginning. */
    rest() {phase='tour';t=at=0;rate=1;hurried=false;dash=null;heli.casts(true);down=held=null;shown=0;heli.show(Boolean(pad));if (pad) {heli.place(pad);heli.power(0,true);}this.look();},
    look(s=at) {const p=touring(s);shown=p.near;put(p.x,p.y,p.z,p.yaw,p.pitch,WIDE.tour);},
    /** For the rehearsal: the picture at k 0..1 of the whole way, everything of it in the scene. */
    glance(k) {
      heli.show(Boolean(pad));
      if (!flight || k<.34) {this.look(tour.seconds*k/.34);return;}
      if (k<.5) {const e=place.eye;put(e.x,e.y,e.z,bearing(e,place.face).yaw,-.05,WIDE.ground);return;}
      const h=flight.at((k-.5)*2*flight.seconds);heli.place(h);heli.at(SEAT,hint);put(hint.x,hint.y,hint.z,h.yaw+h.off,h.pitch,WIDE.flight);
    },
    /** PLAY: from the picture as it is now. */
    start() {
      const c=camera.position,d=camera.getWorldDirection(p3),from={x:c.x,y:c.y,z:c.z,yaw:Math.atan2(d.x,d.z),pitch:Math.asin(clamp(d.y,-1,1))};
      phase='down';t=0;
      down=pad?createDescent({from,to:place.eye,face:place.face,need}):createDescent({from,to:place.stand,face:{x:place.spot.x,y:place.spot.y+24,z:place.spot.z},need});
      held=null;
      // While the one way goes over into the other it keeps off the roofs as well.
      const e=[];for (let i=0;i<=30;i++) {const s=touring(at+i*.1),p=down.at(i*.1),k=ease(i*.1/2.6),clear=q=>q.y>=need(q.x,q.z)-.5;e.push(clear(s) && clear(p)?Math.max(0,need(lerp(s.x,p.x,k),lerp(s.z,p.z,k))-lerp(s.y,p.y,k)):0);}
      over=e.some(v=>v>0)?film(lift(e.map((_,i)=>({x:i,z:0,y:0,yaw:0})),i=>e[i],{reach:8}).map((p,i)=>({y:p.y*ease(i/9)*(1-ease((i-20)/10)),yaw:0})),.1):null;
    },
    get seconds() {return down?down.seconds+(pad?crossing.seconds+flight.seconds:0):0;},
    /** Seconds until the ground breaks open. */
    get left() {
      if (phase==='down') return down.seconds-t+(pad?crossing.seconds+flight.seconds:0)-BREAK;
      if (phase==='cross') return crossing.seconds-t+flight.seconds-BREAK;
      if (phase==='dash') return 0;
      return phase==='fly'?flight.seconds-t-BREAK:phase==='tour'?Infinity:0;
    },
    /** How loud its blades are to the ear, 0..1. */
    get rotor() {return phase==='down'?pad?ease((t/down.seconds-.45)/.5)*.8:0:phase==='tour'?0:1;},
    /** Each frame. settle(dt): puts the picture where the stand has it (stand.frame). day: how light it is. Returns true once it is there. */
    update(dt,{settle,day=1,sun=null}={}) {
      // In a hurry the same way is flown faster, and as fast as ever only at its very end: it gathers and loses its haste like any speed.
      const fast=!hurried?1:phase==='cross'?HURRY.cross:phase==='fly'?1+(HURRY.flight-1)*ease((flight.seconds-t)/4.5):1;
      rate+=(fast-rate)*Math.min(1,dt*4);
      t+=dt*rate;machine(dt,day,sun);
      if (phase==='tour') {at=t;this.look();return false;}
      if (phase==='down') {
        const p=down.at(t),s=touring(at+t),k=ease(t/2.6),fov=lerp(WIDE.tour,pad?WIDE.ground:WIDE.tour,ease(t/down.seconds));
        // The way it was going goes over into the way down, rather than stopping.
        const x=lerp(s.x,p.x,k),y=lerp(s.y,p.y,k)+(over?over.at(t).y:0),z=lerp(s.z,p.z,k);
        put(x,y,z,s.yaw+turnTo(s.yaw,p.yaw)*k,lerp(s.pitch,p.pitch,k),fov);
        shown=0;
        if (!pad) return this.join(down.seconds-t,settle,dt); // nowhere for a machine to stand: straight to the stand
        if (t>=down.seconds) {t-=down.seconds;phase='cross';}
        return false;
      }
      if (phase==='cross') {
        const p=crossing.at(t),e=aboard(pad,[p.x,0,p.z]),floor=lerp(pad.y,place.eye.y-EYES,clamp((p.x-1.6)/5,0,1));
        put(e.x,floor+p.y,e.z,pad.yaw+p.yaw,p.pitch,lerp(WIDE.ground,WIDE.flight,ease(t/crossing.seconds)));
        heli.power(ease((t-crossing.seconds+2.2)/1.5));wash(dt,pad,.35+.65*ease((t-3)/2));
        if (t>=crossing.seconds) {t-=crossing.seconds;phase='fly';}
        return false;
      }
      if (phase==='fly') {
        if (!flight) return true;
        const h=flight.at(t),k=ease(t/1.1);
        heli.place(h);heli.power(1);wash(dt,h,1);
        heli.at(SEAT.map((s,i)=>lerp(s,WATCH[i],h.out)),hint);
        // From how it sat as it came in to how it looks out in flight.
        const yaw=h.yaw+lerp(SITS,h.off,k),pitch=lerp(-.1,h.pitch,k),left=flight.seconds-t;
        put(hint.x,hint.y,hint.z,yaw,pitch,WIDE.flight,-h.bank*.45);
        return this.join(left,settle,dt);
      }
      if (phase==='dash') return this.dashing(dt,settle);
      return true;
    },
    /** The last of it goes over into the picture the stand has. */
    join(left,settle,dt) {
      if (!settle || left>JOIN) return false;
      const k=ease(1-Math.max(0,left)/JOIN),fov=camera.fov;
      p3.copy(camera.position);q.copy(camera.quaternion);p4.copy(heli.object.position);q2.copy(heli.object.quaternion);
      settle(dt);
      if (pad) this.ship(k);
      camera.position.lerpVectors(p3,camera.position,k);q.slerp(camera.quaternion,k);camera.quaternion.copy(q);
      camera.fov=lerp(fov,camera.fov,k);camera.updateProjectionMatrix();camera.updateMatrixWorld();
      if (left>0) return false;
      phase='';
      return true;
    },
    /** The machine between its own way (p4, q2) and where the stand has it, k of the way over. */
    ship(k) {const o=heli.object;o.position.lerpVectors(p4,o.position,k);q2.slerp(o.quaternion,k);o.quaternion.copy(q2);o.updateMatrixWorld();},
    /** The player still in the air when they are in a hurry: the machine takes off by itself and is there first, and the picture comes after it
     *  over the roofs, in at its far door and through to the seat. */
    dashing(dt,settle) {
      const c=dash,T=c.way.seconds+c.last,u=clamp(t/c.ahead,0,1),h=flight.at(ease(u)*flight.seconds);
      heli.place(h);heli.power(1);wash(dt,h,1);p4.copy(heli.object.position);q2.copy(heli.object.quaternion);
      settle(dt);this.ship(ease((t-c.ahead+1.6)/1.5));
      // The end of the way moves with the seat, a little: it hangs there and is not nailed to the sky.
      const w=c.way.film.at(Math.min(t,c.way.seconds)),e=ease((t-c.way.seconds+.9)/(c.last+.9)),k=ease(t/T),o=heli.object.position,end=camera.position;
      p3.set(w.x+(end.x-c.gate.x)*e,w.y+(end.y-c.gate.y)*e,w.z+(end.z-c.gate.z)*e);
      // First after the machine, then past it to where the monster stands; not up after it as it climbs, for there is only sky.
      const to=ease((t-T*.42)/(T*.34)),head=bearing(p3,{x:lerp(o.x,place.spot.x,to),y:lerp(o.y+1.4,place.spot.y+26,to),z:lerp(o.z,place.spot.z,to)}),yaw=follow(c.yaw,c.yaw.x+turnTo(c.yaw.x,head.yaw),dt,.62),pitch=follow(c.pitch,Math.min(head.pitch,UPMOST),dt,.62),z=ease((t-T+1.4)/1.4),fov=camera.fov;
      q.setFromEuler(rot.set(pitch,yaw+Math.PI,0));q.slerp(camera.quaternion,z);camera.quaternion.copy(q);camera.position.copy(p3);
      camera.fov=lerp(c.from.fov,fov,k);camera.updateProjectionMatrix();camera.updateMatrixWorld();
      if (t<T) return false;
      phase='';
      return true;
    },
    /** The rest of it as fast as it can be flown. speed {x,y,z}: how the picture moves now. Seconds until it is there. */
    hurry(speed) {
      if (hurried || !['down','cross','fly'].includes(phase)) return this.rest_;
      hurried=true;
      if (phase==='down' && pad && t<down.seconds-1.3) {
        const c=camera.position,d=camera.getWorldDirection(p3),side=aboard({...place.goal,yaw:place.goal.yaw},[-13,WATCH[1]+.1,WATCH[2]]),from={x:c.x,y:c.y,z:c.z,yaw:Math.atan2(d.x,d.z),pitch:Math.asin(clamp(d.y,-1,1)),fov:camera.fov};
        // To a place level with its far door, and from there straight in.
        const way=planned({from,to:side,v:speed,need,tight:roofs.tight,pace:PACES.dash,seconds:3.6,bows:[[0,1],[.12,1],[-.12,1]]});
        dash={from,yaw:{x:from.yaw,v:0},pitch:{x:from.pitch,v:0},way,gate:side,last:1.5,ahead:Math.min(HURRY.ahead,way.seconds)};phase='dash';t=0;rate=1;
      }
      return this.rest_;
    },
    /** Seconds the rest takes at the pace it has. */
    get rest_() {
      if (phase==='dash') return dash.way.seconds+dash.last-t;
      const fly=pad?flight.seconds/(hurried?HURRY.flight*.8:1):0,over_=pad?crossing.seconds/(hurried?HURRY.cross:1):0;
      return phase==='down'?down.seconds-t+over_+fly:phase==='cross'?(crossing.seconds-t)/rate+fly:phase==='fly'?(flight.seconds-t)/(hurried?HURRY.flight*.7:1):0;
    },
    get hurried() {return hurried;},
    /** While it hangs at its stands: its engine, its light, and what it blows about. */
    hover(dt,{day=1,sun=null}={}) {heli.update(dt,day,sun);const s=heli.object.position;wash(dt,{x:s.x,y:s.y,z:s.z},.8);},
    /** At once at the end of it: for the look tools' stills, and behind the loading screen. */
    skip() {phase='';hurried=false;dash=null;heli.show(true);heli.power(1,true);},
  };
}
