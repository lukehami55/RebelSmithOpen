// The few people of a getaway, all of the game's own crowd: the one who runs with the bag, whoever he took it from, and the officers on motorcycles,
// who ride, go down with a spiked machine, slide, roll and get up. Motion of their own is baked beside the crowd's.
import * as THREE from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createCrowd,armRow,blendClip,clipRow} from '../../game/character/crowd.js';
import {BODIES,dressFor} from '../../game/character/wardrobe.js';
import {FALLS,landing,mirror,tumble} from '../../game/character/tumble.js';
import {seatPose} from '../../game/character/seated.js';
import {legTo} from '../../game/character/feet.js';
import {strideOf} from '../../game/character/gait.js';
import {env} from '../../render/environment.js';
import {rng} from '../../core/rng.js';
import {clamp,lerp,smoothstep,wrap} from '../../game/core/math.js';
import {DOOR,doorSwing,lengthOf} from './scene.js';

const X=new THREE.Vector3(1,0,0),up=new THREE.Vector3(),fore=new THREE.Vector3(),foot=new THREE.Vector3(),knee=new THREE.Vector3(),q=new THREE.Quaternion();

// --- in the saddle -------------------------------------------------------------------------------------------------------------------------
/** Hips, grips and pegs of the motorcycle (game/vehicles/motorcycle.js), in its own frame. */
const SADDLE={hip:[0,.935,-.25],yaw:0,pose:'astride',hands:[[.335,1.075,.4],[-.335,1.075,.4]],feet:.27},PEG=[.215,.335,-.13];
function ride(p,time=0) {
  seatPose(p,SADDLE,{lean:.1,time});
  p.root.set(SADDLE.hip[0]-p.offset[0].x,SADDLE.hip[1]-p.offset[0].y,SADDLE.hip[2]-p.offset[0].z);
  p.get('neck').setFromAxisAngle(X,-.12);p.get('head').setFromAxisAngle(X,-.2);
  p.solve();
  for (const side of 'LR') {
    const s=side==='L'?1:-1,f=p.index.get('foot'+side);
    p.wq[f].setFromAxisAngle(X,.16);
    legTo(p,side,foot.set(s*PEG[0],PEG[1],PEG[2]),knee.set(s*.5,.1,1));
  }
  p.solve();
}
// --- off it --------------------------------------------------------------------------------------------------------------------------------
// Down on the left side with the machine, onto the back, over and over the way it was going, slower each time, and still on the left side: where
// getting up begins (riseL). For the right side its mirror.
const LIE=FALLS.fallL.at(-1)[1],TUCK={spine:[14,0,0],neck:[18,0,0],L:[-40,6],l:58,R:[-46,8],r:66,aL:[.28,-.62,.62,-.5,.35,.75],aR:[.3,-.6,.66,-.45,.3,.8]};
const over=(t,log,more={})=>[t,{...LIE,...TUCK,hips:[4,0,-92],log,at:[.72,.05],...more}];
const SPILL=[
  [0,{hips:[16,0,0],spine:[10,0,0],neck:[-16,0,0],L:[-66,26],l:88,R:[-66,26],r:88,aL:[.35,-.75,.6,.1,-.1,1],aR:[.35,-.75,.6,.1,-.1,1],at:[0,-.1]}],
  [.05,{hips:[12,0,-34],spine:[8,0,8],neck:[-10,0,20],L:[-58,20],l:80,R:[-52,30],r:70,aL:[.75,-.55,.4,.5,-.5,.7],aR:[.6,-.4,.7,.2,.1,1],at:[.28,-.05]}],
  [.1,{hips:[4,0,-82],spine:[10,0,10],neck:[4,0,26],L:[-42,10],l:58,R:[-34,30],r:48,aL:[.8,-.3,.5,.6,-.2,.75],aR:[.75,.1,.6,.5,.4,.75],at:[.62,.02]}],
  // On hip and shoulder, one arm out, for as long as it is too fast to roll.
  [.17,{...LIE,hips:[-10,0,-92],spine:[8,0,0],neck:[14,0,14],L:[-30,8],l:42,R:[-18,26],r:34,aL:[.85,-.2,.4,.75,.1,.6],aR:[.7,.35,.55,.4,.7,.6],at:[.72,.04]}],
  over(.24,50),over(.3,130),over(.36,215),over(.42,300),over(.49,385),over(.56,465),over(.64,545),over(.72,622),over(.8,684),
  [.88,{...LIE,log:716}],[1,{...LIE,log:720}],
];
const SPILL_R=SPILL.map(([t,p])=>[t,mirror(p)]);
const once=(u,n)=>Math.min(1,u*n/(n-1)); // a clip that ends: its last row is its last pose
function spill(keys,u) {
  return p=>{
    tumble(p,keys,u);
    // From the height of the saddle, not from the ground.
    const high=1-smoothstep(0,.1,u);
    if (high) {p.root.y+=.34*high*(1-.4*u);p.solve();}
  };
}
// --- about the robbery ---------------------------------------------------------------------------------------------------------------------
/** Hands up, a little unsteady. */
function hands(p,u) {
  const w=u*Math.PI*2;
  p.locomotion({speed:0,sway:w,armsFree:0});
  for (const side of 'LR') {
    const s=side==='L'?1:-1;
    p.arm(side,up.set(s*(.78+.02*Math.sin(w+s)),.34+.03*Math.sin(w*2),.3),fore.set(s*(.14+.03*Math.sin(w)),1,.2+.03*Math.cos(w*2+s)),.2);p.curl(side,.12);
  }
  p.get('spine').setFromAxisAngle(X,-.05);p.get('head').setFromAxisAngle(X,.06);
  p.solve();
}
/** After the thief: one arm out at him, the weight forward. */
function shout(p,u) {
  const w=u*Math.PI*2,k=.5+.5*Math.sin(w);
  p.locomotion({speed:0,sway:w,armsFree:0});
  p.arm('R',up.set(-.16,.12+.1*k,.95),fore.set(-.04,.24+.22*k,1));p.curl('R',.5);
  p.arm('L',up.set(.32,-1,.2-.1*k),fore.set(.12,-.55,.72));p.curl('L',.9);
  p.get('spine').setFromAxisAngle(X,.1+.03*k);p.get('head').setFromAxisAngle(X,-.1);
  p.solve();
}
/** A bag shown at him, the other hand holding it open: what he is doing until he runs. */
function demand(p,u) {
  const w=u*Math.PI*2;
  p.locomotion({speed:0,sway:w,armsFree:0});
  p.arm('R',up.set(-.24,-.5,.8),fore.set(.08,.1+.03*Math.sin(w),1));p.curl('R',.9);
  p.arm('L',up.set(.3,-.92,.25),fore.set(-.18,-.12,1));p.curl('L',1.2);
  p.get('spine').setFromAxisAngle(X,.05);p.get('head').setFromEuler(new THREE.Euler(.02,.12*Math.sin(w),0));
  p.solve();
}
/** Away with the bag, as fast as it lets him: bent forward from the ankles, fists driven past the ribs (Muybridge, Animal Locomotion, plates 7 and 58). */
const FLEEING=5.4;
function flee(p,u) {
  p.locomotion({speed:FLEEING,phase:u,own:true,armsFree:1});
  p.lean(.2,0);
  for (const side of 'LR') {
    const s=side==='L'?1:-1,k=-s*Math.cos((u-.03)*Math.PI*2); // 1 far ahead, as the other leg is
    p.arm(side,up.set(s*(.3-.06*k),-1,.82*k-.22),fore.set(-s*(.1+.22*Math.max(0,k)),.12+.62*Math.max(0,k)-.45*Math.max(0,-k),.95),.35);p.curl(side,1.1);
  }
  p.solve();
}
// In at the truck's open door, in the truck's own axes (x out to the driver's side, z ahead): round the edge of the door, one foot in, hips over the
// sill with the head under the roof, sat down, the other foot after it, and the door pulled to by its handle. The figures: the cab in
// game/vehicles/doors.js and what a man of 1.8 m does there in a hurry, a little over a second.
const SIT=[.43,.85,.38],WHEEL=[.43,1.25,.8],PULL=.95;
/** Where his hips are over the ground at u of the way in: [out, ahead]. */
export const wayIn=u=>[lerp(lerp(DOOR.out,1.06,smoothstep(0,.36,u)),SIT[0],smoothstep(.32,.68,u)),lerp(DOOR.ahead,SIT[2],smoothstep(0,.5,u))];
const at3=new THREE.Vector3(),pole=new THREE.Vector3(),roll=new THREE.Quaternion(),Z=new THREE.Vector3(0,0,1),natural=new THREE.Vector3();
function board(p,u) {
  const [ox,oz]=wayIn(u),bump=(a,b,c)=>smoothstep(a,b,u)*(1-smoothstep(b,c,u)),here=(x,y,z)=>at3.set(x-ox,y,z-oz);
  p.reset();
  const hip=lerp(lerp(.93,.99,smoothstep(.12,.36,u)),SIT[1],smoothstep(.42,.68,u))-.018*bump(.64,.7,.8);
  p.root.set(0,hip-p.offset[0].y,0);
  // Bent and leaning in while the head goes under the roof, then back against the chair.
  const pitch=lerp(.2,-.16,smoothstep(.5,.8,u))+.42*bump(.1,.42,.74),side=.3*bump(.14,.42,.72);
  p.get('spine').setFromAxisAngle(X,pitch*.62).premultiply(roll.setFromAxisAngle(Z,side*.6));
  p.get('chest').setFromAxisAngle(X,pitch*.38).premultiply(roll.setFromAxisAngle(Z,side*.4));
  p.get('neck').setFromAxisAngle(X,.12*bump(.1,.42,.74)-pitch*.2);p.get('head').setFromAxisAngle(X,.16*bump(.1,.42,.74)-pitch*.35);
  p.solve();
  // Left: a step to the sill, there it carries him, then in after him. Right: from where it stood up over the sill to the pedals.
  const hop=(k,high)=>high*Math.sin(Math.PI*k);
  let k=smoothstep(.02,.2,u),m=smoothstep(.56,.82,u);
  const L=[lerp(lerp(DOOR.out+.1,1.1,k),.55,m),lerp(.09+hop(k,.1),.53,m)+hop(m,.2),lerp(lerp(DOOR.ahead-.12,.34,k),.84,m)],Lt=lerp(.5*Math.sin(Math.PI*k)+.25*smoothstep(.45,.56,u)*(1-m),-.12,m);
  k=smoothstep(.12,.42,u);
  const R=[lerp(DOOR.out-.12,.33,k),lerp(.09,.53,k)+hop(k,.26),lerp(DOOR.ahead+.1,.86,smoothstep(.1,.4,u))],Rt=lerp(.35*bump(.06,.16,.34),-.12,k);
  for (const [s,[x,y,z],turn] of [['L',L,Lt],['R',R,Rt]]) {
    p.wq[p.index.get('foot'+s)].setFromAxisAngle(X,turn);
    legTo(p,s,here(x,y,z),pole.set((s==='L'?1:-1)*lerp(.12,.3,smoothstep(.5,.8,u)),.35,1));
  }
  // Right hand: the bag across to the far chair, then the wheel. Left: on the edge of the roof, out to the pull of the door and home with it, then the wheel.
  const bag=bagWay(u),rest=smoothstep(.36,.6,u),a=doorSwing(u),pull=[.79+PULL*Math.sin(a),1.03,1.39-PULL*Math.cos(a)],reach=smoothstep(.6,.74,u)*(1-smoothstep(.95,1,u)),roof=bump(.12,.34,.6);
  natural.set(ox-.24,hip+.12,oz+.24);
  p.reach('R',here(lerp(lerp(natural.x,bag[0],smoothstep(0,.08,u)),WHEEL[0]-.17,rest),lerp(lerp(natural.y,bag[1]+.2,smoothstep(0,.08,u)),WHEEL[1],rest),lerp(lerp(natural.z,bag[2],smoothstep(0,.08,u)),WHEEL[2]-.07,rest)),pole.set(-.5,-.8,-.25));p.curl('R',1.15);
  const wheel=smoothstep(.5,.62,u);
  natural.set(ox+.24,hip+.06,oz+.2);
  const g=[lerp(natural.x,WHEEL[0]+.17,wheel),lerp(natural.y,WHEEL[1],wheel),lerp(natural.z,WHEEL[2]-.07,wheel)];
  p.reach('L',here(lerp(lerp(g[0],.86,roof),pull[0],reach),lerp(lerp(g[1],1.5,roof),pull[1],reach),lerp(lerp(g[2],.62,roof),pull[2],reach)),pole.set(.6,-.75,-.25));p.curl('L',lerp(.7,1.15,wheel));
  p.solve();
}
/** The bag goes in before him: off the back, past the wheel, onto the far chair. In the truck's axes. */
const bagWay=u=>{const k=smoothstep(0,.36,u);return [lerp(DOOR.out-.1,-.43,k),lerp(1.12,.94,k)+.2*Math.sin(Math.PI*k),lerp(DOOR.ahead-.2,.3,smoothstep(0,.24,u))];};
const RIDE=0,SPILL_L=1,SPILL_RIGHT=2,HANDS=3,SHOUT=4,DEMAND=5,BOARD=6,FLEE=7,FRAMES=[16,46,46,24,24,24,40,24];
const EXTRA=[{pose:(p,u)=>ride(p,u*Math.PI*2/1.6)},{pose:(p,u)=>spill(SPILL,once(u,46))(p)},{pose:(p,u)=>spill(SPILL_R,once(u,46))(p)},
  {pose:hands},{pose:shout},{pose:demand},{pose:(p,u)=>board(p,once(u,40))},{pose:flee}].map((c,i)=>({...c,frames:FRAMES[i]}));

// --- what they wear besides clothes --------------------------------------------------------------------------------------------------------
const tinted=(g,tint)=>{
  const plain=g.index?g.toNonIndexed():g,c=new THREE.Color(tint),n=plain.attributes.position.count,a=new Float32Array(n*3);
  for (let i=0;i<n;i++) c.toArray(a,i*3);
  plain.setAttribute('color',new THREE.BufferAttribute(a,3));
  for (const k of Object.keys(plain.attributes)) if (!/^(position|normal|uv|color)$/.test(k)) plain.deleteAttribute(k);
  return plain;
};
/** A piece of a rounded shell about the head: from the angle `a0` to `a1` round it (0 ahead), and from `b0` to `b1` down it (0 the crown). */
function patch([rx,ry,rz],[x,y,z],a0,a1,b0,b1,tint,{thick=.012,na=28,nb=14}={}) {
  const point=(a,b,k)=>new THREE.Vector3((rx+k)*Math.sin(b)*Math.sin(a)+x,(ry+k)*Math.cos(b)+y,(rz+k)*Math.sin(b)*Math.cos(a)+z);
  const at=[],index=[],row=(nb+1);
  for (const k of [0,-thick]) for (let i=0;i<=na;i++) for (let j=0;j<=nb;j++) {
    const a=lerp(a0,a1,i/na),end=typeof b1==='function'?b1(a):b1,start=typeof b0==='function'?b0(a):b0;
    at.push(...point(a,lerp(start,end,j/nb),k));
  }
  const n=(na+1)*row,quad=(a,b,c,d)=>index.push(a,b,c,a,c,d);
  for (let i=0;i<na;i++) for (let j=0;j<nb;j++) {
    const a=i*row+j,b=a+1,c=a+row+1,d=a+row;
    quad(a,b,c,d);quad(n+a,n+d,n+c,n+b);
  }
  // The rim all the way round.
  for (let i=0;i<na;i++) for (const [j,flip] of [[0,true],[nb,false]]) {const a=i*row+j,d=a+row;flip?quad(a,d,n+d,n+a):quad(a,n+a,n+d,d);}
  for (let j=0;j<nb;j++) for (const [i,flip] of [[0,false],[na,true]]) {const a=i*row+j,b=a+1;flip?quad(a,n+a,n+b,b):quad(a,b,n+b,n+a);}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(at,3));g.setIndex(index);
  const smooth=mergeVertices(g,1e-5);
  smooth.computeVertexNormals();
  smooth.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(smooth.attributes.position.count*2),2));
  return tinted(smooth,tint);
}
/** An officer's helmet: white with a dark band and rim, the ears covered, a smoked visor down over the eyes. */
function helmet() {
  const size=[.128,.134,.152],centre=[0,-.062,-.004],turn=Math.PI;
  // From the brow round to the ears and low at the back.
  const brow=a=>lerp(1.34,2.18,smoothstep(.78,1.2,Math.abs(wrap(a))));
  const shell=patch(size,centre,-turn,turn,.001,brow,0xe9ebec,{na:56,nb:22});
  const band=patch(size.map(v=>v+.0025),centre,-turn,turn,a=>Math.min(1.24,brow(a)-.1),a=>Math.min(1.36,brow(a)),0x15181d,{thick:.004,na:56,nb:2});
  const rim=patch(size.map(v=>v+.004),centre,-turn,turn,a=>brow(a)-.05,a=>brow(a)+.02,0x121418,{thick:.014,na:56,nb:2});
  const visor=patch(size.map((v,i)=>v+[.004,.004,.012][i]),centre,-1.16,1.16,1.27,a=>1.98-.28*smoothstep(.35,1.16,Math.abs(a)),0x0d1014,{thick:.004,na:28,nb:10});
  const peak=patch(size.map((v,i)=>v+[.006,.006,.017][i]),centre,-.95,.95,1.23,1.29,0x15181d,{thick:.008,na:20,nb:2});
  const parts=[shell,band,rim,visor,peak];
  for (const s of [-1,1]) {
    parts.push(tinted(new THREE.CylinderGeometry(.02,.022,.012,16).rotateZ(Math.PI/2).translate(s*.137,-.068,.012),0x15181d));
    // Straps to under the chin.
    parts.push(tinted(new RoundedBoxGeometry(.006,.1,.018,1,.002).rotateX(-.22).rotateZ(s*.34).translate(s*.082,-.178,.028),0x14161a));
  }
  return {parts,bone:4,rough:.32};
}
/** A knitted mask, drawn down into the collar, the eyes left free and edged with a rib. */
function hood() {
  const size=[.099,.139,.129],centre=[0,-.084,.004],turn=Math.PI,knit=0x1f2228,rib=0x3f444c;
  const eyes=a=>lerp(1.3,1.62,smoothstep(.55,.78,Math.abs(wrap(a))));
  const top=patch(size,centre,-turn,turn,.001,eyes,knit,{thick:.006,na:48,nb:16});
  const low=patch(size,centre,-turn,turn,1.6,2.66,knit,{thick:.006,na:48,nb:12});
  const edge=size.map(v=>v+.0035),brow=patch(edge,centre,-.8,.8,a=>eyes(a)-.085,a=>eyes(a)+.004,rib,{thick:.007,na:28,nb:2}),lip=patch(edge,centre,-.8,.8,1.594,1.68,rib,{thick:.007,na:28,nb:2});
  const neck=tinted(new THREE.CylinderGeometry(.058,.07,.07,24,3,true).translate(0,-.232,-.026),knit);
  return {parts:[top,low,brow,lip,neck],bone:4,rough:.95};
}
/** A full canvas holdall across the back, its strap over one shoulder: webbing round it, a zip, leather ends, and what is in it bulging out. */
function holdall() {
  const canvas=new THREE.Color(0x6f6349),web=0x2f2a24,leather=0x3d2c21,parts=[],Y=-.2,Z=-.1;
  const body=new RoundedBoxGeometry(.62,.3,.27,7,.115),plain=body.index?body.toNonIndexed():body;
  const pos=plain.attributes.position;
  for (let i=0;i<pos.count;i++) {
    let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    // Heavy below, slack above, and lumps where the bundles lie.
    const lump=.012*Math.sin(x*19+1)*Math.cos(z*17)+.009*Math.sin(x*41+z*23)*(y>-.05?1:.3);
    const sag=-.028*(1-(x/.31)**2),k=y<0?1.07:.93+.12*Math.abs(x)/.31;
    x*=1+.03*Math.sin(y*20);z=z*k+Math.sign(z)*lump*.8;y=y*(y>0?.9:1.04)+sag+(y>0?lump*1.6:0);
    pos.setXYZ(i,x,y+Y,z+Z);
  }
  plain.deleteAttribute('normal');
  const soft=mergeVertices(plain.deleteAttribute('uv'),1e-4);soft.computeVertexNormals();
  const g=soft.toNonIndexed();g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
  const cloth=tinted(g,0xffffff),c=cloth.attributes.color,p2=cloth.attributes.position;
  for (let i=0;i<c.count;i++) {const y=p2.getY(i)-Y,x=p2.getX(i),shade=.7+.36*clamp((y+.17)/.32,0,1)+.05*Math.sin(x*53+y*31);c.setXYZ(i,canvas.r*shade,canvas.g*shade,canvas.b*shade);}
  parts.push(cloth);
  for (const x of [-.13,.13]) {
    const loop=new THREE.CatmullRomCurve3(Array.from({length:20},(_,i)=>{const a=i/20*Math.PI*2,sx=Math.cos(a),sy=Math.sin(a),n=Math.pow(Math.abs(sx)**4+Math.abs(sy)**4,-.25);return new THREE.Vector3(x,Y+sy*n*.152-.022,Z+sx*n*.148);}),true);
    parts.push(tinted(new THREE.TubeGeometry(loop,48,.011,5,true),web));
    // A handle hanging loose from it.
    const grip=new THREE.CatmullRomCurve3([[x,-.075,-.05],[x*.8,-.03,-.02],[0,-.045,-.012],[-x*.0,-.045,-.012]].map(v=>new THREE.Vector3(...v)));
    parts.push(tinted(new THREE.TubeGeometry(grip,10,.009,5),web));
  }
  for (const x of [-1,1]) parts.push(tinted(new RoundedBoxGeometry(.05,.19,.16,3,.02).translate(x*.302,Y-.03,Z),leather));
  parts.push(tinted(new RoundedBoxGeometry(.46,.008,.014,1,.003).translate(0,Y+.112,Z),0xa7a9ab));
  const strap=new THREE.CatmullRomCurve3([[.3,-.16,-.07],[.235,-.03,.015],[.14,.108,.115],[.06,.09,.232],[-.05,-.055,.29],[-.165,-.21,.235],[-.25,-.27,.09],[-.3,-.22,-.05]].map(v=>new THREE.Vector3(...v)));
  parts.push(tinted(new THREE.TubeGeometry(strap,44,.017,6),web));
  return {parts,bone:2,rough:.9};
}
const HELMET=0,HOOD=1,HOLDALL=2;

// --- who -----------------------------------------------------------------------------------------------------------------------------------
const hex=h=>new THREE.Color(h).toArray();
/** Dark blue from collar to boots. */
function officer(looks) {
  const R=rng(looks),type=['man3','man5','man3','man1'][Math.floor(R()*4)],b=BODIES[type],d=dressFor(type,{temp:12,hour:12,weekend:true,R});
  d.wear=[b.tops.includes('longsleeve')?'longsleeve':'hoodie',b.legs.includes('trousers')?'trousers':'jeans','boots',...b.hair];
  if (type==='man3') d.wear.push('jacket');
  d.top=hex(0x1a2233);d.coat=hex(0x161d2c);d.bottom=hex(0x181d28);d.shoes=hex(0x0f0f11);
  return {type,dress:d};
}
function thief() {
  const d=dressFor('man1',{temp:12,hour:12,weekend:true,R:rng(77)});
  // Not one black shape: a washed grey top, worn blue jeans, pale shoes; the mask is the darkest thing on him.
  d.wear=['tee','hoodie','jeans','runners'];d.top=hex(0x7e8387);d.bottom=hex(0x526a8e);d.shoes=hex(0xb5b0a5);
  return {type:'man1',dress:d,wears:[HOOD,HOLDALL]};
}
/** Whoever is robbed, dressed for what they do there. */
function victim(who,R) {
  const temp=env.season?.tempC ?? 18,base={temp:Math.max(10,temp),hour:15,R},of=(type,change)=>{const d=dressFor(type,base);change?.(d);return {type,dress:d};};
  const hair=t=>BODIES[t].hair.slice(0,1);
  if (who==='clerk') return R()<.5?of('woman3',d=>{d.wear=['blouse','trousers','flats',...hair('woman3')];d.top=hex(0xc6d3dd);d.bottom=hex(0x2b2f3a);})
    :of('man6',d=>{d.wear=['shirt','trousers','oxfords',...hair('man6')];d.top=hex(0xdfe3e6);d.bottom=hex(0x3b3d43);});
  if (who==='farmer') return of('man3',d=>{d.wear=['longsleeve','jeans','boots','cap',...hair('man3')];d.top=hex(0x6d3029);d.bottom=hex(0x35496a);d.shoes=hex(0x4a3423);d.hat=hex(0x4a5a38);});
  if (who==='worker') return of('man5',d=>{d.wear=['longsleeve','vest','jeans','boots',...hair('man5')];d.top=hex(0x2c3142);d.bottom=hex(0x2f3a4e);d.shoes=hex(0x5a4028);});
  if (who==='guard') return of('man5',d=>{d.wear=['longsleeve','trousers','boots','cap',...hair('man5')];d.top=hex(0x4c5a52);d.bottom=hex(0x23262b);d.shoes=hex(0x131313);d.hat=hex(0x23262b);});
  if (who==='warden') return of('woman4',d=>{d.wear=['wsweater','trousers','sneakers',...hair('woman4')];d.top=hex(0x5c3b43);d.bottom=hex(0x4a4f58);});
  return R()<.5?of('man4'):of('woman1');
}

export function createCast({scene,assets,view,emit=()=>{}}) {
  const crowd=createCrowd(scene,assets,{extra:EXTRA,gear:[helmet(),hood(),holdall()]}),list=[],riders=new Map(),row=[0,0,0];
  let nextId=1,stage=[];
  const person=(who,more)=>({id:nextId++,scale:1,yaw:0,anim:[0,0,0,0],transition:[0,0],t:Math.random()*3,blend:0,clip:null,...who,...more});
  const floor=(p,y)=>{const g=view.floorAt(p.x,p.z,(y ?? p.y)+.7);if (g) p.y=y===undefined?g.y:lerp(p.y,g.y,.5);};
  /** A clip of the crowd's or one of ours, eased into from whatever went before. */
  function act(p,clip,t,dt,ease=.18) {
    if (p.clip!==clip) {if (p.clip!==null) {p.transition[0]=p.anim[p.anim[2]<.5?0:1];p.blend=1;}p.clip=clip;p.ease=ease;}
    p.blend=Math.max(0,p.blend-dt/(p.ease ?? .18));p.transition[1]=p.blend*p.blend*(3-2*p.blend);
    if (typeof clip==='number') {
      const n=FRAMES[clip],end=clip===SPILL_L || clip===SPILL_RIGHT || clip===BOARD;
      crowd.own(clip,end?clamp(t,0,1)*(n-1)/n*.9999:t,row);
      p.anim[0]=row[0];p.anim[1]=row[1];p.anim[2]=row[2];
    } else clipRow(clip,t,p.anim);
  }
  const face=(p,yaw,dt,rate=7)=>{p.yaw+=wrap(yaw-p.yaw)*(1-Math.exp(-rate*dt));};
  /** Along a way on foot at a speed, feet and ground together. */
  function run(p,speed,dt) {
    const w=p.way,total=w.length;
    p.speed=lerp(p.speed ?? 0,speed,1-Math.exp(-4.5*dt));
    w.s=Math.min(total,w.s+p.speed*dt);
    let s=w.s,i=1;
    while (i<w.path.length-1 && s>w.legs[i]) i++;
    const a=w.path[i-1],b=w.path[i],l=w.legs[i]-w.legs[i-1] || 1,k=clamp((s-w.legs[i-1])/l,0,1);
    p.x=lerp(a.x,b.x,k);p.z=lerp(a.z,b.z,k);
    // Round a corner rather than about a point.
    const far=Math.min(total,s+1.1);let j=i;
    while (j<w.path.length-1 && far>w.legs[j]) j++;
    const c=w.path[j-1],d=w.path[j],m=clamp((far-w.legs[j-1])/(w.legs[j]-w.legs[j-1] || 1),0,1),fx=lerp(c.x,d.x,m)-p.x,fz=lerp(c.z,d.z,m)-p.z;
    if (Math.hypot(fx,fz)>.05) face(p,Math.atan2(fx,fz),dt,9);
    floor(p,p.y);
    const flees=p.role==='robber' && p.speed>2.4,clip=p.speed>3 || flees?'run':p.speed>1.9?'jog':'walk',strides=crowd.strides[p.type],longer=flees?strideOf(FLEEING)/strideOf(5):1;
    const foot=Math.floor(p.t*2);
    p.t+=p.speed*dt/((strides?.[clip] ?? 1.4)*longer);
    // A foot comes down every half stride.
    if (Math.floor(p.t*2)!==foot && p.speed>1.6) emit('step',{x:p.x,y:p.y,z:p.z,who:p.role,surface:view.floorAt(p.x,p.z,p.y+.7)?.surface});
    act(p,flees?FLEE:clip,p.t,dt,.2);
    return total-w.s;
  }
  // How the bag swings: a weight on a third of a metre of strap, against the back on one side, thrown about by his steps.
  const HANG=.33,SHOULDER=[.1,.1,.06],turned=new THREE.Matrix4(),euler=new THREE.Euler();
  function swing(p,dt) {
    const w=p.hang ??= {a:.02,b:0,y:0,va:0,vb:0,vy:0,v:0},sway=((p.own ??= {})[HOLDALL] ??= {sway:new THREE.Matrix4(),at:new THREE.Matrix4()}).sway;
    if (dt<=0) return;
    const pace=clamp((p.speed ?? 0)/5,0,1.1),step=p.t*Math.PI*4,gain=clamp(((p.speed ?? 0)-w.v)/dt,-9,9);w.v=p.speed ?? 0;
    const push=gain*.6+3.4*pace*Math.sin(step),aside=2.6*pace*Math.sin(step/2),lift=7.5*pace*Math.cos(step+.4);
    for (let n=Math.max(1,Math.ceil(dt/.008)),h=dt/n;n>0;n--) {
      w.va+=(-(9.8+lift)/HANG*(w.a-.03)-3.1*w.va+push/HANG)*h;w.a+=w.va*h;
      if (w.a<-.01) {w.a=-.01;w.va=Math.abs(w.va)*.25;} // against his back
      if (w.a>.5) {w.a=.5;w.va=0;}
      w.vb+=(-(9.8+lift)/HANG*w.b-3.4*w.vb+aside/HANG)*h;w.b=clamp(w.b+w.vb*h,-.3,.3);
      w.vy+=(-210*w.y-9*w.vy-lift)*h;w.y=clamp(w.y+w.vy*h,-.045,.035);
    }
    const [x,y,z]=SHOULDER;
    sway.makeTranslation(x,y+w.y,z).multiply(turned.makeRotationFromEuler(euler.set(w.a,0,w.b))).multiply(turned.makeTranslation(-x,-y,-z));
  }
  // Off his back and in at the door before him; from then on it lies on the far chair.
  const inTruck=new THREE.Matrix4(),spot=new THREE.Vector3(),lie=new THREE.Quaternion(),one=new THREE.Vector3(1,1,1),was=new THREE.Vector3(),wasQ=new THREE.Quaternion(),scaled=new THREE.Vector3();
  function stow(p,truck,u) {
    inTruck.compose(spot.set(truck.x,truck.y,truck.z),lie.setFromEuler(euler.set(truck.pitch ?? 0,truck.yaw,truck.roll ?? 0,'YXZ')),one);euler.order='XYZ';
    const l=p.loose ??= {i:HOLDALL,matrix:new THREE.Matrix4(),from:p.own?.[HOLDALL]?.at.elements[15] && p.own[HOLDALL].at.elements[13]?new THREE.Matrix4().copy(inTruck).invert().multiply(p.own[HOLDALL].at):null};
    p.wears=[HOOD];
    // Its own middle is a hand below where it hangs.
    const [x,y,z]=bagWay(u),k=smoothstep(0,.12,u),turn=smoothstep(.02,.34,u);
    lie.setFromEuler(euler.set(-.12*turn,1.45*turn,.1*Math.sin(Math.PI*turn)));
    spot.set(0,-.2,-.1).applyQuaternion(lie).negate();spot.x+=x;spot.y+=y;spot.z+=z;
    if (l.from && k<1) {l.from.decompose(was,wasQ,scaled);spot.lerpVectors(was,spot.clone(),k);lie.slerpQuaternions(wasQ,lie.clone(),turn);}
    l.matrix.compose(spot,lie,one).premultiply(inTruck);
  }
  const way=path=>{const legs=[0];for (let i=1;i<path.length;i++) legs.push(legs[i-1]+Math.hypot(path[i].x-path[i-1].x,path[i].z-path[i-1].z));return {path,legs,s:0,length:lengthOf(path)};};

  // The officers of the chase, by the machine each rides.
  function officers(game,dt) {
    for (const car of game.cars) {
      if (car.variant!=='motorcycle') continue;
      const key=car.id ?? car;
      let p=riders.get(key);
      if (!p) {
        const who=officer(car.looks ??= Math.floor(Math.random()*1e6));
        p=person(who,{wears:[HELMET],tilt:[0,0]});riders.set(key,p);
      }
      p.seen=true;
      const r=car.rider;
      if (!r) {
        p.x=car.x;p.y=car.shownY ?? car.y;p.z=car.z;p.yaw=car.yaw;p.tilt[0]=car.pitch ?? 0;p.tilt[1]=car.roll ?? 0;p.off=false;
        p.t+=dt/3.9;act(p,RIDE,p.t,dt);
        // Eyes on the truck, whichever way the machine is laid.
        const d=wrap(Math.atan2(game.truck.x-p.x,game.truck.z-p.z)-p.yaw);
        p.gaze=[clamp(d,-.8,.8),0,0];
        continue;
      }
      if (!p.off) {p.off=true;p.x=r.x;p.z=r.z;}
      p.x=r.x;p.y=r.y;p.z=r.z;p.yaw=r.yaw;p.gaze=null;
      const left=r.out<0,fall=left?SPILL_L:SPILL_RIGHT,rise=left?'riseL':'riseR';
      p.tilt[0]=0;
      if (r.act==='spill') {
        // The lean he went down with goes over into the fall itself.
        p.tilt[1]=(car.from ?? 0)*Math.max(0,1-r.t*9);
        act(p,fall,r.t,dt,.1);
      } else if (r.act==='rise') act(p,rise,r.t,dt,.1);
      else {
        const l=landing(rise),s=Math.sin(r.yaw),c=Math.cos(r.yaw);
        p.x+=l.x*c+l.z*s;p.z+=l.z*c-l.x*s;p.yaw+=l.yaw;
        p.t+=dt/4.6;act(p,'idle',p.t,dt,.3);
      }
    }
    for (const [key,p] of riders) {if (!p.seen) riders.delete(key);p.seen=false;}
  }

  return {
    crowd,ready:()=>crowd.ready,riders,
    /** The scene of the robbery, set out as it stands when the picture opens. */
    begin(plan,R=Math.random) {
      stage=[];
      const {door,path}=plan,robber=person(thief(),{x:path[0].x,z:path[0].z,y:0,role:'robber'});
      floor(robber);robber.way=way(path);
      const arms=[armRow('strap','R',1),-1];
      robber.hold=arms;
      stage.push(robber);
      if (door && plan.who) {
        // He came out after the bag, or was met at the door.
        // (At a van he stands clear of it on the side the other one runs along, where he is seen.)
        const end=path.at(-1),wide=plan.van?2.9:1.75,s=[1,-1].map(k=>({x:door.x+door.dirX*.75+door.dirZ*k*wide,z:door.z+door.dirZ*.75-door.dirX*k*wide}));
        if (plan.van) s.sort((a,b)=>Math.hypot(a.x-end.x,a.z-end.z)-Math.hypot(b.x-end.x,b.z-end.z));
        const spot=s.find(p=>plan.free?.(p.x,p.z)) ?? {x:door.x+door.dirX*2.6,z:door.z+door.dirZ*2.6};
        const v=person(victim(plan.who,R),{...spot,y:robber.y,role:'victim',carry:[['call','R']]});
        floor(v,robber.y);v.yaw=Math.atan2(robber.x-v.x,robber.z-v.z);
        robber.yaw=Math.atan2(v.x-robber.x,v.z-robber.z);
        // A few steps after him, and there it ends.
        const n=path[1] ?? path[0],d=Math.hypot(n.x-v.x,n.z-v.z) || 1,k=Math.min(3.4,d*.55)/d;
        const to={x:v.x+(n.x-v.x)*k,z:v.z+(n.z-v.z)*k};
        v.way=way(plan.free && !plan.free(to.x,to.z)?[spot,{x:spot.x+.01,z:spot.z}]:[spot,to]);
        stage.push(v);
      } else robber.yaw=Math.atan2(path[1].x-path[0].x,path[1].z-path[0].z);
      list.length=0;
      return {robber,victim:stage[1] ?? null};
    },
    /** What the two do: time since the picture opened, when he runs, and the truck he runs to. Gives how far he still has to go. */
    play(dt,time,runs,truck,boarding) {
      const [robber,v]=stage;
      let left=robber?robber.way.length-robber.way.s:0;
      if (robber && !robber.gone) {
        if (boarding!==null) {
          // In at the door, sideways, turning the way the truck faces.
          const k=clamp(boarding,0,1),s=Math.sin(truck.yaw),c=Math.cos(truck.yaw),[x,z]=wayIn(k),dx=robber.x-truck.x,dz=robber.z-truck.z;
          // (He need not have come to a stand exactly where the clip begins.)
          robber.short ??= [dx*c-dz*s-x,dx*s+dz*c-z];
          const rest=1-smoothstep(0,.2,k),out=x+robber.short[0]*rest,ahead=z+robber.short[1]*rest;
          robber.tilt=k>=1?[truck.pitch ?? 0,truck.roll ?? 0]:null;
          robber.x=truck.x+out*c+ahead*s;robber.z=truck.z-out*s+ahead*c;robber.y=truck.y;
          face(robber,truck.yaw,dt,9);robber.arms=null;
          stow(robber,truck,k);
          act(robber,BOARD,k,dt,.12);
          if (k>=1) {robber.held=true;}
        } else if (time<runs) {robber.t+=dt/3.2;act(robber,DEMAND,robber.t,dt);robber.speed=0;}
        else {left=run(robber,left<1.3?2.7:5.1,dt);robber.arms=robber.hold;}
        if (boarding===null) swing(robber,dt);
      }
      if (v) {
        const gone=time-runs;
        if (gone<.55) {v.t+=dt/1.9;act(v,HANDS,v.t,dt);if (!robber.gone) face(v,Math.atan2(robber.x-v.x,robber.z-v.z),dt);}
        else if (v.way.s<v.way.length-.25 && gone<3) run(v,gone<1.6?3.1:1.4,dt);
        else {
          face(v,Math.atan2(truck.x-v.x,truck.z-v.z),dt,5);
          v.speed=0;
          if (gone<5.4) {v.t+=dt/1.25;act(v,SHOUT,v.t,dt,.25);}
          else {
            v.call=Math.min(1,(v.call ?? 0)+dt/.6);
            v.arms=[-1,armRow('call','R',v.call)];v.t+=dt/4.6;act(v,'idle',v.t,dt,.35);
          }
        }
      }
      return left;
    },
    /** He sits at the wheel, behind dark glass: out of the picture once the chase is on. */
    seat(truck) {
      let [robber]=stage;
      if (!robber) stage[0]=robber=person(thief(),{x:0,y:0,z:0,role:'robber'});
      robber.gone=false;
      const s=Math.sin(truck.yaw),c=Math.cos(truck.yaw);
      robber.x=truck.x+SIT[0]*c+SIT[2]*s;robber.z=truck.z-SIT[0]*s+SIT[2]*c;robber.y=truck.y;robber.yaw=truck.yaw;robber.arms=null;stow(robber,truck,1);
      robber.tilt=[truck.pitch ?? 0,truck.roll ?? 0];
      act(robber,BOARD,1,0,.1);
    },
    away() {if (stage[0]) stage[0].gone=true;},
    update(dt,game,camera) {
      officers(game,dt);
      list.length=0;
      for (const p of stage) if (!p.gone) list.push(p);
      for (const p of riders.values()) list.push(p);
      crowd.draw(list,camera);
    },
    /** One of each, for the graphics card to have met them before the first picture. */
    all(x,y,z) {
      const who=[thief(),...['clerk','farmer','worker','guard','warden','owner'].map(w=>victim(w,rng(5))),{...officer(1),wears:[HELMET]},{...officer(5),wears:[HELMET]}];
      return who.map((w,i)=>{const p=person(w,{x:x+i%5*.9,y,z:z+Math.floor(i/5)*.9,carry:[['call','R']],arms:[-1,armRow('call','R',1)]});clipRow('idle',.1,p.anim);return p;});
    },
    clear(camera) {stage=[];riders.clear();list.length=0;crowd.draw(list,camera);},
    /** For looking at (tools/look): every clip's number. */
    clips:{FLEE,RIDE,SPILL_L,SPILL_RIGHT,HANDS,SHOUT,DEMAND,BOARD},act,person,officer,thief,victim,HELMET,HOOD,HOLDALL,
  };
}
void blendClip;
