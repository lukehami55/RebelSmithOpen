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
import {env} from '../../render/environment.js';
import {rng} from '../../core/rng.js';
import {clamp,lerp,smoothstep,wrap} from '../../game/core/math.js';
import {lengthOf} from './scene.js';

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
/** In at a car's open door: sideways, a foot first, the head under the roof, and sat down. Faces the way the car does; x is the model's own. */
const SEAT={hip:[0,.86,0],yaw:0,pose:'drive',hands:[[.17,1.12,.42],[-.17,1.12,.42]],feet:.42},still=[];
function board(p,u) {
  p.locomotion({speed:0,sway:0,armsFree:1});
  const y=p.root.y;
  p.q.forEach((v,i)=>(still[i] ??= new THREE.Quaternion()).copy(v));
  seatPose(p,SEAT,{});
  const sit=SEAT.hip[1]-p.offset[0].y,k=smoothstep(.08,.92,u),lead=smoothstep(0,.6,u),dip=Math.sin(Math.PI*smoothstep(.05,.95,u));
  p.q.forEach((v,i)=>{const n=p.bones[i].name;v.slerp(still[i],1-(/(thigh|shin|foot|toe)R/.test(n)?lead:k));});
  p.get('spine').premultiply(q.setFromAxisAngle(X,.42*dip));p.get('neck').premultiply(q.setFromAxisAngle(X,.3*dip));
  p.root.set(0,lerp(y,sit,k),0);
  p.solve();
}
const RIDE=0,SPILL_L=1,SPILL_RIGHT=2,HANDS=3,SHOUT=4,DEMAND=5,BOARD=6,FRAMES=[16,46,46,24,24,24,18];
const EXTRA=[{pose:(p,u)=>ride(p,u*Math.PI*2/1.6)},{pose:(p,u)=>spill(SPILL,once(u,46))(p)},{pose:(p,u)=>spill(SPILL_R,once(u,46))(p)},
  {pose:hands},{pose:shout},{pose:demand},{pose:(p,u)=>board(p,once(u,18))}].map((c,i)=>({...c,frames:FRAMES[i]}));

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
/** A black hood with the eyes left free. */
function hood() {
  const size=[.096,.133,.122],centre=[0,-.084,.009],turn=Math.PI;
  const eyes=a=>lerp(1.3,1.62,smoothstep(.55,.78,Math.abs(wrap(a))));
  const top=patch(size,centre,-turn,turn,.001,eyes,0x141417,{thick:.006,na:48,nb:16});
  const low=patch(size,centre,-turn,turn,1.6,2.66,0x141417,{thick:.006,na:48,nb:12});
  return {parts:[top,low],bone:4,rough:.95};
}
/** A full holdall across the back, its strap over one shoulder. */
function holdall() {
  const cloth=0x23262b,parts=[];
  const body=new THREE.CapsuleGeometry(.142,.3,6,20).rotateZ(Math.PI/2);
  // Slack where it is held and heavy below.
  const at=body.attributes.position;
  for (let i=0;i<at.count;i++) {const x=at.getX(i),y=at.getY(i);at.setY(i,y*(y>0?.86+.3*Math.abs(x):1.08));at.setX(i,x*1.02);}
  body.computeVertexNormals();
  parts.push(tinted(body.translate(0,-.2,-.085),cloth));
  for (const x of [-.12,.12]) parts.push(tinted(new THREE.TorusGeometry(.146,.0085,6,28).scale(1,1.02,1).rotateY(Math.PI/2).translate(x,-.206,-.085),0x3b4048));
  parts.push(tinted(new RoundedBoxGeometry(.4,.008,.016,1,.003).translate(0,-.072,-.085),0x8d9095));
  const strap=new THREE.CatmullRomCurve3([[.27,-.15,-.06],[.215,-.02,.02],[.135,.108,.115],[.06,.09,.232],[-.05,-.055,.29],[-.165,-.21,.235],[-.235,-.27,.1],[-.27,-.22,-.03]].map(v=>new THREE.Vector3(...v)));
  const ribbon=new THREE.TubeGeometry(strap,44,.017,6);
  parts.push(tinted(ribbon,0x1b1d21));
  return {parts,bone:2,rough:.85};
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
  d.wear=['hoodie','jeans','runners'];d.top=hex(0x2b2d31);d.bottom=hex(0x252c3a);d.shoes=hex(0x3a3b3e);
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

export function createCast({scene,assets,view}) {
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
    const clip=p.speed>3?'run':p.speed>1.9?'jog':'walk',strides=crowd.strides[p.type];
    p.t+=p.speed*dt/(strides?.[clip] ?? 1.4);
    act(p,clip,p.t,dt,.2);
    return total-w.s;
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
          const k=clamp(boarding,0,1),e=k*k*(3-2*k),s=Math.sin(truck.yaw),c=Math.cos(truck.yaw),out=lerp(1.5,.43,e),ahead=lerp(robber.along ??= (robber.x-truck.x)*s+(robber.z-truck.z)*c,.1,Math.min(1,e*1.3));
          robber.tilt=k>=1?[truck.pitch ?? 0,truck.roll ?? 0]:null;
          robber.x=truck.x+out*c+ahead*s;robber.z=truck.z-out*s+ahead*c;robber.y=truck.y;
          face(robber,truck.yaw,dt,12);robber.arms=null;
          if (k>.62) robber.wears=[HOOD];
          act(robber,BOARD,k,dt,.14);
          if (k>=1) {robber.held=true;}
        } else if (time<runs) {robber.t+=dt/3.2;act(robber,DEMAND,robber.t,dt);robber.speed=0;}
        else {left=run(robber,left<2.2?2.6:5.1,dt);robber.arms=robber.hold;}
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
      const [robber]=stage;
      if (!robber || robber.gone) return;
      const s=Math.sin(truck.yaw),c=Math.cos(truck.yaw);
      robber.x=truck.x+.43*c+.1*s;robber.z=truck.z-.43*s+.1*c;robber.y=truck.y;robber.yaw=truck.yaw;robber.arms=null;robber.wears=[HOOD];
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
    clips:{RIDE,SPILL_L,SPILL_RIGHT,HANDS,SHOUT,DEMAND,BOARD},act,person,officer,thief,victim,HELMET,HOOD,HOLDALL,
  };
}
void blendClip;
