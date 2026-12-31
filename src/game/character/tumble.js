// Knocked over and getting up again. Four falls by the way the push comes, each through what really meets the ground first (a stumble,
// then hands or seat or knee, then hip, then shoulder), and for each a way back up: roll to a side, prop on an arm, a knee, stand.
// Key poses in degrees, run together smoothly when the clips are baked; the lowest part of the body always rests on the ground.
import {Euler,Quaternion,Vector3} from 'three';
import {lerp} from '../core/math.js';

// Joint angles: hips [pitch, turn, roll] with the way the whole body lies: pitch 90 face down, -90 on the back, roll -90 on the left side.
// spine, neck: [pitch, turn, roll]; thigh [pitch (- is forward), out]; shin bend; arm: [upper x,y,z, fore x,y,z], x away from the body.
const STAND={hips:[1,0,0],spine:[0,0,0],neck:[0,0,0],L:[-1,2],l:6,R:[-1,2],r:6,aL:[.14,-1,.02,.05,-.96,.24],aR:[.14,-1,.02,.05,-.96,.24],at:[0,0]};
const key=(t,p)=>[t,p];

export const FALLS={
  // Pushed from behind: the back arches, a stride to save it, down on both knees, the hands, the chest.
  fallF:[key(0,STAND),
    key(.1,{hips:[-4,0,0],spine:[-20,4,0],neck:[-24,0,0],L:[-12,4],l:18,R:[8,3],r:14,aL:[.7,-.45,-.5,.6,-.2,.5],aR:[.75,-.4,-.45,.6,-.15,.55],at:[0,.06]}),
    key(.28,{hips:[22,6,0],spine:[10,-6,0],neck:[-18,0,0],L:[-52,4],l:42,R:[16,4],r:34,aL:[.5,-.35,.8,.2,-.2,1],aR:[.6,-.2,.75,.25,.05,1],at:[.02,.42]}),
    key(.45,{hips:[34,4,0],spine:[16,-2,0],neck:[-28,0,0],L:[-34,8],l:92,R:[-6,8],r:84,aL:[.35,-.55,.85,.1,-.65,.8],aR:[.4,-.5,.85,.15,-.6,.85],at:[.02,.72]}),
    key(.6,{hips:[66,2,0],spine:[8,0,0],neck:[-34,8,0],L:[-4,9],l:70,R:[2,9],r:66,aL:[.5,.15,.8,.0,.35,.8],aR:[.55,.2,.75,.05,.4,.8],at:[.02,.96]}),
    key(.76,{hips:[89,0,3],spine:[-6,0,0],neck:[-22,24,0],L:[4,10],l:22,R:[3,12],r:18,aL:[.9,.3,.18,-.3,.9,.22],aR:[.92,.2,.15,-.1,.95,.2],at:[.02,1.06]}),
    key(1,{hips:[90,0,8],spine:[0,0,0],neck:[-6,52,0],L:[2,12],l:12,R:[-8,24],r:36,aL:[.95,.25,.04,-.35,.95,.06],aR:[.92,-.2,.05,.2,.95,.08],at:[.02,1.1]})],
  // Pushed from in front: a step back, arms thrown forward for balance, sits down hard, rolls onto the shoulders.
  fallB:[key(0,STAND),
    key(.1,{hips:[6,0,0],spine:[18,-4,0],neck:[22,0,0],L:[2,3],l:10,R:[-8,3],r:20,aL:[.4,-.5,.8,.1,.1,1],aR:[.45,-.45,.85,.1,.15,1],at:[0,-.05]}),
    key(.27,{hips:[-14,4,0],spine:[16,0,0],neck:[16,0,0],L:[12,5],l:44,R:[-46,6],r:40,aL:[.75,-.05,.6,.4,.35,.85],aR:[.8,.0,.55,.45,.3,.85],at:[0,-.34]}),
    key(.44,{hips:[-24,2,3],spine:[24,0,0],neck:[18,0,0],L:[-66,9],l:104,R:[-74,10],r:98,aL:[.55,-.75,-.35,.35,-.9,-.3],aR:[.6,-.7,-.4,.4,-.9,-.25],at:[0,-.58]}),
    key(.58,{hips:[-46,0,3],spine:[20,0,0],neck:[26,0,0],L:[-62,10],l:78,R:[-70,12],r:72,aL:[.6,-.65,-.55,.5,-.85,-.1],aR:[.65,-.6,-.6,.5,-.85,-.05],at:[0,-.7]}),
    key(.76,{hips:[-84,0,2],spine:[6,0,0],neck:[14,6,0],L:[-44,11],l:62,R:[-58,13],r:74,aL:[.9,-.35,-.25,.75,-.5,.4],aR:[.9,-.3,-.3,.7,-.45,.5],at:[0,-.8]}),
    key(1,{hips:[-90,0,0],spine:[0,0,0],neck:[4,22,0],L:[-8,14],l:18,R:[-42,16],r:78,aL:[.8,-.6,-.12,.55,-.75,.25],aR:[.85,-.3,-.12,-.35,-.45,.85],at:[0,-.84]})],
  // Pushed from their right: a crossing step, the left knee, hip, forearm and shoulder. The other side is its mirror.
  fallL:[key(0,STAND),
    key(.1,{hips:[2,0,8],spine:[4,0,14],neck:[0,0,14],L:[-6,8],l:16,R:[-4,-2],r:12,aL:[.8,-.5,.2,.7,-.2,.6],aR:[.95,-.1,.2,.75,.4,.5],at:[.05,0]}),
    key(.28,{hips:[10,6,-12],spine:[8,0,6],neck:[-6,0,12],L:[-26,14],l:52,R:[4,-6],r:30,aL:[.85,-.4,.4,.6,-.55,.55],aR:[.95,.15,.25,.7,.55,.4],at:[.3,.04]}),
    key(.45,{hips:[14,8,-34],spine:[10,-4,4],neck:[-6,0,16],L:[-34,6],l:100,R:[-30,10],r:70,aL:[.8,-.6,.35,.5,-.75,.4],aR:[.9,.1,.45,.4,.2,.9],at:[.5,.05]}),
    key(.6,{hips:[8,8,-62],spine:[8,0,0],neck:[-4,0,24],L:[-48,2],l:92,R:[-46,10],r:76,aL:[.75,-.55,.5,.35,-.3,.9],aR:[.6,-.1,.8,.1,-.3,.95],at:[.66,.05]}),
    key(.78,{hips:[4,4,-88],spine:[8,0,-4],neck:[4,0,20],L:[-46,0],l:66,R:[-54,6],r:80,aL:[.35,-.3,.95,-.1,.35,.9],aR:[.25,-.6,.75,-.2,-.35,.9],at:[.78,.05]}),
    key(1,{hips:[4,-4,-92],spine:[14,0,0],neck:[14,0,6],L:[-34,0],l:48,R:[-52,4],r:84,aL:[.2,-.15,1,-.1,.75,.6],aR:[.2,-.75,.6,-.15,-.6,.75],at:[.8,.05]})],
};
const swap={L:'R',R:'L',l:'r',r:'l',aL:'aR',aR:'aL'};
export const mirror=p=>Object.fromEntries(Object.entries(p).map(([k,v])=>[swap[k] ?? k,/^(hips|spine|neck)$/.test(k)?[v[0],-v[1],-v[2]]:k==='at'?[-v[0],v[1]]:k==='log'?-v:v]));
FALLS.fallR=FALLS.fallL.map(([t,p])=>[t,mirror(p)]);

// Up from the left side: prop on the forearm and hand, swing round onto a hand and both knees, a foot under, stand. `x`,`z` where the hips lie.
const up=(x,z,yaw=0)=>[
  {hips:[14,14+yaw,-66],spine:[14,0,18],neck:[-4,0,18],L:[-58,2],l:96,R:[-66,8],r:92,aL:[.7,-.72,.2,.25,-.5,.85],aR:[.3,-.75,.65,-.2,-.75,.6],at:[x,z]},
  {hips:[34,26+yaw,-30],spine:[18,0,12],neck:[-14,0,10],L:[-74,6],l:112,R:[-72,10],r:104,aL:[.35,-.95,.35,.1,-.98,.25],aR:[.25,-.85,.6,.02,-.8,.65],at:[x-.05,z+.04]},
  {hips:[48,14+yaw,-6],spine:[14,0,2],neck:[-26,0,0],L:[-52,7],l:98,R:[-92,10],r:104,aL:[.2,-.95,.45,.05,-.98,.3],aR:[.25,-.75,.75,.05,-.7,.75],at:[x-.1,z+.1]},
  {hips:[20,4+yaw,0],spine:[14,0,0],neck:[-10,0,0],L:[2,6],l:88,R:[-96,8],r:92,aL:[.35,-.95,.2,.15,-.9,.4],aR:[.2,-.75,.7,.0,-.75,.7],at:[x-.12,z+.14]},
  {hips:[30,2+yaw,0],spine:[14,0,0],neck:[-14,0,0],L:[-34,5],l:66,R:[-74,6],r:74,aL:[.35,-.9,.3,.15,-.85,.5],aR:[.2,-.75,.65,.0,-.75,.65],at:[x-.12,z+.18]},
  {...STAND,hips:[8,yaw,0],spine:[6,0,0],L:[-8,3],l:14,R:[-16,3],r:20,at:[x-.12,z+.2]},{...STAND,hips:[1,yaw,0],at:[x-.12,z+.2],idle:true}];
const run=(from,times,poses)=>[[0,from],...poses.map((p,i)=>[times[i],p])];
const T=[.24,.38,.52,.68,.82,.93,1];
export const RISES={
  riseL:run(FALLS.fallL.at(-1)[1],[.18,.34,.5,.67,.82,.93,1],up(.8,.05)),
  // Off the back: knees up, over onto the left side, then as from there (the body has turned a quarter).
  riseB:run(FALLS.fallB.at(-1)[1],[.12,...T],[{hips:[-78,24,-22],spine:[10,10,0],neck:[14,16,0],L:[-52,8],l:92,R:[-64,2],r:96,aL:[.7,-.6,.1,.4,-.6,.65],aR:[.15,-.3,1,-.6,-.1,.8],at:[.05,-.84]},...up(.14,-.8,70)]),
  // Off the face: onto the left side with the knees drawn up.
  riseF:run(FALLS.fallF.at(-1)[1],[.12,...T],[{hips:[74,-24,-28],spine:[10,-6,0],neck:[-8,20,0],L:[-24,8],l:62,R:[-48,14],r:84,aL:[.75,-.35,.6,-.2,-.1,1],aR:[.5,-.6,.6,.0,-.5,.9],at:[.04,1.06]},...up(.1,.92,-50)]),
};
RISES.riseR=RISES.riseL.map(([t,p])=>[t,mirror(p)]);

const D=Math.PI/180,e=new Euler(0,0,0,'YXZ'),a=new Vector3(),b=new Vector3(),q=new Quaternion();
/** Set one key pose on a poser (no ground yet). */
function set(p,k) {
  // The last pose of a rise is the first of standing about, so one runs into the other.
  if (k.idle) {p.locomotion({speed:0,sway:0});p.get('hips').premultiply(q.setFromAxisAngle(a.set(0,1,0),k.hips[1]*D));p.root.set(k.at[0],0,k.at[1]);return;}
  p.reset();
  const turn=(name,v,s=1)=>p.get(name).setFromEuler(e.set(v[0]*D*s,v[1]*D*s,v[2]*D*s));
  // Turn about the ground first, then how the body lies, then its roll along itself.
  p.get('hips').setFromEuler(e.set(0,k.hips[1]*D,0));
  p.get('hips').multiply(q.setFromEuler(e.set(0,0,k.hips[2]*D))).multiply(q.setFromEuler(e.set(k.hips[0]*D,0,0)));
  // Rolling over and over: turned about its own length, whichever way it lies.
  if (k.log) p.get('hips').multiply(q.setFromAxisAngle(a.set(0,1,0),k.log*D));
  turn('spine',k.spine,.5);turn('chest',k.spine,.5);turn('neck',k.neck,.4);turn('head',k.neck,.6);
  for (const side of 'LR') {
    const s=side==='L'?1:-1,r=p.rest[side],[t,out]=k[side],shin=k[side.toLowerCase()],arm=k['a'+side];
    p.get('thigh'+side).setFromEuler(e.set(t*D+r.knee*.8,0,-s*(r.spread-out*D)));
    p.get('shin'+side).setFromAxisAngle(a.set(1,0,0),shin*D+(r.shin-r.knee)*.5);
    p.get('foot'+side).setFromAxisAngle(a.set(1,0,0),shin>60?.5:.12);
    p.arm(side,a.set(s*arm[0],arm[1],arm[2]),b.set(s*arm[3],arm[4],arm[5]));p.curl(side,.35);
  }
  p.root.set(k.at[0],0,k.at[1]);
}
// Flesh about the joints, metres: what the body lies on.
const ROUND={hips:.115,spine:.11,chest:.12,neck:.06,head:.02,clavicle:.07,upperarm:.06,forearm:.045,hand:.03,fingers:.02,thigh:.09,shin:.058,foot:.045,toe:.03};
function lowest(p) {
  let low=Infinity;
  p.bones.forEach((bone,i)=>{low=Math.min(low,p.wp[i].y-(ROUND[bone.name.replace(/[LR]$/,'')] ?? .05));});
  for (const side of 'LR') { // the soles
    const f=p.index.get('foot'+side),t=p.index.get('toe'+side);
    for (const z of [-.055,p.at[t].z-p.at[f].z,p.at[t].z-p.at[f].z+.06]) low=Math.min(low,a.set(0,-p.at[f].y,z).applyQuaternion(p.wq[f]).add(p.wp[f]).y);
  }
  const h=p.index.get('head');
  for (const [y,z,r] of [[.1,.02,.1],[.05,.08,.05]]) low=Math.min(low,a.set(0,y,z).applyQuaternion(p.wq[h]).add(p.wp[h]).y-r);
  return low;
}
/** One frame of a fall or a rise: u 0..1. */
export function tumble(p,keys,u) {
  // A few moments either side run together, so no pose is a stop on the way.
  const n=p.bones.length,sum=Array.from({length:n},()=>[0,0,0,0]),root=[0,0];
  let total=0;
  for (let k=-4;k<=4;k++) {
    const t=Math.max(0,Math.min(1,u+k*.014)),w=1-Math.abs(k)/5;
    let i=1;
    while (i<keys.length-1 && keys[i][0]<t) i++;
    const [t0,A]=keys[i-1],[t1,B]=keys[i],f=(t-t0)/(t1-t0);
    set(p,A);const from=p.q.map(v=>v.clone()),x=p.root.x,z=p.root.z;
    set(p,B);
    for (let j=0;j<n;j++) {const m=from[j].slerp(p.q[j],f),s=sum[j],sg=s[0]*m.x+s[1]*m.y+s[2]*m.z+s[3]*m.w<0?-w:w;s[0]+=m.x*sg;s[1]+=m.y*sg;s[2]+=m.z*sg;s[3]+=m.w*sg;}
    root[0]+=lerp(x,p.root.x,f)*w;root[1]+=lerp(z,p.root.z,f)*w;total+=w;
  }
  p.reset();
  sum.forEach((s,j)=>p.q[j].set(...s).normalize());
  p.root.set(root[0]/total,0,root[1]/total);
  p.solve();
  p.root.y=-lowest(p);
  p.solve();
}
/** Where a rise leaves its owner, from where the fall began: {x,z,yaw} in the clip's own space. */
export const landing=name=>{const k=RISES[name].at(-1)[1];return {x:k.at[0],z:k.at[1],yaw:k.hips[1]*D};};
