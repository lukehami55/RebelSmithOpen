// The destruction sandbox: throw or strike something through a real place. What it is big enough for breaks and makes it bigger, at
// once; the rest stops it. No target, no score, no end.
//   simulator.html?mode=destruction[&projectile=frisbee|golf|football|soccer][&at=lat,lon][&quality=low|balanced|high]
import '../sim.css';
import {loadSettings,TIERS} from '../../settings.js';
import {tierOf} from '../../game/settings.js';
import {PROJECTILES,groundOf,projectileFrom} from '../projectiles.js';
import {launchOf,readShot,worldVelocity} from '../shot.js';
import {createBall,ordinaryBackspin} from '../ball.js';
import {createLink} from '../link.js';
import {createSetup} from '../setup.js';
import {createHud} from './hud.js';
import {arrival,createKeep,note,notes} from './keep.js';
import {toGeo} from '../../data/geography.js';
import {bestHeading} from './heading.js';
import {START,formOf,gainOf,grown,keptOf,limitOf,releaseOf,scaleOf,shape,widthText} from './size.js';
import {TILE} from '../../world/world.js';
import {gapTo} from '../../world/scheduler.js';

const params=new URLSearchParams(location.search),base=params.has('projectile')?projectileFrom(params.get('projectile')):PROJECTILES.frisbee,form=formOf(base.id),settings=loadSettings(params),tier=TIERS[settings.quality];
const canvas=document.getElementById('scene'),keep=createKeep(base.id);
note('load',{how:arrival(),url:location.search});
addEventListener('error',e=>note('error',{message:String(e.message).slice(0,160)}));
addEventListener('unhandledrejection',e=>note('error',{message:String(e.reason?.message ?? e.reason).slice(0,160)}));
document.title='Destruction | RebelSmith Simulator';
// Played by the test button where there is no launcher.
const SAMPLES={
  golf:{type:'shot',x:.53,y:-.025,speed:62,motion:[.2,6,61.6],depth:3.35,height:.11,contactX:.2},
  frisbee:{type:'shot',x:.5,y:.45,speed:16,motion:[0,1.1,15.9],depth:3.35,height:1.2,contactX:0},
  football:{type:'shot',x:.5,y:.7,speed:18,motion:[.1,4,17.5],depth:3.35,height:2,contactX:0},
  soccer:{type:'shot',x:.5,y:.2,speed:24,motion:[-.2,4,23.6],depth:3.35,height:.6,contactX:0},
};
// How the world is built ahead of a long one (tools/look/destruction.mjs --load compares them): land: where it comes down and
// runs on, foreseen at the throw; send: those tiles go to the card before it gets there; aim: along the line while it is aimed;
// grass: a grown one's eye, crossing the blades too fast to see them, leaves them resting.
const LOAD=new Set((params.get('load') ?? 'land,send,aim,grass,lift').split(','));
const WORD=base.ground?'shot':'throw',ACT=base.ground?'Take your shot':'Throw';

// setup: choosing a place; loading: it is being built; ready: waiting for a throw; moving: the disc is; rest: it stopped
let resumed=null,state='setup',paused=false,stage=null,arena=null,play=null,destruct=null,effects=null,field=null,wrecks=null,discView=null,camera=null,sound=null,pin=null,building=null;
let throws=0,yaw=0,turning=0,turned=0,next=null,since=0,last=0,solidBy=0,reach=0,slow=0,from=START,fromWidth=0,start=null,bumped=0,flightMs=0,breakMs=0,rehearsed=null,rehearsal=null;
// Where this flight comes down, as foreseen at the throw: {x,z,t (its own seconds),r}; hold: how fast its clock runs while
// the ground there is still being made; held: seconds it has been waiting.
let fall=null,hold=1,held=0,seer=null,ready=true;
// The way the ghost went, [its seconds, x, z], to tell when the disc itself has gone another way; and how often it was foreseen again.
let course=[],along=0,again=0;
const disc=shape({...base},base,START),tee={x:0,z:0},blasts=[],chain=[],log=[];

const link=createLink(receive);
const hud=createHud({onAim(way) {turning=way;turned=0;},onAimEnd() {turning=0;},onMenu:pause,onResume:resume,onRestart:startOver,onSetup:toSetup,
  onTest:!link.hosted || params.has('test')?()=>receive(SAMPLES[base.id]):null,word:WORD});
const setup=createSetup({ball:{...base,name:'Destruction'},onPlay:open,target:false,title:'Pick a place'});

/** Throws are wanted whenever there is one to take, on screen and not paused. */
function tell() {
  if (['ready','moving','rest'].includes(state) && !paused && !document.hidden) link.connect();
  else link.pause();
}
function become(name) {state=name;tell();}

// --- a place -----------------------------------------------------------------
async function build() {
  const [{createStage},{createArena},{createDestruction},{createEffects},{createField},{createWrecks},{createDiscView},{createCamera},{createSound},{rehearse}]=await Promise.all([import('../stage.js'),import('../arena.js'),
    import('../../game/destruction/index.js'),import('../../game/fx/effects.js'),import('./field.js'),import('./wrecks.js'),import('./disc-view.js'),import('./camera.js'),import('./sound.js'),import('./rehearse.js')]);
  const made=await createStage({canvas,settings,tier,base:import.meta.env.BASE_URL,radius:Number(params.get('radius')) || 0,rest:restGrass}),detail=tierOf(settings.quality).detail;
  arena=createArena(made.world);
  const {view}=arena;
  whole(view);
  sound=createSound({camera:made.camera,enabled:settings.sound!=='off'});
  effects=createEffects(made.scene,view,{detail});
  destruct=createDestruction({scene:made.scene,world:view,effects,events:{on() {},emit:heard},renderer:made.renderer,camera:made.camera,detail});
  wrecks=createWrecks({view,fleet:made.fleet,effects,sound:sound.play});
  field=createField({scene:made.scene,arena,destruct,fleet:made.fleet,plants:made.world.plants,wrecks,disc,hooks:{broke,blocked,crumbled,torn,state:()=>play.state}});
  play=createBall(disc,{ground:under,solid:field.solid,
    water(x,z) {const w=arena.env.water(x,z);return w && w.depth>disc.radius*1.3?w:null;},
    leaves:()=>disc.width<.7 && field.dense>.25});
  discView=createDiscView(made.scene,disc);
  camera=createCamera(made.camera,view,(x,y,z)=>field.leafy(x,y,z),disc,above,aloft);
  stage=made;
  rehearsed=()=>rehearse({stage,destruct,discView,ring:disc.width});
}
/** A hole in the data of the ground is bridged from what lies about it. */
function whole(view) {
  const {groundAt,floorAt}=view,sound=g=>g && Number.isFinite(g.y+g.nx+g.ny+g.nz);
  view.groundAt=(x,z,y)=>{const g=groundAt(x,z,y);return !g || sound(g)?g:null;};
  view.floorAt=(x,z,y)=>{
    const g=floorAt(x,z,y);
    if (!g || sound(g)) return g;
    for (const r of [.6,1.5,3,6]) for (let k=0;k<8;k++) {const q=groundAt(x+Math.cos(k*.785)*r,z+Math.sin(k*.785)*r,y);if (q && sound(q)) return {...q,nx:0,ny:1,nz:0};}
    return null;
  };
}
/** The ground under all of a disc: a wide one lies on what stands highest beneath it, and tilts with the land. */
function under(x,z,y) {
  const g=arena.env.ground(x,z,y),R=disc.width*.7;
  if (!g || R<.5 || !disc.disc) return g;
  let sx=0,sz=0,high=g.y,n=0;
  for (let k=0;k<8;k++) {
    const a=k*.7854,c=Math.cos(a),s=Math.sin(a),q=arena.view.groundAt(x+c*R,z+s*R,y+disc.width*.4),h=q && Math.abs(q.y-g.y)<disc.width*.8?q.y:g.y;
    sx+=h*c;sz+=h*s;n+=h;high=Math.max(high,h);
  }
  sx/=4*R;sz/=4*R;
  const l=Math.hypot(sx,1,sz),mean=(n+g.y)/9;
  return {y:Math.max(mean,g.y,high-(Math.hypot(sx,sz)*R)),nx:-sx/l,ny:1/l,nz:-sz/l,get kind() {return g.kind;}};
}
/** What the world says happened to it. */
function heard(type,e) {
  sound.event(type,e);
  if (type==='reset') {effects.clear();wrecks?.reset();field?.reset();blasts.length=0;}
  else if (type==='collapse') camera.shake(Math.min(.95,e.size*2/Math.max(12,stage.camera.position.distanceTo(e))));
  else if (type==='fuel') {blasts.push({t:.12,e});camera.shake(.8);}
  else if (type==='splash') effects.splash(e.x,e.y,e.z,Math.min(4,(e.speed ?? 3)*.4));
  else if (type==='thump') camera.shake(.25*e.k);
}
async function open(chosen) {
  pin=chosen.start;
  const mine=pin;
  become('loading');
  setup.show(false);
  hud.loading(pin.name ?? `${pin.lat.toFixed(5)}, ${pin.lon.toFixed(5)}`);
  try {await (building ??= build());} catch (error) {
    building=null;
    console.error(error);
    toSetup();
    setup.say('The world could not start. Reload and try again.',true);
    return;
  }
  if (state!=='loading' || pin!==mine) return;
  discView.show(false);
  solidBy=throws=0;
  rehearsal?.end();rehearsal=null;
  // The page was loaded again in the middle of a session: on from where the ball lay, as big as it was.
  resumed=keep.get(pin);
  note('open',{pin:[pin.lat,pin.lon],resumed:Boolean(resumed)});
  stage.open(resumed?{lat:resumed.lat,lon:resumed.lon,name:pin.name ?? 'Start'}:{...pin,name:pin.name ?? 'Start'});
}
function begin() {
  hud.loaded();
  paused=false;next=null;
  const was=resumed;
  resumed=null;
  resize(was?.size ?? START);
  discView.set(disc.diameter);
  if (was) {const p=standing(0,0,0);start={x:p.x,y:p.y-disc.radius,z:p.z,yaw:was.yaw};throws=was.throws ?? 0;}
  else start=findStart();
  note('begin',{resumed:Boolean(was),size:+disc.diameter.toFixed(3)});
  play.place(start.x,start.y+disc.radius,start.z);
  discView.show(true);
  hud.closed();hud.play(true);
  yaw=start.yaw;
  stance(false);
}
function resize(width) {shape(disc,base,width);}
/** How wide it looks. */
const acrossText=(w=disc.width)=>widthText(w*2);
/** How far a throw of this size goes, about. */
const range=()=>Math.min(130,form.reach*disc.pace**2);
/** What a throw from a height y can meet: standing about as high as it flies, or lower. */
const inPath=(list,y)=>list.filter(e=>e.y0<y+disc.radius*2+releaseOf(disc.diameter,1.15,base.id)+.5 && e.y1>y-1.5);
/** The nearest open ground from which something small stands within a throw, by the same sizes that decide what breaks. */
function findStart() {
  const list=field.things(0,0,190),spots=[],lim=limitOf(START),small=list.filter(e=>gainOf(e.need,lim)>0).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z));
  const consider=(x,z)=>{const p=arena.openNear(x,z,0,12);p.shade=[0,.8].some(h=>arena.env.leaves(p.x,p.y+1.2+h,p.z));if (!spots.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<3)) spots.push(p);};
  consider(0,0);
  for (const r of [7,15,26,40]) for (let k=0;k<8;k++) consider(Math.cos(k*.785+r)*r,Math.sin(k*.785+r)*r);
  // Nothing near the pin: go to where there is.
  const every=Math.max(1,Math.floor(small.length/24));
  for (let i=0;i<small.length && i<every*24;i+=every) {
    const e=small[i],d=Math.hypot(e.x,e.z) || 1,k=Math.max(0,d-9)/d;
    consider(e.x*k,e.z*k);
  }
  let best=null;
  for (const p of spots) {
    const about=inPath(list.filter(e=>Math.abs(e.x-p.x)<62+e.r && Math.abs(e.z-p.z)<62+e.r),p.y),h=bestHeading(about,{x:p.x,z:p.z,width:START,reach:Math.min(60,form.reach),half:disc.width});
    const worth=Math.min(7,h.score)+Math.min(5,h.breaks)*.7+Math.min(2,h.beyond)-(p.shade?1.2:0)-Math.hypot(p.x,p.z)*.03-Math.max(0,Math.hypot(p.x,p.z)-28)*.09;
    if (!best || worth>best.worth) best={...p,yaw:h.yaw,worth,breaks:h.breaks,beyond:h.beyond};
  }
  return best;
}
/** Stand at the disc. */
function stance(glide) {
  turning=0;
  camera.aim(play.state,yaw,glide);
  become('ready');
  hud.keys(true);
  hud.say(throws?`Ready for your next ${WORD}`:`Ready. ${ACT}`,'ready');
}
function aimBy(dt) {
  if (!turning || state!=='ready' || paused || camera.blending) return;
  turned+=dt;
  yaw-=turning*dt*Math.min(1.9,.35+turned*1.1);
  camera.turn(yaw);
}

// --- a throw -----------------------------------------------------------------
function receive(data) {
  const shot=readShot(data);
  if (!shot || state!=='ready' || paused || document.hidden) return false;
  const s=play.state,l=launchOf(shot,base),pace=disc.pace,foot=s.y-disc.radius;
  throws++;turning=reach=since=0;
  note('shot',{x:Math.round(s.x),z:Math.round(s.z),n:throws});
  tee.x=s.x;tee.z=s.z;tee.y=s.y;
  from=disc.diameter;fromWidth=disc.width;
  chain.length=0;bumped=-1;
  hud.keys(false);hud.say('');
  play.place(s.x,foot+disc.radius+(base.ground?0:releaseOf(disc.diameter,l.release-base.radius,base.id)),s.z);
  discView.trail.clear();
  play.launch(worldVelocity({side:l.side*pace,up:l.up*pace*form.climb,forward:l.forward*pace},yaw),throws);
  // Backspin as an ordinary ball would have it, at this one's scale.
  if (base.spin) s.spin=ordinaryBackspin(Math.hypot(l.side,l.up,l.forward),l.up)*form.spin*pace/disc.grown;
  field.stale();
  sound.throwing();
  camera.chase();
  become('moving');
  course=[];along=again=0;
  foresee();
  // It has already crossed the room: it appears where the screen is. The room is as much larger as the ball, so its clock too.
  for (let t=l.time*pace;t>0 && play.moving;t-=.2*pace) play.update(Math.min(.2*pace,t),track);
  return true;
}
/** Where it comes down and runs on to, flown over the bare land from the throw, so the world builds that way first. The ghost
 *  flies a few milliseconds a frame in strides four times as long, so the throw itself never waits for it. */
function foresee(anew=false) {
  const s=play.state,floor=arena.env.ground(tee.x,tee.z,tee.y)?.y ?? tee.y-disc.radius,flat={y:floor,nx:0,ny:1,nz:0,kind:groundOf('ground',undefined,1)};
  const body=Object.assign(Object.create(disc),{step:disc.step*4});
  const ghost=createBall(body,{ground:(x,z,y)=>under(x,z,y) ?? flat,solid:()=>null,water:()=>null});
  ghost.place(s.x,s.y,s.z);
  Object.assign(ghost.state,{vx:s.vx,vy:s.vy,vz:s.vz,spin:s.spin,mode:anew?s.mode:'air',time:anew?s.time:0});
  for (let i=0;i<3;i++) ghost.plane[i]=play.plane[i];
  const landed=ghost.state.mode!=='air';
  seer={ghost,body,x:s.x,z:s.z,t:ghost.state.time,lx:s.x,lz:s.z,landed,anew,n:0,ms:0,also:[],path:[[ghost.state.time,s.x,s.z]]};
  // Foreseen again, what it said before holds until the ghost says otherwise.
  if (!anew) {fall=null;hold=1;held=0;}
  else if (landed) fall=null;
  // What was asked for along the aim stays asked for until the ghost says where this one goes.
}
/** Flies the ghost on for some milliseconds. */
function seeAhead(ms) {
  if (!seer) return;
  const began=performance.now(),{ghost,body,also}=seer,g=ghost.state,near=stage.world.radius*.6,far=(x,z)=>Math.hypot(x-seer.x,z-seer.z)>near;
  let told=false;
  while (performance.now()-began<ms) {
    if (g.mode==='rest' || ++seer.n>4000 || also.length>24) {
      note('foresee',{again:seer.anew,fall:fall?Math.round(Math.hypot(fall.x-seer.x,fall.z-seer.z)):0,rest:Math.round(Math.hypot(g.x-seer.x,g.z-seer.z)),points:also.length,ms:Math.round(seer.ms+performance.now()-began)});
      course=seer.path;along=0;told||=seer.anew;seer=null;break;
    }
    ghost.update(body.step*4);
    if (seer.n%6===0) seer.path.push([g.time,g.x,g.z]);
    if (!seer.landed) {
      if (g.mode==='air') continue;
      seer.landed=true;seer.lx=g.x;seer.lz=g.z;
      // Where it comes down before the way over it, which is only seen from high up; then the ground about it, seen as it lands.
      const eta=(g.time-seer.t)/disc.warp;
      // Near, the world builds there anyway; it is still where it lands, which the eye and the slow motion are timed to.
      const away=far(g.x,g.z);
      fall={x:g.x,z:g.z,t:g.time,r:Math.max(TILE*.7,disc.width*3),eta:eta*.5,send:away && LOAD.has('send')};
      if (away) also.push(fall,{x:g.x,z:g.z,r:Math.max(TILE*1.5,disc.width*6),eta:eta*.8,send:false});
      told=away || seer.anew;
      continue;
    }
    // Then along the ground it runs over, in the order it gets there.
    if (Math.hypot(g.x-seer.lx,g.z-seer.lz)<TILE*.6) continue;
    seer.lx=g.x;seer.lz=g.z;
    if (far(g.x,g.z)) {also.push({x:g.x,z:g.z,r:Math.max(TILE*.5,disc.width*2),eta:(g.time-seer.t)/disc.warp,send:LOAD.has('send')});told=true;}
  }
  if (seer) seer.ms+=performance.now()-began;
  if (told && LOAD.has('land')) {stage.world.also=also.slice();stage.world.planned=0;}
}
/** Has the disc gone another way than the ghost said, far enough that other ground will be wanted (a glancing blow, what it
 *  broke taking its pace)? Then it is foreseen again from where it is, and what still lies on the new way stays built. */
function veered(s) {
  if (seer || course.length<2 || again>=8) return false;
  while (along<course.length-2 && course[along+1][0]<=s.time) along++;
  const [t0,x0,z0]=course[along],[t1,x1,z1]=course[along+1],k=Math.min(1,Math.max(0,(s.time-t0)/Math.max(1e-6,t1-t0)));
  const off=Math.hypot(s.x-(x0+(x1-x0)*k),s.z-(z0+(z1-z0)*k));
  if (off<Math.max(TILE*.5,disc.width*4)) return false;
  again++;
  note('veer',{off:Math.round(off),at:Math.round(Math.hypot(s.x-tee.x,s.z-tee.z)),n:again});
  return true;
}
/** While it is aimed and held still, the world builds where a full one of this size comes down along that line, so that a
 *  long one lands where the ground is made. Only that stretch, never the whole way: memory is a laptop's. */
let aimed=NaN,still=0;
function prefetch(dt) {
  const carry=form.reach*disc.grown,near=stage.world.radius*.6;
  if (carry*1.3<near) return;
  still=Math.abs(yaw-aimed)<1e-4?still+dt:0;
  if (Math.abs(yaw-aimed)>=1e-4) {aimed=yaw;return;}
  if (still<.6 || still-dt>=.6) return; // once each time it comes to rest on a line
  const s=play.state,dx=Math.sin(yaw),dz=Math.cos(yaw),also=[],r=Math.max(TILE*.5,disc.width*2);
  for (let d=Math.max(near,carry*.7);d<=carry*1.3 && also.length<12;d+=TILE*.6) also.push({x:s.x+dx*d,z:s.z+dz*d,r,eta:2+also.length*.4,send:LOAD.has('send')});
  stage.world.also=also;stage.world.planned=0;
  note('prefetch',{from:Math.round(also[0]?.x-s.x ?? 0),points:also.length,carry:Math.round(carry)});
}
/** What it has passed is no longer asked for. */
function trim(s) {
  const w=stage.world,keep=(w.also ?? []).filter(a=>Math.hypot(a.x-tee.x,a.z-tee.z)>Math.hypot(s.x-tee.x,s.z-tee.z)-a.r-TILE);
  if (keep.length!==(w.also ?? []).length) {w.also=keep;w.planned=0;if (seer) seer.also=seer.also.filter(a=>keep.includes(a));}
}
/** A grown one's flight, and its run while the eye goes faster than grass can be followed: the blades rest till it slows. */
let resting=false;
function restGrass() {
  const s=play?.state;
  if (!LOAD.has('grass') || !s || disc.warp<1.5 || state!=='moving') return resting=false;
  const pace=Math.hypot(s.vx,s.vz)*disc.warp*hold;
  return resting=aloft()>.2 || pace>(resting?25:40);
}
/** Every tile within r of a point stands, or will never come. */
function built(x,z,r,shown=false) {
  const w=stage.world;
  for (let tz=Math.floor((z-r)/TILE);tz<=Math.floor((z+r)/TILE);tz++) for (let tx=Math.floor((x-r)/TILE);tx<=Math.floor((x+r)/TILE);tx++) {
    const key=`${tx},${tz}`,t=w.tiles.get(key);
    if (!(shown?t?.shown:t) && (w.failed.get(key)?.count ?? 0)<=3) return false;
  }
  return true;
}
/** Ground not shown yet within this share of the radius is seen from nearer than a player ever sees it. */
const ROUGH=.9;
function roughAt(x,z,dx,dz) {
  const w=stage.world,far=w.radius*ROUGH;
  let most=0;
  for (let tz=Math.floor((z-far)/TILE);tz<=Math.floor((z+far)/TILE);tz++) for (let tx=Math.floor((x-far)/TILE);tx<=Math.floor((x+far)/TILE);tx++) {
    const key=`${tx},${tz}`;
    if (w.tiles.get(key)?.shown || (w.failed.get(key)?.count ?? 0)>3) continue;
    // What lies behind the eye is not seen.
    if (((tx+.5)*TILE-x)*dx+((tz+.5)*TILE-z)*dz<-TILE*.75) continue;
    const gap=gapTo(x,z,tx,tz);
    if (gap<far) most=Math.max(most,Math.sqrt(far*far-gap*gap));
  }
  return most;
}
/** In a grown one's flight: how high over the ground the eye at x,z must be for what is not made yet to lie as far off as a
 * player ever sees it, there and where it will be shortly. */
function above(x,z,dx,dz) {
  if (state!=='moving' || disc.warp<1.5 || !LOAD.has('lift')) return 0;
  const s=play.state,k=disc.warp*hold*1.5;
  return Math.max(roughAt(x,z,dx,dz),roughAt(x+s.vx*k,z+s.vz*k,dx,dz));
}
const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
/** Seconds the player has, at its full clock, before it comes down. */
const comingDown=s=>fall && s.mode==='air'?Math.max(0,fall.t-s.time)/disc.warp:Infinity;
/** How far a grown one is up and away from everything, 0 to 1: high, and not about to come down. Low, the eye comes in close
 *  to watch what it breaks; high, it stands back over the city. */
function aloft() {
  const s=play?.state;
  if (state!=='moving' || disc.warp<1.5 || !s || s.mode!=='air') return 0;
  const g=arena.env.ground(s.x,s.z,s.y)?.y ?? s.y-disc.width*12,high=ease(((s.y-g)/disc.width-1.5)/5);
  // While where it lands is still being made it stays up there with it; once it is made, it comes down to meet it.
  return ready?Math.min(high,ease((comingDown(s)-.8)/2)):high;
}
/** How fast its clock should run: 1, or slower as it nears ground that is not made yet. Coming down, the slowing is timed to
 *  the landing: a slow motion that deepens while it is still high, so the place it hits has the time to be made, and that
 *  holds on while the eye comes down from over the city to watch it land. */
function clockFor(s) {
  const near=Math.max(48,disc.width*1.2),look=1.3*disc.warp; // its own seconds in the next 1.3 the player sees
  if (s.mode==='air') {
    const g=arena.env.ground(s.x,s.z,s.y);
    if (g?.provisional && s.y-disc.radius-g.y<Math.max(30,disc.width*2) && s.vy<0) return .06;
    if (!fall) return 1;
    if (!ready) return .06+.94*ease((comingDown(s)-1.3)/2.2);
    return comingDown(s)<2.5 && camera.lift>60?.3:1;
  }
  return !built(s.x+s.vx*look,s.z+s.vz*look,near) || !built(s.x,s.z,near)?.12:1;
}
let rustled=0,jam={x:0,y:0,z:0,t:0};
function track(s) {
  // Worked into a corner, it gives up.
  if (s.time<jam.t) {jam.t=0;rustled=0;}
  if (s.time-jam.t>1.6*disc.pace) {if (jam.t && Math.hypot(s.x-jam.x,s.y-jam.y,s.z-jam.z)<.05+disc.width*.25) {s.vx=s.vy=s.vz=0;s.mode='rest';}Object.assign(jam,{x:s.x,y:s.y,z:s.z,t:s.time});}
  field.ease(s);
  const thick=field.dense;
  if (thick>.08) { // boughs and leaves take its pace
    const v=Math.hypot(s.vx,s.vy,s.vz),k=Math.exp(-(1.2+.06*v/disc.pace)*thick*disc.step/disc.pace);
    s.vx*=k;s.vz*=k;if (s.vy>0) s.vy*=k;
    if (v>3 && s.time-rustled>.07) {
      rustled=s.time;
      effects.leaves(s.x,s.y,s.z,Math.min(1.2,.25+thick),[.12,.2,.05],disc.width+.2);
      sound.play('rustle',Math.min(1,v/16),1,s.x,s.y,s.z);
    }
  }
  discView.trail.add(s.x,s.y,s.z,s.vx,s.vz,disc.width);
  reach=Math.max(reach,Math.hypot(s.x-tee.x,s.z-tee.z));
  return false;
}
/** It broke something: it is bigger before the next thing is reached. */
function broke(e,dx,dz) {
  const s=play.state,limit=limitOf(disc.diameter),q=e.need/limit,still=e.type==='fixed',gain=still?0:gainOf(e.need,limit),was=disc.pace,size=disc.grown,kept=keptOf(e.need,limit);
  if (!still) resize(grown(disc.diameter,e.need));
  const k=kept*disc.pace/was;
  s.spin*=size/disc.grown*k;
  s.vx*=k;s.vy*=k;s.vz*=k;
  if (!still) chain.push({kind:e.kind ?? e.type,type:e.type,need:e.need,matter:e.matter,width:disc.diameter,from,e});
  const tall=e.tall ?? 1,y=Math.min(e.y1,Math.max(e.y0,s.y));
  discView.broke({x:e.x,y,z:e.z,q,gain,matter:e.matter,tall,vx:s.vx,vz:s.vz});
  sound.broke(e.matter,q,gain,scaleOf(disc.diameter),e.x,e.y0,e.z);
  camera.shake(.1+q*.5);
  if (gain) camera.kick(gain*3.2);
  // The bigger the bite, the longer the world holds its breath.
  if (q>.6) slow=Math.max(slow,.03+.07*(q-.6)/.4);
  if (q>.1) effects.dust(e.x,e.y0+Math.min(.6,tall*.3),e.z,Math.min(6,.35+e.need*.5),e.matter==='wood' || e.matter==='brick'?e.matter:e.matter==='leaf'?'grass':'concrete',Math.round(2+q*6),dx,dz);
}
/** It met something it is not big enough for. */
function blocked(e,h) {
  if (h.speed<1.2 || since-bumped<.12) return;
  bumped=since;
  chain.push({blocked:true,kind:e.kind ?? e.type,type:e.type,need:e.need,width:disc.diameter,from});
  const hard=h.speed/disc.pace;
  discView.blocked(hard);
  sound.blocked(e.matter,hard,h.x,h.y,h.z);
  camera.shake(Math.min(.45,.06+hard*.02));
  effects.dust(h.x-h.nx*disc.width,h.y,h.z-h.nz*disc.width,.3+disc.width*.6,e.matter==='wood'?'wood':'concrete',Math.round(2+hard*.3),h.nx,h.nz);
  if (e.type==='tree') effects.leaves(e.x,Math.max(h.y+1.5,e.y0+2.5),e.z,Math.min(1.5,hard/12),[.12,.2,.05],1.2);
  else if (e.b && (disc.width>.35 || base.ground && hard>12)) destruct.build.windows(e.b,h.x,h.y,h.z,disc.width*1.4);
}
/** A plant is torn out. */
function torn(e) {effects.leaves(e.x,e.s.y+e.tall*.5,e.z,Math.min(2,.6+e.s.radius),e.s.tint ?? [.14,.24,.06],e.s.radius);}
/** A loose thing goes to pieces. */
function crumbled(e,dx,dz) {
  const y=e.y0+e.tall*.5;
  if (e.matter==='stone') {
    const n=Math.round(6+Math.min(10,e.need*4)),w=e.r*2;
    for (let k=0;k<n;k++) {const a=Math.random()*6.283,v=1+Math.random()*2.4*Math.sqrt(w+.3),f=w*(.12+.2*Math.random());effects.debris.piece('chunk',{x:e.x+Math.cos(a)*w*.3,y:y+(Math.random()-.4)*e.tall*.6,z:e.z+Math.sin(a)*w*.3,vx:Math.cos(a)*v+dx*v*1.4,vy:1+Math.random()*3*Math.sqrt(w+.3),vz:Math.sin(a)*v+dz*v*1.4,size:[f,f*.8,f*.9],color:[.46,.41,.34],life:20+Math.random()*20});}
  }
  else {effects.splinters(e.x,y,e.z,.35+e.r,dx,dz);effects.leaves(e.x,y,e.z,.7,[.34,.27,.15],e.r);}
}
function stopped() {
  const s=play.state,broken=chain.filter(c=>!c.blocked).length,short=reach<Math.max(1.6,disc.width*1.4);
  since=0;
  fall=null;hold=1;held=0;seer=null;ready=true;course=[];
  stage.world.also=[];
  become('rest');
  log.push({from,to:disc.diameter,chain:chain.slice(),end:s.end,total:Math.hypot(s.x-tee.x,s.z-tee.z),time:s.time,tee:{...tee},rest:{x:s.x,z:s.z}});
  if (log.length>60) log.shift();
  // Wherever it stops is where the next one is from: only water, or a lie where nothing gives, moves it, and only to the nearest open ground.
  if (s.end==='water' || s.end==='lost') {
    next=standing(play.dry.x,play.dry.z,0);
    hud.say(s.end==='water'?`In the water. Next ${WORD} from the edge`:`Lost. Next ${WORD} from where it was last seen`);
    return;
  }
  // Wedged where nothing gives: on to open ground.
  if (short && !broken || !field.clear(s.x,s.z,s.y-disc.radius,disc.width*.8)) next=standing(s.x,s.z,short?3:0);
  hud.say(!broken?'Nothing broken':disc.diameter>from*1.004?`${broken} broken. ${acrossText(fromWidth)} to ${acrossText()}`:`${broken} broken`);
}
/** Open ground with room for the disc. */
function standing(x,z,least) {
  for (let r=least;r<60+disc.width*4;r+=Math.max(1.5,disc.width*.5)) {
    const n=r?10:1;
    for (let k=0;k<n;k++) {
      const a=k/n*6.283+r,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r,g=arena.view.groundAt(px,pz),w=arena.view.waterAt(px,pz);
      if (g && !g.provisional && !(w && w.depth>.05 && w.y>g.y) && field.clear(px,pz,g.y,disc.width)) return {x:px,y:g.y+disc.radius,z:pz};
    }
  }
  const p=arena.openNear(x,z,least);
  return {x:p.x,y:p.y+disc.radius,z:p.z};
}
function carryOn() {
  const p=next ?? play.state;
  play.place(p.x,p.y,p.z);
  next=null;
  discView.trail.clear();
  // Face what there is to break, and rather ahead than behind.
  const s=play.state,r=range(),h=bestHeading(inPath(field.things(s.x,s.z,r+6),s.y-disc.radius),{x:s.x,z:s.z,width:disc.diameter,reach:r,half:disc.width,prefer:yaw});
  yaw=h.yaw;
  stance(true);
  remember();
}
/** Where it lies now, for a page that is loaded again. */
function remember() {
  const s=play.state,[lat,lon]=toGeo(s.x,s.z,stage.origin);
  keep.put(pin,{lat,lon,size:disc.diameter,yaw,throws});
  note('lie',{x:Math.round(s.x),z:Math.round(s.z),size:+disc.diameter.toFixed(3),throws});
}

// --- leaving and coming back -------------------------------------------------
function pause() {
  if (paused || !['ready','moving','rest'].includes(state)) return;
  paused=true;turning=0;
  tell();
  hud.menu(`${base.disc?'Your disc':'Your ball'} is ${acrossText()} across. ${WORD==='shot'?'Shots':'Throws'} are not read while this is open.`);
}
function resume() {
  if (!paused) return;
  paused=false;
  hud.closed();
  tell();
}
/** An ordinary disc again, in a place where nothing is broken. */
function startOver() {
  keep.clear(pin);
  note('start over');
  hud.closed();hud.play(false);
  paused=false;
  open({start:{...pin}});
}
function toSetup() {
  if (pin) keep.clear(pin);
  paused=false;next=null;
  become('setup');
  hud.closed();hud.loaded();hud.play(false);
  setup.show(true);
}
document.addEventListener('visibilitychange',tell);
addEventListener('pagehide',()=>link.pause());
addEventListener('pageshow',event=>{if (event.persisted) tell();});
canvas.addEventListener('webglcontextlost',()=>{note('graphics lost');toSetup();setup.say('The graphics card was reset. Reload to play again.',true);});
addEventListener('keydown',event=>{
  if (/^(INPUT|TEXTAREA)$/.test(event.target.tagName) || event.repeat) return;
  if (event.code==='Escape') {if (paused) resume();else pause();}
  else if (event.code==='ArrowLeft' || event.code==='ArrowRight') {turning=event.code==='ArrowLeft'?-1:1;turned=0;}
});
addEventListener('keyup',event=>{if (event.code==='ArrowLeft' || event.code==='ArrowRight') turning=0;});

// --- frame -------------------------------------------------------------------
function frame(now) {
  requestAnimationFrame(frame);
  const real=Math.min(.1,Math.max(.001,(now-last)/1000));
  last=now;
  if (!stage?.origin || state==='setup') return;
  stage.tick(now);
  if (state==='loading') {
    stage.update({x:0,z:0},real,true);
    arena.prepare(0,0,6);
    const p=stage.loading(now,{x:0,z:0});
    hud.progress(p);
    if (!p.ready) return;
    // Everything a disc can meet is indexed before the first one is thrown.
    solidBy ||= now+6000;
    if (arena.view.solids.pending && now<solidBy || !field.scatter.update(0,0,12)) return;
    // Everything breaking will draw is drawn once while the screen is still covered.
    rehearsal ??= {end:rehearsed(),frames:0};
    discView.update(real,play.state,play.plane,stage.camera,true);
    stage.draw(real);
    if (++rehearsal.frames<4) return;
    rehearsal.end();rehearsal=null;
    begin();
    return;
  }
  const s=play.state;
  if (!paused) {
    slow=Math.max(0,slow-real);
    // Houses about to fall are waited for: nothing is flown through while it still stands.
    const dt=real*Math.min(slow>0?.18:1,state==='moving'?Math.max(.12,1-field.standing(s)*.8):1),t0=performance.now();
    since+=real;
    if (state==='moving') {
      // Its own clock, as the player sees it; slowed only where the ground ahead is not made yet.
      if (veered(s)) foresee(true);
      seeAhead(4);
      trim(s);
      ready=!fall || built(fall.x,fall.z,fall.r,true);
      const want=clockFor(s);
      hold+=(want-hold)*Math.min(1,real*(want<hold?2.5:1.4));
      held=want<1?held+real:0;
      play.update(dt*disc.warp*hold,track);
      if (!play.moving) stopped();
    } else if (state==='rest' && since>(chain.length>3?2.6:1.9)) carryOn();
    const t1=performance.now();
    field.flush(Math.hypot(s.vx,s.vz));
    for (let i=blasts.length-1;i>=0;i--) if ((blasts[i].t-=state==='moving'?dt*hold:dt)<0) {const {e}=blasts.splice(i,1)[0];destruct.blast(e.x,e.y,e.z,{radius:e.radius,power:e.power},'fuel');}
    const kept=state==='moving' && hold<1?dt*Math.max(.15,hold):dt; // what breaks keeps its slow motion
    destruct.update(kept);
    for (const end=performance.now()+9;field.standing(s)>0 && performance.now()<end;) destruct.update(0);
    wrecks.update(kept);
    flightMs=Math.max(flightMs*.97,t1-t0);breakMs=Math.max(breakMs*.97,performance.now()-t1);
    arena.prepare(s.x,s.z);
    field.scatter.update(s.x,s.z);
    aimBy(real);
    if (state==='ready' && LOAD.has('aim')) prefetch(real);
    camera.update(real,s);
    effects.update(kept,stage.camera);
    discView.update(state==='moving'?dt*disc.warp*hold:dt,s,play.plane,stage.camera,state==='ready',s.mode==='air'?null:under(s.x,s.z,s.y));
  }
  // In flight the world is told the way it goes, however fast: it builds along it, narrower the faster, and where it comes down first.
  const k=disc.warp*hold;
  stage.update(s,real,false,state==='moving' && !paused?{x:s.vx*k,z:s.vz*k}:null);
  stage.draw(real);
}
requestAnimationFrame(frame);
// The kits load while the place is being chosen.
setTimeout(()=>{building ??= build();building.catch(()=>{building=null;});},1200);
const at=params.get('at')?.split(',').map(Number);
if (at?.length===2 && at.every(Number.isFinite)) open({start:{lat:at[0],lon:at[1],name:null}});

// ?diag shows the log: what loaded, opened, began and where each shot lay.
if (params.has('diag')) {
  const box=document.createElement('pre');
  box.style.cssText='position:fixed;left:8px;top:8px;z-index:99;max-height:70vh;overflow:auto;margin:0;padding:8px 10px;background:#0b0c0eee;color:#d6ff9e;font:12px/1.35 ui-monospace,monospace;pointer-events:none';
  const show=()=>{box.textContent=notes().slice(-30).map(n=>Object.values(n).map(v=>typeof v==='object'?JSON.stringify(v):v).join('  ')).join(String.fromCharCode(10));};
  document.body.append(box);show();setInterval(show,1000);
}

if (params.has('qa')) window.sandbox={setup,link,disc,receive,log,chain,START,limitOf,resize,standing,
  get state() {return state;},get paused() {return paused;},get throws() {return throws;},get start() {return start;},
  get yaw() {return yaw;},set yaw(v) {yaw=v;camera.turn(v);},
  get stage() {return stage;},get arena() {return arena;},get play() {return play;},get camera() {return camera;},get destruct() {return destruct;},get field() {return field;},get wrecks() {return wrecks;},get discView() {return discView;},
  get ms() {return {flight:flightMs,breaking:breakMs};},get fall() {return fall;},get hold() {return hold;},get held() {return held;}};
