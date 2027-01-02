import {coneFinish,roofFinish} from './parts-style.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {capOf,capShare,capSteps,seatOf,setCap,twinOf,withoutCap} from './capparts.js';
import {capTones} from './dome.js';
import {wholeMass} from './masses.js';
import {exposedWalls,raise} from './parts-walls.js';
import {loft} from './parts-emit.js';
import {campusSides} from './parts.js';
import {area,frame,inside} from './poly.js';
import {domeTop,toldRight} from './plan.js';

const box=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],G=100;
// A survey of a roof at 2 m with the noise of one: h(x, z) over the ground.
const survey=(h,w=60,d=50)=>{const cols=w/2,rows=d/2,y=new Float32Array(cols*rows);for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) y[j*cols+i]=G+h(i*2+1,j*2+1)+((i*7+j*13)%5-2)*.04;return {ground:G,good:true,flat:true,eave:10,ridge:20,planes:[],cells:{x0:0,z0:0,step:2,cols,rows,y}};};
const circle=(x,z,r,n=32)=>Array.from({length:n},(_,i)=>[x+Math.cos(i/n*Math.PI*2)*r,z+Math.sin(i/n*Math.PI*2)*r]);
const dome=(x,z,r,eave,rise,base)=>(u,v)=>{const d=Math.hypot(u-x,v-z);return d<r?eave+rise*Math.sqrt(1-(d/r)**2):base;};

test('a dome on a drum over a hall is found with its middle, its size and the roof about it',()=>{
  const ring=box(0,0,60,50),c=capOf(survey(dome(31,24,7,19,6.5,12)),ring);
  assert.ok(c && c.k,'a dome');
  assert.ok(Math.hypot(c.x-31,c.z-24)<1.1,`${c.x} ${c.z}`);
  assert.ok(Math.abs(c.r-7)<1.6 && Math.abs(c.base-12)<.4 && Math.abs(c.eave+c.rise-25.5)<1.5,JSON.stringify(c));
});
test('a dome is found wherever its top cell lies and whatever its height above the sea',()=>{
  // Heights that a short float cannot hold made a top lower than itself.
  const ring=box(0,0,60,50);
  for (const g of [0,.1,.37,211.123,318.7]) for (const x of [29,31]) {const o=survey(dome(x,25,8,14,7,12));o.cells.y=o.cells.y.map(v=>v-G+g);o.ground=g;const c=capOf(o,ring);assert.ok(c?.k,`${g} ${x}`);}
});
test('a low hipped pavilion over a roof is no dome',()=>{
  const ring=box(0,0,60,50),h=(x,z)=>{const d=Math.max(Math.abs(x-31),Math.abs(z-25));return d<7?15+(7-d)*.75:12;};
  assert.equal(capOf(survey(h),ring),null);
});
test('a shell holds over a whole hall of any outline',()=>{
  const ring=[[5,5],[28,1],[55,6],[50,28],[30,46],[12,28]],S=40,h=(x,z)=>14-S+Math.sqrt(S*S-(x-30)**2-(z-20)**2),c=capOf(survey(h),ring);
  assert.ok(c?.whole && c.k<.9,JSON.stringify(c));
  const [s,...rest]=setCap([],c,ring),[q]=raise([s]);
  assert.equal(rest.length,0);
  for (const [x,z] of [[30,20],[20,12],[44,16],[30,38]]) assert.ok(Math.abs(q.top.at(x,z)-h(x,z))<.5,`${x} ${z}: ${q.top.at(x,z)} ${h(x,z)}`);
});
test('a round end under a skirt of slopes with a flat top is one piece',()=>{
  const ring=[[10,0],[50,0],...circle(30,18,20).filter(p=>p[1]>18.5),[10,18]],h=(x,z)=>z<18?8:Math.min(17,17-(Math.hypot(x-30,z-18)-10)*.55),c=capOf(survey(h),ring);
  assert.ok(c?.span>2.6 && c.span<3.6 && c.a!==undefined,JSON.stringify(c));
  assert.ok(Math.hypot(c.x-30,c.z-18)<1.2);
});
test('behind a round side the roof goes on as far back as the survey has it, and ends at a wall',()=>{
  const ring=[[10,0],[50,0],[50,20],...circle(30,22,20).filter(p=>p[1]>22.5).sort((p,q)=>q[0]-p[0]),[10,20]],h=(x,z)=>z<12?8:Math.min(17,17-(Math.hypot(x-30,z-22)-10)*.55),c=capOf(survey(h),ring);
  assert.ok(c?.chord<-7 && c.chord>-13,JSON.stringify(c));
  const set=setCap([wholeMass(ring,[],8.5)],c,ring),cap=set.find(s=>s.cap);
  const back=Math.min(...cap.ring.map(p=>p[1]));
  assert.ok(back>9 && back<15,String(back));
  assert.ok(Math.abs(set.reduce((t,s)=>t+s.area,0)-Math.abs(area(ring)))<8);
  // The wall behind it rises and falls with the cap; most of it is one upright stretch with windows.
  const list=raise(set).map(s=>({...s,foot:0})),walls=exposedWalls(list);
  campusSides(list,walls);
  const long=walls.filter(w=>list[w.solid].cap).flatMap(w=>w.spans).filter(q=>!q.ground && !q.plain && q.side && q.t0-q.b0>3).reduce((t,q)=>t+q.s1-q.s0,0);
  assert.ok(long>18,String(long));
});
test('hips, gables, steps, decks and steeples are no domes',()=>{
  const ring=box(0,0,60,50),none=(name,h)=>assert.equal(capOf(survey(h),ring),null,name);
  none('deck',()=>12);
  none('gable',(x,z)=>18-Math.abs(z-25)*.5);
  none('hip',(x,z)=>22-Math.max(Math.abs(x-30)*.6,Math.abs(z-25)*.6));
  none('hip on a deck',(x,z)=>{const d=Math.max(Math.abs(x-31),Math.abs(z-25));return d<9?12+(9-d)*.7:12;});
  none('a hip turned in its frame',(x,z)=>{const u=(x-30)*.9+(z-25)*.436,v=(z-25)*.9-(x-30)*.436;return Math.max(9,22-Math.max(Math.abs(u),Math.abs(v))*.55);});
  none('steps',(x,z)=>{const d=Math.max(Math.abs(x-30),Math.abs(z-25));return d<6?20:d<12?16:d<18?12:8;});
  none('penthouse',(x,z)=>Math.abs(x-30)<5 && Math.abs(z-25)<5?17:12);
  none('steeple',(x,z)=>{const d=Math.hypot(x-31,z-25);return d<4?12+(4-d)*7:12;});
});
test('the cap takes its plan out of the parts and leaves no gap and no double',()=>{
  const ring=box(0,0,60,50),cap={k:1,x:30,z:25,r:8,eave:16,rise:8,base:12,span:undefined},set=setCap([wholeMass(ring,[],12.5)],cap,ring),sum=set.reduce((t,s)=>t+s.area,0);
  assert.ok(Math.abs(sum-3000)<6,String(sum));
  const list=raise(set).map(s=>({...s,foot:0})),dome=list.find(s=>s.cap),walls=exposedWalls(list).filter(w=>list[w.solid]===dome).flatMap(w=>w.spans);
  assert.ok(walls.length && walls.every(q=>Math.abs(q.b0-12.5)<.02 && Math.abs(q.t0-16)<1.2),JSON.stringify(walls[0]));
  // Taller than half round: a dome of its own radius on a drum.
  const tall=setCap([wholeMass(ring,[],12.5)],{...cap,rise:14},ring).find(s=>s.cap);
  assert.ok(tall.cap.rise<=tall.cap.r+.01 && Math.abs(tall.y1-30)<.01);
});
test('the rest is read without the cap, and its slopes are none of the rest',()=>{
  const o={...survey(dome(31,25,8,14,7,12)),flat:false,planes:[{area:90,pitch:30,a:.5,b:0,c:20,poly:[[-1,-1],[3,-1],[1,3]]},{area:2000,pitch:0,a:0,b:0,c:12,poly:[[-28,-20],[-12,-20],[-20,10]]}]},c=capOf(o,box(0,0,60,50)),r=withoutCap(o,c,frame(31,25,0));
  assert.equal(r.planes.length,1);assert.ok(r.flat);assert.ok(Math.max(...r.cells.y)-G<13);
  assert.ok(Math.max(...o.cells.y)-G>19,'the survey itself stays');
});
test('a cap is drawn closed, upright and in few triangles',()=>{
  const P=[],N=[],T=[],b={material:'bldgRoof',get count() {return P.length;},vertex:(x,y,z,nx,ny,nz)=>{P.push([x,y,z]);N.push([nx,ny,nz]);},tri:(...t)=>T.push(t)},sink={buf:()=>b};
  const ring=box(0,0,60,50);
  for (const cap of [{k:.8,x:30,z:25,r:10,eave:14,rise:5},{a:.5,x:30,z:25,r:10,eave:14,rise:5},{k:.45,x:30,z:25,r:45,eave:2,rise:14,whole:true}]) {
    P.length=N.length=T.length=0;
    const [s]=raise([setCap([],cap,ring)[0]]);
    loft(sink,s,s.top,0,{code:1,colour:[.5,.5,.5]},3);
    let flat=0;
    for (const [i,j,k] of T) {const [a,c,d]=[P[i],P[j],P[k]],u=c.map((v,n)=>v-a[n]),w=d.map((v,n)=>v-a[n]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];assert.ok(n[1]>-1e-6,'faces up');flat+=n[1]/2;}
    assert.ok(Math.abs(flat-Math.abs(area(s.ring)))<.5,`${flat} of ${area(s.ring)}`);
    assert.ok(N.every(n=>Math.abs(Math.hypot(...n)-1)<1e-6 && n[1]>0));
    assert.ok(T.length<(cap.whole?1300:420),String(T.length));
    assert.ok(P.every(p=>inside(p[0],p[2],s.ring) || s.ring.some((q,i)=>{const r=s.ring[(i+1)%s.ring.length],l=Math.hypot(r[0]-q[0],r[1]-q[1]);return Math.abs((p[0]-q[0])*(r[1]-q[1])-(p[2]-q[1])*(r[0]-q[0]))/l<.01;})));
  }
  assert.equal(capShare({k:1},0),1);assert.equal(capShare({k:1},1),0);assert.equal(capShare({a:.5},.4),1);assert.equal(capSteps(3),1);assert.equal(capSteps(10),4);
});

test('a mapped dome goes up to where the survey met it, but never stands on a pole',()=>{
  const hall={shape:'flat',y0:0,y1:15,ring:box(0,0,60,20)},at=(r,y1,rh)=>({shape:'dome',y0:0,y1,rh,area:Math.PI*r*r,ring:box(30-r,10-r,2*r,2*r)});
  const big=at(9,20,7),small=at(2,21,3);
  assert.equal(domeTop(big,31,[hall,big]),31);
  assert.equal(domeTop(small,27,[hall,small]),21,'the map leaves its tower out');
  assert.equal(domeTop(small,27,[{...hall,y1:22},small]),27,'and here it is');
  assert.equal(domeTop(small,18.5,[hall,small]),18.5,'down is no pole');
  assert.equal(domeTop(small,16,[hall,small]),18,'but not into the roof');
  assert.equal(domeTop({...small,y1:17},15,[hall,small]),17,'nor up for that');
  assert.equal(domeTop(small,18.5,[hall,small],()=>true),21,'the map is right');
  assert.equal(domeTop(big,0,[hall,big]),20,'nothing seen');
});

test('a small dome the survey has a few metres beside the map keeps its height',()=>{
  const ring=box(28,8,32,12),near=survey(dome(26,10,2.5,18,3,15)),off=survey(dome(12,10,2.5,18,3,15));
  assert.ok(toldRight(near,{ring,y1:21}),'four metres off');
  assert.ok(!toldRight(near,{ring,y1:26}),'another height');
  assert.ok(!toldRight(off,{ring,y1:21}),'another dome');
});

test('a dome without colour in the picture is not the gold the map says; a cone takes the covering the picture shows',()=>{
  const fin={style:'classical',trim:[.6,.58,.52],pitched:{colour:[.1,.1,.1],code:1}},s={shape:'dome',roof:'#EBC884',roofMat:'',area:700},chroma=c=>(Math.max(...c)-Math.min(...c))/Math.max(...c);
  assert.ok(chroma(roofFinish(s,fin,[.32,.32,.315]).colour)<.2);
  assert.ok(chroma(roofFinish(s,fin,[.5,.36,.12]).colour)>.3);
  assert.ok(chroma(roofFinish(s,fin,null).colour)>.3);
  assert.ok(Math.max(...coneFinish([.1,.12,.11]).colour)<.2 && Math.min(...coneFinish([.6,.6,.58]).colour)>.4);
});

test('the level square block a dome over slopes stands on is found, and a dome straight out of slopes or over one wide deck has none',()=>{
  const ring=box(0,0,60,50),f=frame(0,0,0),ridge=(x,z)=>17-Math.abs(z-25)*.2,top=dome(30,25,7,19.5,6,18),on=(x,z)=>Math.max(Math.abs(x-30),Math.abs(z-25))<10;
  const h=(x,z)=>Math.hypot(x-30,z-25)<7?top(x,z):on(x,z)?18:ridge(x,z),cap={x:30,z:25,r:7,eave:19.5,rise:6,base:18},q=seatOf(survey(h),cap,ring,f);
  assert.ok(q && Math.abs(q.y-18)<.3 && q.box.every((v,i)=>Math.abs(v-[20,15,40,35][i])<=2),JSON.stringify(q));
  assert.equal(seatOf(survey((x,z)=>Math.hypot(x-30,z-25)<7?top(x,z):ridge(x,z)),{...cap,base:16},ring,f),null,'slopes');
  assert.equal(seatOf(survey((x,z)=>Math.hypot(x-30,z-25)<7?top(x,z):18),cap,ring,f),null,'one deck');
});

test('a building with two alike ends has its cap at both, and only where both show it',()=>{
  const ends=[10,50],ring=[...circle(10,25,8).filter(p=>p[0]<15).sort((a,b)=>Math.atan2(a[1]-25,10-a[0])-Math.atan2(b[1]-25,10-b[0])),...circle(50,25,8).filter(p=>p[0]>45).sort((a,b)=>Math.atan2(b[1]-25,b[0]-50)-Math.atan2(a[1]-25,a[0]-50))];
  const r=ring[0][1]<25?ring:[...ring].reverse(),f=frame(30,25,0),h=two=>(x,z)=>{const e=ends.find((e,i)=>(two || !i) && Math.hypot(x-e,z-25)<8);return e===undefined?5:5+5*Math.sqrt(1-(Math.hypot(x-e,z-25)/8)**2);},cap={k:1,x:10,z:25,r:8,eave:5,rise:5,base:5,n:45};
  const q=twinOf(survey(h(true)),cap,r,[],f);
  assert.ok(q && Math.hypot(q.x-50,q.z-25)<1.5 && Math.abs(q.eave-5)<.7,JSON.stringify(q));
  assert.equal(twinOf(survey(h(false)),cap,r,[],f),null,'the other end is level');
  assert.equal(twinOf(survey(h(true)),{...cap,x:30},box(0,0,60,50),[],f),null,'one in the middle has none');
});

test('a dome is read where the picture has it, and the ledge about it says whether its drum is of brick',()=>{
  const reg={ring:box(0,0,60,50),frame:frame(0,0,0)},tile=rim=>({imagery:{color:(x,z,out=[])=>{const d=Math.hypot(x-33,z-23),c=d<8?[210,212,214]:d<10.5?rim:[90,92,95];for (let k=0;k<3;k++) out[k]=c[k];return out;}}}),at={x:30,z:25,r:8};
  const pale=capTones(tile([190,188,180]),at,reg),red=capTones(tile([170,92,74]),at,reg);
  assert.ok(Math.min(...pale.tone)>.35,JSON.stringify(pale));
  assert.equal(pale.red,false);assert.equal(red.red,true);
});
