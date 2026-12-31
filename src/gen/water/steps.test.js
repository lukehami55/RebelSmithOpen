import test from 'node:test';
import assert from 'node:assert/strict';
import {boundsOf} from '../recreation/geometry.js';
import {fallSheets,fallsOf,landings,whiteAt} from './falls.js';
import {farLevel} from './far.js';
import {waterLevels} from './levels.js';
import {barriers,lineOf,mappedSteps} from './steps.js';
import {freshBays,holdStill,placesOf,surveyedLevel} from './still.js';

// A river 60 m wide falling 5 m, as a survey has it: a slope 24 m wide.
const window=(w,n)=>{const side=193,heights=new Float32Array(side*side);for (let j=0;j<side;j++) for (let i=0;i<side;i++) heights[j*side+i]=100+5*Math.max(0,Math.min(1,(12-(w+i*2-130))/24));return {bounds:[w,n],side,step:2,heights};};
const wet=(w,n,kind=3)=>{const m=new Uint8Array(193*193);for (let j=0;j<193;j++) for (let i=0;i<193;i++) m[j*193+i]=Math.abs(n+j*2-130)<30?kind:0;return m;};
const levels=(w,n,bars)=>{const mask=wet(w,n);return waterLevels(window(w,n),mask,mask,{bars,rivers:new Set([3])});};

test('water stands level on both sides of a mapped weir and steps at it, not on a slope',()=>{
  const bars=barriers([[[130,90],[130,170]]]),plain=levels(-64,-64,null),l=levels(-64,-64,bars);
  const between=y=>y>100.5 && y<104.5,across=Array.from({length:41},(_,i)=>110.5+i);
  assert.ok(across.some(x=>between(plain.sample(x,130))),'without the line it is a slope');
  assert.ok(!across.some(x=>between(l.sample(x,130))));
  for (const x of [90,110,122,129]) assert.ok(Math.abs(l.sample(x,130)-105)<.2,`above at ${x}: ${l.sample(x,130)}`);
  for (const x of [131,138,150,170]) assert.ok(Math.abs(l.sample(x,130)-100)<.2,`below at ${x}: ${l.sample(x,130)}`);
});

test('two tiles made alone have one level along the edge they share, step and all',()=>{
  const bars=barriers([[[230,90],[250,170]]]),a=levels(-64,-64,bars),b=levels(192,-64,bars);
  for (let z=100;z<=160;z+=3) assert.ok(Math.abs(a.sample(256,z)-b.sample(256,z))<1e-4,`at ${z}`);
});

test('a weir that stops short of the bank is run on to it; one drawn as an area is read by its middle',()=>{
  const dry=(x,z)=>Math.abs(z)<30,[line]=mappedSteps({padded:[-100,-100,100,100],vectors:{works:[{kind:'weir',points:[[0,-24],[0,24]],box:[0,-24,0,24]}]}},dry);
  assert.ok(line[0][1]<=-30 && line.at(-1)[1]>=30);
  const f=lineOf({kind:'dam',outer:[[0,0],[80,0],[80,6],[0,6]],box:[0,0,80,6]});
  assert.deepEqual(f.points.map(p=>p.map(Math.round)).sort((a,b)=>a[0]-b[0]),[[0,3],[80,3]]);
  assert.equal(Math.round(f.width),6);
  assert.equal(lineOf({kind:'dam',outer:[[0,0],[30,0],[30,30],[0,30]],box:[0,0,30,30]}),null);
});

test('a falling sheet runs from the upper water to the lower, and whitens it where it lands',()=>{
  const fall={x:10,z:10,dx:0,dz:1,l:2,high:103,low:100,half:.7,o:-1,run:1.2,turn:[0,0],tops:[103,103],feet:[100,100]},s=fallSheets([fall],[0,0,256,256]);
  assert.ok(Math.max(...s.y)<103.1 && Math.min(...s.y)<100 && Math.min(...s.y)>99.7);
  assert.ok(s.p.filter((v,i)=>!(i%2)).every(x=>x>8.5),'it falls to one side');
  assert.ok(whiteAt([fall],12,10)>1 && whiteAt([fall],8,10)===0 && whiteAt([fall],40,10)===0);
  // Seen from above and from below the fall, whichever way it runs.
  for (const o of [1,-1]) {
    const {p,y,i}=fallSheets([{...fall,o}],[0,0,256,256]),v=k=>[p[k*2],y[k],p[k*2+1]];
    for (let k=0;k<i.length;k+=3) {const [a,b,c]=[0,1,2].map(q=>v(i[k+q])),u=b.map((q,j)=>q-a[j]),w=c.map((q,j)=>q-a[j]);assert.ok(u[2]*w[0]-u[0]*w[2]>0,`faces down, ${o}`);}
  }
  assert.equal(fallSheets([fall],[256,0,512,256]),null);
  assert.ok(landings([fall])[0].every(([x])=>x>10));
});

test('a lake takes the level most of the survey has for it',()=>{
  const flat=Array(80).fill(50);
  assert.equal(surveyedLevel([...flat,51,52,53,51.5]),50);
  // Two days' surveys: the larger part's. Two waters in one survey: none.
  assert.equal(surveyedLevel([...flat,...Array(30).fill(51.4)],[],{from:[...flat.map(()=>0),...Array(30).fill(1)]}),50);
  assert.equal(surveyedLevel([...flat,...Array(30).fill(57)]),null);
});

test('a reservoir flown when it was low stands at its mapped shore; a lake below steep banks does not',()=>{
  const wetAt=[...Array(50).fill(40),...Array.from({length:40},(_,i)=>40.6+i*.08)],shore=Array.from({length:60},(_,i)=>43.8+(i%5)*.12);
  assert.ok(Math.abs(surveyedLevel(wetAt,shore)-43.9)<.15);
  assert.equal(surveyedLevel(wetAt,shore,{dug:true}),40);
  assert.equal(surveyedLevel(Array(90).fill(40),Array.from({length:60},(_,i)=>40.5+(i%12)*.6)),40);
  assert.equal(surveyedLevel(Array(90).fill(40),Array(60).fill(42)),40,'a wall all round');
});

test('two neighbours hold a lake at one level, whatever their own ground says',()=>{
  const ring=[[-40,-40],[300,-40],[300,300],[-40,300]],size=49,level=v=>({values:new Float32Array(size*size).fill(v),size}),a=level(10),b=level(11.7),body=[{outer:ring,holes:[],box:boundsOf(ring),level:10.2,firm:true}];
  holdStill(a,[-64,-64],8,body);holdStill(b,[192,-64],8,body);
  for (let j=8;j<40;j++) assert.equal(a.values[j*size+40],b.values[j*size+8]);
  // The water below a dam on the lake's edge keeps its own.
  const low=level(4),bars=barriers([[[302,-60],[302,310]]]);
  holdStill(low,[192,-64],8,body,bars);
  assert.equal(low.values[20*size+14],4);
});

test('a bay of an inland lake is a lake, one of the sea is not',()=>{
  const at=y=>({bounds:[0,0],side:65,step:2,heights:new Float32Array(65*65).fill(y)}),bay=()=>({kind:'bay',outer:[[0,0],[120,0],[120,120],[0,120]],holes:[],box:[0,0,120,120]});
  const inland=bay(),sea=bay();
  freshBays([inland],at(177));freshBays([sea],at(-1.6));
  assert.deepEqual([inland.kind,sea.kind],['lake','bay']);
});

test('the places a lake is read at are its own, and a cut between map tiles is no shore',()=>{
  const left={outer:[[0,0],[200,0],[200,200],[0,200]],holes:[]},right={outer:[[200,0],[400,0],[400,200],[200,200]],holes:[]},p=placesOf({parts:[left,right],box:[0,0,400,200]});
  assert.ok(p.wet.length>40);
  assert.ok(p.edge.length>50 && p.edge.every(([x])=>Math.abs(x-200)>1));
});

test('a river flown at low tide meets the sea level; a pond below it is left where it is',()=>{
  const heights=new Float32Array(193*193).fill(-1.5),mask=new Uint8Array(193*193).fill(3),options={sea:.05,salt:new Set([7]),rivers:new Set([3]),still:new Set([1])};
  assert.ok(Math.abs(waterLevels({bounds:[0,0],side:193,step:2,heights},mask,mask,options).sample(150,150)-.05)<.01);
  const rough=heights.map((v,i)=>-1.5+(i%3)*.8),pond=new Uint8Array(193*193).fill(1);
  assert.ok(waterLevels({bounds:[0,0],side:193,step:2,heights:rough},pond,pond,options).sample(150,150)<-.8);
});

test('a fall nobody mapped is found in the survey, the same from either tile; a steep reach is not one',()=>{
  // Its banks stand 3 m over it.
  const l=(w,n,dem=window(w,n),over=3)=>{const mask=wet(w,n);dem.heights.forEach((y,k)=>{if (!mask[k]) dem.heights[k]=y+over;});return waterLevels(dem,mask,mask,{rivers:new Set([3]),falls:new Set([3])});},a=l(-64,-64);
  assert.ok(a.found.length>=6 && a.found.flat().every(p=>Math.abs(p[0]-130)<5),JSON.stringify(a.found[0]));
  for (const x of [100,120,138,160]) assert.ok(Math.abs(a.sample(x,130)-(x<130?105:100))<.25,`${x}: ${a.sample(x,130)}`);
  const b=l(-64,64);
  for (let x=80;x<180;x+=4) assert.ok(Math.abs(a.sample(x,128)-b.sample(x,128))<1e-4);
  const steep=window(-64,-64);
  for (let j=0;j<193;j++) for (let i=0;i<193;i++) steep.heights[j*193+i]=120-i*2*.04;
  assert.equal(l(-64,-64,steep).found.length,0);
  assert.equal(l(-64,-64,window(-64,-64),.3).found.length,0,'a strip of low bank mapped as water');
});

test('a bank between two waters is no fall',()=>{
  const dem=window(-64,-64),mask=wet(-64,-64);
  for (let j=0;j<193;j++) for (let i=0;i<193;i++) if (Math.abs(i*2-64-130)<9) dem.heights[j*193+i]=107;
  assert.equal(waterLevels(dem,mask,mask,{rivers:new Set([3]),falls:new Set([3])}).found.length,0);
});

test('a reservoir flown when it was low has its shore level from afar too; a full one is as it was',()=>{
  const cells=[...Array(50).fill(40),...Array.from({length:40},(_,i)=>40.6+i*.08)].map((y,i)=>[i*16,0,y]),shore=Array.from({length:60},(_,i)=>43.8+(i%5)*.12);
  assert.ok(Math.abs(farLevel(cells,'lake',-90,shore).flat-43.9)<.15);
  assert.equal(farLevel(cells.map(c=>[c[0],0,40]),'lake',-90,shore.map(y=>y-3.5)).flat,40);
});

test('where a weir bends its falling sheet has neither a gap nor an overlap',()=>{
  const works=[{kind:'weir',width:0,points:[[60,100],[100,100],[128,128]],box:[60,100,128,128]}],tile={vectors:{works},padded:[-64,-64,320,320]};
  for (const flip of [1,-1]) {
    const plan={distance:()=>-20,level:(x,z)=>((x<100?z>100:z-100>x-100)?1:-1)*flip>0?103:101},falls=fallsOf(tile,plan),k=falls.findIndex(f=>Math.abs(f.dz)>.1),{p}=fallSheets(falls,[0,0,256,256]);
    // The last points of the piece before the bend are the first of the piece after it.
    for (let r=0;r<6;r++) {const a=((k-1)*12+r*2+1)*2,b=(k*12+r*2)*2;assert.ok(Math.hypot(p[a]-p[b],p[a+1]-p[b+1])<.08);}
  }
});
