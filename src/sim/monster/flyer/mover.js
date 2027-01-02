// The flyer as the game plays it, in the giant's place (giant.js: the same questions, the same answers). It circles over the roofs about its
// place on the road the round has worked out, stoops on a roof and flings what it tore off, hangs before the player and beats a gale at them,
// comes down on a house and tears it open, dives at the helicopter, and in the end falls out of the sky along the way that was chosen for it.
// How its body does all that is flyer/motion.js; the ways through the air are flyer/path.js; what it touches goes to wrecking.js.
import {DRY} from '../creature/material.js';
import {fallsFrom} from '../giant.js';
import {FLIGHT} from './figure.js';
import {FEET} from './motion.js';
import {timesOf} from '../sightline.js';
import {choice,sighted,over,profile,round as roundabout,stretch} from './path.js';
import {DIRT,SPRAY} from '../../../game/fx/particles.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);},turnTo=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const DEG=180/Math.PI,CELL=6;
/** Its middle over what it stands on; what it hangs over what it takes with its feet; how much room it keeps over the roofs; metres it keeps from walls beside it as it lands. */
const STANDS=14.6,GRABS=13.6,AHEAD=6.5,CLEAR=12;
/** Seconds after which its feet close on a roof, let go of it, and what it holds leaves them (round.js HURL, hurled.js GRASP). */
const GRAB=2.1,FLING=2.9;
/** Where it waits before the round: so high over the place it will come down to, and so wide a circle. */
const AWAITS={up:150,ring:64};
/** Seconds of its coming: down out of the sky, and until it hangs there and shrieks. */
const DOWN=2.7,OPENS=1.5,COMES=4.9;
/** Its fall: seconds up, seconds until it strikes the ground, metres it rises, metres ahead of where it stood that it strikes and comes to rest. */
const RISES=1.75,STRIKES=3.9,APEX=33,REST=43;
/** So near its line a house is struck by its body, metres (fight.js underBody). */
const TRUNK=9.5;
/** The same backwards, before it is seen again: from so long after it struck (it has lain still since), and how much faster it goes then: not
 *  where it comes off the ground, for it is heavy, nor as it comes to stand. */
const STILL=STRIKES+1.5,winding=t=>mix(mix(.8,2,smooth(0,.9,t)),1.15,smooth(2.2,3.1,t))+1.7*smooth(STRIKES+.3,STRIKES+.9,t);

/** The fall of its middle, t seconds after the last blow: metres ahead, and up over where its middle was. */
export function falling(t,drop=STANDS-6.4) {
  if (t<RISES) {const k=smooth(.25,RISES,t);return {on:7*k*k,up:APEX*Math.sin(k*Math.PI/2)};}
  const u=(t-RISES)/(STRIKES-RISES);
  if (u<1) return {on:7+mix(u,u*u,.35)*(REST-13),up:APEX-(APEX+drop)*u*u};
  // Down, it ploughs on until the ground holds it.
  const s=1-Math.exp(-(t-STRIKES)*2.6);
  return {on:REST-6+6*s,up:-drop};
}

export function createFlyer({creature,arena,ground,wrecking,destruct,effects,eye,hooks,goal:place_=eye}) {
  const {view}=arena,at={x:0,y:0,z:0,yaw:0,dx:0,dz:1},look={x:0,y:0,z:0};
  const now={p:{x:0,y:60,z:0},v:{x:0,y:0,z:0},a:{x:0,y:0,z:0}};
  let way=null,round=null,s=0,plan=null,mode='soar',legs=[],leg=0,goal=null,turn=0,facing=null,dir=1,clock=0,landing=null,lying=0,settle=0,perch=null,air=null,cells=new Map(),spires=new Map(),fall=null,awaiting=false,told=null,close=0,foot=null,tilt=0,felt=0,seen=null,room=[0,0],dust=0,feel=0,swayed=0,aimed=null,sifted=0;
  const curl={t:-9,by:0};

  // --- the town under it --------------------------------------------------------------------------
  function top(x,z) {
    const i=Math.floor(x/CELL),j=Math.floor(z/CELL),key=i*65536+j;let y=cells.get(key);
    if (y===undefined) cells.set(key,y=Math.max(arena.topAt((i+.5)*CELL,(j+.5)*CELL,900)?.y ?? ground(x,z)?.y ?? 0,spires.get(key) ?? -Infinity));
    return y;
  }
  /** Spires, masts and stacks are thinner than the cells of that and would fall between two looks: each is put into its own. */
  function* steeples(length) {
    spires=new Map();
    for (let d=0;d<=length+60;d+=60) {
      const p=along(d);
      for (const c of view.colliders?.(p.x,p.z,120) ?? []) {
        if (c.gone || !(c.ring?.length>2) || c.y1-(ground(p.x,p.z)?.y ?? 0)<20) continue;
        let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;for (const [x,z] of c.ring) {x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
        if (Math.max(x1-x0,z1-z0)>CELL*1.6) continue;
        const key=Math.floor((x0+x1)/2/CELL)*65536+Math.floor((z0+z1)/2/CELL);spires.set(key,Math.max(c.y1,spires.get(key) ?? -Infinity));
      }
      yield;
    }
  }
  const about=(x,z)=>{let y=-Infinity;for (let a=-1;a<2;a++) for (let b=-1;b<2;b++) y=Math.max(y,top(x+a*CELL,z+b*CELL));return y;};
  let known;const need=(x,z)=>about(x,z)+CLEAR,floor=(x,z)=>known=ground(x,z)?.y ?? known ?? at.y; // where nobody knows it: what it was last, close by, and never where its own feet are
  /** What it can come down on: other than what wades or walks (footing.js) a bridge carries it, as long as that stands. */
  const carries=(x,z)=>Math.max(floor(x,z),view.groundAt?.(x,z)?.y ?? -Infinity);
  function along(d) {
    const p=way.at(d),past=d<0?d:d>way.length?d-way.length:0;
    return past?{...p,x:p.x+p.dx*past,z:p.z+p.dz*past}:p;
  }
  const bearing=p=>Math.atan2(p.x-now.p.x,p.z-now.p.z),speed=()=>Math.hypot(now.v.x,now.v.z);
  /** Over its place on the road: where it circles, and where it hangs with its face to the player. */
  const centre=(d=s)=>openly(aloft,d,air?.high(d) ?? 44);
  const hangs=(d=s)=>openly(low,d,air?.low(d) ?? 38);
  /** Such a place is no good behind a tower: then it is a little higher, or as far beside as shows it to the player where they are or are flown to.
   *  Looked for a few times a second, and kept as long as it is open and the first one is not. */
  const aloft={t:-9,side:0,up:0},low={t:-9,side:0,up:0},ELSE=[[0,0],[0,8],[0,16],[0,24],[16,4],[-16,4],[16,16],[-16,16],[30,8],[-30,8],[30,22],[-30,22]];
  function openly(v,d,high) {
    const p=along(d+4),a=air?.aside(d) ?? 0,g=floor(p.x,p.z)+high,at_=(side,up)=>({x:p.x-p.dz*(a+side),z:p.z+p.dx*(a+side),y:g+up});
    if (awaiting || round?.state!=='walk') return at_(0,0);
    if (clock-v.t>.35 || clock<v.t) {
      v.t=clock;
      const good=(side,up)=>{const {x,y,z}=at_(side,up);return (!side || y>need(x,z)-2) && shown(x,y+5,z,true) && shown(x,y-7,z,true);};
      if (!good(0,0)) {if (!(v.side || v.up) || !good(v.side,v.up)) [v.side,v.up]=ELSE.find(q=>good(...q)) ?? [0,0];}
      else v.side=v.up=0;
    }
    return at_(v.side,v.up);
  }

  // --- flying --------------------------------------------------------------------------------------
  /** Close past the helicopter it keeps the way that was chosen past it, wherever that has moved to meanwhile (it flies on, or is thrown aside):
   *  by(u) of a stretch is how much of that it goes along with, 0..1; aimed at `past`. */
  const AXES=['x','y','z'],along_={x:0,y:0,z:0};let past=null;
  function go(t,dt) {
    const q=legs[0];q.path.at(t,now);
    if (!q.by) return;
    const e=eye(),k=q.by(t/q.T)*Math.min(1,34/(Math.hypot(e.x-past.x,e.y-past.y,e.z-past.z) || 1)),f=Math.min(1,dt*18);
    for (const i of AXES) {along_[i]+=((e[i]-past[i])*k-along_[i])*f;now.p[i]+=along_[i];}
  }
  /** Whatever it is about, it gives way to the helicopter: where its body, a wing or its tail would come nearer to that than ROOM within SOON seconds, it
   *  swings aside from it, and back when that is past. by: metres aside of the way it flies; on: how much of that is in now.p between two moments. */
  const ROOM=17,SOON=[0,.35,.7,1.1,1.5,2,2.5],shy={x:0,y:0,z:0,vx:0,vy:0,vz:0,on:{x:0,y:0,z:0},eye:null,ex:0,ey:0,ez:0};
  /** How fast at most, metres a second, and for each metre that is lacking; how soon; how much it keeps to the way it has begun to give, and goes up. */
  const GIVES=[30,2.6,4],DIVES=[30,5,10],NARROW=14,NEXT=[0,.1,.2,.32],STAYS=.3,UP=7;
  function unshy() {for (const i of AXES) shy[i]=shy.on[i]=0;shy.vx=shy.vy=shy.vz=0;}
  function shun(dt) {
    const e=eye(),was=shy.eye ?? e,f=Math.min(1,dt*7),pace=(a,b)=>clamp((a-b)/dt,-60,60);
    shy.ex+=(pace(e.x,was.x)-shy.ex)*f;shy.ey+=(pace(e.y,was.y)-shy.ey)*f;shy.ez+=(pace(e.z,was.z)-shy.ez)*f;shy.eye={x:e.x,y:e.y,z:e.z};
    const q=legs[0],u=mode==='leg' && q?leg/q.T:0;
    if (perch || q?.seat && u>.95) {unshy();return;}
    let wx=0,wy=0,wz=0,most=0,least=99,when=0;
    // A dive has its own way past it, which bends aside by itself: there only the next moment counts, and less room (unless the helicopter is long
    // somewhere else).
    const dives=(q?.by || close>0) && past && Math.hypot(e.x-past.x,e.y-past.y,e.z-past.z)<34,[most_,gain,soon]=dives?DIVES:GIVES;
    if (Math.hypot(now.p.x-e.x,now.p.y-e.y,now.p.z-e.z)<130) {
      const room=dives?NARROW:ROOM,vx=now.v.x+shy.vx,vy=now.v.y+shy.vy,vz=now.v.z+shy.vz,g=place_(),far=Math.hypot(g.x-e.x,g.y-e.y,g.z-e.z),till=far>3?far/(Math.hypot(shy.ex,shy.ey,shy.ez)+.1):9; // (it goes no further than to its place)
      for (const v of creature.volumes()) for (const s of dives?NEXT:SOON) {
        const r=Math.min(s,till),ax=v.ax+vx*s-e.x-shy.ex*r,ay=v.ay+vy*s-e.y-shy.ey*r,az=v.az+vz*s-e.z-shy.ez*r,bx=v.bx-v.ax,by=v.by-v.ay,bz=v.bz-v.az,k=clamp(-(ax*bx+ay*by+az*bz)/(bx*bx+by*by+bz*bz || 1),0,1),x=ax+bx*k,y=ay+by*k,z=az+bz*k,l=Math.hypot(x,y,z),d=l-v.r,lack=(room-d)*(1-.22*s);
        least=Math.min(least,d-room);
        if (lack>most) {most=lack;when=s;}
      }
      if (most>0) {
        // Square to the way they close on one another, to the side its middle passes on already, the way it has begun to give, and rather up than down.
        const r=Math.min(when,till),ux=vx-shy.ex,uy=vy-shy.ey,uz=vz-shy.ez,n=ux*ux+uy*uy+uz*uz;
        wx=now.p.x+shy.x+vx*when-e.x-shy.ex*r+shy.x*STAYS;wy=now.p.y+shy.y+vy*when-e.y-shy.ey*r+shy.y*STAYS+UP;wz=now.p.z+shy.z+vz*when-e.z-shy.ez*r+shy.z*STAYS;
        if (n>25) {const k=(wx*ux+wy*uy+wz*uz)/n;wx-=ux*k;wy-=uy*k;wz-=uz*k;}
        const m=Math.hypot(wx,wy,wz) || 1;wx/=m;wy/=m;wz/=m;
      }
    }
    shy.seen={most:+most.toFixed(1),when,dives:Boolean(dives),least:+least.toFixed(1),x:+shy.x.toFixed(1),y:+shy.y.toFixed(1),z:+shy.z.toFixed(1)};
    const off=Math.hypot(shy.x,shy.y,shy.z),go_=Math.min(most_,most*gain),back=least>9?-.9:0;
    let tx=most>0?wx*go_:shy.x*back,ty=most>0?wy*go_:shy.y*back,tz=most>0?wz*go_:shy.z*back;
    if (off>1) ty+=clamp((need(now.p.x+shy.x,now.p.z+shy.z)-4-now.p.y-shy.y)*2,0,20); // not aside into a house
    const g=Math.min(1,dt*(most>0?soon:2.5));shy.vx+=(tx-shy.vx)*g;shy.vy+=(ty-shy.vy)*g;shy.vz+=(tz-shy.vz)*g;
    const k=q?.seat?1-smooth(.55,.95,u):1;
    for (const i of AXES) {shy[i]+=shy['v'+i]*dt;now.p[i]+=shy.on[i]=shy[i]*k;}
  }
  /** And where a wing would sweep over the helicopter as it turns there, it draws that one in before, and spreads it again when that is past. */
  const SPAN=37,SWEEPS=[0,.1,.2,.3,.42,.55];
  function tuck(how,yaw) {
    const e=eye(),off=turnTo(at.yaw,yaw);
    if (Math.hypot(now.p.x-e.x,now.p.y-e.y,now.p.z-e.z)>75) return how;
    for (const [m,k] of [[1,'foldL'],[-1,'foldR']]) {
      let near=99;
      for (const t of SWEEPS) {
        const a=at.yaw+clamp(off,-1.9*t,1.9*t),x=e.x+shy.ex*t-now.p.x-now.v.x*t,y=e.y+shy.ey*t-now.p.y-now.v.y*t,z=e.z+shy.ez*t-now.p.z-now.v.z*t;
        // How far out along that wing the helicopter is, and how far beside it; a wing beats up and down, so that over and under it counts for less.
        const out=m*(x*Math.cos(a)-z*Math.sin(a)),on=x*Math.sin(a)+z*Math.cos(a);
        near=Math.min(near,Math.hypot(Math.max(0,out-SPAN,-out),on,Math.max(0,Math.abs(y)-14)));
      }
      const k_=smooth(18,10,near);if (k_>0) how[k]=Math.max(how[k] ?? 0,.4*k_*(1-(how.fold ?? 0)));
    }
    return how;
  }
  /** Goes on through these stretches, one after the other: {to:{p,v},T,down,up,how,face,by}. */
  function fly(...list) {legs=list;leg=0;begin1();}
  function begin1() {
    const q=legs[0];
    if (!q) {mode=goal?'hold':'soar';if (!goal) home();return;}
    mode='leg';leg=0;
    for (const i of AXES) now.p[i]-=shy.on[i]; // the way is laid without what it gives way by
    for (const i of AXES) if (q.by) now.p[i]-=along_[i];else along_[i]=0; // it is put on again in go()
    const how={down:q.down ?? 0,up:q.up ?? (perch?.5:.2)};
    q.path=q.free?stretch(now,q.to,q.T):q.slack?roundabout(now,q.to,q.T,need,{...how,slack:q.slack}):over(now,q.to,q.T,need,how);q.T=q.path.T;
    for (const i of AXES) now.p[i]+=shy.on[i];
    q.start?.();
  }
  /** Back into its circle from further off, over or round what stands between. */
  function home() {
    if (awaiting || perch || fall || !way || round.state!=='walk') return;
    const c=centre(),R=air?.ring(s) ?? 34,dx=now.p.x-c.x,dz=now.p.z-c.z,d=Math.hypot(dx,dz),V=clamp(Math.sqrt(11.5*R),12,21);
    if (d<R+16 && now.p.y>need(now.p.x,now.p.z)-4) return;
    // Round either way, whichever shows more of it on the way there.
    const from=Math.atan2(dx,dz),ways=[dir,-dir].map((m,n)=>{
      const a=from+m*.9,sn=Math.sin(a),cs=Math.cos(a),to={p:{x:c.x+sn*R,z:c.z+cs*R,y:c.y},v:{x:cs*m*V,y:0,z:-sn*m*V}},T=clamp(Math.hypot(to.p.x-now.p.x,to.p.z-now.p.z,(to.p.y-now.p.y)*1.4)/18,1.4,5.5),path=over(now,to,T,need,{up:.12});
      return {m,to,T,lost:n*.5+[.3,.5,.75,1].reduce((q,k)=>{const {p}=path.at(path.T*k);return q+(shown(p.x,p.y,p.z,true)?0:1);},0)};
    }),{m,to,T}=ways[0].lost<=ways[1].lost?ways[0]:ways[1];
    dir=m;
    fly({to,T,up:.12,slack:1.9,homing:true});
  }
  /** On its way out of the picture with nothing in mind (past the helicopter after a dive, or the helicopter has been flown elsewhere since), it does
   *  not go on behind a tower: it turns back to where the player sees it. */
  let peek=0;
  function recall(dt) {
    const q=legs[0];
    if (mode!=='leg' || !q || goal || perch || awaiting || q.homing || round.state!=='walk' || leg<.3 || (peek-=dt)>0) return;
    peek=.2;
    const places=[.5,1.1].map(t=>({...q.path.at(Math.min(q.T,leg+t)).p}));places.push(legs.at(-1).to.p);
    if (places.filter(p=>!shown(p.x,p.y,p.z,true)).length<2) return;
    legs=[];mode='soar';home();
  }
  function hold(p) {goal=p;if (mode!=='leg') mode='hold';}
  /** Toward a pace it wants, no harder than wings can: what it pushes with changes gently too. */
  function steer(vx,vy,vz,dt,most=13,fx=0,fz=0) {
    let ax=(vx-now.v.x)*1.5+fx,ay=(vy-now.v.y)*1.5,az=(vz-now.v.z)*1.5+fz;
    const l=Math.hypot(ax,ay,az),k=l>most?most/l:1,f=Math.min(1,dt*5);
    now.a.x+=(ax*k-now.a.x)*f;now.a.y+=(ay*k-now.a.y)*f;now.a.z+=(az*k-now.a.z)*f;
    for (const i of ['x','y','z']) {now.v[i]+=now.a[i]*dt;now.p[i]+=now.v[i]*dt;}
  }
  /** Is it open to the player at (x,y,z): from where they are, or (soon) from where they are flown to? */
  function shown(x,y,z,soon=false) {
    const e=soon?place_():eye(),l=Math.hypot(x-e.x,y-e.y,z-e.z) || 1;
    return !view.raycast(e.x,e.y,e.z,(x-e.x)/l,(y-e.y)/l,(z-e.z)/l,l-12);
  }
  /** Circling, it stays where the player has it in sight: it turns about before it goes behind a tower, and where one hides both ways it draws its circle in. */
  const ring={next:0,turned:-9,k:1,to:1};
  function keep(dt,c,R,V) {
    ring.k+=(ring.to-ring.k)*Math.min(1,dt*1.5);
    if ((ring.next-=dt)>0) return;
    ring.next=.2;
    const a=Math.atan2(now.p.x-c.x,now.p.z-c.z),hid=m=>[.7,1.4,2.1].reduce((n,t)=>{const b=a+m*V*t/R;return n+(shown(c.x+Math.sin(b)*R,now.p.y,c.z+Math.cos(b)*R,t>1)?0:1);},0),on=hid(dir);
    if (!on) {ring.to=1;return;}
    if (clock-ring.turned<2.4) return;
    const back=hid(-dir);
    if (back<on) {dir=-dir;ring.turned=clock;}
    ring.to=Math.min(back,on)>1?.5:1;
  }
  function soar(dt) {
    const c=awaiting?seen:centre(),R=awaiting?AWAITS.ring:(air?.ring(s) ?? 34)*ring.k,V=awaiting?23:clamp(Math.sqrt(11.5*R),12,21),dx=now.p.x-c.x,dz=now.p.z-c.z,d=Math.hypot(dx,dz),ux=d<1?1:dx/d,uz=d<1?0:dz/d; // from its very middle it goes out to one side
    if (!awaiting) keep(dt,c,R,V);
    // Out of its circle it flies in along it, inside it outward: never through the middle.
    const out=clamp((R-d)/R*1.8,-1,1),t=Math.sqrt(Math.max(0,1-out*out));
    const ahead=need(now.p.x+now.v.x*.9,now.p.z+now.v.z*.9),y=Math.max(c.y+(awaiting?0:Math.sin(clock*.55)*2.5),ahead);
    const pull=t*t*V*V/Math.max(R,d);
    steer((uz*dir*t+ux*out)*V,clamp((y-now.p.y)*.9,-11,12),(-ux*dir*t+uz*out)*V,dt,17,-ux*pull,-uz*pull);
  }
  function hang(dt) {
    const dx=goal.x-now.p.x,dy=goal.y-now.p.y,dz=goal.z-now.p.z,l=Math.hypot(dx,dy,dz),k=l*.95>15?15/l:.95;
    steer(dx*k,dy*k,dz*k,dt);
  }

  // --- what the round asks of it -------------------------------------------------------------------
  const act=(name,opts={})=>creature.act(name,opts);
  /** A roof it can take a piece of, near enough, and not hidden from the player: {x,z,y,e}. */
  function roof(clear=null) {
    const e=eye(),c=hangs(),good=[];
    for (const h of wrecking.about(now.p.x,now.p.z,60).slice(0,26)) {
      if (h.kept || h.mark<20 || h.height<5) continue;
      const y=top(h.x,h.z),d=Math.hypot(h.x-now.p.x,h.z-now.p.z),off=Math.hypot(h.x-c.x,h.z-c.z);
      if (d<12 || d>66 || y>now.p.y+18 || about(h.x,h.z)-y>12 || y<h.base+h.height*.5) continue;
      const k=-Math.abs(d-32)*.7-off*.3+Math.min(20,Math.sqrt(h.area))-(h.area>3000?12:0)-Math.max(0,20-Math.hypot(h.x-e.x,h.z-e.z))*4;
      good.push({k,x:h.x,z:h.z,y,e:h});
    }
    good.sort((a,b)=>b.k-a.k);
    // The best of them that shows, and that it gets to and away from without a climb over towers.
    for (const {x,z,y,e:h} of good.slice(0,9)) {
      const l=Math.hypot(x-e.x,y+7-e.y,z-e.z);
      if (view.raycast(e.x,e.y,e.z,(x-e.x)/l,(y+7-e.y)/l,(z-e.z)/l,l-7) || clear && !clear(x,y+7,z)) continue;
      const r={x,z,y,e:h,t:clock};
      if (across(r,c,clear).toll<=46) return r;
    }
    return null;
  }
  /** No roof is near, but open water is: a place on it to be skimmed as an eagle takes a fish, {x,z,y,wet}. What it takes hold of lies under there. */
  function shoal(clear=null) {
    const e=eye(),c=hangs(),b=bearing(e);let best=null;
    for (const d of [32,24,42,52]) for (const turn of [1.1,-1.1,1.6,-1.6,.6,-.6,2.2,-2.2]) {
      const x=now.p.x+Math.sin(b+turn)*d,z=now.p.z+Math.cos(b+turn)*d,w=wetAt(x,z);
      if (!w || Math.hypot(x-e.x,z-e.z)<46 || about(x,z)>w.y+3) continue;
      const l=Math.hypot(x-e.x,w.y+7-e.y,z-e.z);
      if (view.raycast(e.x,e.y,e.z,(x-e.x)/l,(w.y+7-e.y)/l,(z-e.z)/l,l-7) || clear && !clear(x,w.y+7,z)) continue;
      const r={x,z,y:w.y+1.2,wet:w.y,t:clock},{toll}=across(r,c,clear);
      if (toll<=46 && (!best || toll<best.toll)) best={...r,toll};
      if (best?.toll<10) return best;
    }
    return best;
  }
  /** The water there, if it is deep enough to hide something. */
  const wetAt=(x,z)=>{const w=view.waterAt(x,z);return w && w.y>floor(x,z)+.5?w:null;};
  /** The way over a roof on which it comes to it and gets away from it again without going through what stands beside it: {ux,uz,T,toll}. Across it
   *  the way it comes, already bending back to where it will hang, if that is open and shows. clear(x,y,z): from where the player will be. */
  function across(r,c,clear=null) {
    const l=Math.hypot(c.x-r.x,c.z-r.z) || 1,m=Math.hypot(r.x-now.p.x,r.z-now.p.z) || 1,b=bearing(eye()),T=clamp(l/13,2.2,3.4);
    const e=eye(),q0={p:{},v:{},a:{}},shows=clear ?? ((x,y,z)=>{const l=Math.hypot(x-e.x,y-e.y,z-e.z);return !view.raycast(e.x,e.y,e.z,(x-e.x)/l,(y-e.y)/l,(z-e.z)/l,l-9);});
    const lost=(way,k)=>{const {p}=way.at(way.T*k,q0);return shows(p.x,p.y,p.z)?0:20;};
    const way0=Math.atan2((r.x-now.p.x)/m+.45*(c.x-r.x)/l+.25*Math.sin(b),(r.z-now.p.z)/m+.45*(c.z-r.z)/l+.25*Math.cos(b));let best=null;
    for (const off of [0,.6,-.6,1.2,-1.2]) {
      const ux=Math.sin(way0+off),uz=Math.cos(way0+off),q={p:{x:r.x-ux*AHEAD,y:r.y+GRABS,z:r.z-uz*AHEAD},v:{x:ux*14,y:0,z:uz*14}};
      // From the roof on it is over it already: only the first and the last moment are left to it.
      const to=over(now,q,GRAB,need,{down:.12,up:perch?.5:.2}),off_=over(q,{p:c},T,need,{up:.07}),toll=to.toll+off_.toll+Math.abs(off)*9+lost(to,.45)+lost(to,.75)+lost(off_,.35);
      if (!best || toll<best.toll) best={ux,uz,T,toll};
      if (best.toll<10) break;
    }
    return best;
  }
  /** A roof it can sit on with its back to the player, and be seen there, from where they are flown to as well. */
  function seat() {
    const e=eye(),c=hangs();let best=null,most=-Infinity;
    for (const h of wrecking.about(c.x,c.z,70).slice(0,26)) {
      if (h.kept || h.fall || h.mark<26 || h.height<7 || h.area<140 || h.r<8) continue;
      for (const [a,b] of [[0,0],[.35,0],[-.35,0],[0,.35],[0,-.35]]) {
        const x=h.x+a*h.r,z=h.z+b*h.r,y=top(x,z);
        if (y<h.base+h.height*.45 || y>e.y+34 || y>now.p.y+30) continue;
        const rough=[[7,0],[-7,0],[0,7],[0,-7]].reduce((m,[i,j])=>Math.max(m,top(x+i,z+j)-y),0);
        if (rough>4) continue;
        const d=Math.hypot(x-e.x,z-e.z);
        if (d<52 || d>170) continue;
        // Its wings, its neck and its tail need room there too: a tower beside it is no place for them.
        let close=0;for (let n=0;n<8;n++) if (top(x+Math.cos(n*.785)*17,z+Math.sin(n*.785)*17)>y+9) close++;
        const k=Math.min(46,h.height)-rough*3-close*9-Math.max(0,y-e.y-8)*.9-Math.hypot(x-c.x,z-c.z)*.35-(a || b?4:0);
        if (k<=most) continue;
        const l=Math.hypot(x-e.x,y+16-e.y,z-e.z);
        if (view.raycast(e.x,e.y,e.z,(x-e.x)/l,(y+16-e.y)/l,(z-e.z)/l,l-8) || !shown(x,y+16,z,true)) continue;
        most=k;best={x,z,y,e:h,t:clock};
      }
    }
    return best;
  }
  /** What it stands on: where that ends it holds on to the edge. */
  const under=q=>(x,z)=>{const y=top(x,z);return Math.abs(y-q.y)<2.6?y:q.y+(y>q.y?1.2:-1.2);};
  /** Down on to a place, its back or its face where it is asked: it brakes, throws its feet out, and stands. */
  function land(q,yaw,T,then) {
    perch=null;goal=null;facing=()=>yaw;
    fly({seat:{x:q.x,y:q.y,z:q.z,yaw},to:{p:{x:q.x,y:q.y+STANDS+1.5,z:q.z},v:{x:0,y:-3.4,z:0}},T,down:.3,how:u=>({legs:mix(-1,1,smooth(.35,.72,u)),grip:mix(.6,0,smooth(.5,.8,u)),pitch:mix(0,34,smooth(.45,.9,u)),beat:u>.5?1:.3,rate:.72}),
      end() {perch={...q,floor:under(q),yaw};now.v.x=now.v.z=0;stamp(q);then?.();}},
    {to:{p:{x:q.x,y:q.y+STANDS,z:q.z},v:{x:0,y:0,z:0}},T:.5,free:true,how:()=>({beat:.2})});
    goal={x:q.x,y:q.y+STANDS,z:q.z};
  }
  /** It comes down hard: what it lands on feels it. */
  function stamp(q) {
    const R=Math.random,e={x:q.x,y:q.y,z:q.z,force:.9};
    hooks.step?.(e,Math.hypot(q.x-eye().x,q.z-eye().z));
    wrecking.shake(q.x,q.z,26,3);
    for (let k=0;k<26;k++) {const a=k/26*6.283+R()*.2,v=8+8*R();effects.smoke({x:q.x+Math.cos(a)*6,y:q.y+.8,z:q.z+Math.sin(a)*6,vx:Math.cos(a)*v,vy:1+2*R(),vz:Math.sin(a)*v,size:1.8,sizeEnd:7+3*R(),r:.45,g:.43,b:.4,alpha:.34,life:1.7+R(),drag:1.6,spin:R()-.5,wind:.4,fadeIn:.05});}
    if (!q.e) {const p=along(s);wrecking.trample(q.x,q.z,8,p.dx,p.dz);}
  }
  /** Off what it stands on; what it stood on is pushed down behind it. */
  function lift(give=true) {
    if (!perch) return;
    const q=perch,b=bearing(eye());perch=null;
    if (give && q.e) q.e.fall?.release();
    goal=null;
    fly({to:{p:{x:now.p.x-Math.sin(b)*9,y:now.p.y+20,z:now.p.z-Math.cos(b)*9},v:{x:-Math.sin(b+.9*dir)*11,y:5,z:-Math.cos(b+.9*dir)*11}},T:1.5,how:u=>({beat:1.15,rate:.85,legs:mix(.2,-.7,u),pitch:mix(30,16,u)})});
  }
  /** About to do something: it takes off first from where it sits. */
  function away() {if (perch) {const q=perch;perch=null;q.e?.fall?.release();}goal=null;legs=[];}

  function begin(name) {return {name,t:0,n:0};}
  function start({name,seconds,side=1}) {
    leave();
    plan=begin(name);plan.seconds=seconds;plan.side=side;
    if (name==='hurl') {
      away();
      const c=hangs(),r=(aimed && clock-aimed.t<.5?aimed:roof() ?? shoal()) ?? (()=>{const p=along(s+16),q={x:p.x,z:p.z};return {...q,y:carries(q.x,q.z)};})();
      plan.target=r;
      const {ux,uz,T,toll}=across(r,c),vx=ux*14,vz=uz*14;
      act('snatch');
      // Its feet are out before it: its middle is that much behind what they close on.
      fly({to:{p:{x:r.x-ux*AHEAD,y:r.y+GRABS,z:r.z-uz*AHEAD},v:{x:vx,y:0,z:vz}},T:GRAB,down:.12,face:u=>u>.2?Math.atan2(ux,uz):null,how:u=>({beat:mix(.7,.3,u),rate:.6,level:smooth(.4,.75,u),slope:24})},
        {to:{p:c},T,up:toll>70?.2:.07,slack:1.6,start() {goal=c;facing=()=>bearing(eye());},how:()=>({beat:1.1,rate:.8})});
    } else if (name==='breath') {away();goal=hangs();facing=()=>bearing(eye());approach(goal);}
    else if (name==='swipe') {
      const q=seen && clock-seen.t<1.5 && seen.e?seen:seat(),p=along(s+6),r=q ?? {x:p.x,z:p.z,y:carries(p.x,p.z)},b=Math.atan2(eye().x-r.x,eye().z-r.z);
      away();
      const d=Math.hypot(r.x-now.p.x,r.z-now.p.z,r.y+STANDS-now.p.y);
      plan.side=Math.random()<.5?-1:1;plan.next=null;
      land(r,b+Math.PI,clamp(d/17,1.8,3.4),()=>{if (!plan) return;plan.next=plan.t+.45;
        // What it sits on is worked out while it tears at it, and goes when it leaves.
        if (r.e && !wrecking.great(r.e)) wrecking.prepare(r.e,{dx:Math.sin(b),dz:Math.cos(b),y:r.e.base+r.e.height*.8,r:8,h:12,speed:9,by:'claw'});});
    } else if (name==='lunge') {away();facing=()=>bearing(eye());goal=hangs();approach(goal);}
    else if (name==='charge') dive(seconds);
    else if (name==='roar') {if (!perch) {goal=hangs();facing=()=>bearing(eye());approach(goal);}act('roar');}
  }
  /** To where it hangs, in the time that takes. */
  function approach(to) {
    const d=Math.hypot(to.x-now.p.x,to.y-now.p.y,to.z-now.p.z);
    if (d<9) {legs=[];mode='hold';return;}
    fly({to:{p:to},T:clamp(d/18+.5,1.1,3),down:.1,slack:1.6});
  }
  /** Up over the roofs, over on to its wing, and down at the helicopter; close before it it throws itself aside. */
  function dive(seconds) {
    away();
    const {e,ux,uz,m,X,v,far,w}=swoop(),A=clamp(seconds*.36,2.1,3);
    const U={x:e.x+ux*112,z:e.z+uz*112};U.y=Math.max(centre().y+16,e.y+54,need(U.x,U.z)+10);
    past=e;plan.dive=A;facing=null;dir=m;
    const down_={to:{p:X,v},T:seconds-A,down:.12,face:u=>u<.8?bearing(eye()):null,start() {close=9;},by:u=>smooth(0,.6,u),
      how:u=>({beat:u>.78?.9:.03,rate:.8,fold:.42*smooth(.02,.2,u)*(1-smooth(.6,.8,u)),legs:mix(-1,.7,smooth(.7,.95,u)),grip:.1,rear:14*smooth(.1,.4,u),jaw:mix(8,34,smooth(.5,.85,u)),crest:.9})};
    const out={to:{p:far,v:w},T:2.3,slack:1.9,start() {close=2;gust(.6);},by:u=>1-smooth(.5,1,u),how:()=>({beat:1.15,rate:.8,legs:-.4})};
    // Up there it takes aim again: at where the helicopter is by then, or is on its way to.
    fly({to:{p:U,v:{x:-ux*9,y:2,z:-uz*9}},T:A,how:u=>({beat:1.1,rate:.8,crest:mix(.2,.9,u)}),face:()=>bearing(eye()),
      end() {const g=place_();if (Math.hypot(g.x-e.x,g.y-e.y,g.z-e.z)>3) {const n=swoop();past=n.e;dir=n.m;down_.to={p:n.X,v:n.v};out.to={p:n.far,v:n.w};}}},down_,out);
  }
  const SIDE=17;
  /** The way past the helicopter, and on from there. */
  function swoop() {
    const e={...(({x,y,z})=>({x,y,z}))(place_())},l=Math.hypot(now.p.x-e.x,now.p.z-e.z) || 1,ux=(now.p.x-e.x)/l,uz=(now.p.z-e.z)/l;
    // What the player does not see of it out there, a little further, and on its way back from there: by where they are, and where they are flown to.
    const c=centre(),out=(far,w)=>[[far.x,far.y,far.z],[far.x+w.x,far.y+4,far.z+w.z],...[.3,.55,.8].map(k=>[mix(far.x+w.x,c.x,k),mix(far.y+4,c.y,k),mix(far.z+w.z,c.z,k)])].reduce((n,p)=>n+(shown(...p)?0:11)+(shown(...p,true)?0:11),0);
    // Past it on the side where there is room, and on from there where the way is open: across, half back the way it came, or on by the helicopter; and not out behind a tower.
    const pass=[1,-1].flatMap(m=>{
      const x=e.x+ux*25+uz*SIDE*m,z=e.z+uz*25-ux*SIDE*m,y=Math.max(e.y+7,need(x,z)+2);
      return [[58,22,-20,22,0],[46,62,-9,27,6],[34,-70,-27,15,16]].map(([side,back,vb,vs,less])=>{
        const far={x:x+uz*side*m+ux*back,z:z-ux*side*m+uz*back},v={x:ux*vb+uz*vs*m,y:4,z:uz*vb-ux*vs*m};far.y=Math.max(y+34,need(far.x,far.z)+8);
        const l=Math.hypot(far.x-x,far.z-z),w={x:(far.x-x)/l*15,y:4,z:(far.z-z)/l*15};
        return {m,x,y,z,v,far,w,toll:over({p:{x,y,z},v},{p:far,v:w},2.3,need).toll+(far.y-e.y)*.25+y-e.y+less+out(far,w)};
      });
    }).sort((a,b)=>a.toll-b.toll)[0];
    return {e,ux,uz,m:pass.m,X:{x:pass.x,y:pass.y,z:pass.z},v:pass.v,far:pass.far,w:pass.w};
  }
  function leave() {
    if (plan?.name==='breath') plan.down?.release();
    plan=told=null;facing=null;
    if (perch) lift();
    else if (mode!=='leg') {goal=null;mode='soar';}
    else goal=null;
    // On in the sense it turns already.
    const c=centre();dir=(now.p.z-c.z)*now.v.x-(now.p.x-c.x)*now.v.z>0?1:-1;
  }
  function stagger({side=0,weak}) {
    const q=perch;leave();
    creature.stop();
    const mside=weak==='kneeL'?'L':weak==='kneeR'?'R':side<0?'R':'L',c=hangs(),k=mside==='L'?1:-1,yw=at.yaw;
    act('stagger',{side:mside,strength:weak==='back'?1.3:1});
    // It drops away to the side whose wing gave, and catches itself over the roofs.
    // Not down on to what stands there: a little to the other side, or not as deep.
    let way=null;
    for (const m of [7,1,-6,16,-15,26]) {
      const x=now.p.x+now.v.x*.45+Math.cos(yw)*k*m,z=now.p.z+now.v.z*.45-Math.sin(yw)*k*m,y=Math.max(now.p.y-(q?-3:13),need(x,z)-2),to={p:{x,y,z},v:{x:0,y:2,z:0}};
      const toll=over(now,to,1.9,(x,z)=>need(x,z)-3,{up:q?.5:.06}).toll+Math.abs(m-7)*.5+Math.max(0,y-now.p.y+13)*.6;
      if (!way || toll<way.toll) way={to,toll};
    }
    facing=()=>bearing(eye());goal=c;
    fly({to:way.to,T:1.9,free:way.toll<4,up:q?.5:.06},{to:{p:c},T:2.4,slack:1.6});
    told={t:4.3};
  }

  // --- the wind of its wings ------------------------------------------------------------------------
  /** Along the ground from under it at the player: dust, leaves, all that is loose. k: how hard. */
  function gust(k,wide=1) {
    const e=eye(),b=bearing(e),R=Math.random,x0=now.p.x,z0=now.p.z,d=Math.hypot(e.x-x0,e.z-z0);
    for (let n=0;n<30*k;n++) {
      const a=b+(R()-.5)*.9*wide,far=10+R()*Math.min(70,d*.7),x=x0+Math.sin(a)*far,z=z0+Math.cos(a)*far,y=top(x,z),v=24+R()*18,shade=.42+.14*R();
      if (y>now.p.y-6) continue;
      const wet=wetAt(x,z);if (wet) {mist(x,wet.y,z,Math.sin(a)*v,Math.cos(a)*v,.16);continue;}
      effects.smoke({x,y:y+.8+R()*2,z,vx:Math.sin(a)*v,vy:2+R()*5,vz:Math.cos(a)*v,size:1.4+R()*1.6,sizeEnd:7+R()*6,r:shade,g:shade*.95,b:shade*.87,alpha:.2+.14*R(),life:1.3+R()*1.1,drag:.75,lift:.5,spin:R()-.5,wind:.4,fadeIn:.07});
    }
    for (let n=0;n<9*k;n++) {const a=b+(R()-.5)*.8,far=14+R()*40,x=x0+Math.sin(a)*far,z=z0+Math.cos(a)*far,y=top(x,z);if (y<now.p.y-6 && !wetAt(x,z)) effects.debris.piece(n%2?'slab':'chunk',{x,y:y+.6,z,vx:Math.sin(a)*(16+R()*14),vy:5+R()*9,vz:Math.cos(a)*(16+R()*14),size:[.25+R()*.7,.06+R()*.1,.3+R()*.6],color:[.2,.19,.18],life:7},R);}
    return b;
  }
  /** Three seconds of all it has in its wings: roofs before it are stripped, one house gives way, the helicopter is shaken. */
  function gale(dt) {
    const t=plan.t-plan.seconds;
    if (t<0 || t>3.1) return;
    if (plan.n===0) {plan.n=1;plan.beats=0;const g=wrecking.grand({x:now.p.x,z:now.p.z},eye(),{near:12,most:150});if (g) {const l=Math.hypot(g.x-now.p.x,g.z-now.p.z) || 1;plan.big=g;plan.down=wrecking.prepare(g,{dx:(g.x-now.p.x)/l,dz:(g.z-now.p.z)/l,y:g.base+g.height*.8,r:10,h:12,speed:13,by:'gale'});}hooks.gale?.(1);}
    if (t>1.5 && plan.down) {plan.down.release();plan.down=null;}
    if (t>.35+plan.beats*.8 && plan.beats<4) {
      const b=gust(1.5),far=26+plan.beats*17,x=now.p.x+Math.sin(b)*far,z=now.p.z+Math.cos(b)*far;
      plan.beats++;
      wrecking.trample(x,z,9,Math.sin(b),Math.cos(b),18);wrecking.shake(x,z,34,3);
      const h=wrecking.about(x,z,30).find(h=>h!==plan.big && !h.kept && !h.fall && h.height>5);
      if (h) wrecking.struck({x:h.x,y:h.base+h.height-1,z:h.z,r:5.5,dx:Math.sin(b),dz:Math.cos(b)});
      hooks.gust?.(.34+.1*plan.beats);
    }
  }
  /** Water thrown up along (sn,cs), s metres high: jets that leave fast, hang and come down as curtains, sheets that tear, and drops. */
  function spurt(x,y,z,sn,cs,s,jets,drops) {
    const {particles}=effects,R=Math.random,r=(a,b)=>a+R()*(b-a);
    for (let n=0;n<jets;n++) {
      // Out to either side of its way and on along it, as a keel throws it.
      const m=n%2?1:-1,out=r(.15,.95)*m,on=r(.1,.9),up=r(.55,1.25),l=Math.hypot(out,on,up),go=s*r(.45,1.15),drag=r(3,4.2),b=r(.82,1.1),fat=r(.7,1.25),dx=(sn*on+cs*out)/l,dz=(cs*on-sn*out)/l,dy=up/l;
      for (let k=0;k<5;k++) {
        const u=(k+r(.3,1))/5,w=go*u*drag;
        particles.lump(DIRT,{x:x+dx*u,y:y+.2,z:z+dz*u,vx:dx*w,vy:dy*w,vz:dz*w,size:s*.045*fat,sizeEnd:s*r(.13,.22)*fat,stretch:.08,wide:1.3+.9*u,r:.7*b,g:.77*b,b:.8*b,r2:.76,g2:.82,b2:.85,alpha:.9-.5*u*u,life:r(1.3,2.1)-.7*u,drag,lift:-r(6,9)-6*u,fadeIn:.01,ease:3,spin:r(-.4,.4),foot:y,wind:.1,weak:k%2>0});
      }
      if (n%3===0) particles.lump(SPRAY,{x,y:y+.3,z,vx:dx*go*1.5,vy:dy*go*1.5+2,vz:dz*go*1.5,size:s*.08,sizeEnd:s*r(.3,.5),r:.72,g:.79,b:.82,alpha:1,life:r(1,1.6),drag:.8,lift:-9.8,fadeIn:.01,ease:1.6,foot:y,rot:r(0,6.3),weak:true});
    }
    for (let n=0;n<drops;n++) {const a=R()*6.283,o=r(1,.5*s),up=r(.4,1.15)*Math.sqrt(19.6*s*.8);particles.drop({x:x+r(-2,2),y:y+.2,z:z+r(-2,2),vx:Math.cos(a)*o+sn*o,vy:up,vz:Math.sin(a)*o+cs*o,size:r(.12,.34),sizeEnd:.08,r:.78,g:.85,b:.89,alpha:.8,life:r(.9,2),lift:-9.8,stretch:.07,floor:y,weak:true});}
  }
  /** Its feet cut the water, close, and tear loose what lay under it. */
  function plunge({x,z},y) {
    const b=Math.atan2(now.v.x,now.v.z);
    spurt(x,y,z,Math.sin(b),Math.cos(b),31,24,110);
    hooks.plunge?.({x,y,z});
  }
  /** Before that the claws draw a line through it, and after it what they carry runs with water. */
  function runs(dt) {
    const {t,target:{wet}}=plan,p=creature.motion.claw(claw_),R=Math.random,b=Math.atan2(now.v.x,now.v.z);
    if (t<GRAB-.45 || t>GRAB+2.4 || (plan.drip=(plan.drip ?? 0)-dt)>0) return;
    plan.drip=.033;
    if (t<GRAB+.3) {if (p.y<wet+3.4) spurt(p.x,wet,p.z,Math.sin(b),Math.cos(b),11,2,6);return;}
    const k=1-(t-GRAB)/2.4;
    for (let n=0;n<2+8*k;n++) effects.particles.drop({x:p.x+(R()-.5)*6,y:p.y-1-R()*3,z:p.z+(R()-.5)*6,vx:now.v.x*.6+R()-.5,vy:-1-2*R(),vz:now.v.z*.6+R()-.5,size:.1+.2*R(),sizeEnd:.07,r:.78,g:.85,b:.89,alpha:.75,life:1+.8*R(),lift:-9.8,stretch:.07,floor:wet,weak:true});
  }
  /** What wings blow off the water: flat and thin, and torn off at once. */
  function mist(x,y,z,vx,vz,k) {
    const R=Math.random;
    effects.smoke({x,y:y+.25,z,vx,vy:.4+R(),vz,size:.5+.5*R(),sizeEnd:2.2+1.8*R(),wide:2.6,r:.78,g:.83,b:.86,alpha:k*(.7+.6*R()),life:.7+.7*R(),drag:.9,lift:-1.2,spin:0,wind:.4,fadeIn:.1,ease:1.4});
    if (R()<.7) effects.particles.drop({x,y:y+.2,z,vx:vx*.9,vy:1.5+3*R(),vz:vz*.9,size:.08+.12*R(),sizeEnd:.05,r:.78,g:.85,b:.89,alpha:.7,life:.5+.5*R(),lift:-9.8,stretch:.07,floor:y,weak:true});
  }
  /** Each beat near the ground raises what lies there. */
  function beaten({force}) {
    const y=top(now.p.x,now.p.z),h=now.p.y-y;
    hooks.beat?.({...now.p,force},Math.hypot(now.p.x-eye().x,now.p.y-eye().y,now.p.z-eye().z));
    if (h>44 || force<.4) return;
    const R=Math.random,k=(1-h/60)*force,wet=wetAt(now.p.x,now.p.z);
    if (wet) for (let n=0;n<12*k;n++) {const a=R()*6.283,d=5+R()*13,x=now.p.x+Math.cos(a)*d,z=now.p.z+Math.sin(a)*d,v=10+R()*9;if (wetAt(x,z)) mist(x,wet.y,z,Math.cos(a)*v,Math.sin(a)*v,.15*k);}
    else for (let n=0;n<12*k;n++) {const a=R()*6.283,d=5+R()*13,x=now.p.x+Math.cos(a)*d,z=now.p.z+Math.sin(a)*d,g=top(x,z),v=10+R()*9;effects.smoke({x,y:g+.6,z,vx:Math.cos(a)*v,vy:1+R()*2,vz:Math.sin(a)*v,size:1.4,sizeEnd:6+R()*4,r:.46,g:.44,b:.41,alpha:.22*k,life:1.4+R(),drag:1.4,spin:R()-.5,wind:.4,fadeIn:.08});}
  }
  creature.onBeat=beaten;
  creature.onStrike=e=>{
    if (e.by==='foot' && plan?.target?.wet!==undefined) {plunge(e,plan.target.wet);return;}
    wrecking.struck({...e,r:e.r*1.25});
    const b=Math.atan2(e.dx,e.dz),R=Math.random;
    for (let k=0;k<14;k++) effects.debris.piece(k%2?'slab':'chunk',{x:e.x+(R()-.5)*7,y:e.y+R()*2,z:e.z+(R()-.5)*7,vx:Math.sin(b)*(3+R()*9)+(R()-.5)*10,vy:4+R()*10,vz:Math.cos(b)*(3+R()*9)+(R()-.5)*10,size:[.4+R()*.9,.15+R()*.2,.4+R()*.8],color:[.3,.28,.26],life:18,trail:k%4===0?1:0},R);
    hooks.strike?.(e);
  };

  // --- each moment ------------------------------------------------------------------------------------
  function think(dt) {
    if (told && !plan && (told.t-=dt)<0) {told=null;facing=null;goal=null;if (mode==='hold') mode='soar';}
    if (!plan) {recall(dt);return;}
    plan.t+=dt;
    const {name,t}=plan;
    if (name==='hurl') {if (plan.target?.wet!==undefined) runs(dt);if (plan.n===0 && t>FLING && act('fling')) {plan.n=1;gust(.35,.6);}}
    else if (name==='breath') {if (mode==='hold') goal=hangs();gale(dt);}
    else if (name==='lunge') {if (mode==='hold') goal=hangs(s+3);if (plan.n===0 && t>plan.seconds-1) {plan.n=1;act('roar');}}
    else if (name==='swipe' && perch && plan.next!==null && t>plan.next && t<plan.seconds-1) {if (act('swipe',{side:plan.side>0?'L':'R'})) {plan.side=-plan.side;plan.next=t+3.2;}}
  }
  /** Where it stands its tail reaches 38 m back, 12 m up: with a wall there it is laid round to the side that is open, as a cat's is. Degrees a joint. */
  function curled(q,yaw) {
    if (clock-curl.t<.3) return curl.by;
    let best=0,least=Infinity;
    for (const by of [0,5,-5,10,-10,15,-15,20,-20]) {
      let x=q.x-Math.sin(yaw)*12.2,z=q.z-Math.cos(yaw)*12.2,a=yaw+Math.PI,toll=Math.abs(by)*.02+(by===curl.by?0:.12);
      for (let k=0;k<9;k++) {
        a-=by/DEG*(k<8?1:0);x+=Math.sin(a)*3.2;z+=Math.cos(a)*3.2;
        if (Math.max(top(x,z),top(x+Math.cos(a)*2.5,z-Math.sin(a)*2.5),top(x-Math.cos(a)*2.5,z+Math.sin(a)*2.5))>q.y+9.5) toll+=1;
      }
      if (toll<least) {least=toll;best=by;}
    }
    curl.t=clock;return curl.by=best;
  }
  /** What its body does follows from how it flies; what it is about says the rest. */
  function bearingOf(u) {
    const q=legs[0],f=q?.face?q.face(u):facing?.() ?? null;
    if (f!==null && f!==undefined) return f;
    return speed()>4?Math.atan2(now.v.x,now.v.z):at.yaw;
  }
  function body(u,yaw) {
    const {v,a}=now,sn=Math.sin(yaw),cs=Math.cos(yaw),fast=Math.hypot(v.x,v.z),slow=1-smooth(5,15,fast),push=a.x*sn+a.z*cs,aside=a.x*cs-a.z*sn,on=v.x*sn+v.z*cs;
    const how={
      beat:clamp(.32+.68*slow+.05*v.y+.035*push,.03,1.1),rate:mix(.44,.72,slow)+.12*clamp(v.y/9,0,1),
      pitch:mix(Math.atan2(v.y,Math.max(6,fast))*DEG*.75,42,slow)-clamp(push*1.5,-24,10)*(1-slow*.5)-clamp(on-4,-9,9)*slow*1.4,
      bank:clamp(-Math.atan2(aside,9.81)*DEG*mix(.95,.5,slow),facing?-34:-58,facing?34:58),
      legs:mix(-1,-.12,slow),crest:mix(.1,.42,slow),fold:clamp((-v.y-13)/30,0,.66),
    };
    if (v.y<-9) how.beat*=.12;
    if (plan?.name==='breath') {const t=plan.t-plan.seconds;if (t<0) Object.assign(how,{pitch:how.pitch+8*slow,rear:15,crest:.9,jaw:12});else Object.assign(how,{beat:1.15,rate:.92,crest:1,jaw:30,rear:-4,pitch:how.pitch+6});}
    // The wing whose joint is open is the one it leads with.
    if (plan?.name==='lunge') {how.bank+=plan.side*13;how.pitch-=9;how.rear=12;how.jaw=16;how.crest=.7;}
    if (perch) {
      Object.assign(how,{stand:1,fold:1,beat:0,legs:0,grip:.85,pitch:plan?.name==='swipe'?33:foot?16+4*Math.sin(clock*.9):26,bank:foot?Math.sin(clock*.8)*5-tilt:0,crest:.3});
      if (foot) Object.assign(how,{crest:0,jaw:15,rear:-6+5*Math.sin(clock*.9),raise:-4});
    }
    const sits=perch ?? legs[0]?.seat;
    if (sits) how.curl=curled(sits,perch?yaw:sits.yaw)*(perch?1:smooth(.35,.7,u));
    const own=legs[0]?.how?.(u);
    if (own) for (const k in own) if (k==='level') {how.bank*=1-own.level;how.pitch=mix(how.pitch,own.slope,own.level);} else if (k!=='slope') how[k]=own[k];
    return how;
  }
  function place(dt,yaw,how,floorOf=null,still=false) {
    const p=along(s);
    Object.assign(at,{x:now.p.x,y:now.p.y-FEET,z:now.p.z,dx:p.dx,dz:p.dz});
    const gap=turnTo(at.yaw,yaw),v2=now.v.x**2+now.v.z**2,curve=!facing && v2>30 && !legs[0]?.face?(now.v.z*now.a.x-now.v.x*now.a.z)/v2:0,rate=clamp(curve+gap*2.3,-1.9,1.9);
    turn+=((still?0:rate)-turn)*Math.min(1,dt*4.5);at.yaw+=turn*dt;
    const e=eye();look.x=e.x;look.y=e.y;look.z=e.z;
    const watch=how.lie || Math.abs(turnTo(at.yaw,bearing(e)))>1.35 || perch && plan?.name==='swipe' || mode==='leg' && plan?.name==='hurl' && plan.t<GRAB?null:look;
    creature.update(dt,{...now.p,yaw:at.yaw,look:watch,how,ground:floor,floor:floorOf ?? perch?.floor ?? null});
  }
  function update(dt) {
    clock+=dt;close-=dt;
    if (!(dt>0) || !way) return;
    if (round.state==='walk') s=Math.max(s,round.s);
    if (fall) {if (fall.back) up(dt);else down(dt);return;}
    for (const i of AXES) {now.p[i]-=shy.on[i];shy.on[i]=0;}
    think(dt);
    if (perch?.e && !foot && (perch.e.fall?.go || wrecking.gone(perch.e))) {const q=plan?.name==='ruin' && plan.post;lift(false);if (q) {goal={x:q.x,y:q.y+20,z:q.z};facing=()=>bearing(eye());}} // what it came for goes under it: it hangs over that
    let u=0;
    if (mode==='leg') {
      const q=legs[0],on=leg+dt;leg=Math.min(q.T,on);u=leg/q.T;go(leg,dt);
      if (on>=q.T-1e-9) {
        q.end?.();if (legs[0]===q) {legs.shift();begin1();}
        // What is left of this moment belongs to what comes next: it does not stop in the air between two stretches.
        const rest=Math.max(0,on-q.T);
        if (mode==='leg') {leg=Math.min(rest,legs[0].T);u=leg/legs[0].T;go(leg,0);} else if (rest && !perch) {if (mode==='hold') hang(rest);else soar(rest);}
      }
    } else if (mode==='hold' && perch) {now.p.x=goal.x;now.p.y+=(goal.y-now.p.y)*Math.min(1,dt*6);now.p.z=goal.z;for (const i of ['x','y','z']) now.v[i]=now.a[i]=0;}
    else if (mode==='hold') hang(dt);
    else soar(dt);
    if (!awaiting) shun(dt);
    const yaw=bearingOf(u),how=body(u,at.yaw);
    place(dt,yaw,perch || awaiting?how:tuck(how,yaw));
    touch(dt);
  }
  /** Nothing of it goes through what stands: what a wing strikes is broken out (wrecking.js limbs), but not the roof it stands on. */
  function touch(dt) {
    if (!creature.object.visible || awaiting) return;
    const all=creature.volumes();
    wrecking.limbs(perch?all.filter(v=>!/^(thigh|shin|belly|chest|arm)/.test(v.part) && Math.min(v.ay,v.by)-v.r>perch.y+1):legs[0] && plan?.name==='hurl' && plan.t<GRAB+.4?all.filter(v=>!/^(thigh|shin)/.test(v.part)):all,at,dt);
  }

  // --- its end ------------------------------------------------------------------------------------------
  /** Beaten it comes down on its road and holds itself up there on its wrists. */
  function reel() {
    leave();legs=[];perch=null;creature.stop();
    const p=stands();foot={x:p.x,z:p.z,y:p.y-(FEET-STANDS),yaw:Math.atan2(eye().x-p.x,eye().z-p.z)};
    act('stagger',{side:Math.random()<.5?'L':'R',strength:.6});
    const d=Math.hypot(p.x-now.p.x,p.y+STANDS-now.p.y,p.z-now.p.z);
    land(p,foot.yaw,clamp(d/26,1.6,3.6));
    swayed=foot.yaw;facing=()=>swayed;
  }
  const stands=()=>{const p=along(s+3);return {x:p.x,z:p.z,y:carries(p.x,p.z)};};
  function lean(yaw) {if (!foot) return;const off=turnTo(foot.yaw,yaw);swayed=foot.yaw+clamp(off*.5,-1.1,1.1);tilt=clamp(Math.sin(off)*9,-9,9);}
  /** One leap to get away, and the wing that was struck gives: it goes over and comes down along yaw, and ploughs on. */
  function topple(yaw) {
    creature.stop();legs=[];mode='fall';plan=told=goal=null;facing=null;perch=null;landing=null;lying=settle=sifted=0;heaps.clear();
    unshy();
    const p=foot ?? {x:at.x,z:at.z,y:at.y};
    now.p={x:p.x,y:p.y+FEET,z:p.z};now.v={x:0,y:0,z:0};
    const side=turnTo(at.yaw,yaw)>=0?1:-1;
    fall={yaw,t:0,x:p.x,z:p.z,y:p.y+FEET,side};
    // How much room there is on either side of where it comes to lie: a wing that has none is drawn in.
    const x=p.x+Math.sin(yaw)*REST,z=p.z+Math.cos(yaw)*REST,y=bed(x,z);
    room=[1,-1].map(m=>{let r=44;for (const h of [4,9]) {const hit=view.raycast(x,y+h,z,Math.cos(yaw)*m,0,-Math.sin(yaw)*m,44);if (hit) r=Math.min(r,hit.t);}return clamp((40-r)/26,.06,1);});
  }
  /** What holds it up when it is down: the ground, and on water it floats, its wings awash. */
  const bed=(x,z,sinks=1)=>{const g=floor(x,z)+strewn(x,z)*sinks,w=view.waterAt(x,z);return w && w.y-g>3?w.y-1.3:g;};
  /** Its trunk lies on what is under its chest and under its hips, not on the top of the one heap under its middle; and it is heavy: it presses that down. */
  function couch(x,z,yaw) {
    const s=Math.sin(yaw),c=Math.cos(yaw),side=(d,m)=>bed(x+s*d+c*m,z+c*d-s*m,.6),at_=d=>(side(d,0)*2+side(d,4)+side(d,-4))/4,front=at_(6),back=at_(-9);
    return {y:(front*.55+back*.45),slope:clamp(Math.atan2(front-back,15)*DEG,-13,13)};
  }
  /** And what the houses it comes down on leave: it lies on their ruins, not under them. Known as soon as one begins to go (heap.js); where one
   *  goes later than it lies there, the heap lifts it no faster than LIFTS metres a second. */
  const heaps=new Map(),HEAP=4,LIFTS=3.5,laidAt=(i,j)=>{
    const key=i*65536+j;let c=heaps.get(key);
    if (!c) heaps.set(key,c={x:i*HEAP,z:j*HEAP,y:0,to:0}),c.y=c.to=heapAt(c);
    return c.y;
  },heapAt=({x,z})=>{const d=destruct?.heap.depth;if (!d) return 0;const v=(d(x-1.3,z-1.3)+d(x+1.3,z-1.3)+d(x-1.3,z+1.3)+d(x+1.3,z+1.3))/4;return Math.min(7,v>.3?v+.4*Math.min(1,v):v);};
  function strewn(x,z) {const u=x/HEAP,v=z/HEAP,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;return (laidAt(i,j)*(1-a)+laidAt(i+1,j)*a)*(1-b)+(laidAt(i,j+1)*(1-a)+laidAt(i+1,j+1)*a)*b;}
  function strew(dt) {
    const anew=(sifted-=dt)<=0;if (anew) sifted=.15;
    for (const c of heaps.values()) {if (anew) c.to=heapAt(c);c.y+=clamp(c.to-c.y,-LIFTS*dt,LIFTS*dt);}
  }
  /** Where its middle is t seconds into the fall. It strikes the ground where that is, not where it was under its feet. */
  function falls(f,t) {
    const q=falling(t),x=f.x+Math.sin(f.yaw)*q.on,z=f.z+Math.cos(f.yaw)*q.on,{y:g,slope}=couch(x,z,f.yaw);
    return {x,z,g,slope,y:t<RISES?f.y+q.up:mix(f.y+q.up,g+6.4+(f.y+q.up-(f.y-(STANDS-6.4))),smooth(RISES,STRIKES,t))};
  }
  /** Its place and how it holds itself at the moment of the fall it is at (f.t). */
  function goes(f,dt) {
    strew(dt);
    // Backwards it has let go of the ground before it leaves it.
    const {t}=f,{x,y,z,g,slope}=falls(f,t),k=smooth(STRIKES-.12,STRIKES+.3,t),lie=f.back?smooth(STRIKES+.1,STRIKES+.8,t):k;
    now.v={x:(x-now.p.x)/dt,y:(y-now.p.y)/dt,z:(z-now.p.z)/dt};now.p={x,y,z};
    const gives=smooth(RISES-.35,RISES+.5,t),m=f.side,L=m>0?'foldL':'foldR',R=m>0?'foldR':'foldL',over_=smooth(RISES-.2,STRIKES-.5,t)*(1-k);
    const how={beat:(1.25-gives*.7)*(1-k),rate:.95,pitch:mix(mix(46,-38,smooth(RISES-.1,STRIKES-.7,t)),slope,k),bank:-m*(26*gives+34*over_)*(1-k),legs:mix(mix(-.3,.3,gives),-.7,k),grip:.25,jaw:mix(30,13,k),crest:mix(.9*(1-gives),0,k),rear:mix(12*gives,0,k),lie,
      [L]:mix(.92*gives,room[m>0?0:1]*.8+.12,k),[R]:mix(.12*gives,room[m>0?1:0]*.8,k),stand:t<.22?1:0,fold:mix(1,0,smooth(.05,.5,t))};
    if (f.back) {
      // It pushes itself off before it turns over, and comes down as it stands there: upright, its tail laid round.
      now.p.y+=8*(1-smooth(STRIKES-.1,STRIKES+.6,t))*smooth(RISES+.5,STRIKES-.5,t);
      const e=1-smooth(.4,1.7,t),q={x:f.x,z:f.z,y:f.y-STANDS};
      if (e>0) Object.assign(how,{pitch:mix(how.pitch,mix(16,-9,smooth(.05,.4,t)),e),jaw:mix(how.jaw,15,e),rear:mix(how.rear,-4,e),curl:curled(q,foot?.yaw ?? f.yaw)*e,stand:smooth(.9,.35,t),legs:mix(how.legs,0,e)});
    }
    return {x,y,z,g,how};
  }
  /** The fall backwards: where it is of it so many seconds from now. */
  function winds(f,seconds) {
    let {t}=f;
    for (let left=seconds,b=f.back.t;left>1e-6;) {const h=Math.min(left,1/60);left-=h;b+=h;t=Math.max(0,t-h*winding(t)*smooth(0,.5,b));}
    return t;
  }
  /** Out of the dust it lies in, back over its leap, and down to where it stood before the blow: there it stands as it did. */
  function up(dt) {
    const f=fall,b=f.back;f.t=winds(f,dt);b.t+=dt;
    const {how}=goes(f,dt);
    place(dt,f.t<RISES && foot?foot.yaw:f.yaw,how,(x,z)=>bed(x,z),f.t>STRIKES); // and it turns to the player again as it comes down
    if (f.t<=.02) stood(f);
  }
  /** On its feet and its wrists, as the last blow finds it. */
  function stood({x,z,y}) {
    fall=landing=plan=told=null;legs=[];now.v={x:0,y:0,z:0};now.a={x:0,y:0,z:0};
    const q={x,z,y:y-STANDS};foot ??= {x,z,y:y-FEET,yaw:at.yaw};perch={...q,floor:under(q),yaw:foot.yaw};goal={...now.p};mode='hold';swayed=foot.yaw;facing=()=>swayed;
  }
  function down(dt) {
    const f=fall,was=f.t;f.t+=dt;
    const {x,y,z,g,how}=goes(f,dt),{t}=f,sn=Math.sin(f.yaw),cs=Math.cos(f.yaw);
    if (was<.25 && t>=.25) {act('roar');gust(1);hooks.step?.({...now.p,y:g,force:1},Math.hypot(x-eye().x,z-eye().z));}
    if (was<RISES && t>=RISES) creature.stop();
    place(dt,f.yaw,how,(x,z)=>bed(x,z),t>STRIKES);
    if (was<STRIKES && t>=STRIKES) {
      const on=REST-18;landing={x:f.x+sn*on,z:f.z+cs*on,yaw:f.yaw,length:58,width:17};
      hooks.land(landing);
      // A bridge under its wings goes as well as the one under its body.
      for (const m of [1,-1]) for (const d of [11,22,33]) wrecking.bridge(x+cs*m*d,z-sn*m*d,9,sn,cs);
    }
    if (t>STRIKES && t<STRIKES+1.3 && (dust-=dt)<0) { // it ploughs up what it slides over
      dust=.03;const R=Math.random,h=creature.mouth,w=view.waterAt(h.x,h.z),wet=w && w.y>floor(h.x,h.z)+1;
      if (wet) for (let n=0;n<4;n++) effects.smoke({x:h.x+(R()-.5)*8,y:w.y+.3,z:h.z+(R()-.5)*8,vx:sn*12+(R()-.5)*16,vy:7+R()*16,vz:cs*12+(R()-.5)*16,size:2,sizeEnd:7+R()*5,r:.72,g:.77,b:.8,alpha:.3,life:1.4+R(),drag:.6,lift:-11,spin:R()-.5,wind:.3,fadeIn:.04});
      else {
      for (let n=0;n<3;n++) effects.smoke({x:h.x+(R()-.5)*7,y:h.y+.4,z:h.z+(R()-.5)*7,vx:sn*9+(R()-.5)*9,vy:3+R()*5,vz:cs*9+(R()-.5)*9,size:2,sizeEnd:8+R()*4,r:.42,g:.39,b:.34,alpha:.34,life:1.4+R(),drag:1.1,spin:R()-.5,wind:.4,fadeIn:.05});
      effects.debris.piece('slab',{x:h.x,y:h.y+.4,z:h.z,vx:sn*12+(R()-.5)*14,vy:6+R()*8,vz:cs*12+(R()-.5)*14,size:[.5+R(),.2,.5+R()],color:[.13,.13,.135],life:16},R);
      }
    }
    if (!landing) wrecking.limbs(creature.volumes(),at,dt);
    else if ((lying+=dt)<6 && (settle-=dt)<=0) {settle=.12;wrecking.graze(creature.volumes(),at);}
  }

  // --- before the round ------------------------------------------------------------------------------------
  /** High over the place it will come down to it circles, a dark shape against the sky, while the player chooses. */
  function await_(dt) {update(dt);}
  /** It comes: folds its wings, falls out of the sky, opens them over the road, and shrieks. t: seconds since it began. */
  function come(t,dt) {
    const was=t-dt,once=k=>was<k && t>=k;
    if (once(.02) || awaiting) {
      awaiting=false;
      const c=hangs(0),u=bearing(eye());facing=null;goal=c;
      fly({to:{p:{x:c.x-Math.sin(u)*7,y:c.y+30,z:c.z-Math.cos(u)*7},v:{x:Math.sin(u)*4,y:-41,z:Math.cos(u)*4}},T:DOWN,free:true,face:()=>bearing(eye()),how:v=>({beat:v<.12?.8:.02,fold:.74*smooth(.1,.3,v)*(1-smooth(.93,1,v)),pitch:mix(-12,-66,smooth(.1,.4,v)),legs:-1,crest:0,bank:0,sweep:8})},
        {to:{p:c},T:OPENS,start() {facing=()=>bearing(eye());},how:v=>({fold:0,raise:mix(26,3,v),beat:mix(.05,1.2,smooth(.25,.6,v)),rate:.8,pitch:mix(30,50,v),legs:mix(-.4,.6,v),grip:.1,jaw:18})});
    }
    if (once(DOWN+.45)) {const c=hangs(0);gust(1.6,7);hooks.step?.({...c,force:1.2},Math.hypot(c.x-eye().x,c.z-eye().z));wrecking.shake(c.x,c.z,75,8);hooks.gust?.(.5);}
    if (once(COMES-.35)) act('roar');
    return COMES;
  }

  return {
    /** Where it will be in so many seconds, in its fall and before: the picture goes with it, not after it. */
    lead(seconds) {if (!fall) return {x:at.x+now.v.x*seconds,y:at.y+now.v.y*seconds,z:at.z+now.v.z*seconds};const p=falls(fall,fall.back?winds(fall,seconds):fall.t+seconds);return {x:p.x,y:p.y-FEET,z:p.z};},
    at,act:start,leave,stagger,update,creature,along,topple,reel,lean,come,airy:true,ends:COMES,
    wait:await_,
    /** How high it has to fly along this road, before the stands are chosen for it. */
    *survey(chosen) {way=chosen;cells=new Map();yield* steeples(way.length);air=yield* profile(way.length,along,(x,z)=>ground(x,z)?.y ?? 0,about);},
    /** It hangs in the sky yet (under), or over the beginning of its road. */
    begin(chosen,fight,{under:yet=false}={}) {
      way=chosen;round=fight;s=0;unshy();shy.eye=null;shy.ex=shy.ey=shy.ez=0;Object.assign(ring,{next:0,turned:-9,k:1,to:1});for (const v of [aloft,low]) Object.assign(v,{t:-9,side:0,up:0});plan=told=landing=fall=perch=goal=foot=facing=null;legs=[];mode='soar';turn=clock=0;close=0;dir=1;tilt=0;creature.sink=0;creature.sea=DRY;awaiting=yet;
      const p=along(0),c=yet?{x:p.x,z:p.z,y:floor(p.x,p.z)+(air?.high(0) ?? 44)+AWAITS.up}:hangs(0);
      seen=yet?c:null;
      now.p={x:c.x+(yet?AWAITS.ring:0),y:c.y,z:c.z};now.v={x:0,y:0,z:yet?-23:0};now.a={x:0,y:0,z:0};
      const yaw=yet?Math.PI:p.yaw;
      Object.assign(at,{x:now.p.x,y:now.p.y-FEET,z:now.p.z,yaw,dx:p.dx,dz:p.dz});
      if (!yet) goal=c,mode='hold',facing=()=>bearing(eye());
      creature.reset();creature.place(at.x,at.z,yaw);
      for (let k=0;k<50;k++) place(1/30,yaw,body(0,yaw)); // its wings are out and beating from the first picture on
      at.yaw=yaw;turn=0;
    },
    /** Its fall backwards, in the picture (fight.js winding). */
    rewind() {if (!fall || fall.back) return;creature.stop();const from=Math.min(fall.t,STILL);fall.t=from;fall.back={t:0};landing=null;},
    /** While it goes back: how far into the fall it is yet, in seconds; null else. struck: when it came down. */
    get winding() {return fall?.back?fall.t:null;},struck:STRIKES,
    /** As it was a moment ago: for the fall seen again. */
    back(was) {
      Object.assign(at,was);fall=landing=plan=told=null;legs=[];unshy();creature.reset();
      now.p={x:was.x,y:was.y+FEET,z:was.z};now.v={x:0,y:0,z:0};now.a={x:0,y:0,z:0};
      const q={x:was.x,z:was.z,y:was.y+FEET-STANDS};
      foot={x:was.x,z:was.z,y:was.y,yaw:was.yaw};perch={...q,floor:under(q),yaw:was.yaw};goal={...now.p};mode='hold';swayed=was.yaw;facing=()=>swayed;
      creature.place(was.x,was.z,was.yaw);
      for (let k=0;k<70;k++) place(1/30,was.yaw,body(0,was.yaw));
      Object.assign(at,was);
    },
    get deep() {return false;},get gate() {return 0;},get s() {return s;},get landing() {return landing;},get plan() {return plan;},get figure() {return FLIGHT(air);},
    /** For the look tools: about where it circles and hangs. */
    get about() {const c=centre(),h=hangs();return `s ${Math.round(s)} centre ${[c.x,c.y,c.z].map(Math.round)} hang ${[h.x,h.y,h.z].map(Math.round)}`;},
    /** It comes nearer than it otherwise does, on purpose. */
    get close() {return close>0;},
    /** The place it is on its way to, or keeps to: where it will be seen for the next while (its foot there); null while it circles. */
    get bound() {const p=goal ?? (mode==='leg' && !perch?legs.at(-1)?.to.p:null) ?? null;return p && {x:p.x,y:p.y-FEET,z:p.z};},
    /** Where it will fall from, known before it is there. */
    get foot() {return foot ?? at;},
    get body() {return creature.volumes();},get heading() {return bearing(eye());},get mode() {return perch?'perch':mode;},/** It is on its way down at the helicopter, or past it. */get diving() {return Boolean(mode==='leg' && (plan?.name==='charge' || legs[0]?.by));},/** For the look tools: what the way it is on came to (path.js over). */get way() {const p=legs[0]?.path;return p?{toll:Math.round(p.toll ?? 0),lift:Math.round(p.lift),aside:p.aside,T:+p.T.toFixed(1),left:legs.length,t:+leg.toFixed(2),by:Boolean(legs[0].by),close:+close.toFixed(2),seat:Boolean(legs[0].seat),homing:Boolean(legs[0].homing),shy:shy.seen}:null;},get pace() {return Math.hypot(now.v.x,now.v.y,now.v.z);},get push() {return Math.hypot(now.a.x,now.a.y,now.a.z);},
    face(yaw) {if (!perch) facing=()=>yaw;},
    tell(name,opts={}) {
      if (name==='stomp') {if (round.state==='ruin') gust(1.6,7);return;}
      act(name,opts);
    },
    claw() {return creature.motion.claw(claw_);},
    get opener() {return ['hurl','swipe','breath','lunge'];},
    /** Where its middle would be all through a fall from p along yaw, until it strikes: [{t,x,y,z}]. Asked of many ways at once: so the ground is looked up
     *  only where it strikes, and not all along the way as in falls(). */
    course(p,yaw) {
      const s=Math.sin(yaw),c=Math.cos(yaw),y0=p.y+FEET,end=falling(STRIKES).on,g=bed(p.x+s*end,p.z+c*end,0);
      return timesOf(STRIKES).map(t=>{const q=falling(t),y=y0+q.up;return {t,x:p.x+s*q.on,z:p.z+c*q.on,y:t<RISES?y:mix(y,g+6.4+(y-(y0-(STANDS-6.4))),smooth(RISES,STRIKES,t))};});
    },
    /** Down a street between towers it falls past them: where no two of the ways that keep well off every tower show its end, those count too that
     *  come as near to one as its body is not wide. */
    falls(see) {
      const from=foot ?? at,ways=sighted(fallsFrom(wrecking,from),see);
      if (!see || choice(ways)) return ways;
      const more=sighted(fallsFrom(wrecking,from,64,TRUNK),see);if (!choice(more)) return ways;
      // And one that costs something else, if the player sees the end of any.
      const other=more.every(w=>w.cost===more[0].cost) && ways.filter(w=>w.cost!==more[0].cost && w.seen>=.35).sort((a,b)=>b.seen-a.seen)[0];
      return other?[...more,other]:more;
    },
    /** Can what goes with an act be seen? clear(x,y,z): from where the player is. */
    fit(name,clear) {
      if (name==='hurl') return Boolean(aimed=roof(clear) ?? shoal(clear));
      if (name==='swipe') {seen=seat();return Boolean(seen);}
      const c=hangs();
      // From behind a house it does not come: it would climb there unseen.
      if (name==='charge') return clear(c.x,c.y+10,c.z) && shown(now.p.x,now.p.y,now.p.z) && clear(now.p.x,now.p.y,now.p.z);
      return clear(c.x,c.y,c.z);
    },
    /** At the end of its road: on to what it came for. e: its building, or null and only the place. */
    ruin(e,pin) {
      leave();legs=[];
      const p=e ?? pin,q=this.post(e,pin),b=Math.atan2(p.x-now.p.x,p.z-now.p.z),d=Math.hypot(q.x-now.p.x,q.y-now.p.y,q.z-now.p.z);
      plan=begin('ruin');plan.post=q;
      if (q.sits) land({x:q.x,z:q.z,y:q.y,e},Math.atan2(eye().x-q.x,eye().z-q.z),clamp(d/24+.5,1.8,4.2));
      else {goal={x:q.x,y:q.y,z:q.z};facing=()=>b;approach(goal);}
    },
    /** Where that will be, known before it goes there: a level place of its roof near the end of the road, else (too high, or none) in the air before
     *  its wall: {x,z,y,sits}. */
    post(e,pin) {
      const p=e ?? pin,c=along(way.length),low=floor(c.x,c.z);let best=null;
      if (e) for (let i=-4;i<5;i++) for (let j=-4;j<5;j++) {
        const x=e.x+i*e.r/4.5,z=e.z+j*e.r/4.5,y=top(x,z);
        if (y<e.base+Math.max(4,e.height*.45) || y>low+95) continue;
        const rough=[[7,0],[-7,0],[0,7],[0,-7]].reduce((m,[a,b])=>Math.max(m,Math.abs(top(x+a,z+b)-y)),0);
        if (rough>4) continue;
        const k=y*.4-rough*3-Math.hypot(x-c.x,z-c.z)*.3;if (!best || k>best.k) best={k,x,z,y,sits:true};
      }
      if (best) return best;
      const b=Math.atan2(p.x-c.x,p.z-c.z),r=(e?.r ?? 6)+17,x=p.x-Math.sin(b)*r,z=p.z-Math.cos(b)*r;
      return {x,z,y:Math.max(floor(x,z)+30,need(x,z)),sits:false};
    },
  };
}
const claw_={x:0,y:0,z:0,set(x,y,z) {this.x=x;this.y=y;this.z=z;return this;},add(v) {this.x+=v.x;this.y+=v.y;this.z+=v.z;return this;},multiplyScalar(k) {this.x*=k;this.y*=k;this.z*=k;return this;}};
