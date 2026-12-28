// On-foot movement: an upright capsule with acceleration, sprint, variable jump, step-up,
// slopes, and collision with buildings, trees, vehicles. Pure apart from the world callbacks.
import {clamp,damp,smoothstep} from './core/math.js';
import {discOverlap,insideRing} from './physics/shapes.js';
import {surfaceOf} from './physics/surfaces.js';
import {cadenceOf} from './character/pose.js';
import {discHull,topOf} from './core/hull.js';

export const WALK=1.75,JOG=4.1,SPRINT=6.6,AIM=1.7,RADIUS=.3,HEIGHT=1.8,STEP_UP=.42,GRAVITY=15.5,JUMP=5.2;
const START=11,STOP=18,CLIMB=.36,ASIDE=.72;
const hit={depth:0,nx:0,nz:0,px:0,pz:0};

export function createWalker(world) {
  const s={x:0,y:0,z:0,vx:0,vy:0,vz:0,grounded:true,airTime:0,sprinting:false,aiming:false,phase:0,time:0,landing:0,surface:'ground',steps:0,landed:0,coyote:0,queued:0,speed:0,short:1,pushed:0,lag:0,stairs:0,tread:0,riser:9,fit:0,swimming:false,wade:0,splash:0,waterY:0,recovered:0};
  let floorY=0,smoothY=0,lastHalf=0,rocky=false;

  const ground=(x,z,y)=>(world.floorAt ?? world.groundAt)(x,z,y);
  function floorAt(x,z,y,near) {
    // Anything up to a step above the feet is floor; higher is a wall.
    const g=ground(x,z,y-.15);
    if (!g) return null;
    let top=g.y,surface=g.surface,ny=g.ny,nx=g.nx,nz=g.nz,open=false;
    for (const c of near) { // stand on roofs, walls, boxes
      if (c.open) open=true;
      if (c.gone || c.open || c.y1<=top || c.y1>y+STEP_UP) continue;
      const on=c.type==='cylinder'?(x-c.x)**2+(z-c.z)**2<c.r*c.r:insideRing(c.ring,x,z);
      if (on) {top=c.y1;surface='building';nx=nz=0;ny=1;}
    }
    // A broken building is stood on as drawn: its floors, its roof, what is left of them.
    if (open && world.raycast) {
      const t=world.raycast(x,y+STEP_UP,z,0,-1,0,STEP_UP+4,{posts:false,ground:false,sheer:false,only:FLOOR});
      if (t?.triangle && t.ny>.45 && t.y>top) {top=t.y;surface='building';nx=t.nx;ny=t.ny;nz=t.nz;}
    }
    floor.y=top;floor.surface=surface;floor.nx=nx;floor.ny=ny;floor.nz=nz;
    return floor;
  }
  const floor={y:0,surface:'ground',nx:0,ny:1,nz:0};
  let ride=null;
  /** Height of what one can stand on of a vehicle or boat at a point: deck, bonnet, roof; null beside it. */
  function deckOf(b,x,z) {
    if (b.r || b.kind==='swimmer' || b.kind==='person') return null;
    if (b.deck!==undefined) {
      const c=Math.cos(b.yaw),sn=Math.sin(b.yaw),dx=x-b.x,dz=z-b.z;
      return Math.abs(dx*c-dz*sn)>b.width/2+.12 || Math.abs(dx*sn+dz*c)>b.length/2+.12?null:b.deck;
    }
    return topOf(b,x,z);
  }

  function place(x,z,y=null) {
    walker.approach=null;
    const g=ground(x,z,y===null?undefined:y+1);
    Object.assign(s,{lag:0,stairs:0,tread:0,riser:9,fit:0,ride:null,x,z,y:g?g.y:y ?? 0,vx:0,vy:0,vz:0,grounded:true,airTime:0,landing:0,doorFacing:null});
    floorY=smoothY=s.y;
  }
  /** input: {moveX,moveY,sprint,jump,aim}; yaw of the view; bodies: vehicles as {x,y,z,yaw,length,width,vx,vz}. */
  function update(dt,input,yaw,bodies=[]) {
    s.time+=dt;
    const steps=Math.max(1,Math.ceil(dt/(1/90)));
    const x0=s.x,y0=s.y,z0=s.z;
    for (let i=0;i<steps;i++) sub(dt/steps,input,yaw,bodies,i===0);
    drawn(x0,y0,z0);
    // Foot cadence from distance, so feet match the ground.
    s.speed=Math.hypot(s.vx,s.vz);
    const travel=Math.hypot(s.x-x0,s.z-z0);
    // Up and down stairs and steep ground the steps are shorter, and quicker for it; and going sideways with the eyes on the aim.
    if (s.grounded && travel>.002) {
      const aside=s.aiming?Math.abs((s.vx*Math.cos(yaw)-s.vz*Math.sin(yaw))/Math.max(.1,s.speed)):0;
      let short=1/(1+.6*clamp(Math.abs(s.y-y0)/travel-.15,0,.6)+.85*aside);
      // On a stair a step is a tread, or two in haste.
      if (s.stairs>.3) {const v=Math.max(.3,travel/dt),n=v/s.tread>4?2:1;short=clamp(2*n*s.tread*(1+clamp(s.fit*1.5,-.25,.25))*cadenceOf(v)/v,.3,1.2);}
      s.short=damp(s.short,short,s.stairs>.3?12:6,dt);
    }
    if (s.grounded && dt>0) s.phase+=cadenceOf(Math.min(s.speed,travel/dt))/s.short*dt;
    const half=Math.floor(s.phase*2);
    if (half!==lastHalf && s.grounded && s.speed>.4) s.steps++;
    lastHalf=half;
    s.landing=damp(s.landing,0,7,dt);
    s.lag=Math.abs(s.lag ?? 0)<.004?0:damp(s.lag,0,5,dt);
  }
  const BODY=m=>!/^(bldgDetail|bldgSign|recFabric)/.test(m),FLOOR=m=>/^(bldg(Wall|Roof|Facade|Trim)|ruin|concrete|deck)$/.test(m);
  /** What has no collider of its own still has the triangles one sees: rails, parapets, panels, lining of tunnels. */
  function drawn(x0,y0,z0) {
    if (!world.raycast || !world.solids?.indexed(x0,z0)) return;
    for (let pass=0;pass<2;pass++) {
      const dx=s.x-x0,dz=s.z-z0,d=Math.hypot(dx,dz);
      if (d<1e-4 || d>3) return;
      const ux=dx/d,uz=dz/d;
      let hitAt=null;
      for (const h of rocky?[.47,.9,1.5]:[.72,1.3]) {
        const t=world.raycast(x0,Math.max(y0,s.y)+h,z0,ux,0,uz,d+.2,{posts:false,ground:false,sheer:false,only:BODY});
        if (t?.triangle && Math.abs(t.ny)<.7 && (!hitAt || t.t<hitAt.t) && outward(t,ux,uz)) hitAt=t;
      }
      if (!hitAt) return;
      const l=Math.hypot(hitAt.nx,hitAt.nz) || 1,nx=hitAt.nx/l,nz=hitAt.nz/l,go=Math.max(0,hitAt.t-.2),px=x0+ux*go,pz=z0+uz*go,rx=s.x-px,rz=s.z-pz,into=rx*nx+rz*nz;
      s.x=px+rx-nx*Math.min(0,into);s.z=pz+rz-nz*Math.min(0,into);
      const vn=s.vx*nx+s.vz*nz;
      if (vn<0) {s.vx-=vn*nx;s.vz-=vn*nz;}
    }
  }
  /** Met from outside: who is already within something may walk out of it. */
  function outward(t,ux,uz) {
    const p=t.mesh?.position,ix=t.mesh?.index;
    if (!p || t.tri<0) return true;
    const a=ix[t.tri*3]*3,b=ix[t.tri*3+1]*3,c=ix[t.tri*3+2]*3,ay=p[b+1]-p[a+1],az=p[b+2]-p[a+2],ax=p[b]-p[a],bx=p[c]-p[a],by=p[c+1]-p[a+1],bz=p[c+2]-p[a+2];
    return (ay*bz-az*by)*ux+(ax*by-ay*bx)*uz<0;
  }
  function sub(dt,input,yaw,bodies,first) {
    const all=world.colliders(s.x,s.z,2.2) ?? [];
    // A face of rock is met as it is drawn, ledge by ledge (drawn(), above), not as the pillars it is known by.
    rocky=all.some(c=>c.face) && Boolean(world.raycast && world.solids?.indexed(s.x,s.z));
    const near=rocky?all.filter(c=>!c.face):all;
    let mx=input.moveX || 0,my=input.moveY || 0;
    if (walker.approach) {
      const dx=walker.approach.x-s.x,dz=walker.approach.z-s.z,d=Math.hypot(dx,dz);
      yaw=Math.atan2(dx,dz);mx=0;my=Math.min(WALK/JOG,d*1.2);
    }
    const l=Math.hypot(mx,my);
    if (l>1) {mx/=l;my/=l;}
    s.aiming=!!input.aim;
    // Sideways with the eyes on the aim one shuffles, slower than one walks ahead.
    if (s.aiming) mx*=ASIDE;
    s.sprinting=!!input.sprint && my>.2 && !s.aiming;
    const top=s.aiming?AIM:s.sprinting?SPRINT:input.walk?WALK:JOG,swim=walker.external?s.factor ?? 1:s.swimming?.42:(1-.45*s.wade)*(1-(1-CLIMB)*s.stairs);
    // A tall shrub or a hedge holds one back.
    if (first) s.brush=world.solids?.brush?.(s.x,s.z,s.y) ?? 0;
    const fx=Math.sin(yaw),fz=Math.cos(yaw);
    // Right of +z is -x.
    const thick=1-.6*(s.brush ?? 0),wx=(fx*my-fz*mx)*top*swim*thick*(my<-.1?.8:1),wz=(fz*my+fx*mx)*top*swim*thick*(my<-.1?.8:1);
    const rate=s.grounded?(l>.05?10:13):s.diving?0:2.2;
    let ax=damp(s.vx,wx,rate,dt)-s.vx,az=damp(s.vz,wz,rate,dt)-s.vz;
    // A body has weight: a third of a second from standing to a jog, and as long to stop or turn about.
    const over=Math.hypot(ax,az)/((l>.05?START:STOP)*dt);
    if (s.grounded && over>1) {ax/=over;az/=over;}
    s.vx+=ax;s.vz+=az;
    s.queued=input.jump && first?.14:Math.max(0,s.queued-dt);
    s.coyote=s.grounded?.1:Math.max(0,s.coyote-dt);
    if (s.queued>0 && s.coyote>0) {
      s.vy=JUMP;s.grounded=false;s.coyote=0;s.queued=0;s.airTime=0.001;
      // At an edge with deep water ahead a jump is a dive: out over the water, head first.
      const deep=world.waterAt?.(s.x+fx*1.5,s.z+fz*1.5);
      const here=world.waterAt?.(s.x,s.z); // a dock stands over water: only feet in it are wading
      if (deep && deep.depth>1.1 && !(deep.ice>=.05) && s.y-deep.y>-.25 && s.y-deep.y<3 && !(here?.depth>.4 && s.y<here.y+.1) && !s.aiming) {
        const v=Math.max(3.2,Math.hypot(s.vx,s.vz));
        s.vx=fx*v;s.vz=fz*v;s.vy=3.4;s.diving={t:0,from:s.y-deep.y};
      }
    }
    if (s.diving) {s.diving.t+=dt;if (s.grounded && s.diving.t>.2) s.diving=null;}
    if (!s.grounded && !s.swimming) {
      s.vy-=GRAVITY*dt*(s.vy>0 && input.jumpHeld===false?1.7:1);
      s.vy=Math.max(-45,s.vy);
      s.airTime+=dt;
    }
    const before=s.y,bx=s.x,bz=s.z;
    s.x+=s.vx*dt;s.z+=s.vz*dt;s.y+=s.vy*dt;
    // Walls.
    for (let pass=0;pass<2;pass++) for (const c of near) {
      if (c.gone || c.open || c.kind==='car' || c.y1<=s.y+STEP_UP || c.y0>s.y+HEIGHT) continue;
      if (discOverlap(c,s.x,s.z,RADIUS,hit)) push(hit,0,0);
    }
    if (world.rubble?.wall(s.x,s.z,s.y,RADIUS+.1,hit,.45,.62)) push(hit,0,0);
    // Ceilings: a jump or a step up under a deck, a carport, a garage deck or a door head stops at the hair, not through it.
    if (s.y>before) {
      const head=before+HEIGHT;let roof=Infinity;
      for (const c of near) if (!c.gone && !c.open && c.kind!=='car' && c.y0>=head-.08 && c.y0<s.y+HEIGHT && discOverlap(c,s.x,s.z,RADIUS*.6,hit)) roof=Math.min(roof,c.y0);
      const r=world.raycast?.(s.x,head-.08,s.z,0,1,0,s.y-before+.08,{sheer:false,ground:false});
      if (r) roof=Math.min(roof,head-.08+r.t);
      if (roof<s.y+HEIGHT) {s.y=Math.max(before,roof-HEIGHT);s.vy=Math.min(0,s.vy);}
    }
    ride=null;
    for (const b of bodies) {
      if (b.y-s.y>1.6 || s.y-b.y>(b.height ?? 1.5)+1) continue;
      const deck=deckOf(b,s.x,s.z,s.y);
      if (deck!==null && s.y>=deck-STEP_UP) {if (!ride || deck>ride.deck) ride={b,deck};continue;} // on it, not against it
      if (!discHull(b,s.x,s.y+STEP_UP*.5,s.y+HEIGHT,s.z,RADIUS,hit)) continue;
      const bv=(b.vx || 0)*hit.nx+(b.vz || 0)*hit.nz;
      if (b.give && (b.kind==='person' || b.kind==='swimmer')) { // two people share the way out, and the one met feels it
        const k=b.mass?b.mass/(b.mass+78):.5,rel=Math.max(0,-(s.vx*hit.nx+s.vz*hit.nz));
        hit.depth*=k;
        b.give(-hit.nx*hit.depth*(1-k)/k,-hit.nz*hit.depth*(1-k)/k,-hit.nx*rel*.4,-hit.nz*rel*.4);
      }
      push(hit,b.vx || 0,b.vz || 0);
      if (!world.kidsMode && bv>2.5) {s.pushed=Math.max(s.pushed,bv);if (s.grounded) {s.vy=Math.min(3.5,bv*.3);s.grounded=false;}}
    }
    // Floor.
    const f=floorAt(s.x,s.z,Math.max(s.y,before),near);
    if (!f) {s.x=bx;s.z=bz;s.vy=0;return;}
    if (ride && ride.deck>f.y) { // carried by what is stood on
      f.y=ride.deck;f.surface='path';f.nx=f.nz=0;f.ny=1;
      if (s.grounded || s.y<=f.y+.05) {const r=ride.b,ex=s.x-r.x,ez=s.z-r.z;s.x+=((r.vx || 0)+(r.wy || 0)*ez)*dt;s.z+=((r.vz || 0)-(r.wy || 0)*ex)*dt;}
    }
    s.surface=f.surface;
    if (f.y>s.y+1.6) {s.y=f.y;s.vy=0;s.grounded=true;s.recovered++;} // under every surface
    if (water(dt,f)) return;
    if (s.grounded) {
      const drop=s.y-f.y;
      if (drop>.55) {s.grounded=false;s.vy=0;s.airTime=0;} else {
        // Glide up and down steps instead of snapping.
        const rate=f.y>s.y?18:22;
        climb(f.y,Math.hypot(s.x-bx,s.z-bz),near);
        s.stairs=damp(s.stairs,s.tread && s.riser<s.tread*1.7?1:0,s.tread?14:6,dt);
        s.y=damp(s.y,f.y,rate,dt);
        if (Math.abs(s.y-f.y)>.3) s.y=f.y+Math.sign(s.y-f.y)*.3;
        s.vy=0;
        if (f.ny<.62) { // too steep: slide
          const k=14*(.62-f.ny+.1)*dt;
          s.vx+=f.nx*k*6;s.vz+=f.nz*k*6;
        }
      }
    } else if (s.y<=f.y && s.vy<=0) {
      const impact=-s.vy;
      s.landed=Math.max(s.landed,impact);
      s.landing=clamp((impact-2)/7,0,1);
      s.y=f.y;s.vy=0;s.grounded=true;s.airTime=0;
      if (impact>6) {s.vx*=.55;s.vz*=.55;}
    }
  }
  /** A riser passed: is it one of a stair, and how far to the next? */
  function climb(y,went,near) {
    s.riser+=went;
    const d=y-floorY,v=Math.hypot(s.vx,s.vz),since=s.riser;floorY=y;
    if (s.riser>.75) s.tread=0;
    if (Math.abs(d)<.08 || Math.abs(d)>.45 || v<.1) return;
    const {ny,nx,nz,surface}=floor;let next=s.tread;
    for (let a=.08,was=y;a<.7;a+=.04) {const f=floorAt(s.x+s.vx/v*a,s.z+s.vz/v*a,y+.1,near);if (!f) break;if ((f.y-was)*d>0 && Math.abs(f.y-was)>.08) {next=a-.02;break;}was=f.y;}
    s.tread=s.tread && since>.15?since:next;s.riser=0;
    Object.assign(floor,{y,ny,nx,nz,surface});
  }
  /** Wading slows; past the chest the water carries. Returns true while swimming. */
  function water(dt,f) {
    if (walker.external) return false; // the water kit swims
    const w=world.waterAt?.(s.x,s.z);
    if (!w || w.y<f.y+.04) {s.wade=0;s.swimming=false;return false;}
    const was=s.wade>0 || s.swimming;
    if (s.y<w.y && !was && (s.vy<-1.5 || Math.hypot(s.vx,s.vz)>1)) s.splash=Math.max(s.splash,-s.vy+.6);
    s.waterY=w.y;
    s.wade=s.y<w.y?clamp((w.y-s.y)/1.25,0,1):0;
    if (s.wade>0) s.surface='water';
    if (w.y-f.y<1.3 || s.y>w.y-.5) {s.swimming=false;return false;}
    s.swimming=true;s.grounded=false;s.airTime=0;
    // Float with the chin up: a slow spring, so a dive sinks first.
    const want=w.y-1.38;
    s.vy+=(want-s.y)*9*dt;s.vy*=Math.exp(-3.4*dt);
    if (s.y<f.y) {s.y=f.y;s.vy=Math.max(0,s.vy);}
    s.vx*=Math.exp(-.6*dt);s.vz*=Math.exp(-.6*dt);
    if (s.queued>0 && s.y>want-.12) {s.vy=1.6;s.queued=0;}
    return true;
  }
  function push(h,bvx,bvz) {
    s.x+=h.nx*h.depth;s.z+=h.nz*h.depth;
    const vn=(s.vx-bvx)*h.nx+(s.vz-bvz)*h.nz;
    if (vn<0) {s.vx-=vn*h.nx;s.vz-=vn*h.nz;}
  }
  const walker={external:false,approach:null,state:s,place,update,
    /** The ground here was replaced. */
    settle(rescue) {
      const g=world.groundAt(s.x,s.z,s.y+1);
      if (g && s.y<g.y-.4) {s.y=g.y;s.vy=0;}
      for (const c of world.colliders(s.x,s.z,1) ?? []) if (!c.gone && c.kind!=='car' && c.y1>s.y+STEP_UP && c.y0<s.y+HEIGHT && discOverlap(c,s.x,s.z,RADIUS,hit)) {
        if (hit.depth<1.5) {s.x+=hit.nx*hit.depth;s.z+=hit.nz*hit.depth;} else {const spot=rescue?.();if (spot) place(spot.x,spot.z);}
      }
    },
    step:()=>surfaceOf(s.surface).step,
    /** What a foot at (x,z) near height y stands on: ground, step, deck, box top. */
    standAt(x,z,y) {const f=floorAt(x,z,y,world.colliders(x,z,.25) ?? []);return f?f.y:null;},
    body:()=>({x:s.x,y:s.y,z:s.z,r:RADIUS,vx:s.vx,vz:s.vz}),
    slow:()=>smoothstep(0,1,s.landing),floorY:()=>floorY};
  return walker;
}
