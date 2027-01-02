// The monster as the game plays it: it walks the road the round has worked out (round.js), turns to what it is about to do, and what
// its feet, claws, tail and breath touch is handed to the town (wrecking.js). How it moves is the creature's own (creature/).
import {ringGap} from '../../world/destruction.js';
import {DRY} from './creature/material.js';
import {UNDER} from './emerge.js';
import {worthOf} from './wrecking.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=k=>k*k*(3-2*k),turnTo=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const SUNK=54,RISEN=3; // metres it is under when it starts from water; how far before its road it stands up in it
export const GATE=62; // metres it comes before its road begins: out from behind what stands there

/** The ways a body could fall from a place, each with what stands under it: {yaw,cost,high}, high: the highest of that. */
export function fallsFrom(wrecking,{x,z},length=64,width=12) {
  const costs=[];
  for (let k=0;k<24;k++) {
    const yaw=k/24*Math.PI*2,sx=Math.sin(yaw),cz=Math.cos(yaw);
    let cost=0,high=0;
    for (const e of wrecking.about(x+sx*length/2,z+cz*length/2,length*.62)) {
      let gap=Infinity;
      for (let d=6;d<=length;d+=6) gap=Math.min(gap,ringGap(e.ring,x+sx*d,z+cz*d));
      if (gap<width) {cost+=worthOf(e);high=Math.max(high,e.height);}
    }
    costs.push({yaw,cost,high});
  }
  return costs;
}

export function createGiant({creature,view,ground,wrecking,destruct,effects,eye,hooks}) {
  const at={x:0,y:0,z:0,yaw:0,dx:0,dz:1},look={x:0,y:0,z:0};
  let way=null,round=null,s=-GATE,turn=0,want=null,plan=null,fire=0,fireClock=0,walked=0,trodden=0,landing=null,clock=0,gate=GATE,deep=false,foam=0,told=null,hurls=1,lying=0,settle=0;
  const height=(x,z)=>{
    // It wades, and it does not climb what it has knocked down: the ground itself, never under a river's bed by more than its knees.
    const g=ground(x,z)?.y ?? at.y,w=view.waterAt(x,z);
    const bed=w && w.y-g>12?w.y-12:g;
    if (!deep) return bed;
    // By the place and not by the time: a foot comes down where it will stand.
    const p=way.at(0),d=(x-p.x)*p.dx+(z-p.z)*p.dz;
    return d<-RISEN?bed-SUNK*smooth(clamp((-RISEN-d)/(gate-RISEN)/.8,0,1)):bed;
  };
  /** The road as far as it goes, and straight on at either end. */
  function along(d) {
    const p=way.at(d),over=d<0?d:d>way.length?d-way.length:0;
    return over?{...p,x:p.x+p.dx*over,z:p.z+p.dz*over}:p;
  }
  const bearing=p=>Math.atan2(p.x-at.x,p.z-at.z);

  creature.onStep=e=>{
    const far=Math.hypot(e.x-eye().x,e.z-eye().z);
    wrecking.footfall(e,at);
    hooks.step(e,far);
  };
  creature.onStrike=e=>{
    wrecking.struck(e);
    if (plan?.fall && Math.hypot(plan.target.x-e.x,plan.target.z-e.z)<plan.target.r+e.r+9) plan.fall.release();
    hooks.strike(e);
  };
  creature.onLand=e=>{landing=e;lying=settle=0;hooks.land(e);};

  /** It finishes one movement before it begins the next: what it was told waits for that a moment. */
  function tell(name,opts={}) {told=creature.act(name,opts)?null:{name,opts,left:2};}
  const arm=side=>side<0?'R':'L'; // its own: positive is its left, as yaw turns
  /** What an act of the round's looks like. */
  function act({name,seconds,side=1,big:big_=null}) {
    if (name==='breath') {
      // It draws breath at the player's face, and spends it on the street between.
      const big=big_ ?? (Math.random()<.6?wrecking.grand(at,eye()):null),b=bearing(eye()),spread=.32+Math.random()*.25,a=b+(Math.random()<.5?-1:1)*spread,r=98+Math.random()*34;
      const spot=big ?? wrecking.about(at.x+Math.sin(a)*r,at.z+Math.cos(a)*r,24)[0],x=spot?.x ?? at.x+Math.sin(a)*r,z=spot?.z ?? at.z+Math.cos(a)*r;
      plan={name,target:{x,y:(ground(x,z)?.y ?? at.y)+(spot?spot.height*.5:1),z},sweep:Math.random()<.5?-1:1,t:0,fired:0,house:big,fall:null,burnt:null};
      want=b;
      tell('breath',{target:plan.target,inhale:seconds,seconds:3});
    } else if (name==='swipe') {
      const target=wrecking.beside(at,creature.reach+8),b=bearing(eye());
      // Its back comes round to the player as it goes for something.
      let goal=target?bearing(target):b+(Math.random()<.5?-1:1)*2;
      const off=turnTo(b,goal),least=2.25;
      if (Math.abs(off)<least) goal=b+Math.sign(off || 1)*least;
      want=goal;
      plan={name,target:target ?? null,fall:null,t:0,next:2.3,blows:0,side:target?Math.sign(turnTo(goal,bearing(target))) || 1:1};
      // A house falls to the first blow; of a tower the claws tear out what they strike, and the tail brings down what is left.
      if (target && !wrecking.great(target)) {const dx=target.x-at.x,dz=target.z-at.z,l=Math.hypot(dx,dz) || 1,cross=-plan.side;plan.fall=wrecking.prepare(target,{dx:dx/l*.6+dz/l*cross*.8,dz:dz/l*.6-dx/l*cross*.8,y:target.base+Math.min(target.height*.62,30),r:7,h:12,speed:12,by:'claw'});}
    } else if (name==='lunge') {want=null;plan={name,t:0};}
    else if (name==='hurl') {
      // It turns a little aside to wrench something loose, and comes round with it.
      const target=wrecking.beside(at,creature.reach+10),b=bearing(eye()),off=target?turnTo(b,bearing(target)):0;
      hurls=-hurls;
      plan={name,t:0,side:target?Math.sign(off) || 1:hurls,done:false};
      want=b+clamp(off,-.5,.5);
    } else if (name==='charge') {want=null;tell('roar');plan={name,t:0};}
    else if (name==='roar') {want=bearing(eye());tell('roar');plan={name,t:0};}
  }
  function leave() {
    if (plan?.fall) plan.fall.release();
    plan?.burnt?.release();
    want=plan=told=null;
  }
  function stagger({side=0,weak,seconds}) {
    leave();
    creature.stop();
    // In the chest or a knee it goes down on one hand; in the back it is thrown across its own feet; its own missile's fire only rocks it.
    if (weak==='back' || weak==='rock') creature.act('stagger',{side:arm(side),strength:weak==='back'?1.35:1,seconds});
    else creature.act('buckle',{side:weak==='kneeL'?'L':weak==='kneeR'?'R':arm(Math.random()<.5?-1:1)});
  }

  /** Water does not burn: it boils up white. */
  function steam(x,y,z) {
    const R=Math.random;
    for (let k=0;k<9;k++) effects.smoke({x:x+(R()-.5)*13,y:y+.4,z:z+(R()-.5)*13,vx:(R()-.5)*9,vy:5+R()*10,vz:(R()-.5)*9,size:3+R()*2,sizeEnd:11+R()*8,r:.8,g:.82,b:.84,alpha:.3+.15*R(),life:2.6+R()*2.4,drag:.8,lift:.9,spin:R()-.5,wind:.5,fadeIn:.06});
    effects.glow.fire('breath',x,y+2,z,18,1);
  }

  /** The breath where it goes: from the jaws to what it meets, and what it meets burns. */
  function breathe(dt) {
    if (!creature.firing) {fire=Math.max(0,fire-dt*4);return;}
    fire=Math.min(1,fire+dt*5);
    if (plan?.house) { // what it burns is worked out once it burns, and comes down in the fire
      const e=plan.house,l=Math.hypot(e.x-at.x,e.z-at.z) || 1;
      if (e.deck) { // two spans of a bridge, one after the other
        const was=plan.fired;
        plan.fired+=dt;
        for (const [t,d] of [[.9,0],[1.7,17],[2.4,-15]]) if (was<t && plan.fired>=t) wrecking.bridge(e.x+e.dx*d,e.z+e.dz*d,10,e.dx,e.dz,17);
        if (plan.fired>2.5) plan.house=null;
      } else if (!plan.fired) plan.burnt=wrecking.prepare(e,{dx:(e.x-at.x)/l,dz:(e.z-at.z)/l,y:e.base+Math.min(e.height*.5,18),r:9,h:14,speed:9,by:'fire'});
      if (!e.deck && (plan.fired+=dt)>1.6) {plan.burnt?.release();plan.house=null;}
    }
    const {mouth:m}=creature,aim=plan?.target;
    let dx=m.dx,dy=m.dy,dz=m.dz;
    if (aim) {
      const sweep=Math.sin(clock*1.5)*.2*(plan.sweep ?? 1),ax=aim.x-m.x,az=aim.z-m.z,c=Math.cos(sweep),q=Math.sin(sweep),ay=aim.y-m.y,l=Math.hypot(ax,ay,az) || 1;
      // Where the jaws point first of all: it bends toward what it is after, it does not leave them sideways.
      const tx=(ax*c-az*q)/l,tz=(ax*q+az*c)/l,ty=ay/l,k=clamp(.5+.5*(tx*dx+ty*dy+tz*dz),.15,.6);
      dx+=(tx-dx)*k;dy+=(ty-dy)*k;dz+=(tz-dz)*k;
      const n=Math.hypot(dx,dy,dz) || 1;dx/=n;dy/=n;dz/=n;
    }
    const h=view.raycast(m.x,m.y,m.z,dx,dy,dz,170),reach=h?.t ?? 120,p=effects.particles,v=84,life=clamp(reach/v*1.3,.55,1.9);
    for (let n=Math.round(dt*150*(.5+.5*fire));n>0;n--) {
      const a=Math.random()*dt*v,w=7.5,size=1.5+Math.random()*1.1;
      p.ball({x:m.x+dx*a,y:m.y+dy*a,z:m.z+dz*a,vx:dx*v+(Math.random()-.5)*w,vy:dy*v+(Math.random()-.5)*w,vz:dz*v+(Math.random()-.5)*w,size,sizeEnd:9+Math.random()*6,r:.09,g:.06,b:.045,r2:.13,g2:.115,b2:.1,heat:1.5,alpha:.92,life:life*(.8+Math.random()*.3),drag:.35,lift:1.5,spin:(Math.random()-.5)*4,fadeIn:.03});
    }
    // Its white core, and the light of it on everything about.
    for (let n=Math.round(dt*60);n>0;n--) {const a=Math.random()*16;p.fire({x:m.x+dx*a,y:m.y+dy*a,z:m.z+dz*a,vx:dx*v*.8,vy:dy*v*.8,vz:dz*v*.8,size:2.2,sizeEnd:4.5,r:2.6,g:1.35,b:.42,r2:1.6,g2:.5,b2:.08,alpha:.5*fire,life:.2+Math.random()*.16,fadeIn:.04,core:1});}
    effects.glow.flash(m.x+dx*6,m.y+dy*6,m.z+dz*6,24,.12,[1,.5,.16],1.6);
    if (reach>30) effects.glow.flash(m.x+dx*reach*.6,m.y+dy*reach*.6,m.z+dz*reach*.6,34,.12,[1,.45,.14],1.1);
    if (h && (fireClock-=dt)<=0) {
      fireClock=.15;
      const w=view.waterAt(h.x,h.z);
      if (w && w.y>h.y-.4) steam(m.x+dx*(w.y-m.y)/dy,w.y,m.z+dz*(w.y-m.y)/dy);
      else {
        destruct.ignite(h.x,h.y,h.z,{heat:2.6,reach:7.5,force:true});
        effects.glow.fire('breath',h.x,h.y+2,h.z,26,1);
        for (let k=0;k<4;k++) effects.burn(h.x+(Math.random()-.5)*13,h.y+1,h.z+(Math.random()-.5)*13,5.5,1);
        wrecking.shake(h.x,h.z,16,1);
        wrecking.scorch(h.x,ground(h.x,h.z)?.y ?? h.y,h.z);
      }
    }
    hooks.breath(fire,m);
  }

  function update(dt) {
    clock+=dt;
    if (told && ((told.left-=dt)<0 || creature.act(told.name,told.opts))) told=null;
    if (plan) {
      plan.t+=dt;
      if (plan.name==='swipe' && plan.t>plan.next && !creature.action && plan.blows<3) {
        // It waits for the tower to be ready to fall before it strikes it.
        if (plan.blows===2 && plan.target && !plan.fall && !wrecking.gone(plan.target)) {
          const e=plan.target,dx=e.x-at.x,dz=e.z-at.z,l=Math.hypot(dx,dz) || 1,cross=plan.side;
          plan.fall=wrecking.prepare(e,{dx:dx/l*.6+dz/l*cross*.8,dz:dz/l*.6-dx/l*cross*.8,y:e.base+10,r:7,h:14,speed:12,by:'tail'});plan.wait=plan.t+2.4;
        }
        if (!plan.fall || plan.fall.ready || plan.t>7 && !(plan.wait>plan.t) || plan.blows===1) {
          const side=plan.blows%2?-plan.side:plan.side;
          creature.act(plan.blows===2?'tail':'swipe',{side:arm(side)});
          plan.blows++;plan.next=plan.t+3.1;
        }
      }
      if (plan.name==='hurl' && !plan.done && plan.t>1.75 && creature.act('swipe',{side:arm(plan.side)})) plan.done=true;
    }
    const walking=round.state==='walk' || round.state==='reveal',before=s;
    if (round.state==='walk') s=Math.max(s,round.s);
    const p=along(s);
    const heading=want ?? p.yaw,gap=turnTo(at.yaw,heading),rate=clamp(gap*1.5,-.95,.95);
    // What it leans against gives way before it goes on, and that comes before every other fall.
    if (wrecking.held) destruct.work(3);
    turn+=((wrecking.held?rate*.3:rate)-turn)*Math.min(1,dt*3.2);
    at.yaw+=turn*dt;
    at.x=p.x;at.z=p.z;at.dx=p.dx;at.dz=p.dz;at.y=height(p.x,p.z);
    const e=eye();
    look.x=e.x;look.y=e.y;look.z=e.z;
    creature.update(dt,{x:at.x,z:at.z,yaw:at.yaw,ground:height,look:walking && Math.abs(turnTo(at.yaw,bearing(e)))<1.2?look:null});
    walked+=Math.abs(s-before);
    if (creature.object.visible && !landing) wrecking.limbs(creature.volumes(),at,dt);
    // Down, it settles into what it fell on until nothing of that stands in it.
    else if (landing && (lying+=dt)<6 && (settle-=dt)<=0) {settle=.12;wrecking.graze(creature.volumes(),at);}
    narrow(dt);
    if (walked-trodden>5) {trodden=walked;wrecking.trample(at.x+at.dx*5,at.z+at.dz*5,6.5,at.dx,at.dz);wrecking.bridge(at.x+at.dx*11,at.z+at.dz*11,9,at.dx,at.dz);}
    breathe(dt);
    wade(dt);
  }
  /** Between close walls it draws its arms in before its chest: how near the walls are to either side of it, here and a few steps on. */
  let feel=0;
  function narrow(dt) {
    if ((feel-=dt)>0) return;
    feel=.2;
    const c=Math.cos(at.yaw),q=Math.sin(at.yaw),room=[34,34];
    for (const on of [0,9,20]) {const p=along(s+on);[1,-1].forEach((e,i)=>{for (const up of [24,38]) {const h=view.raycast(p.x,at.y+up,p.z,c*e,0,-q*e,34);if (h) room[i]=Math.min(room[i],h.t);}});}
    creature.tight=room.map(d=>smooth(clamp((26-d)/7,0,1)));
  }
  /** The water it stands in or comes up out of breaks white about it, and runs off it as it rises. */
  function wade(dt) {
    const w=view.waterAt(at.x,at.z),below=w?w.y-at.y:0;
    // Coming up, only what is near the surface is seen through it; standing in it, its legs are.
    creature.sea=deep && below>14?w.y-3-11*smooth(clamp((26-below)/12,0,1)):DRY;
    if (!w || w.y-at.y<2 || (foam-=dt)>0) return;
    foam=.05;
    const under=w.y-at.y,r=under>44?5:under>18?11:8,R=Math.random,rising=deep && s<-RISEN;
    for (let k=0;k<(rising?8:1);k++) {
      const a=R()*6.283,v=2+R()*4;
      effects.smoke({x:at.x+Math.cos(a)*r,y:w.y+.4,z:at.z+Math.sin(a)*r,vx:Math.cos(a)*v,vy:rising?2+R()*6:.6,vz:Math.sin(a)*v,size:1.5,sizeEnd:5+R()*4,r:.8,g:.84,b:.86,alpha:.36,life:1.2+R()*1.2,drag:1.3,spin:R()-.5,wind:.3,fadeIn:.06});
    }
    if (rising) for (const c of creature.volumes()) if (R()<.36 && c.ay>w.y+2) effects.smoke({x:(c.ax+c.bx)/2+(R()-.5)*c.r*2,y:Math.min(c.ay,c.by),z:(c.az+c.bz)/2+(R()-.5)*c.r*2,vx:0,vy:-9-R()*5,vz:0,size:.7,sizeEnd:2.4,r:.82,g:.87,b:.9,alpha:.4,life:.9+R()*.5,drag:.1,lift:-9,wind:.2,fadeIn:.05});
  }
  return {
    at,act,leave,stagger,update,creature,along,
    /** under: it has not come yet. In water it starts as far back as that goes; on land it stands under the place where its road begins. */
    begin(chosen,fight,{under=false}={}) {
      way=chosen;round=fight;gate=GATE;
      // From water: as far back as the water goes, so that it comes up out of it and not down the other bank.
      const depth=d=>{const p=along(d),w=view.waterAt(p.x,p.z);return w?w.y-(ground(p.x,p.z)?.y ?? w.y):0;};
      let far=0;
      while (far<GATE && depth(-far-4)>.5) far+=4;
      deep=far>=20;if (deep) gate=Math.min(GATE,far);
      s=under && deep?-gate:0;foam=0;turn=walked=trodden=fire=clock=0;want=plan=landing=told=null;
      const p=along(s);
      creature.reset();
      creature.sink=under && !deep?UNDER:0;
      Object.assign(at,{x:p.x,z:p.z,y:height(p.x,p.z),yaw:p.yaw,dx:p.dx,dz:p.dz});
      creature.place(p.x,p.z,p.yaw);
    },
    /** Walks on without the round: the reveal. */
    come(dt,speed) {s=Math.min(0,s+speed*gate/GATE*dt);},
    /** It comes up out of water, and from how far back. */
    get deep() {return deep;},get gate() {return gate;},
    get s() {return s;},get landing() {return landing;},get plan() {return plan;},
    get body() {return creature.volumes();},
    get heading() {return bearing(eye());},
    face(yaw) {want=yaw;},
    tell,
    /** The claw a piece is thrown with. */
    claw() {const v=creature.volumes().filter(v=>v.part==='arm'+arm(plan?.side ?? 1)).at(-1);return {x:v.bx,y:v.by,z:v.bz};},
    reel() {leave();creature.stop();tell('reel');want=bearing(eye());},
    /** Beaten, it tips the way it would fall: toward it, as far as still shows its face. */
    lean(yaw) {const b=bearing(eye());want=b+clamp(turnTo(b,yaw)*.6,-1.5,1.5);},
    /** The order it shows its ways in: it throws first, then does what has something to break here. */
    get opener() {return wrecking.beside({...at,...along(14)},creature.reach+9,9)?['hurl','swipe','breath','lunge']:['hurl','breath','lunge','swipe'];},
    topple(yaw) {leave();landing=null;creature.act('topple',{yaw});},
    /** The ways it could fall from here, each with what stands under it: {yaw,cost}. */
    falls:()=>fallsFrom(wrecking,at),
  };
}
