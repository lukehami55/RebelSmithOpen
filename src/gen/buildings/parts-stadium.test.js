import test from 'node:test';
import assert from 'node:assert/strict';
import {seats,stadiumParts,rakeOf} from './parts-stadium.js';
import {inside} from './poly.js';
import {Sink} from './mesh.js';
import {site,rectangle,road} from '../../catalogue/existing/sample-site.js';
import {planBuildings,generateBuildings} from './index.js';

const rect=(cx,cz,w,d)=>[[cx-w/2,cz-d/2],[cx+w/2,cz-d/2],[cx+w/2,cz+d/2],[cx-w/2,cz+d/2]];
const solid=(ring,y1,holes=[])=>{const xs=ring.map(q=>q[0]),zs=ring.map(q=>q[1]),w=Math.max(...xs)-Math.min(...xs),d=Math.max(...zs)-Math.min(...zs);
  return {ring,holes,y0:0,y1,rh:0,shape:'flat',area:w*d-holes.length*7000,span:Math.min(w,d),length:Math.max(w,d),box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};};
/** A survey of a 220 by 180 m place: height(x,z) in cells of 3 m. */
const survey=height=>{const cols=74,rows=60,y=new Float32Array(cols*rows);for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) y[j*cols+i]=100+height(-111+(i+.5)*3,-90+(j+.5)*3);return {ground:100,cells:{x0:-111,z0:-90,step:3,cols,rows,y}};};
const pitch={outer:rect(0,0,110,60)},tile={vectors:{pitches:[pitch]},imagery:null,height:()=>0},record={id:'s',b:{id:'s',kind:'stadium',area:36000,holes:[]}};
// North low and plain, south two decks with a box at the back, both ends open and low.
const bowl=(x,z)=>{const d=Math.max(0,Math.abs(z)-30);if (Math.abs(x)>56) return 2;if (z<0) return Math.min(9,1+d*.4);return d<20?1+d*.4:d<24?9:d<44?16+(d-24)*.6:34;};

test('one side of the seats can stand higher than the other, with its upper deck and its press box',()=>{
  const s=solid(rect(0,0,200,160),30),p={...record,obs:survey(bowl)};
  stadiumParts([s],p,tile);
  assert.ok(s.seating.seen && s.holes.length===1,'measured, with the field left open');
  const at=rakeOf(s).at,low=at(0,-60),high=at(0,72);
  assert.ok(Math.abs(low-9)<1.2,`the plain side ends at 9 m, not ${low}`);
  assert.ok(high>24 && high<30,`the upper deck ends under the box: ${high}`);
  assert.ok(at(0,55)-at(0,50)>4,'a wall stands between the decks');
  const box=s.seating.seen.boxes.find(Boolean);
  assert.ok(box && box.y1>32 && box.y0<30,'the box is read apart from the seats');
  const seen=[1,3].map(k=>s.seating.seen.sides[k]).flat();
  assert.ok(seen.length<16,'a few straight pieces, no tracing');
});

test('a hall roofed over its middle has a roof and no seats; masts, boards and boxes stay out',()=>{
  const s=solid(rect(0,0,120,90),24),p={id:'h',b:{id:'h',kind:'stadium',area:10800,holes:[]},obs:survey((x,z)=>Math.abs(x)<60 && Math.abs(z)<45?18+Math.min(6,(45-Math.abs(z))*.2):NaN)};
  stadiumParts([s],p,{...tile,vectors:{pitches:[]}});
  assert.ok(s.seating.roofed && !s.seating.seen);
  assert.ok(rakeOf(s).at(0,0)>rakeOf(s).at(0,43),'it rises inward');
  const sink=new Sink();seats.fittings(sink,p,[s],0,null);
  assert.equal(sink.output().meshes.length,0);
});

test('a stand mapped by itself rises away from the field beside it',()=>{
  const s=solid(rect(0,60,100,40),20),p={id:'g',b:{id:'g',kind:'grandstand',area:4000,holes:[]},obs:null};
  stadiumParts([s],p,tile);
  const at=rakeOf(s).at;
  assert.ok(at(0,78)>at(0,42)+5,'low by the field, high behind');
});

test('masts and a board stand over the stands',()=>{
  const p={...record,obs:survey(bowl)},s=solid(rect(0,0,200,160),30);
  stadiumParts([s],p,tile);
  const sink=new Sink();let y=-Infinity;const b=sink.buf('bldgTrim'),v=b.vertex.bind(b);b.vertex=(x,h,...r)=>{y=Math.max(y,h);return v(x,h,...r);};if (b.trimFace) {const t=b.trimFace.bind(b);b.trimFace=(q,...r)=>{for (const c of q) y=Math.max(y,c[1]);return t(q,...r);};}seats.fittings(sink,p,[s],0,null);
  assert.ok(y>30 && y<80,String(y));
  assert.ok(inside(0,0,pitch.outer));
});

test('a survey that ends half way up a stand takes the back from the stand across',()=>{
  const p={...record,obs:survey((x,z)=>z<-46?NaN:Math.abs(x)>56?2:1+Math.max(0,Math.abs(z)-30)*.5)},s=solid(rect(0,0,200,160),26);
  stadiumParts([s],p,tile);
  const at=rakeOf(s).at;
  assert.ok(Math.abs(at(0,-72)-at(0,72))<1.5,`${at(0,-72)} ${at(0,72)}`);
  // The ends are low and flat: the tall stands stop at the corner and show their side there.
  assert.ok(s.seating.seen.crisp.flat().every(Boolean));
  assert.ok(at(60,72)-at(94,40)>8,'no stand swings down round the corner');
});

test('the end wall of a stand follows its decks',()=>{
  // Only the south side: its ends run straight out from the field.
  const p={...record,obs:survey(bowl)},s=solid(rect(0,57,100,50),30);
  stadiumParts([s],p,tile);
  const at=rakeOf(s).at,r=s.ring;
  let worst=0;
  r.forEach((a,i)=>{const b=r[(i+1)%r.length];for (const t of [.25,.5,.75]) worst=Math.max(worst,Math.abs(at(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)-at(...a)*(1-t)-at(...b)*t));});
  assert.ok(worst<.4,`the wall leaves the seats by ${worst} m`);
});

test('a hall in the ring of its own lower base is closed: no seats, no masts, no board, and it stands above the base',()=>{
  const base=solid(rect(0,0,150,120),7.8,[rect(0,0,110,84)]),drum=solid(rect(0,0,110,84),7.8),p={id:'a',b:{id:'a',kind:'university',name:'Example Arena',area:18000,height:13,holes:[]},obs:null};
  base.area=18000;stadiumParts([base,drum],p,{...tile,vectors:{pitches:[]}});
  assert.ok(!base.seating && drum.seating.roofed,'rooms round a roof');
  assert.ok(drum.y1>12 && drum.y1>base.y1+4,`${drum.y1}`);
  const sink=new Sink();seats.fittings(sink,p,[base,drum],0,null);
  assert.equal(sink.output().meshes.length,0);
});

test('a surveyed stadium is built whole by the kit, as the game asks for it',()=>{
  const t=site(),b={...rectangle(200,160),kind:'stadium',height:30,minHeight:0};
  t.vectors.buildings=t.vectors.nearBuildings=[b];t.vectors.roads=[road([[-160,-110],[160,-110]])];t.vectors.pitches=[pitch];
  t.lidar={roofs:{[b.id]:{...survey(bowl),points:4440,eave:9,ridge:34,p95:30,flat:false,pitch:20,confidence:.9,axis:0,planes:[]}}};
  t.buildingPlan=planBuildings(t);
  assert.ok(t.buildingPlan.buildings[0].parts.solids.some(q=>q.seating?.seen),'its seats are read from the survey');
  const out=generateBuildings(t);
  assert.deepEqual(out.meta.errors,[]);
  assert.ok(Math.max(...out.meshes.map(m=>m.bounds[4]))>24);
});
