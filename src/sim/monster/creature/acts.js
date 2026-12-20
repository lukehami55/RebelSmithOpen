// What it can do, as a few held poses in time. Written for its left side; `mirrored` makes the right. Angles in degrees [nod, turn, lean]:
// a positive nod bows forward, a positive turn swings to its left, a positive lean raises the left. Arms hang: negative nod lifts one
// ahead, positive lean lifts the left one outward. `move` shifts the hips in metres [left, up, ahead]; `tail` is spread over the whole
// tail; `curl` closes a hand; `guard` 0..1 crosses the arms; `plant` 0..1 puts the hand of the act's side on the ground; `lungs` fills the chest in per cent. The springs of motion.js do the rest: lag, overshoot and settling.
export const STAND={
  spine1:[3,0,0],spine2:[6,0,0],chest:[7,0,0],neck1:[-2,0,0],neck2:[-6,0,0],head:[-4,0,0],jaw:[-13,0,0],
  armL:[-22,0,2],armR:[-22,0,-2],foreL:[-30,0,0],foreR:[-30,0,0],handL:[10,0,0],handR:[10,0,0],curlL:[16,0,0],curlR:[16,0,0],
};

const BROAD={clavL:[0,4,8],clavR:[0,-4,-8],armL:[14,14,20],armR:[14,-14,-20],foreL:[-58,0,0],foreR:[-58,0,0],handL:[-18,0,0],handR:[-18,0,0],curlL:[-4,0,0],curlR:[-4,0,0]};

/** {length, keys:[[time, pose, how it is reached]], strike:[from,to], free: from when another act may begin}. 'in' gathers speed, 'out' loses it. */
export const ACTS={
  roar:{length:4.4,free:3.5,keys:[
    [0,{}],
    [1.0,{move:[0,-1.0,-1.6],spine1:[-4,0,0],spine2:[-7,0,0],chest:[-11,0,0],neck1:[-8,0,0],neck2:[4,0,0],head:[20,0,0],jaw:[-3,0,0],armL:[16,0,12],armR:[16,0,-12],foreL:[-22,0,0],foreR:[-22,0,0],curlL:[26,0,0],curlR:[26,0,0],lungs:[10,0,0],tail:[10,0,0]}],
    [1.5,{move:[0,-.4,1.6],spine1:[3,0,0],spine2:[4,0,0],chest:[3,0,0],neck1:[7,0,0],neck2:[-8,0,0],head:[-24,0,0],jaw:[40,0,0],...BROAD,lungs:[6,0,0],tail:[-16,0,0]},'in'],
    [2.4,{move:[0,-.2,1.4],spine1:[2,3,0],spine2:[3,4,0],chest:[2,6,0],neck1:[4,6,0],neck2:[-10,7,0],head:[-27,8,4],jaw:[43,0,0],...BROAD,tail:[-18,10,0]}],
    [3.3,{move:[0,-.3,1.2],spine1:[2,-3,0],spine2:[3,-4,0],chest:[3,-6,0],neck1:[5,-6,0],neck2:[-8,-7,0],head:[-20,-8,-4],jaw:[34,0,0],...BROAD,lungs:[-5,0,0],tail:[-14,-10,0]}],
    [4.4,{}],
  ]},
  swipe:{length:3.3,free:2.5,strike:[1.28,1.95],keys:[
    [0,{}],
    [1.0,{move:[1.6,-1.2,-1.4],hips:[0,9,0],spine1:[-2,9,-2],spine2:[-3,11,-3],chest:[-5,16,-5],neck1:[2,-12,2],neck2:[2,-12,2],head:[2,-12,3],clavL:[0,14,12],armL:[26,20,84],foreL:[-50,0,0],handL:[-34,0,0],curlL:[-8,0,0],armR:[-22,-6,-10],foreR:[-34,0,0],tail:[0,-22,0],jaw:[8,0,0]}],
    [1.24,{move:[1.8,-1.4,-1.6],hips:[0,10,0],spine1:[-2,10,-2],spine2:[-3,12,-3],chest:[-5,18,-6],neck1:[2,-13,2],neck2:[2,-13,2],head:[2,-13,3],clavL:[0,16,14],armL:[30,24,90],foreL:[-54,0,0],handL:[-38,0,0],curlL:[-10,0,0],armR:[-24,-6,-10],foreR:[-34,0,0],tail:[0,-26,0],jaw:[10,0,0]}],
    [1.62,{move:[-.8,-1.8,2.6],hips:[2,-9,0],spine1:[4,-12,2],spine2:[6,-14,3],chest:[9,-18,5],neck1:[-8,12,-2],neck2:[-9,12,-2],head:[2,12,-3],clavL:[0,-18,4],armL:[-16,-26,42],foreL:[8,0,0],handL:[6,0,0],curlL:[14,0,0],armR:[14,8,-26],foreR:[-30,0,0],tail:[0,26,0],jaw:[26,0,0]},'in'],
    [1.98,{move:[-1.8,-2.0,2.2],hips:[3,-13,0],spine1:[5,-15,2],spine2:[7,-18,4],chest:[11,-24,7],neck1:[-10,16,-2],neck2:[-11,16,-2],head:[2,16,-3],clavL:[0,-24,0],armL:[-20,-46,10],foreL:[-8,-10,0],handL:[22,0,0],curlL:[34,0,0],armR:[18,10,-28],foreR:[-34,0,0],tail:[0,34,0],jaw:[12,0,0]},'out'],
    [3.3,{}],
  ]},
  stomp:{length:3.3,free:2.6,keys:[
    [0,{}],
    [1.1,{spine1:[-4,0,-4],spine2:[-5,0,-5],chest:[-6,0,-6],neck1:[4,0,4],head:[8,0,4],clavL:[0,0,12],clavR:[0,0,-12],armL:[-30,10,48],armR:[-30,-10,-40],foreL:[-46,0,0],foreR:[-46,0,0],tail:[6,12,0],jaw:[2,0,0]}],
    [1.75,{spine1:[7,0,2],spine2:[9,0,3],chest:[12,0,4],neck1:[-6,0,0],neck2:[-6,0,0],head:[-8,0,0],armL:[4,0,24],armR:[4,0,-24],foreL:[-26,0,0],foreR:[-26,0,0],tail:[-12,0,0],jaw:[24,0,0]},'in'],
    [2.2,{spine1:[6,0,1],spine2:[7,0,2],chest:[10,0,2],neck1:[-4,0,0],neck2:[-5,0,0],head:[-6,0,0],armL:[4,0,18],armR:[4,0,-18],foreL:[-30,0,0],foreR:[-30,0,0],tail:[-8,0,0],jaw:[14,0,0]},'out'],
    [3.3,{}],
  ]},
  tail:{length:3.7,free:2.9,strike:[1.35,2.35],keys:[
    [0,{}],
    [1.15,{move:[1.2,-2.0,.6],hips:[2,-15,0],spine1:[3,-9,0],spine2:[4,-9,0],chest:[5,-8,0],neck1:[0,10,0],neck2:[0,12,0],head:[0,14,0],armL:[-14,0,24],armR:[-14,0,-14],foreL:[-30,0,0],foreR:[-30,0,0],tail:[4,74,0]}],
    [1.35,{move:[1.2,-2.2,.6],hips:[2,-17,0],spine1:[3,-10,0],spine2:[4,-10,0],chest:[5,-9,0],neck1:[0,11,0],neck2:[0,13,0],head:[0,14,0],armL:[-14,0,24],armR:[-14,0,-14],foreL:[-30,0,0],foreR:[-30,0,0],tail:[4,82,0]}],
    [2.0,{move:[-1.6,-2.0,1.0],hips:[4,20,0],spine1:[4,11,0],spine2:[5,12,0],chest:[6,10,0],neck1:[0,-8,0],neck2:[0,-9,0],head:[0,-9,0],armL:[-20,0,16],armR:[-20,0,-34],foreL:[-40,0,0],foreR:[-40,0,0],tail:[6,-96,0],jaw:[8,0,0]},'in'],
    [2.45,{move:[-1.6,-1.6,.8],hips:[3,18,0],spine1:[3,9,0],spine2:[4,9,0],chest:[5,8,0],neck1:[0,-6,0],neck2:[0,-7,0],head:[0,-7,0],armL:[-18,0,14],armR:[-18,0,-28],foreL:[-36,0,0],foreR:[-36,0,0],tail:[2,-84,0]},'out'],
    [3.7,{}],
  ]},
  // held poses: in, hold, out. Breath is drawn for as long as it is told: to the key before the last, where it swells, then the thrust
  breath:{length:0,in:1.75,out:1.3,free:0,keys:[
    [0,{}],
    [1.35,{move:[0,-1.4,-2.2],spine1:[-5,0,0],spine2:[-8,0,0],chest:[-13,0,0],neck1:[-12,0,0],neck2:[-6,0,0],head:[24,0,0],jaw:[-10,0,0],clavL:[0,10,4],clavR:[0,-10,-4],armL:[26,0,18],armR:[26,0,-18],foreL:[-40,0,0],foreR:[-40,0,0],curlL:[30,0,0],curlR:[30,0,0],lungs:[17,0,0],tail:[14,0,0]}],
    [1.75,{move:[0,-2.4,2.4],spine1:[5,0,0],spine2:[7,0,0],chest:[9,0,0],neck1:[9,0,0],neck2:[2,0,0],head:[-8,0,0],jaw:[30,0,0],clavL:[0,6,4],clavR:[0,-6,-4],armL:[20,0,30],armR:[20,0,-30],foreL:[-34,0,0],foreR:[-34,0,0],curlL:[8,0,0],curlR:[8,0,0],lungs:[8,0,0],tail:[-12,0,0]},'in'],
  ],hold:{move:[0,-2.4,2.2],spine1:[5,0,0],spine2:[7,0,0],chest:[8,0,0],neck1:[8,0,0],neck2:[2,0,0],head:[-8,0,0],jaw:[32,0,0],clavL:[0,6,4],clavR:[0,-6,-4],armL:[18,0,28],armR:[18,0,-28],foreL:[-34,0,0],foreR:[-34,0,0],curlL:[8,0,0],curlR:[8,0,0],lungs:[-6,0,0],tail:[-10,0,0]},
    swell:{move:[0,.5,-.5],spine1:[-2,0,0],spine2:[-3,0,0],chest:[-5,0,0],neck1:[-4,0,0],head:[5,0,0],jaw:[5,0,0],clavL:[0,8,5],clavR:[0,-8,-5],armL:[8,0,10],armR:[8,0,-10],curlL:[14,0,0],curlR:[14,0,0],lungs:[15,0,0]}},
  // guard: the forearms cross before throat and chest (motion.js reaches them there)
  shield:{length:0,in:.95,out:1.1,free:0,keys:[
    [0,{}],
    [.95,{move:[0,-2.8,-1.0],spine1:[5,0,0],spine2:[8,0,0],chest:[9,0,0],neck1:[-6,0,0],neck2:[-8,0,0],head:[16,0,0],jaw:[-15,0,0],clavL:[0,-14,2],clavR:[0,14,-2],armL:[-50,-10,6],armR:[-56,10,-6],foreL:[-50,-20,0],foreR:[-46,20,0],handL:[-12,0,0],handR:[-12,0,0],curlL:[30,0,0],curlR:[30,0,0],tail:[0,10,0],guard:[1,0,0]}],
  ],hold:{move:[0,-2.8,-1.0],spine1:[5,0,0],spine2:[8,0,0],chest:[9,0,0],neck1:[-6,0,0],neck2:[-8,0,0],head:[16,0,0],jaw:[-15,0,0],clavL:[0,-14,2],clavR:[0,14,-2],armL:[-50,-10,6],armR:[-56,10,-6],foreL:[-50,-20,0],foreR:[-46,20,0],handL:[-12,0,0],handR:[-12,0,0],curlL:[30,0,0],curlR:[30,0,0],tail:[0,10,0],guard:[1,0,0]}},
  // beaten: it sways on its feet, head low, arms hanging (motion.js adds the swaying and the steps that catch it)
  reel:{length:0,in:1.3,out:1.4,free:0,keys:[
    [0,{}],
    [1.3,{move:[0,-2.6,-.4],spine1:[4,0,0],spine2:[6,0,0],chest:[8,0,0],neck1:[11,0,0],neck2:[9,0,0],head:[10,0,0],jaw:[15,0,0],clavL:[0,-8,-7],clavR:[0,8,7],armL:[-10,0,-1],armR:[-14,0,1],foreL:[14,0,0],foreR:[9,0,0],handL:[8,0,0],handR:[8,0,0],curlL:[4,0,0],curlR:[4,0,0],tail:[-9,0,0]}],
  ],hold:{move:[0,-2.6,-.4],spine1:[4,0,0],spine2:[6,0,0],chest:[8,0,0],neck1:[11,0,0],neck2:[9,0,0],head:[10,0,0],jaw:[15,0,0],clavL:[0,-8,-7],clavR:[0,8,7],armL:[-10,0,-1],armR:[-14,0,1],foreL:[14,0,0],foreR:[9,0,0],handL:[8,0,0],handR:[8,0,0],curlL:[4,0,0],curlR:[4,0,0],tail:[-9,0,0]}},
  // knocked to its left
  stagger:{length:2.7,free:1.5,keys:[
    [0,{}],
    [.34,{move:[2.8,-1.6,-.8],hips:[0,5,-5],spine1:[-2,5,-7],spine2:[-3,6,-9],chest:[-5,8,-11],neck1:[4,-6,8],neck2:[4,-6,9],head:[10,-10,12],clavL:[0,0,12],armL:[-10,10,52],armR:[-46,0,-14],foreL:[-30,0,0],foreR:[-52,0,0],curlL:[-6,0,0],curlR:[-4,0,0],jaw:[18,0,0],tail:[0,30,0]},'out'],
    [.95,{move:[3.4,-3.0,.6],hips:[3,3,-3],spine1:[5,3,-5],spine2:[7,3,-6],chest:[9,3,-6],neck1:[2,2,-3],neck2:[3,2,-3],head:[8,4,-5],clavL:[0,0,8],armL:[-30,0,36],armR:[-20,0,-22],foreL:[-26,0,0],foreR:[-38,0,0],jaw:[6,0,0],tail:[0,-18,0]}],
    [1.7,{move:[1.0,-1.6,.6],hips:[1,0,0],spine1:[3,0,1],spine2:[4,0,2],chest:[5,0,2],neck1:[-2,0,0],head:[-2,6,0],armL:[-14,0,16],armR:[-12,0,-12],tail:[0,8,0]}],
    [2.7,{}],
  ]},
  // struck, and it shows: the head snaps back, the chest with it, the arms fly out; it walks on out of it
  recoil:{length:1.7,free:1.0,keys:[
    [0,{}],
    [.2,{move:[.9,-.8,-2.6],spine1:[-5,3,-2],spine2:[-8,5,-4],chest:[-13,9,-6],neck1:[-12,5,3],neck2:[-12,7,4],head:[-30,-14,12],jaw:[34,0,0],clavL:[0,0,12],clavR:[0,0,-12],armL:[16,12,40],armR:[16,-12,-40],foreL:[-34,0,0],foreR:[-34,0,0],curlL:[-12,0,0],curlR:[-12,0,0],tail:[-10,14,0]},'out'],
    [.46,{move:[.9,-1,-2.6],spine1:[-5,3,-2],spine2:[-8,5,-4],chest:[-12,9,-6],neck1:[-12,5,3],neck2:[-12,7,4],head:[-30,-14,12],jaw:[36,0,0],clavL:[0,0,12],clavR:[0,0,-12],armL:[14,12,44],armR:[14,-12,-44],foreL:[-30,0,0],foreR:[-30,0,0],curlL:[-12,0,0],curlR:[-12,0,0],tail:[-10,10,0]}],
    [.95,{move:[0,-2.2,.8],spine1:[4,0,0],spine2:[6,0,0],chest:[8,0,0],neck1:[4,0,0],neck2:[2,0,0],head:[6,4,0],jaw:[14,0,0],armL:[-10,0,14],armR:[-10,0,-14],foreL:[-22,0,0],foreR:[-22,0,0],tail:[4,-6,0]}],
    [1.7,{}],
  ]},
  // struck where it is open: thrown back, then down on its left knee and its left hand, and slowly up again (motion.js sets the knee and the palm)
  buckle:{length:4.6,free:3.7,kneels:[.55,3.0],keys:[
    [0,{}],
    [.26,{move:[1.2,-1.4,-3],spine1:[-5,4,-4],spine2:[-8,6,-6],chest:[-14,10,-8],neck1:[-12,-4,6],neck2:[-12,-6,7],head:[-32,-14,14],jaw:[38,0,0],clavL:[0,0,14],clavR:[0,0,-12],armL:[8,12,56],armR:[10,-12,-48],foreL:[-28,0,0],foreR:[-34,0,0],curlL:[-12,0,0],curlR:[-12,0,0],tail:[-8,22,0]},'out'],
    [.5,{move:[1.2,-2,-2.6],spine1:[-4,4,-4],spine2:[-6,6,-6],chest:[-11,10,-8],neck1:[-10,-4,6],neck2:[-10,-6,7],head:[-28,-14,14],jaw:[38,0,0],clavL:[0,0,14],clavR:[0,0,-12],armL:[0,12,50],armR:[6,-12,-46],foreL:[-28,0,0],foreR:[-34,0,0],curlL:[-12,0,0],curlR:[-12,0,0],tail:[-8,16,0]}],
    [1.15,{move:[0,-9.4,1.6],spine1:[10,0,2],spine2:[12,0,3],chest:[14,-4,4],neck1:[6,0,0],neck2:[6,0,0],head:[12,6,-4],jaw:[12,0,0],clavL:[0,-8,-6],armL:[-40,0,10],armR:[-34,0,-26],foreL:[-10,0,0],foreR:[-52,0,0],curlL:[-6,0,0],curlR:[20,0,0],plant:[1,0,0],tail:[10,-14,0]},'in'],
    [2.0,{move:[0,-9.0,1.4],spine1:[9,0,2],spine2:[11,0,3],chest:[12,-4,4],neck1:[2,0,0],neck2:[0,0,0],head:[2,4,-3],jaw:[18,0,0],clavL:[0,-8,-6],armL:[-40,0,10],armR:[-34,0,-26],foreL:[-10,0,0],foreR:[-52,0,0],curlL:[-6,0,0],curlR:[24,0,0],plant:[1,0,0],tail:[8,8,0]}],
    [3.0,{move:[0,-8.2,1.2],spine1:[7,0,1],spine2:[9,0,2],chest:[9,-2,3],neck1:[-8,0,0],neck2:[-10,0,0],head:[-12,0,0],jaw:[30,0,0],clavL:[0,-6,-4],armL:[-40,0,10],armR:[-30,0,-28],foreL:[-10,0,0],foreR:[-48,0,0],curlL:[-6,0,0],curlR:[30,0,0],plant:[1,0,0],tail:[4,10,0]}],
    [4.6,{}],
  ]},
};

const flip=name=>name.endsWith('L')?name.slice(0,-1)+'R':name.endsWith('R')?name.slice(0,-1)+'L':name;
function mirror(pose) {
  const out={};
  for (const [k,v] of Object.entries(pose)) out[flip(k)]=k==='move'?[-v[0],v[1],v[2]]:[v[0],-v[1] || 0,-v[2] || 0];
  return out;
}
const right=Object.fromEntries(Object.entries(ACTS).map(([name,a])=>[name,{...a,keys:a.keys.map(([t,p,e])=>[t,mirror(p),e]),...(a.hold?{hold:mirror(a.hold)}:{})}]));
export const actOf=(name,side)=>(side==='R'?right:ACTS)[name];

const EASE={in:s=>s*s*(1.6*s-.6)<0?0:s*s*(1.6*s-.6),out:s=>1-(1-s)*(1-s),both:s=>s*s*(3-2*s)};
/** Adds the act's pose at time t, times weight, to `into` (name -> [nod,turn,lean]). */
export function sample(act,t,into,weight=1) {
  const keys=act.keys;
  let k=0;
  while (k<keys.length-2 && t>=keys[k+1][0]) k++;
  const [t0,a]=keys[k],[t1,b,how]=keys[k+1],s=EASE[how ?? 'both'](Math.min(1,Math.max(0,(t-t0)/(t1-t0))));
  for (const [pose,w] of [[a,(1-s)*weight],[b,s*weight]]) add(pose,into,w);
}
export function add(pose,into,w) {
  if (w===0) return;
  for (const name in pose) {const v=pose[name],o=into[name] ??= [0,0,0];o[0]+=v[0]*w;o[1]+=v[1]*w;o[2]+=v[2]*w;}
}
