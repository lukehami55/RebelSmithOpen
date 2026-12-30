import test from 'node:test';
import assert from 'node:assert/strict';
import {CELL,approachOf,centred,createWay,gapOf,insideOf,inTheWay,pickBuilding,planApproach,startCell,terrain} from './approach.js';

const block=(x,z,w,d,height)=>({outer:[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]],height});
/** Houses everywhere but along the named streets. */
function town(height,streets) {
  const buildings=[];
  for (let z=-820;z<=820;z+=30) for (let x=-820;x<=820;x+=30) if (!streets.some(([ax,w])=>Math.abs(x-ax)<w/2+12)) buildings.push(block(x,z,24,24,height));
  return buildings;
}

test('it comes down the widest street when the town is close about it',()=>{
  const roads=[{points:[[0,-830],[0,830]],width:15},{points:[[-830,0],[830,0]],width:7}];
  const {path,length,from}=planApproach({roads,buildings:town(20,[[0,15]])});
  assert.equal(from,'street');
  assert.ok(length>600 && length<900,`${length}`);
  assert.ok(path.every(p=>Math.abs(p[0])<20),'along the avenue');
  assert.ok(Math.hypot(...path.at(-1))<90 && Math.hypot(...path.at(-1))>30,'it stops where it can reach the place');
});

test('between walls it keeps to the middle, and drifts there rather than steps',()=>{
  const line=Array.from({length:60},(_,k)=>[4+(k>40?2:0),-600+k*10]),walls=[block(-40,-300,44,600,60),block(40,-300,40,600,60)],way=centred(line,walls),middle=1;
  for (const [x,z] of way) if (z>-560 && z<-60) assert.ok(Math.abs(x-middle)<2.2,`${x} at ${z}`);
  for (let i=1;i<way.length;i++) assert.ok(Math.abs(way[i][0]-way[i-1][0])<3.2);
  assert.deepEqual(centred(line,[block(40,-300,40,600,9)]),line,'low houses do not push it aside');
  assert.ok(Math.hypot(way.at(-1)[0]-line.at(-1)[0],way.at(-1)[1]-line.at(-1)[1])<.01,'it ends where it did');
});

test('it wades ashore where there is water to come out of',()=>{
  const roads=[{points:[[0,-830],[0,830]],width:15}],water=[{outer:[[300,-840],[840,-840],[840,840],[300,840]]}];
  const plan=planApproach({roads,water});
  assert.equal(plan.from,'water');
  assert.ok(plan.path[0][0]>300);
});

test('it goes round a tower and over low houses, and any place has a way in',()=>{
  const tower=block(0,300,160,120,180),plan=planApproach({roads:[{points:[[0,-100],[0,830]],width:15}],buildings:[tower,block(0,-300,160,120,180),block(300,0,120,160,180),block(-300,0,120,160,180)]});
  for (const [x,z] of plan.path) for (const b of [[0,300,80,60],[0,-300,80,60],[300,0,60,80],[-300,0,60,80]]) assert.ok(Math.abs(x-b[0])>b[2]-9 || Math.abs(z-b[1])>b[3]-9,`${x},${z}`);
  const field=planApproach({});
  assert.ok(field.length>600);
  assert.equal(field.from,'land');
});

test('the way is walked evenly and faces where it goes',()=>{
  const way=createWay(planApproach({}).path);
  let last=way.at(0);
  for (let s=5;s<=way.length;s+=5) {
    const p=way.at(s);
    assert.ok(Math.abs(Math.hypot(p.x-last.x,p.z-last.z)-5)<.6);
    assert.ok(Math.abs(Math.hypot(p.dx,p.dz)-1)<1e-6);
    last=p;
  }
});

test('a house across the way is met where its wall is, one beside it keeps its distance',()=>{
  const stations=Array.from({length:60},(_,k)=>({s:k*6,x:0,z:k*6})),box=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
  const across=approachOf(stations,box(-6,120,6,134),9.2,0,127);
  assert.equal(across.gap,0);assert.ok(across.s>=110 && across.s<=120,String(across.s));
  const beside=approachOf(stations,box(20,200,34,214),10,27,207);
  assert.ok(Math.abs(beside.gap-20)<1.5);assert.ok(beside.s>=196 && beside.s<=216);
});

test('a way keeps its heading before its start and past its end',()=>{
  const w=createWay([[0,0],[0,100],[60,160]]);
  for (const [d,x,z] of [[-62,0,1],[0,0,1],[w.length+200,Math.SQRT1_2,Math.SQRT1_2]]) {const p=w.at(d);assert.ok(Math.hypot(p.dx-x,p.dz-z)<.01,`${d}: ${p.dx},${p.dz}`);}
});

test('past a town on a boulevard is not enough: it comes through the houses',()=>{
  const roads=[{points:[[0,-830],[0,830]],width:32}],buildings=town(7,[[0,32]]).filter(b=>Math.abs(b.outer[0][0])>40),{path}=planApproach({roads,buildings});
  assert.ok(inTheWay(path,buildings)>=8,`${inTheWay(path,buildings)}`);
  assert.ok(inTheWay(path,buildings)<50);
});

test('up a harbour to the very place is not enough either: it wades ashore and comes through the town',()=>{
  const harbour=[[-150,20],[150,20],[150,840],[-150,840]],buildings=town(7,[]).filter(b=>!b.outer.some(([x,z])=>Math.abs(x)<165 && z>5)),{path,from}=planApproach({water:[{outer:harbour}],buildings});
  assert.equal(from,'water');
  assert.ok(inTheWay(path,buildings)>=8,`${inTheWay(path,buildings)}`);
});

test('a click means the building it is on, or the nearest beside it, and never a shed',()=>{
  const shed=block(0,0,5,5,2.5),hall=block(30,0,40,40,30),tower=block(30,0,20,20,90),far=block(-60,0,30,30,12);
  assert.equal(pickBuilding([shed,hall,tower,far],25,3),tower,'the tallest of those it is on');
  assert.equal(pickBuilding([shed,hall,far]),hall,'beside it');
  assert.equal(pickBuilding([shed]),null);assert.equal(pickBuilding([far],40,0),null,'too far off');
});
test('the middle of a building is inside it, whatever its shape',()=>{
  const court=[[0,0],[60,0],[60,60],[0,60],[0,48],[48,48],[48,12],[0,12]],[x,z]=insideOf(court);
  assert.equal(gapOf(court,x,z),0);
  const [a,b]=insideOf(block(10,20,30,16,9).outer);assert.ok(Math.hypot(a-10,b-20)<1e-6);
});
test('it stops before the wall of the building it is after, near enough to strike it, however large that is',()=>{
  for (const [w,d] of [[20,20],[180,90]]) {
    const hall=block(0,0,w,d,30),{path,length}=planApproach({roads:[{points:[[0,-830],[0,830]],width:15}],buildings:[hall],rings:[hall.outer]}),gap=gapOf(hall.outer,...path.at(-1));
    assert.ok(gap>=26 && gap<40,String(gap));assert.ok(length>500,String(length));
    assert.ok(path.every(p=>gapOf(hall.outer,...p)>=26));
  }
});

test('it starts where the player puts it, as near to that as there can be a round, and comes by the streets from there',()=>{
  const roads=[{points:[[0,-830],[0,830]],width:15},{points:[[-830,0],[830,0]],width:15}],buildings=town(20,[[0,15]]).filter(b=>Math.abs(b.outer[0][1]+12)>20),hall=block(0,0,30,30,40),features={roads,buildings:[...buildings,hall],rings:[hall.outer]};
  for (const [x,z] of [[600,0],[0,-450],[-700,0],[0,330]]) {
    const plan=planApproach({...features,start:[x,z]}),[sx,sz]=plan.path[0];
    assert.ok(Math.hypot(sx-x,sz-z)<CELL*2,`${x},${z}: ${sx},${sz}`);
    assert.equal(plan.from,'street');
    assert.ok(plan.length>Math.hypot(x,z)-60 && plan.length<Math.hypot(x,z)*1.35,String(plan.length));
  }
  // The nearer the start the shorter the way.
  const far=planApproach({...features,start:[0,-740]}).length,near=planApproach({...features,start:[0,-330]}).length;
  assert.ok(far>near*1.8,`${far} ${near}`);
  // On the doorstep, on the very building or off the map: held to what a round can be.
  for (const start of [[0,-40],[0,0],[0,-4000]]) {const [x,z]=planApproach({...features,start}).path[0],d=Math.hypot(x,z);assert.ok(d>=285 && d<=775,`${start}: ${d}`);}
});
test('put into a house it starts beside it, and put into the water it comes out of the water',()=>{
  const {cost}=terrain({buildings:[block(400,0,60,60,40)]}),c=startCell([400,0],cost),n=Math.round(Math.sqrt(cost.length)),x=(c%n+.5)*CELL-n*CELL/2,z=((c-c%n)/n+.5)*CELL-n*CELL/2;
  assert.ok(gapOf(block(400,0,60,60,40).outer,x,z)>0,`${x},${z}`);
  const lake=[[420,-200],[700,-200],[700,200],[420,200]];
  assert.equal(planApproach({water:[{outer:lake}],start:[560,0]}).from,'water');
  assert.equal(planApproach({water:[{outer:lake}],start:[-560,0]}).from,'land');
});

test('wherever there is water enough it comes out of it, and a pond is not enough',()=>{
  // Basin before it, town a good way behind it.
  const basin=[[-840,30],[840,30],[840,840],[-840,840]],buildings=town(7,[]).filter(b=>b.outer.every(([,z])=>z<-300));
  assert.equal(planApproach({water:[{outer:basin}],buildings}).from,'water');
  const pond=[[-20,740],[20,740],[20,775],[-20,775]];
  assert.notEqual(planApproach({water:[{outer:pond}],buildings:town(7,[])}).from,'water');
});
