// The destruction sandbox: throw or strike something through a real place. What it is big enough for breaks and makes it bigger, at
// once; the rest stops it. No target, no score, no end.
//   simulator.html?mode=destruction[&projectile=frisbee|golf|football|soccer][&at=lat,lon][&quality=low|balanced|high]
import '../sim.css';
import {PerspectiveCamera} from 'three';
import {loadSettings,TIERS} from '../../settings.js';
import {tierOf} from '../../game/settings.js';
import {PROJECTILES,groundOf,projectileFrom} from '../projectiles.js';
import {launchOf,readShot,worldVelocity} from '../shot.js';
import {createBall,ordinaryBackspin} from '../ball.js';
import {createLink} from '../link.js';
import {createSetup} from '../setup.js';
import {createHud} from './hud.js';
import {arrival,createKeep,note,notes} from './keep.js';
import {toGeo,toWorld} from '../../data/geography.js';
import {bestHeading} from './heading.js';
import {COUPLED,HAND,START,formOf,gainOf,grown,keptOf,limitOf,massOf,scaleOf,shape,through,widthText} from './size.js';
import {TILE} from '../../world/world.js';
import {gapTo} from '../../world/scheduler.js';
import {standOff} from './eye.js';
import {clicking,createCharge} from '../charge.js';
import {createTally} from './tally.js';
import {createArrival} from '../../ui/arrival.js';
import {spanOf} from './minimap.js';

const params=new URLSearchParams(location.search),base=params.has('projectile')?projectileFrom(params.get('projectile')):PROJECTILES.frisbee,form=formOf(base.id),settings=loadSettings(params),tier=TIERS[settings.quality];
const canvas=document.getElementById('scene'),keep=createKeep(base.id);
note('load',{how:arrival(),url:location.search});
addEventListener('error',e=>note('error',{message:String(e.message).slice(0,160)}));
addEventListener('unhandledrejection',e=>note('error',{message:String(e.reason?.message ?? e.reason).slice(0,160)}));
document.title='Destruction | RebelSmith Simulator';
// Charged and let go by hand with ?click (a computer without the launcher's camera).
const SAMPLES={
  golf:{type:'shot',x:.53,y:-.025,speed:62,motion:[.2,6,61.6],depth:3.35,height:.11,contactX:.2},
  frisbee:{type:'shot',x:.5,y:.45,speed:16,motion:[0,1.1,15.9],depth:3.35,height:1.2,contactX:0},
  football:{type:'shot',x:.5,y:.7,speed:18,motion:[.1,4,17.5],depth:3.35,height:2,contactX:0},
  soccer:{type:'shot',x:.5,y:.2,speed:24,motion:[-.2,4,23.6],depth:3.35,height:.6,contactX:0},
};
// How the world is built ahead of a long one (tools/look/destruction.mjs --load compares them): land: where it comes down and
// runs on, foreseen at the throw; send: those tiles go to the card before it gets there; aim: along the line while it is aimed;
// grass: a grown one's eye, crossing the blades too fast to see them, leaves them resting.
const LOAD=new Set((params.get('load') ?? 'land,send,aim,grass,wait').split(','));
const WORD=base.ground?'shot':'throw';

// setup: choosing a place; loading: it is being built; ready: waiting for a throw; moving: the disc is; rest: it stopped
let resumed=null,minimap=null,fullMap=null,beacon=null,waypoint=null,arrivalStart=null,arrivalAt=0,warmedUp=false,state='setup',paused=false,stage=null,arena=null,play=null,destruct=null,effects=null,field=null,wrecks=null,discView=null,camera=null,sound=null,pin=null,building=null;
let throws=0,yaw=0,turning=0,turned=0,next=null,since=0,last=0,solidBy=0,reach=0,slow=0,from=START,fromWidth=0,start=null,bumped=0,flightMs=0,breakMs=0,rehearsed=null,rehearsal=null;
// Where this flight comes down, as foreseen at the throw: {x,z,t (its own seconds),r}; hold: how fast its clock runs while
// the ground there is still being made; held: seconds it has been waiting.
// top: how fast its clock may run this throw. A grown one is in slow motion from the hand to where it lies, slower the larger it
// is; ground not made yet may slow it further, and then it stays as slow as it settled to (never under KEEP) to the end.
let fall=null,hold=1,held=0,seer=null,lastLaunch=null,top=1;
const KEEP=.3,steady=()=>disc.warp<1.5?1:Math.max(KEEP,Math.min(1,.9/disc.warp**.8));
// The way the ghost went, [its seconds, x, z], to tell when the disc itself has gone another way; and how often it was foreseen again.
let course=[],along=0,again=0;
const disc=shape({...base},base,START),tee={x:0,z:0},blasts=[],chain=[],log=[];
// Where a thrown one waits and leaves the hand, metres over where it lies; a struck or kicked one stays on the ground.
disc.hover=base.ground?0:HAND;

const link=createLink(receive);
const CLICK=clicking(params);
const hud=createHud({onAim(way) {turning=way;turned=0;},onAimEnd() {turning=0;},onMenu:pause,onResume:resume,onSetup:toSetup,name:base.name,
  charge:CLICK?createCharge({sample:SAMPLES[base.id],word:base.ground?'shoot':'throw',onShot:receive}):null});
// What has been wrecked this visit, in the upper left.
const tally=createTally();
// The game's own arrival: the place assembles as a model while it is built, and its camera comes down to where the throw is from.
const arriving=createArrival({onCancel:()=>toSetup()});
document.body.append(arriving.root);
const setup=createSetup({ball:{...base,name:'Destruction'},onPlay:open,target:false,title:'Pick a place'});

/** Throws are wanted whenever there is one to take, on screen and not paused. */
function tell() {
  if (['ready','moving','rest'].includes(state) && !paused && !document.hidden) link.connect();
  else link.pause();
}
function become(name) {state=name;tell();}

// --- a place -----------------------------------------------------------------
async function build() {
  const [{createStage},{createArena},{createDestruction},{createEffects},{createField},{createWrecks},{createDiscView},{createCamera},{createSound},{rehearse},{createMinimap},{createFullMap},{createBeacon}]=await Promise.all([import('../stage.js'),import('../arena.js'),
    import('../../game/destruction/index.js'),import('../../game/fx/effects.js'),import('./field.js'),import('./wrecks.js'),import('./disc-view.js'),import('./camera.js'),import('./sound.js'),import('./rehearse.js'),import('./minimap.js'),import('./fullmap.js'),import('../../game/nav/beacon.js')]);
  const made=await createStage({canvas,settings,tier,base:import.meta.env.BASE_URL,radius:Number(params.get('radius')) || 0,rest:restGrass}),detail=tierOf(settings.quality).detail;
  arena=createArena(made.world);
  const {view}=arena;
  whole(view);
  sound=createSound({camera:made.camera,enabled:settings.sound!=='off'});
  effects=createEffects(made.scene,view,{detail});
  destruct=createDestruction({scene:made.scene,world:view,effects,events:{on() {},emit:heard},renderer:made.renderer,camera:made.camera,detail});
  wrecks=createWrecks({view,fleet:made.fleet,effects,sound:sound.play});
  field=createField({scene:made.scene,arena,destruct,fleet:made.fleet,plants:made.world.plants,wrecks,disc,hooks:{broke,blocked,crumbled,torn,tally:e=>tally.add(e),state:()=>play.state}});
  play=createBall(disc,{ground:under,solid:field.solid,
    water(x,z) {const w=arena.env.water(x,z);return w && w.depth>disc.radius*1.3?w:null;},
    leaves:()=>disc.width<.7 && field.dense>.25});
  discView=createDiscView(made.scene,disc);
  camera=createCamera(made.camera,view,(x,y,z)=>field.leafy(x,y,z),disc,heightOf);
  minimap=createMinimap(made.world,()=>openMap());
  // The waypoint as the game marks it: a soft column of light over the place, seen from anywhere.
  beacon=createBeacon(made.scene,arena.view);
  fullMap=createFullMap({painter:minimap.painter,geo:{toWorld:(lat,lon)=>toWorld(lat,lon,stage.origin),toGeo:(x,z)=>toGeo(x,z,stage.origin)},onWaypoint:p=>{waypoint=p?{x:p.x,z:p.z,y:null}:null;},onTeleport:teleport,
    // While the map is open nothing is thrown and nothing moves, as when paused.
    onToggle(on) {paused=on;if (!on) turning=0;tell();}});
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
  waypoint=null;if (fullMap) fullMap.waypoint=null;
  tally.show(false);
  become('loading');
  setup.show(false);
  arrivalStart=null;arrivalAt=0;warmedUp=false;
  arriving.begin({name:pin.name ?? `${pin.lat.toFixed(5)}, ${pin.lon.toFixed(5)}`,lat:pin.lat,lon:pin.lon},{fov:stage?.camera.fov ?? 60});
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
/** Where the first throw is from, and how big it is: as soon as the ground is made, so the arrival's model can come down to it. */
function placeStart() {
  const was=resumed;
  resumed=null;
  resize(was?.size ?? START);
  discView.set(disc.diameter);
  if (was) {const p=standing(0,0,0);start={x:p.x,y:p.y-disc.radius,z:p.z,yaw:was.yaw};throws=was.throws ?? 0;}
  else start=findStart();
  note('begin',{resumed:Boolean(was),size:+disc.diameter.toFixed(3)});
  return start;
}
function begin() {
  hud.loaded();
  paused=false;next=null;
  play.place(start.x,start.y+disc.radius,start.z);
  // Laid down where the place opens (or after a teleport): what it lies on goes, but the player did not break it.
  field.crush(start.x,start.y+disc.radius,start.z,false);
  discView.show(true);
  hud.closed();hud.play(true);minimap.show(true);tally.show(true);
  yaw=start.yaw;
  // From where the arrival's model came down to, the eye glides to the stance as the model clears.
  const pose=arriving.pose;
  if (pose) {camera.from(pose);stance(true);} else stance(false);
  arriving.leave();
}
function resize(width) {shape(disc,base,width);}
/** How wide it looks. */
const acrossText=(w=disc.width)=>widthText(w*2);
/** How far a throw of this size goes, about. */
const range=()=>Math.min(130,form.reach*disc.pace**2);
/** What a throw from a height y can meet: standing about as high as it flies, or lower. */
const inPath=(list,y)=>list.filter(e=>e.y0<y+disc.radius*2+(base.ground?0:HAND)+.5 && e.y1>y-1.5);
/** The nearest open ground from which something small stands within a throw, by the same sizes that decide what breaks. */
function findStart() {
  const list=field.things(0,0,190),spots=[],lim=limitOf(START),small=list.filter(e=>gainOf(e.need,lim)>0).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z));
  // Not under a crown: it waits held up at hand height, and would hang in the leaves out of sight.
  const consider=(x,z)=>{const p=arena.openNear(x,z,0,12);p.shade=[1.2,2,2.8,3.6].some(h=>arena.env.leaves(p.x,p.y+h,p.z) || arena.env.leaves(p.x+.6,p.y+h,p.z) || arena.env.leaves(p.x-.6,p.y+h,p.z));if (!spots.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<3)) spots.push(p);};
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
    const worth=Math.min(7,h.score)+Math.min(5,h.breaks)*.7+Math.min(2,h.beyond)-(p.shade?9:0)-Math.hypot(p.x,p.z)*.03-Math.max(0,Math.hypot(p.x,p.z)-28)*.09;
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
  // No "ready" words: the ring beneath it has closed, and the banner says what it is ("3.6 FT FRISBEE").
  hud.size(disc.width*2);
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
  lastLaunch=l;
  throws++;turning=reach=since=0;
  note('shot',{x:Math.round(s.x),z:Math.round(s.z),n:throws});
  tee.x=s.x;tee.z=s.z;tee.y=s.y;
  from=disc.diameter;fromWidth=disc.width;
  chain.length=0;bumped=-1;slid=0;
  hud.keys(false);hud.say('');
  tally.threw();
  // A thrown one leaves the hand where it was seen waiting (held up at hand height, as high against its size as from the hand); a
  // struck or kicked one from the ground. It used to be put at a height worked out from the throw, so a soft one jumped up first.
  play.place(s.x,foot+disc.radius+(base.ground?0:discView.raised),s.z);
  discView.launch();
  discView.trail.clear();
  play.launch(launchVelocity(l),throws);
  // Backspin as an ordinary ball would have it, at this one's scale.
  if (base.spin) s.spin=ordinaryBackspin(Math.hypot(l.side,l.up,l.forward),l.up)*form.spin*pace/disc.grown;
  field.stale();
  sound.throwing();
  camera.chase();
  become('moving');
  course=[];along=again=0;waited=0;
  foresee();
  // It leaves the hand on screen. (It used to be moved on at once by the stretch it crossed in the room, scaled up with it: a grown
  // one leapt hundreds of metres in a frame.)
  return true;
}
/** How it leaves the hand: a launch at this one's scale, along the aim. */
const launchVelocity=l=>worldVelocity({side:l.side*disc.pace,up:l.up*disc.pace*form.climb,forward:l.forward*disc.pace},yaw);
/** How high it is over the ground. */
function heightOf(s) {const g=arena.env.ground(s.x,s.z,s.y);return g?Math.max(0,s.y-disc.radius-g.y):0;}
/** Where it goes, flown ahead over the bare land by a ghost, so that the world builds what the eye will see from near by, in the
 *  order it will see it. At the throw, from the throw; foreseen again, from where it is; while it is aimed, from a throw like the
 *  last one along the aim. The ghost flies a few milliseconds a frame in strides four times as long: nothing waits for it. */
function foresee(anew=false,aim=false) {
  const s=play.state,floor=arena.env.ground(s.x,s.z,s.y)?.y ?? s.y-disc.radius,flat={y:floor,nx:0,ny:1,nz:0,kind:groundOf('ground',undefined,1)};
  const body=Object.assign(Object.create(disc),{step:disc.step*4}),ground=(x,z,y)=>under(x,z,y) ?? flat;
  const ghost=createBall(body,{ground,solid:()=>null,water:()=>null});
  if (aim) {
    const l=lastLaunch,v=launchVelocity(l);
    ghost.place(s.x,s.y+(base.ground?0:HAND),s.z);
    Object.assign(ghost.state,{vx:v.vx,vy:v.vy,vz:v.vz,spin:base.spin?ordinaryBackspin(Math.hypot(l.side,l.up,l.forward),l.up)*form.spin*disc.pace/disc.grown:0,mode:'air',time:0});
  } else {
    ghost.place(s.x,s.y,s.z);
    Object.assign(ghost.state,{vx:s.vx,vy:s.vy,vz:s.vz,spin:s.spin,mode:anew?s.mode:'air',time:anew?s.time:0});
    for (let i=0;i<3;i++) ghost.plane[i]=play.plane[i];
  }
  const g=ghost.state;
  seer={ghost,body,ground,x:g.x,z:g.z,t:g.time,landed:g.mode!=='air',anew,aim,n:0,ms:0,also:[],asked:new Set(),dx:Math.sin(yaw),dz:Math.cos(yaw),path:[]};
  mark(seer);
  if (!anew && !aim) {fall=null;held=0;hold=top=steady();}
}
/** A point of the ghost's way: [its seconds, x, z, y, height over the ground, way x, way z]; and what the eye sees from there. */
function mark(sr) {
  const g=sr.ghost.state,v=Math.hypot(g.vx,g.vz);
  if (v>1e-3) {sr.dx=g.vx/v;sr.dz=g.vz/v;}
  const h=Math.max(0,g.y-disc.radius-sr.ground(g.x,g.z,g.y).y);
  sr.path.push([g.time,g.x,g.z,g.y,h,sr.dx,sr.dz]);
  const w=stage.world,lead=sr.aim?2:0,{back}=standOff(disc,h),ex=g.x-sr.dx*back,ez=g.z-sr.dz*back;
  let told=false;
  seen(g.x,g.z,h,sr.dx,sr.dz,(key,tx,tz)=>{
    if (sr.asked.has(key)) return;
    sr.asked.add(key);
    if (w.tiles.has(key)) return;
    // What lies about the disc and just before the eye first, in the order it is reached; the rest of the view after.
    const close=gapTo(g.x,g.z,tx,tz)<=NEAR || gapTo(ex,ez,tx,tz)<=NEAR;
    sr.also.push({x:(tx+.5)*TILE,z:(tz+.5)*TILE,r:1,eta:lead+(g.time-sr.t)/disc.warp+(close?0:6),send:LOAD.has('send')});told=true;
  });
  return told;
}
/** Flies the ghost on for some milliseconds. */
function seeAhead(ms) {
  if (!seer) return;
  const began=performance.now(),{ghost,body,also}=seer,g=ghost.state;
  let told=false;
  while (performance.now()-began<ms) {
    if (g.mode==='rest' || ++seer.n>6000) {
      told=mark(seer) || told;
      note('foresee',{again:seer.anew,aim:seer.aim,fall:fall?Math.round(Math.hypot(fall.x-seer.x,fall.z-seer.z)):0,rest:Math.round(Math.hypot(g.x-seer.x,g.z-seer.z)),tiles:also.length,ms:Math.round(seer.ms+performance.now()-began)});
      if (!seer.aim) {course=seer.path;along=0;}
      told||=seer.anew;seer=null;break;
    }
    ghost.update(body.step*4);
    if (seer.n%6===0) told=mark(seer) || told;
    if (!seer.landed && g.mode!=='air') {
      seer.landed=true;
      if (!seer.aim) fall={x:g.x,z:g.z,t:g.time};
    }
  }
  if (seer) seer.ms+=performance.now()-began;
  if (told && LOAD.has('land')) {stage.world.also=also.slice();stage.world.planned=0;}
}
/** The tiles the eye sees from near enough to tell them apart (as near as a player standing ever sees them) when the disc is at
 *  x,z, h over the ground, going along dx,dz: each to f(key,tx,tz). What lies behind the eye is not seen. */
function seen(x,z,h,dx,dz,f) {
  const {back,rise}=standOff(disc,h),ex=x-dx*back,ez=z-dz*back,over=h+rise,near=stage.world.radius*.9;
  if (over>=near) return;
  const flat=Math.sqrt(near*near-over*over);
  for (let tz=Math.floor((ez-flat)/TILE);tz<=Math.floor((ez+flat)/TILE);tz++) for (let tx=Math.floor((ex-flat)/TILE);tx<=Math.floor((ex+flat)/TILE);tx++) {
    if (gapTo(ex,ez,tx,tz)>flat || ((tx+.5)*TILE-ex)*dx+((tz+.5)*TILE-ez)*dz<-TILE*.75) continue;
    f(`${tx},${tz}`,tx,tz);
  }
}
/** What a place built since loading is made of is made ready to break, on the side, before anything of it breaks. */
const breakable=new Set();
function warmBreaking() {
  const w=stage.world,bases=[];
  for (const tile of w.tiles.values()) {
    if (tile.warmedBreaking) continue;
    tile.warmedBreaking=true;
    for (const packet of tile.packets ?? []) {
      const base=w.materials?.[packet.material];
      // Ground breaks too (a court, a plaza): everything is warmed.
      if (base?.isMaterial && !breakable.has(base)) {breakable.add(base);bases.push(base);}
    }
  }
  if (bases.length) destruct.wreck.warm(bases);
}
/** Is the tile ready to be seen: made and sent to the card, or never to come. */
function readyTile(key) {
  const w=stage.world,t=w.tiles.get(key);
  return Boolean(t?.shown || t?.sent1) || (w.failed.get(key)?.count ?? 0)>3;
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
/** While it is aimed and held still, the world builds what the eye will see of a throw like the last one along that line; before
 *  the first, where a full one of this size comes down along it. */
let aimed=NaN,still=0;
function prefetch(dt) {
  const carry=form.reach*disc.grown,near=stage.world.radius*.6;
  if (carry*1.3<near) return;
  still=Math.abs(yaw-aimed)<1e-4?still+dt:0;
  if (Math.abs(yaw-aimed)>=1e-4) {aimed=yaw;return;}
  if (still<.6 || still-dt>=.6) return; // once each time it comes to rest on a line
  if (lastLaunch) {foresee(false,true);note('prefetch',{ghost:true});return;}
  const s=play.state,dx=Math.sin(yaw),dz=Math.cos(yaw),also=[],r=Math.max(TILE*.5,disc.width*2);
  for (let d=Math.max(near,carry*.7);d<=carry*1.3 && also.length<12;d+=TILE*.6) also.push({x:s.x+dx*d,z:s.z+dz*d,r,eta:2+also.length*.4,send:LOAD.has('send')});
  stage.world.also=also;stage.world.planned=0;
  note('prefetch',{from:Math.round(also[0]?.x-s.x ?? 0),points:also.length,carry:Math.round(carry)});
}
/** What it has passed is no longer asked for. */
function trim(s) {
  // The eye stands behind it: what it still sees stays asked for.
  const w=stage.world,behind=standOff(disc,heightOf(s)).back+TILE,keep=(w.also ?? []).filter(a=>Math.hypot(a.x-tee.x,a.z-tee.z)>Math.hypot(s.x-tee.x,s.z-tee.z)-a.r-behind);
  if (keep.length!==(w.also ?? []).length) {w.also=keep;w.planned=0;if (seer) seer.also=seer.also.filter(a=>keep.includes(a));}
}
/** A grown one's flight, and its run while the eye goes faster than grass can be followed: the blades rest till it slows. */
// While they rest, the ground the blades are read from walks a few metres a frame (to where it comes down, then to the eye), so
// that they wake with all but the last step of it read: never the whole field in one frame.
let resting=false,shadow=null;
const SHADE=new PerspectiveCamera(),STRIDE=4;
function restGrass() {
  const s=play?.state,eye=stage?.camera.position;
  if (!s || !eye) return resting=false;
  const pace=Math.hypot(s.vx,s.vz)*disc.warp*hold;
  const want=LOAD.has('grass') && disc.warp>=1.5 && state==='moving' && (s.mode==='air' && heightOf(s)>disc.width*6 || pace>(resting?25:40));
  if (!want && (!shadow || Math.hypot(eye.x-shadow.x,eye.z-shadow.z)<3)) {shadow=null;return resting=false;}
  // It walks on from where the grass last stood (the engine's own centre, where it has one), so the field slides rather than jumps.
  shadow ??= stage.grass.centre?{x:stage.grass.centre[0],z:stage.grass.centre[1]}:{x:eye.x,z:eye.z};
  const goal=want && fall?fall:eye,dx=goal.x-shadow.x,dz=goal.z-shadow.z,k=Math.min(1,STRIDE/(Math.hypot(dx,dz) || 1));
  shadow.x+=dx*k;shadow.z+=dz*k;
  SHADE.position.set(shadow.x,(arena.view.groundAt(shadow.x,shadow.z,1e4)?.y ?? eye.y)+1.5,shadow.z);
  SHADE.updateMatrixWorld();
  stage.grass.update(SHADE,0,false); // read, not drawn from: nothing is seen through this stand-in eye
  return resting=true;
}
/** Where it will be, so many of its own seconds on, by the ghost's way: [x,z,h,dx,dz]. */
function whereAt(s,ahead) {
  const p=course.length>1?course:seer && !seer.aim && seer.path.length>1?seer.path:null;
  if (!ahead || !p) {const v=Math.hypot(s.vx,s.vz) || 1;return [s.x,s.z,heightOf(s),s.vx/v,s.vz/v];}
  const t=s.time+ahead;
  let i=p.findIndex(q=>q[0]>=t);
  if (i<0) i=p.length-1;
  return [p[i][1],p[i][2],p[i][4],p[i][5],p[i][6]];
}
/** Is all ground ready within r of the disc at this point, and within r of the eye in front of it? */
function clearAt([x,z,h,dx,dz],r) {
  const {back}=standOff(disc,h),ex=x-dx*back,ez=z-dz*back,R=r+back;
  for (let tz=Math.floor((z-R)/TILE);tz<=Math.floor((z+R)/TILE);tz++) for (let tx=Math.floor((x-R)/TILE);tx<=Math.floor((x+R)/TILE);tx++) {
    const near=gapTo(x,z,tx,tz)<=r || gapTo(ex,ez,tx,tz)<=r && ((tx+.5)*TILE-ex)*dx+((tz+.5)*TILE-ez)*dz>-TILE*.75;
    if (near && !readyTile(`${tx},${tz}`)) return false;
  }
  return true;
}
/** How fast its clock should run: 1, or slower the sooner the disc and the eye would come near ground that is not ready, a slow
 *  motion that deepens as it comes closer and lifts as the ground is made. Only a grown one goes fast enough to need it. However
 *  slow the ground, it is never waited on for long: what must be ready narrows, then nothing is waited for. */
const WAITS=[[0,.1],[.5,.14],[1,.22],[1.6,.4],[2.4,.7]],NEAR=300;
let waited=0,warmTick=0;
function clockFor(s) {
  if (disc.warp<1.5 || !LOAD.has('wait')) return 1;
  const r=waited<6?NEAR:waited<10?NEAR/2:0;
  for (const [ahead,slow] of WAITS) {
    const p=whereAt(s,ahead*disc.warp);
    // Where it is down, or about to be, is always waited for: there it must have something to meet and to break.
    const rr=p[2]<disc.width*2?Math.max(r,NEAR/2):r;
    if (rr && !clearAt(p,rr)) return slow;
  }
  return 1;
}
let rustled=0,slid=0,jam={x:0,y:0,z:0,t:0};
function track(s) {
  // Worked into a corner, it gives up.
  if (s.time<jam.t) {jam.t=0;rustled=0;}
  // Judged over about a second and a fifth as the player sees it, at any size: its own seconds run slower the larger it is, so a
  // span of them was several seconds on screen for a giant held still against a roof or among crowns.
  if (s.time-jam.t>1.2*disc.warp*steady()) {if (jam.t && Math.hypot(s.x-jam.x,s.y-jam.y,s.z-jam.z)<.05+disc.width*.25) {s.vx=s.vy=s.vz=0;s.mode='rest';}Object.assign(jam,{x:s.x,y:s.y,z:s.z,t:s.time});}
  field.ease(s);
  const thick=field.dense;
  if (thick>.08) { // boughs and leaves take its pace
    // A small one is slowed by the ball's own leaves (ball.js, `leaves`: about half its pace across a crown, branches that turn it);
    // only a grown one, which ball.js does not slow there, is slowed here. Both at once took a kicked ball from 22 m/s to 1 in a crown.
    const v=Math.hypot(s.vx,s.vy,s.vz),k=disc.width<.7?1:Math.exp(-(1.5+.06*v/disc.pace)*thick*disc.step/disc.pace);
    s.vx*=k;s.vz*=k;if (s.vy>0) s.vy*=k;
    if (v>3 && s.time-rustled>.07) {
      rustled=s.time;
      effects.leaves(s.x,s.y,s.z,Math.min(1.2,.25+thick),[.12,.2,.05],disc.width+.2);
      sound.play('rustle',Math.min(1,v/16),1,s.x,s.y,s.z);
    }
  }
  if (s.mode==='roll') slid+=Math.hypot(s.x-s.px,s.z-s.pz); // along the ground
  reach=Math.max(reach,Math.hypot(s.x-tee.x,s.z-tee.z));
  return false;
}
/** It broke something: it is bigger before the next thing is reached. */
function broke(e,dx,dz) {
  const s=play.state,limit=limitOf(disc.diameter),q=e.need/limit,still=e.type==='fixed',gain=still?0:gainOf(e.need,limit),size=disc.grown,kept=keptOf(e.need,limit);
  // What is heavy (a house, a car, a tree) takes its share of the disc's way along the line to its middle, as momentum shared would:
  // met square, a lot; at a glance, little; and the lighter the disc against it, the more. Its mass before it grows by it.
  const m=massOf(e);
  if (m) {const v=through(disc.mass,m,COUPLED[e.type] ?? .5,s.vx,s.vz,e.x-s.x,e.z-s.z);s.vx=v.vx;s.vz=v.vz;}
  if (!still) resize(grown(disc.diameter,e.need));
  // Breaking takes work out of it; growing does not put any back (it was scaled up to a larger one's pace, so it sped up as it grew).
  const k=kept;
  s.spin*=size/disc.grown*k;
  s.vx*=k;s.vy*=k;s.vz*=k;
  if (!still) chain.push({kind:e.kind ?? e.type,type:e.type,need:e.need,matter:e.matter,width:disc.diameter,from,mode:s.mode,e});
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
  discView.blocked(hard,-h.nx,-h.nz);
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
  const s=play.state,broken=chain.filter(c=>!c.blocked).length;
  since=0;
  fall=null;hold=1;held=0;top=1;seer=null;course=[];
  stage.world.also=[];
  become('rest');
  log.push({from,to:disc.diameter,slid,chain:chain.slice(),end:s.end,total:Math.hypot(s.x-tee.x,s.z-tee.z),time:s.time,tee:{...tee},rest:{x:s.x,z:s.z}});
  if (log.length>60) log.shift();
  // Wherever it stops is where the next one is from: only water, or a lie where nothing gives, moves it, and only to the nearest open ground.
  if (s.end==='water' || s.end==='lost') {
    next=standing(play.dry.x,play.dry.z,0);
    hud.result({end:s.end==='water'?'IN THE WATER':'LOST',from:fromWidth*2,to:disc.width*2});
    tally.went(Math.hypot(s.x-tee.x,s.z-tee.z));
    return;
  }
  // Wedged where nothing gives: on to open ground.
  // Only wedged where nothing gives is it moved, to the nearest open ground. A soft throw that went a metre stays where it lies.
  if (!field.clear(s.x,s.z,s.y-disc.radius,disc.width*.8)) next=standing(s.x,s.z,0);
  hud.result({broken,from:fromWidth*2,to:disc.width*2});
  tally.went(Math.hypot(s.x-tee.x,s.z-tee.z));
  // A waypoint reached is done with.
  if (waypoint && Math.hypot(s.x-waypoint.x,s.z-waypoint.z)<Math.max(30,disc.width*3)) {waypoint=null;fullMap.waypoint=null;}
}
/** Seconds it lies after it stops before the next throw can be taken: the ring fills over them, and closes as it rises to the hand. */
const restFor=()=>chain.length>3?1.5:1.1;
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
  field.crush(p.x,p.y,p.z);
  next=null;
  discView.trail.clear();
  // Facing the way the eye already looks: it is never turned for the player.
  const e=stage.camera.matrixWorld.elements;
  if (Math.hypot(e[8],e[10])>1e-3) yaw=Math.atan2(-e[8],-e[10]);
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
/** The map over the whole screen, from the corner map or M: only while it is played, not over the menu. */
function openMap() {
  if (!fullMap || paused || !['ready','moving','rest'].includes(state)) return;
  const e=stage.camera.matrixWorld.elements,s=play.state;
  fullMap.waypoint=waypoint;
  fullMap.show({x:s.x,z:s.z,yaw:Math.atan2(-e[8],-e[10])},spanOf(form.reach*disc.grown)*1.6);
}
/** Gone there as it is (as large, as many throws), the place made anew about it: as a page loaded again in the middle of play. */
function teleport(p) {
  const [lat,lon]=p.lat!==undefined?[p.lat,p.lon]:toGeo(p.x,p.z,stage.origin),there={lat,lon,name:p.title ?? null};
  note('teleport',{x:Math.round(p.x),z:Math.round(p.z)});
  keep.put(there,{lat,lon,size:disc.diameter,yaw,throws});
  hud.play(false);minimap?.show(false);
  paused=false;
  open({start:there});
}
function toSetup() {
  if (pin) keep.clear(pin);
  paused=false;next=null;
  become('setup');
  hud.closed();hud.loaded();hud.play(false);minimap?.show(false);tally.show(false);arriving.cut();
  setup.show(true);
}
document.addEventListener('visibilitychange',tell);
addEventListener('pagehide',()=>link.pause());
addEventListener('pageshow',event=>{if (event.persisted) tell();});
canvas.addEventListener('webglcontextlost',()=>{note('graphics lost');toSetup();setup.say('The graphics card was reset. Reload to play again.',true);});
addEventListener('keydown',event=>{
  if (/^(INPUT|TEXTAREA)$/.test(event.target.tagName) || event.repeat) return;
  if (event.code==='Escape') {if (paused) resume();else pause();}
  else if (event.code==='KeyM') openMap();
  else if (event.code==='ArrowLeft' || event.code==='ArrowRight') {turning=event.code==='ArrowLeft'?-1:1;turned=0;}
});
addEventListener('keyup',event=>{if (event.code==='ArrowLeft' || event.code==='ArrowRight') turning=0;});

// --- frame -------------------------------------------------------------------
// The disc moves in whole strides of its own clock, and a grown one's stride is longer than a frame: it is drawn where it is
// between its last two, so that it goes on smoothly every frame however slow its clock. The sums are untouched.
const shown={};
function drawn(s) {
  Object.assign(shown,s);
  const k=play.lead;
  shown.x=s.px+(s.x-s.px)*k;shown.y=s.py+(s.y-s.py)*k;shown.z=s.pz+(s.z-s.pz)*k;
  return shown;
}
// The band it leaves stays inside its rim, so that its bright edge never crosses the disc's own.
const TRAIL=.9;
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
    arriving.progress({fraction:p.fraction,note:p.note});
    arriving.draw(now,real,{world:stage.world,horizon:stage.horizon,home:{x:0,z:0},start:arrivalStart,source:minimap.painter.source,settling:Boolean(arrivalStart)});
    if (!p.ready) return;
    // Everything a disc can meet is indexed before the first one is thrown.
    solidBy ||= now+6000;
    if (arena.view.solids.pending && now<solidBy || !field.scatter.update(0,0,12)) return;
    // Everything breaking will draw is drawn once while the screen is still covered.
    if (!warmedUp) {
      rehearsal ??= {end:rehearsed(),frames:0};
      discView.update(real,play.state,play.plane,stage.camera,true);
      stage.draw(real);
      if (++rehearsal.frames<4) return;
      rehearsal.end();rehearsal=null;warmedUp=true;
    }
    // Where it will be thrown from: the model comes down to it; the world, drawn there already, shows as the model clears.
    if (!arrivalStart) {const s0=placeStart();arrivalStart={x:s0.x,y:s0.y,z:s0.z,yaw:s0.yaw};arrivalAt=now;}
    stage.draw(real);
    if (!arriving.ready && now-arrivalAt<7000) return;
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
      const need=clockFor(s),want=Math.min(need,top);
      // Down into a deeper wait quickly; back up out of it slowly, by a quarter a second, so it never reads as a speeding up.
      if (want<hold) hold+=(want-hold)*Math.min(1,real*2.5);
      else hold=Math.min(want,hold*Math.exp(real*.25));
      if (need<1) top=Math.min(top,Math.max(KEEP,hold));
      held=need<1?held+real:0;
      if (need<1) waited+=real;
      play.update(dt*disc.warp*hold,track);
      if (!play.moving) stopped();
    } else if (state==='rest' && since>restFor()) carryOn();
    const t1=performance.now(),v=drawn(s);
    if (state==='moving') discView.trail.add(v.x,v.y,v.z,s.vx,s.vz,disc.width*TRAIL);
    field.flush(Math.hypot(s.vx,s.vz));
    for (let i=blasts.length-1;i>=0;i--) if ((blasts[i].t-=state==='moving'?dt*hold:dt)<0) {const {e}=blasts.splice(i,1)[0];destruct.blast(e.x,e.y,e.z,{radius:e.radius,power:e.power},'fuel');}
    const kept=state==='moving' && hold<1?dt*Math.max(.15,hold):dt; // what breaks keeps its slow motion
    destruct.update(kept);
    // Houses still standing about the disc are worked on further, while a whole slice (6 ms) still fits in what breaking may take
    // of a frame: never more than that, however many come down at once.
    for (const end=t1+12;field.standing(s)>0 && performance.now()+6<=end;) destruct.update(0);
    wrecks.update(kept);
    flightMs=Math.max(flightMs*.97,t1-t0);breakMs=Math.max(breakMs*.97,performance.now()-t1);
    arena.prepare(s.x,s.z);
    field.scatter.update(s.x,s.z);
    aimBy(real);
    if (state==='ready' && LOAD.has('aim')) {prefetch(real);seeAhead(4);}
    if (!(++warmTick%20)) warmBreaking();
    camera.update(real,v);
    {const e=stage.camera.matrixWorld.elements;minimap.update(real,v.x,v.z,Math.atan2(-e[8],-e[10]),form.reach*disc.grown,waypoint);fullMap.follow({x:v.x,z:v.z,yaw:Math.atan2(-e[8],-e[10])});}
    if (!document.hidden) tally.tick(real);
    // The ring fills while the next throw is made ready (the pause after it stops, then the eye's glide to it), and closes as it can be taken.
    discView.ready(state==='rest'?Math.min(1,since/restFor()):state==='ready'?1:null);
    beacon.update(real,stage.camera,waypoint,v,now/1000);
    effects.update(kept,stage.camera);
    discView.lift(base.ground?0:HAND);
    discView.update(state==='moving'?dt*disc.warp*hold:dt,v,play.plane,stage.camera,state==='ready',s.mode==='air'?null:under(v.x,v.z,v.y));
  }
  // In flight the world is told the way it goes, however fast: it builds along it, narrower the faster, and where it comes down first.
  const k=disc.warp*hold;
  stage.update(drawn(s),real,false,state==='moving' && !paused?{x:s.vx*k,z:s.vz*k}:null);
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
  get ms() {return {flight:flightMs,breaking:breakMs};},get fall() {return fall;},get hold() {return hold;},get top() {return top;},get held() {return held;}};
