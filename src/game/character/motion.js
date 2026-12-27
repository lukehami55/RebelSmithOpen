// What bodies do, as numbers: every clip, which rows of a bone texture it takes, and the baking of those rows. No page and no graphics card in here,
// so that a worker can do the baking.
import * as THREE from 'three';
import {Poser,strideOf} from './pose.js';
import {GAITS,gaitFor} from './gait.js';
import {FALLS,RISES,tumble} from './tumble.js';
import {ARMS,busyArm} from './arms.js';
import {seatPose} from './seated.js';
import {legTo} from './feet.js';

// clip: frames, seconds of natural loop (walks and runs are driven by distance instead)
export const CLIPS={idle:[32,4.6],walk:[32,1],run:[24,1],cower:[12,1.4],fall:[22,1],talk:[32,5],sit:[18,5],shamble:[32,1],lunge:[24,1],rush:[24,1],stagger:[12,1],limp:[32,1],heave:[32,1]};
CLIPS.pitchForward=[24,1];
Object.assign(CLIPS,{brisk:[32,1],stroll:[32,1],amble:[32,1],hobble:[32,1],jog:[28,1],rest:[32,6.4],chat:[32,6.2],flinch:[14,.55],turn:[24,1]});
// Falls and getting up, each played once; seconds.
for (const k of Object.keys(FALLS)) CLIPS[k]=[30,1.15];
for (const k of Object.keys(RISES)) CLIPS[k]=[40,2.7];
/** Clips moved by the ground covered: feet and speed go together. */
export const STEPS=new Set(Object.keys(GAITS));
const once=clip=>clip==='fall' || clip==='pitchForward' || clip==='flinch' || clip in FALLS || clip in RISES;
const ROWS={};
let total=0;
for (const [k,[n]] of Object.entries(CLIPS)) {ROWS[k]=total;total+=n;}
export const clipRow=(clip,t,out=[0,0,0])=>{ // two rows and a blend for phase t 0..1 (into out: a frame's people make no arrays)
  const n=CLIPS[clip][0],end=once(clip),f=end?Math.min(1,t)*(n-1):(t-Math.floor(t))*n,i=Math.floor(f);
  out[0]=ROWS[clip]+i;out[1]=ROWS[clip]+(end?Math.min(n-1,i+1):(i+1)%n);out[2]=f-i;
  return out;
};

// What an arm is busy with: one row a side each, held relative to the chest whatever the legs are at.
export const ARM_ROWS={};
for (const [i,k] of Object.keys(ARMS).entries()) ARM_ROWS[k]=total+i*2;
const armRows=Object.keys(ARMS).length*2;
/** Rows every body has; a mode's own come after. */
export const EXTRA=total+armRows;
/** The number an instance gives for an arm that is busy (side L or R, how far: 0..1), or -1. */
export const armRow=(what,side,k=1)=>what && k>.01?ARM_ROWS[what]+(side==='R'?1:0)+Math.min(.98,k*.98):-1;

// On a change of action, retain the dominant pose for a short ease-out.
// One extra bone lookup only during a blend. Gear and shadows use it too.
export function blendClip(body,clip,phase,dt) {
  const from=body.transition ??= [0,0],a=body.anim;
  if (body.clip && body.clip!==clip) {
    if (from[1]<.5) from[0]=a[a[2]<.5?0:1];
    body.blend=1;
  }
  body.clip=clip;
  const duration=clip==='stagger'?.065:once(clip)?.16:.125;
  const t=body.blend=Math.max(0,(body.blend || 0)-dt/duration);
  from[1]=t*t*(3-2*t);
  clipRow(clip,phase,a);
}

/** How far the ground passes under a planted foot in one cycle of a clip: play it at speed/stride and nothing slides. */
export const STRIDE=Object.fromEntries(Object.entries(GAITS).map(([k,g])=>[k,g.stride]));
export function measureStride(poser,speed) {
  const n=64,f=['footL','footR'].map(k=>poser.index.get(k)),feet=[];
  for (let i=0;i<n;i++) {poser.locomotion({speed,phase:i/n,sway:0});feet.push(f.map(b=>poser.wp[b].clone()));}
  const floor=[0,1].map(k=>Math.min(...feet.map(q=>q[k].y)));
  let travel=0,count=0;
  for (let i=0;i<n;i++) {
    const a=feet[i],b=feet[(i+1)%n],low=a[0].y<a[1].y?0:1;
    if (b[low].y>floor[low]+.02) continue;
    travel+=(a[low].z-b[low].z)*n;count++;
  }
  return count>4 && travel/count>.3?travel/count:strideOf(speed);
}
const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1);
/** One body's rows of bone matrices, three texels a bone. */
function sheet(poser,rows) {
  const w=poser.at.length*3,data=new Float32Array(w*rows*4),m=new THREE.Matrix4(),t=new THREE.Matrix4();
  /** The pose as it stands, as one row. */
  const keep=row=>{
    for (let b=0;b<poser.at.length;b++) {
      m.makeRotationFromQuaternion(poser.wq[b]).setPosition(poser.wp[b]).multiply(t.makeTranslation(-poser.at[b].x,-poser.at[b].y,-poser.at[b].z));
      const e=m.elements;
      data.set([e[0],e[4],e[8],e[12],e[1],e[5],e[9],e[13],e[2],e[6],e[10],e[14]],(row*w+b*3)*4);
    }
  };
  return {data,keep};
}
/** Every clip of one body, and how far a cycle of each gait carries it: {data,strides}. A tenth of a second of work, so it is done off the page (motion-worker.js). */
export function bake(bones) {
  const poser=new Poser(bones),{data,keep}=sheet(poser,EXTRA),strides={},seat={hip:[0,.55,0],feet:0,yaw:0};
  for (const [clip,[n,seconds]] of Object.entries(CLIPS)) {
    const gait=STEPS.has(clip)?gaitFor(poser,GAITS[clip]):null;
    if (gait) strides[clip]=gait.stride;
    for (let f=0;f<n;f++) {
      const u=f/n;
      if (gait) gait.pose(u);
      else if (clip==='idle') {poser.locomotion({speed:0,sway:u*Math.PI*2/1.7});plant(poser,{L:[0,0,.12],R:[0,0,.12]});}
      else if (clip==='rest' || clip==='chat' || clip==='talk') stand(poser,clip,u);
      else if (clip==='flinch') flinch(poser,f/(n-1));
      else if (clip==='turn') turning(poser,u);
      else if (clip in FALLS) tumble(poser,FALLS[clip],f/(n-1));
      else if (clip in RISES) tumble(poser,RISES[clip],f/(n-1));
      else if (clip==='sit') {
        seatPose(poser,seat,{time:u*Math.PI*2/1.6,steer:.7*Math.sin(u*Math.PI*2)});
        poser.root.y=seat.hip[1]-poser.offset[0].y;poser.solve();
      }
      else if (['shamble','lunge','rush','stagger','limp','heave'].includes(clip)) infected(poser,clip,u);
      else if (clip==='cower') poser.cower(u*seconds);
      else poser.fall(f/(n-1),clip==='pitchForward'?-1:1);
      keep(ROWS[clip]+f);
    }
  }
  for (const name of Object.keys(ARMS)) for (const side of 'LR') {
    poser.reset();poser.solve();busyArm(poser,side,name);
    keep(ARM_ROWS[name]+(side==='R'?1:0));
  }
  return {data,strides};
}
/** The rows of a mode's own clips, [{frames,pose(poser,u)}]. */
export function bakeOwn(bones,clips) {
  const poser=new Poser(bones),{data,keep}=sheet(poser,clips.reduce((n,c)=>n+c.frames,0));
  let at=0;
  for (const c of clips) for (let f=0;f<c.frames;f++) {c.pose(poser,f/c.frames);keep(at++);}
  return data;
}
const ankle={L:new THREE.Vector3(),R:new THREE.Vector3()},pole=new THREE.Vector3();
/**
 * Both soles flat on the ground at places of their own, whatever the body above them does, and the hips as high as the straighter leg lets them.
 * at: a side's [out, forward, turned out, lifted] from where a foot rests, metres and radians; give: how far the knees let the hips down.
 */
function plant(poser,at,give=0) {
  const p=poser,i=k=>p.index.get(k);
  p.root.y=0;p.solve();
  let high=Infinity;
  for (const s of 'LR') {
    const rest=p.at[i('foot'+s)],hip=p.wp[i('thigh'+s)],k=s==='L'?1:-1,[out,ahead,,lift=0]=at[s];
    // Feet stand under the hip joints, closer than the bodies were modelled.
    const a=ankle[s].set(p.at[i('thigh'+s)].x+k*(.012+out),rest.y+lift,p.at[i('thigh'+s)].z-.012+ahead);
    const L=(p.offset[i('shin'+s)].length()+p.offset[i('foot'+s)].length())*.9975;
    high=Math.min(high,a.y+Math.sqrt(L*L-(a.x-hip.x)**2-(a.z-hip.z)**2)-hip.y);
  }
  p.root.y=high-give;p.solve();
  for (const s of 'LR') {
    const k=s==='L'?1:-1;
    p.wq[i('foot'+s)].setFromAxisAngle(Y,k*at[s][2]);p.q[i('toe'+s)].identity();
    legTo(p,s,ankle[s],pole.set(k*(.05+at[s][2]*.8),0,1));
  }
  p.solve();
}
/** Standing about: the weight on one hip and then the other; or in talk, the hands going with the words. */
function stand(poser,clip,u) {
  const wave=u*Math.PI*2;
  poser.locomotion({speed:0,sway:wave/1.7});
  // Hip out over the straight leg, the other knee slack, shoulders level again above it.
  const side=clip==='talk'?-1:1,k=clip==='talk'?.7:1+.12*Math.sin(wave),slack=side>0?'R':'L';
  poser.rot('hips',Z,-side*.075*k);poser.rot('spine',Z,side*.09*k);poser.rot('chest',Z,side*.03*k);poser.rot('hips',Y,side*.08);
  for (const s of 'LR') poser.get('thigh'+s).premultiply(new THREE.Quaternion().setFromAxisAngle(Z,side*.075*k));
  poser.root.x+=side*.034*k;
  if (clip!=='rest') {
    const beat=Math.sin(wave*2),other=Math.sin(wave*3+1),both=.5+.5*Math.sin(wave);
    const V=(x,y,z)=>new THREE.Vector3(x,y,z);
    if (clip==='talk') {poser.arm('R',V(-.2,-.85,.34),V(.08+beat*.2,.2+other*.18,.95));poser.arm('L',V(.2,-.95,.1+.12*both),V(-.15,-.5+.55*both,.8));}
    else {poser.arm('L',V(.24,-.86,.3),V(-.1-other*.16,.26+beat*.16,.92));poser.arm('R',V(-.24,-.9,-.06),V(.12,-.92,.36));}
    poser.curl('L',.35);poser.curl('R',.35);
    poser.rot('head',X,.05*beat);poser.rot('head',Y,.06*other);
  }
  // The slack leg's foot is on the ground too, a little ahead and turned out; its knee gives by what the hip has dropped.
  plant(poser,{[slack]:[.03,.075,.3],[slack==='L'?'R':'L']:[0,0,.1]});
}
/** A start at a bang or a near miss: shoulders up, head down, arms in, knees give. u 0..1 */
function flinch(poser,u) {
  const k=Math.sin(Math.min(1,u*2.4)*Math.PI/2)*(1-Math.max(0,(u-.45)/.55))**1.4;
  poser.locomotion({speed:0,sway:0});
  poser.rot('spine',X,.24*k);poser.rot('chest',X,.16*k);poser.rot('neck',X,.14*k);poser.rot('head',X,.16*k);
  for (const side of 'LR') {
    const s=side==='L'?1:-1,u0=poser.get('upperarm'+side).clone(),f0=poser.get('forearm'+side).clone(),h0=poser.get('hand'+side).clone();
    poser.arm(side,new THREE.Vector3(s*.3,-.72,.55),new THREE.Vector3(-s*.35,.62,.62));
    poser.get('upperarm'+side).slerpQuaternions(u0,poser.get('upperarm'+side).clone(),k);poser.get('forearm'+side).slerpQuaternions(f0,poser.get('forearm'+side).clone(),k);poser.get('hand'+side).slerpQuaternions(h0,poser.get('hand'+side).clone(),k);
    poser.get('clavicle'+side).setFromAxisAngle(Z,s*.22*k);
  }
  plant(poser,{L:[0,0,.12],R:[0,0,.12]},.045*k);
}
/** Turning where one stands: one foot lifted and set down, then the other. u 0..1 is both; the turn itself is the body's yaw (people.js). */
function turning(poser,u) {
  const left=Math.max(0,Math.sin(u*Math.PI*2))**1.3,right=Math.max(0,-Math.sin(u*Math.PI*2))**1.3;
  poser.locomotion({speed:0,sway:0});
  // The weight goes over the foot that stays.
  poser.root.x+=.022*(right-left);
  plant(poser,{L:[0,.03*left,.12,.055*left],R:[0,.03*right,.12,.055*right]});
}
function infected(poser,clip,u) {
  const limp=clip==='limp',heavy=clip==='heave';
  const rush=clip==='rush',attack=clip==='lunge',wave=u*Math.PI*2,sway=Math.sin(wave);
  const flinch=clip==='stagger'?Math.sin(Math.sqrt(u)*Math.PI):0;
  // Contact at 0.42 s, after drawing the right shoulder back.
  const wind=attack?Math.max(0,Math.sin(Math.min(1,u/.43)*Math.PI)):0;
  const reach=attack?Math.exp(-((u-.48)**2)/.024):0;
  const gait=limp?u+.037*(1-Math.cos(wave)):u;
  poser.locomotion({speed:rush?4:heavy?2.1:clip==='shamble'||limp?1.65:0,phase:gait,lean:.18*sway,armsFree:0});
  if(limp) {
    poser.rot('spine',Z,-.23-.17*sway);
    poser.rot('head',Z,.65);
    poser.rot('spine',X,.16);
  }
  if(heavy) {
    poser.rot('chest',X,.16);
    poser.rot('spine',Y,.21*Math.sin(wave+1));
    poser.rot('head',Z,.27);
  }
  poser.rot('spine',X,.24+.36*reach-.24*wind-.62*flinch);
  poser.rot('chest',Y,.14*sway+.56*(wind-reach)+flinch*.28);
  poser.rot('chest',Z,.1+.09*sway);
  poser.rot('head',X,-.18-.27*flinch+.07*Math.sin(2*wave));
  poser.rot('head',Z,-.32+.13*sway);
  for (const side of 'LR') {
    const k=side==='L'?1:-1;
    const lift=limp?-.63*k:heavy?-.22:k<0?.92*wind+.62*reach:.23*reach;
    poser.arm(side,new THREE.Vector3(k*(.24+.36*wind),-.5+.26*k+.22*k*sway+lift,
      .57+k*sway*(rush?.78:.29)+reach-wind*.65-flinch*.7),new THREE.Vector3(-k*.13,.16+.25*k+lift,.84));
    poser.curl(side,.38+.22*sway);
  }
  poser.solve();
}
