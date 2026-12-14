// One ball from launch to rest: flight, bounce, roll, walls, leaves and water. Pure; runs at a fixed step,
// so the same launch always ends in the same place.
//   env.ground(x,z,y)               -> {y,nx,ny,nz,kind:{bounce,grip,drag,name}}   never null near known ground
//   env.solid(ax,ay,az,dx,dy,dz,d)  -> {t,nx,ny,nz} | null      walls, poles, roofs, cars; d unit
//   env.water(x,z)                  -> {y,depth} | null
//   env.leaves(x,y,z)               -> inside a tree's crown
import {golfForces,precess,releaseDisc,skipDisc} from './disc/flight.js';
import {rng} from '../core/rng.js';

const G=9.81,AIR=1.225,STEP=1/240,SETTLE=.32,STILL=.07;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};

/** Backspin a golf ball ordinarily carries at this speed and launch, rad/s. The tracker cannot see it. */
export function ordinaryBackspin(speed,up) {
  const degrees=Math.max(0,Math.asin(clamp(up/(speed || 1),-1,1))*180/Math.PI);
  return clamp(degrees*21000/Math.max(8,speed),25*speed,Math.min(9800,215*speed))*Math.PI/30;
}

export function createBall(ball,env) {
  // A grown ball (sandbox/size.js) is an ordinary one at a larger scale: its speeds go with ball.pace and its strides with ball.step.
  const K=()=>ball.pace ?? 1;
  const s={x:0,y:0,z:0,vx:0,vy:0,vz:0,mode:'rest',spin:0,time:0,bounces:0,hit:0,carry:0,surface:'',end:'',nx:0,ny:1,nz:0,px:0,py:0,pz:0};
  const dry={x:0,y:0,z:0},from={x:0,z:0},acc=[0,0,0],plane=[0,1,0],jam={x:0,y:0,z:0,since:0,hits:0};
  let random=rng(1),debt=0,rolling=0,tick=0,held=false;

  /** {x,y,z}: centre of the ball. */
  function place(x,y,z) {
    Object.assign(s,{x,y,z,px:x,py:y,pz:z,vx:0,vy:0,vz:0,mode:'rest',spin:0,time:0,bounces:0,hit:0,carry:0,surface:'',end:''});
    Object.assign(dry,{x,y,z});
  }
  function launch({vx,vy,vz},seed=1) {
    const speed=Math.hypot(vx,vy,vz);
    random=rng(seed);
    Object.assign(s,{vx,vy,vz,mode:'air',time:0,bounces:0,hit:0,carry:0,end:'',spin:ball.spin?ordinaryBackspin(speed,vy):0});
    from.x=s.x;from.z=s.z;
    debt=0;rolling=0;tick=0;
    if (env.foliage) {jam.x=s.x;jam.y=s.y;jam.z=s.z;jam.since=jam.hits=0;}
    if (ball.flight) releaseDisc(s,plane,ball.flight);
    else if (ball.disc) {
      // A disc keeps the plane it left the hand in: along its line, nose a touch up.
      const flat=Math.hypot(vx,vz) || 1,nose=clamp(Math.atan2(vy,flat)+.02,-.35,.7);
      plane[0]=-Math.sin(nose)*vx/flat;plane[1]=Math.cos(nose);plane[2]=-Math.sin(nose)*vz/flat;
    }
    // Struck along the ground: it rolls from the start.
    const g=env.ground(s.x,s.z,s.y);
    if (ball.ground && g && s.y-ball.radius<g.y+.02*K()) {
      const vn=vx*g.nx+vy*g.ny+vz*g.nz;
      if (vn<SETTLE*K()) {slideOn(g,vn);s.mode='roll';}
    }
  }
  function slideOn(g,vn) {s.vx-=vn*g.nx;s.vy-=vn*g.ny;s.vz-=vn*g.nz;}

  function forces(vx,vy,vz) {
    const v=Math.hypot(vx,vy,vz),q=.5*AIR*ball.area/ball.mass;
    acc[0]=0;acc[1]=-G;acc[2]=0;
    if (v<.05) return acc;
    if (ball.flight) return golfForces(acc,plane,vx,vy,vz,v,q,ball.flight.profile);
    if (ball.disc) {
      // Fits to wind-tunnel measurements of a flying disc (Potts and Crowther 2002).
      const along=(vx*plane[0]+vy*plane[1]+vz*plane[2])/v,a=clamp(-Math.asin(clamp(along,-1,1)),-.6,.9);
      const lift=q*v*(a>.45?Math.max(0,1.46-2*(a-.45)):.15+2.9*a),drag=q*v*(.085+2.72*(a+.052)**2),l=Math.sqrt(Math.max(1e-6,1-along*along));
      for (const [i,k] of [[0,vx],[1,vy],[2,vz]]) acc[i]+=lift*v*(plane[i]-along*k/v)/l-drag*k;
      return acc;
    }
    let cd=ball.cd?.(v) ?? .25,cl=0;
    if (ball.spin) { // fitted to TrackMan's tour driver and 7-iron: carry, apex and landing angle
      const ratio=Math.min(.6,ball.radius*Math.abs(s.spin)/v);
      cd=.22+.15*ratio+.08*smooth(.19,.33,ratio);cl=s.spin>0?.56*Math.sqrt(ratio)*smooth(4,14,v):0;
    }
    acc[0]-=q*cd*v*vx;acc[1]-=q*cd*v*vy;acc[2]-=q*cd*v*vz;
    const flat=Math.hypot(vx,vz);
    if (cl && flat>.1) { // across the path, upward
      const k=q*cl*v;
      acc[0]-=k*vy*vx/flat;acc[1]+=k*flat;acc[2]-=k*vy*vz/flat;
    }
    return acc;
  }

  /** Bounce off a surface with normal n. Returns the speed into it. */
  function strike(nx,ny,nz,bounce,grip,dig=0) {
    let vn=s.vx*nx+s.vy*ny+s.vz*nz;
    if (vn>=0) return 0;
    const into=-vn,pace=K();
    // ball.bounce is what a hard floor gives back; soft ground takes more, and more the harder it is struck. A ball that gives
    // itself (an inflated one) minds soft ground less: ball.give.
    let e=ball.bounce*bounce**(ball.give ?? 1)*(1-(.2+.8*Math.max(0,1-bounce))*Math.min(1,into/(25*pace)));
    if (ball.oval && into>.8*pace) { // an oval ball comes off at whatever angle it met the ground
      e*=.45+random()*.8;
      const a=random()*6.2832,k=Math.min(.5,into/pace*.06)*random();
      nx+=Math.cos(a)*k;nz+=Math.sin(a)*k;
      const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;
      vn=Math.min(vn,s.vx*nx+s.vy*ny+s.vz*nz);
    }
    let tx=s.vx-vn*nx,ty=s.vy-vn*ny,tz=s.vz-vn*nz;
    // Soft ground is ploughed as it is struck, whatever the spin.
    const t0=Math.hypot(tx,ty,tz),t=Math.max(0,t0-dig*into),most=ball.grip*grip*(1+e)*into;
    // Friction turns sliding into rolling; backspin adds to what there is to lose.
    const slip=ball.disc?t:(t+ball.radius*s.spin)*2/7,lost=Math.sign(slip)*Math.min(Math.abs(slip),most);
    if (t0>1e-4) {const k=(t-lost)/t0;tx*=k;ty*=k;tz*=k;}
    if (!ball.disc) s.spin=Math.abs(slip)<=most?-(t-lost)/ball.radius:s.spin-2.5*lost/ball.radius;
    s.vx=tx-vn*e*nx;s.vy=ty-vn*e*ny;s.vz=tz-vn*e*nz;
    s.hit=Math.max(s.hit,into);
    return into;
  }

  /** Moves along the velocity for dt, stopping at walls. True when one was met. */
  function advance(dt) {
    const dx=s.vx*dt,dy=s.vy*dt,dz=s.vz*dt,d=Math.hypot(dx,dy,dz);
    if (d<1e-7) return false;
    const ux=dx/d,uy=dy/d,uz=dz/d,h=env.solid(s.x,s.y,s.z,ux,uy,uz,d+ball.radius*4,plane,s);
    if (h) {
      const face=-(ux*h.nx+uy*h.ny+uz*h.nz),free=h.t-ball.radius/Math.max(.15,face);
      if (face>0 && free<=d) {
        const k=Math.max(0,free),push=h.push ?? 0;
        s.x+=ux*k+h.nx*push;s.y+=uy*k+h.ny*push;s.z+=uz*k+h.nz*push;
        const r=h.response,v=r?Math.hypot(s.vx,s.vy,s.vz):0;
        const into=strike(h.nx,h.ny,h.nz,r?.bounce ?? .9,r?.grip ?? .5,r?.dig);
        if (r) {
          const keep=r.keep+(1-r.keep)*.84*(1-(into/(v || 1))**2);
          s.vx*=keep;s.vy*=keep;s.vz*=keep;s.spin*=keep;
        }
        // A roof or a car is also something to come to rest on.
        s.onTop=h.onTop ?? h.ny>.85;
        held=Boolean(r);
        if (s.onTop) {const v=Math.hypot(s.vx,s.vz),k=v>1e-6?Math.max(0,v-1.6*ball.roll*dt)/v:0;s.vx*=k;s.vz*=k;}
        return true;
      }
    }
    s.x+=dx;s.y+=dy;s.z+=dz;
    return false;
  }
  /** Too steep to ride over: a kerb, a step, a retaining wall. */
  function wall(g,x,z,bottom) {
    const run=Math.hypot(s.x-x,s.z-z);
    return g.y-bottom>Math.max(.03,ball.radius*.6)+run*1.6;
  }
  function intoWater(g) {
    const w=env.water(s.x,s.z);
    if (!w || w.depth<.06 || s.y-ball.radius>w.y || g && g.y>w.y-.02) return false;
    s.y=w.y;s.vx=s.vy=s.vz=0;
    s.mode='rest';s.end='water';
    return true;
  }
  function rest(end='') {s.vx=s.vy=s.vz=0;s.mode='rest';s.end=end;}

  // Repeated contacts can hold a ball in a fork or a corner without ever reporting a floor.
  function wedged(hit) {
    if (Math.hypot(s.x-jam.x,s.y-jam.y,s.z-jam.z)>Math.max(.035,ball.radius*.5)) {
      jam.x=s.x;jam.y=s.y;jam.z=s.z;jam.since=s.time;jam.hits=0;
    }
    if (hit) jam.hits++;
    return hit && s.time-jam.since>.45*K() && jam.hits>=18;
  }

  function foliage(x,y,z,dt) {
    const thick=env.foliage(x,y,z,s.x,s.y,s.z,plane,s);
    if (!thick) return;
    const speed=Math.hypot(s.vx,s.vy,s.vz),keep=Math.exp(-dt*thick*(1.6+.17*speed)); // leaves are porous: across a whole crown it keeps about half its pace
    s.vx*=keep;s.vy*=s.vy<0?keep**.22:keep;s.vz*=keep;s.spin*=keep;
  }

  function air(dt) {
    const {x,y,z}=s;
    if (ball.flight) precess(s,plane,ball,dt);
    const a=forces(s.vx,s.vy,s.vz),mx=s.vx+a[0]*dt/2,my=s.vy+a[1]*dt/2,mz=s.vz+a[2]*dt/2,b=forces(mx,my,mz);
    s.vx+=b[0]*dt;s.vy+=b[1]*dt;s.vz+=b[2]*dt;
    s.spin*=1-.045*dt/K();
    const g0=env.ground(x,z,y);
    s.onTop=false;
    const hit=advance(dt);
    if (hit && (s.onTop && Math.hypot(s.vx,s.vy,s.vz)<.6*K() || env.foliage && wedged(hit))) {s.surface=held?'vegetation':'building';rest();return;}
    if (env.foliage && !hit) wedged(false);
    if (env.foliage) foliage(x,y,z,dt);
    else if (env.leaves?.(s.x,s.y,s.z)) {
      // Leaves take its way along, little of its fall (as foliage() does): a ball does not sink through a crown like a balloon.
      const v=Math.hypot(s.vx,s.vy,s.vz),slow=Math.exp(-dt*(1.2+v*.05)*(ball.disc?2:1));
      s.vx*=slow;s.vy*=s.vy<0?slow**.22:slow;s.vz*=slow;
      if (random()<v*dt*.1) { // a branch
        const k=.25+random()*.45;
        s.vx=(s.vx+(random()-.5)*v*.7)*k;s.vy=(s.vy+(random()-.6)*v*.4)*k;s.vz=(s.vz+(random()-.5)*v*.7)*k;
        s.hit=Math.max(s.hit,2);
      }
    }
    const g=env.ground(s.x,s.z,Math.max(y,s.y));
    if (intoWater(g)) return;
    if (!g || s.y-ball.radius>g.y) return;
    if (g0 && wall(g,x,z,Math.min(y-ball.radius,g0.y+.5))) {bank(x,y,z);return;}
    s.y=g.y+ball.radius;
    touch(g);
  }
  function bank(x,y,z) {
    const h=(u,v)=>env.ground(u,v,y)?.y ?? y,e=.18;
    let nx=h(s.x-e,s.z)-h(s.x+e,s.z),nz=h(s.x,s.z-e)-h(s.x,s.z+e),l=Math.hypot(nx,nz);
    if (l<.02 || nx*(s.x-x)+nz*(s.z-z)>=0) {nx=x-s.x;nz=z-s.z;l=Math.hypot(nx,nz) || 1;}
    s.x=x;s.y=y;s.z=z;
    strike(nx/l,0,nz/l,.9,.5);
  }
  function touch(g) {
    if (!s.bounces) s.carry=Math.hypot(s.x-from.x,s.z-from.z);
    s.bounces++;
    s.surface=g.kind.name;
    if (ball.flight) skipDisc(s,g,plane,ball.flight.profile);
    strike(g.nx,g.ny,g.nz,g.kind.bounce,g.kind.grip,g.kind.dig);
    const vn=s.vx*g.nx+s.vy*g.ny+s.vz*g.nz;
    if (vn<SETTLE*K()) {slideOn(g,vn);s.mode='roll';}
  }
  function roll(dt) {
    const {x,y,z}=s,g=env.ground(x,z,y);
    if (!g) {s.mode='air';return;}
    rolling+=dt;
    s.surface=g.kind.name;
    const pace=K(),speed=Math.hypot(s.vx,s.vz),drag=(ball.disc?Math.max(3,g.kind.drag*1.35)*(ball.plough ?? 1):g.kind.drag*ball.roll)+Math.max(0,rolling-12*pace)*.12/pace+(ball.disc?0:.15*AIR*ball.area/ball.mass*speed*speed);
    const share=ball.disc?1:5/7,ax=G*g.nx*g.ny*share,az=G*g.nz*g.ny*share,pull=Math.hypot(ax,az);
    if (speed<STILL*pace && pull<=drag) {rest();return;}
    s.vx+=ax*dt;s.vz+=az*dt;
    const v=Math.hypot(s.vx,s.vz),k=v>1e-6?Math.max(0,v-drag*dt)/v:0;
    s.vx*=k;s.vz*=k;s.vy=0;
    if (ball.oval && v>.6*pace) { // it wobbles off its line
      const a=(random()-.5)*dt*9/pace*Math.min(1,v/(3*pace)),c=Math.cos(a),q=Math.sin(a),vx=s.vx;
      s.vx=vx*c-s.vz*q;s.vz=vx*q+s.vz*c;
    }
    const hit=advance(dt);
    if (env.foliage) foliage(x,y,z,dt);
    s.vy=0;
    const n=env.ground(s.x,s.z,y);
    if (intoWater(n)) return;
    if (!n) return;
    if (wall(n,x,z,g.y)) {bank(x,y,z);s.vy=0;return;}
    const run=Math.hypot(s.x-x,s.z-z);
    if (n.y<g.y-.015-run*1.2) { // off an edge
      s.mode='air';s.vy=run>1e-6?Math.min(0,-(g.nx*s.vx+g.nz*s.vz)/Math.max(.2,g.ny)):0;s.y=g.y+ball.radius;
      return;
    }
    s.y=n.y+ball.radius;
    if (env.foliage && wedged(hit)) rest();
  }

  /** Runs dt seconds. visit(state) is called after every step with its previous position in px,py,pz; true stops. */
  function update(dt,visit=null) {
    const step=ball.step ?? STEP;
    debt=Math.min(60*step,debt+dt);
    while (debt>=step && s.mode!=='rest') {
      debt-=step;
      s.px=s.x;s.py=s.y;s.pz=s.z;
      s.time+=step;
      if (s.mode==='air') air(step);else roll(step);
      if (s.mode!=='rest' && s.time>45*K()) rest();
      if (!Number.isFinite(s.x+s.y+s.z)) {place(dry.x,dry.y,dry.z);rest('lost');}
      if (s.mode!=='rest' && ++tick%8===0 && !env.water(s.x,s.z)) Object.assign(dry,{x:s.x,y:s.y,z:s.z});
      if (visit?.(s)) break;
    }
    return s;
  }
  return {state:s,place,launch,update,plane,dry,get speed() {return Math.hypot(s.vx,s.vy,s.vz);},get moving() {return s.mode!=='rest';},
    /** How far into its next step the clock already is, 0..1: where it is drawn between px,py,pz and x,y,z. */
    get lead() {return s.mode==='rest'?1:Math.min(1,debt/(ball.step ?? STEP));}};
}
