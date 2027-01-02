import test from 'node:test';
import assert from 'node:assert/strict';
import {boundsOf} from '../recreation/geometry.js';
import {fallRock,fallSheets,fallsOf,landings,stretches,whiteAt} from './falls.js';
import {whiten} from './surface.js';
import {clearOf} from './brink.js';
import {farLevel} from './far.js';
import {waterLevels} from './levels.js';
import {barriers,fallsInSurvey,lineOf,mappedSteps,weld} from './steps.js';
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

test('a stretch of a line never runs across a corner of it',()=>{
  const list=stretches([[0,0],[7,0],[7,9]],4);
  assert.ok(list.some(p=>p.x===7 && p.z===0));
  assert.ok(list.every((p,i)=>!i || Math.hypot(p.x-list[i-1].x,p.z-list[i-1].z)<6));
  assert.equal(stretches([[0,0],[5,.1],[10,0],[15,.1]],4).length,5,'a slight bend is none');
});

test('over rock the sheet is broken: thick and thin, one edge where two pieces meet, rock behind it, its open ends turned down',()=>{
  const plan={found:[[[0,0],[0,8]],[[0,8],[2,16]],[[2,16],[2,24]]],distance:()=>-9,level:x=>x<1?106:100},tile={vectors:{},padded:[-99,-99,99,99]},falls=fallsOf(tile,plan),box=[-50,-50,50,50];
  assert.equal(falls.length,3);
  assert.deepEqual(falls.map(f=>f.free.filter(Boolean).length).sort(),[0,1,1]);
  const s=fallSheets(falls,box,{beside:()=>103}),rock=fallRock(falls,box,null);
  const full=s.pour.filter((_,i)=>i%5===3),since=s.pour.filter((_,i)=>i%5===2),foot=s.pour.filter((_,i)=>i%5===4);
  assert.ok(Math.max(...full)-Math.min(...full)>.1,'some of it is thin, some thick');
  assert.ok(since.every((v,i)=>v>=0 && v<=foot[i]+1e-9) && Math.abs(foot[0]-Math.sqrt(6/4.9))<1e-9,'it falls as long as six metres take');
  // Row by row: the last column of a piece is the first of the next.
  const rows=falls.map(f=>{const q=fallSheets([f],box,{beside:()=>103}),n=q.y.length/9;return [0,1,2,3,4,5,6,7,8].map(r=>{const at=c=>[q.p[(r*n+c)*2],q.y[r*n+c],q.p[(r*n+c)*2+1]];return [at(f.free[0]?1:0),at(n-1-(f.free[1]?1:0))];});}),apart=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
  assert.ok([0,1,2,3,4,5,6,7,8].every(r=>[[0,1],[1,2],[1,0],[2,1]].filter(([i,j])=>apart(rows[i][r][1],rows[j][r][0])<.1).length===2));
  for (const [p,y,i] of [[s.p,s.y,s.i],[rock.position.filter((_,k)=>k%3!==1),rock.position.filter((_,k)=>k%3===1),rock.index]]) {
    assert.ok(y.every(Number.isFinite) && Math.max(...y)<107 && Math.min(...y)>98);
    // The drop faces down the river and up, wherever it is not a turned-down end.
    let up=0;
    for (let k=0;k<i.length;k+=3) {const v=[0,1,2].map(q=>[p[i[k+q]*2],y[i[k+q]],p[i[k+q]*2+1]]),u=v[1].map((q,j)=>q-v[0][j]),w=v[2].map((q,j)=>q-v[0][j]);if (u[2]*w[0]-u[0]*w[2]>-1e-6) up++;}
    assert.ok(up>i.length/3*.8,`${up} of ${i.length/3}`);
  }
});

test('a brook falls in threads no wider than itself and a little fan, its sides thinned out to rock',()=>{
  const make=slim=>{const plan={found:[Object.assign([[0,-1.2],[0,1.2]],{slim})],distance:()=>-1,level:x=>x<0?108:100},falls=fallsOf({vectors:{},padded:[-99,-99,99,99]},plan),s=fallSheets(falls,[-50,-50,50,50],{beside:()=>100});return {s,rock:fallRock(falls,[-50,-50,50,50],null)};};
  const wide=({p},keep=()=>true)=>{const z=p.filter((_,i)=>i%2 && keep(i>>1));return Math.max(...z)-Math.min(...z);},a=make(true),b=make(false);
  assert.ok(wide(a.s)<2.4+2*(1.3+.1),`${wide(a.s)}`);assert.ok(wide(a.s,i=>a.s.y[i]>107)<3.6);assert.ok(wide(b.s)>8);
  // What stands past the ends holds no water, of a brook and of a river alike.
  for (const {s} of [a,b]) {const z=s.p.filter((_,i)=>i%2),far=Math.max(...z);assert.ok(s.y.every((_,i)=>s.p[i*2+1]<far-.01 || s.pour[i*5+3]<0));}
  assert.ok(new Set(a.s.pour.filter((_,i)=>i%5===3).map(v=>v.toFixed(1))).size>5,'thick and thin');
  assert.ok(wide({p:a.rock.position.filter((_,i)=>i%3!==1)})>8,'rock reaches past it');
});
test('a brook comes down over the ledges of the survey, one short drop after another, rock under each',()=>{
  const slim={x:0,z:0},level=x=>x<0?109:100,ground=x=>x<-1?109:x<2?106:x<6?103:100,plan={found:[Object.assign([[0,-1.2],[0,1.2]],{slim})],distance:()=>-1,level};
  for (const [rawHeight,many] of [[ground,3],[x=>Math.max(100,Math.min(109,108-x*1)),2]]) {
    const tile={vectors:{},padded:[-99,-99,99,99],rawHeight},falls=fallsOf(tile,{...plan}),[f]=falls;
    assert.ok(f.steps.length>=many && f.steps[0].top===109 && f.steps.at(-1).foot===100,JSON.stringify(f.steps));
    assert.ok(f.steps.every((s,i)=>s.top>s.foot && (!i || s.u>f.steps[i-1].u && s.top<=f.steps[i-1].foot+1e-9)));
    const s=fallSheets(falls,[-50,-50,50,50],{beside:()=>100}),rock=fallRock(falls,[-50,-50,50,50],null),rows=3+5*(f.steps.length-1)+3,across=s.y.length/(1+5*f.steps.length);
    assert.ok(Number.isInteger(across) && rows>0 && [...s.y,...s.p,...rock.position].every(Number.isFinite));
    // Down the middle of it the water only goes down and out, its time only on.
    const c=across>>1,col=Array.from({length:1+5*f.steps.length},(_,r)=>r*across+c);
    for (let r=2;r<col.length;r++) {const a=col[r-1],b=col[r];assert.ok(s.y[b]<=s.y[a]+.35 && s.p[b*2]>=s.p[a*2]-.4 && s.pour[b*5+2]>=s.pour[a*5+2]-1e-9);}
  }
});
test('the white a fall sends down the river is the same from either side of a tile border',()=>{
  const plan={found:[[[238,0],[238,8]],[[238,8],[238,16]]],distance:()=>-9,level:x=>x<238?108:100},falls=fallsOf({vectors:{},padded:[-99,-99,400,99]},plan),far=falls.map(f=>({...f,x:f.x-14}));
  for (const list of [falls,far]) for (const z of [2,8,13]) assert.ok(Math.abs(whiteAt(list,256,z,[0,0,256,256])-whiteAt(list,256,z,[256,0,512,256]))<1e-9);
  assert.ok(whiteAt(falls,250,8,[0,0,256,256])>.7);
  assert.equal(whiteAt(far,262,8,[256,0,512,256]),whiteAt([],0,0),'what a neighbour cannot see it does not whiten');
});

test('nobody keeps a boat in the last stretch above a fall, nor in the white of it below',()=>{
  const plan={found:[[[0,0],[0,8]],[[0,8],[0,16]]],distance:()=>-9,level:x=>x<0?106:100},{brinks}=fallsOf({vectors:{},padded:[-99,-99,99,99]},plan);
  assert.ok(clearOf(brinks,-10,8)<0 && clearOf(brinks,-50,8)<0 && clearOf(brinks,-75,8)>0,'above');
  assert.ok(clearOf(brinks,10,8)<0 && clearOf(brinks,40,8)>0,'below');
  assert.equal(clearOf([],0,0),Infinity);
});

test('a line that rock breaks is joined, and runs on while the water beside it still stands at two heights',()=>{
  // Upper water west, lower east, a line of nodes between; one of them reads a rock.
  const size=30,raw=new Float32Array(size*size),use=new Uint8Array(size*size).fill(1),at=(c,r)=>[c*8,r*8];
  for (let r=0;r<size;r++) for (let c=0;c<size;c++) raw[r*size+c]=c<15?108:100;
  const whole=fallsInSurvey({raw,use,size,at,near:()=>false}),length=l=>l.reduce((q,[a,b])=>q+Math.hypot(a[0]-b[0],a[1]-b[1]),0);
  assert.ok(length(whole)>140);
  // Only from row 12 to 17 is there a fall to see; the ends lie where it still is as high.
  const part=fallsInSurvey({raw,use,size,at,near:(x,z)=>z<96 || z>136}),z=part.flat().map(p=>p[1]);
  assert.ok(Math.min(...z)<92 && Math.max(...z)>140,`${Math.min(...z)} ${Math.max(...z)}`);
  assert.deepEqual(fallsInSurvey({raw,use,size,at,near:(x,z)=>z<96 || z>104}),[],'one piece alone is none');
});

test('water that comes down steeply past the end of a fall is white, but not on the tile\'s edge nor where it is level',()=>{
  const position=new Float32Array([0,8,10, 1,0,10, 1,0,12, 20,0,10, 20,0,20, 30,0,10]),motion=new Float32Array(24);
  whiten(position,motion,[0,1,2,3,4,5],0,6,[0,0,50,50]);
  assert.deepEqual([0,1,2,3,4,5].map(i=>motion[i*4+2]>3),[false,true,true,false,false,false]);
});

test('the spray cone below a high fall is not water: the pool lies level at its foot, and the upper river stays up',()=>{
  // Upper river at 150 m west of x=100, pool at 100; between them the survey fills in a slope that only dies out 50 m on.
  const side=193,heights=new Float32Array(side*side),mask=new Uint8Array(side*side).fill(3),far=x=>x<100?150:x<116?150-(x-100)*2:Math.max(100,118-(x-116)*.35);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) heights[j*side+i]=far(-64+i*2);
  const l=waterLevels({bounds:[-64,-64],side,step:2,heights},mask,mask,{rivers:new Set([3]),falls:new Set([3])});
  assert.ok(l.found.length>0);
  assert.ok(Math.abs(l.sample(60,128)-150)<.5,`upper river ${l.sample(60,128)}`);
  assert.ok(l.sample(128,128)<heights[96*side+96]-5,`foot ${l.sample(128,128)}, survey ${heights[96*side+96]}`);
});

test('a ledge in the pool below a mapped weir, and a rock in it, are not the upper river',()=>{
  // Upper river at 118 m west of the weir at x=100, pool at 103; a ledge at 115 along its foot and a rock at 114 further out.
  const side=193,heights=new Float32Array(side*side),mask=new Uint8Array(side*side).fill(3);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) {const x=-64+i*2,z=-64+j*2;heights[j*side+i]=x<100?118:x<124 || Math.hypot(x-168,z-128)<5?115:103;}
  const l=waterLevels({bounds:[-64,-64],side,step:2,heights},mask,mask,{bars:barriers([[[100,-70],[100,330]]]),rivers:new Set([3]),falls:new Set([3])});
  for (let z=40;z<=220;z+=4) for (let x=104;x<=200;x+=4) assert.ok(l.sample(x,z)<106,`${x},${z} ${l.sample(x,z)}`);
  assert.ok(Math.abs(l.sample(90,128)-118)<.5);
});

test('a weir at the edge of a high fall is drawn as water over rock, an ordinary one as its own smooth sheet',()=>{
  const drawn=drop=>{const works=[{kind:'weir',width:0,points:[[60,128],[100,128]],box:[60,128,100,128]}],tile={vectors:{works},padded:[-64,-64,320,320],bounds:[0,0,256,256]};return fallsOf(tile,{distance:()=>-20,level:(x,z)=>z<128?100+drop:100});};
  const low=drawn(2),high=drawn(25);
  assert.ok(low.length>10 && low.every(f=>!f.wild && !f.full));
  assert.ok(high.length>10 && high.every(f=>f.wild && f.full && f.wet.length===2));
  const sheets=fallSheets(high,[0,0,256,256]);
  assert.ok(Number.isFinite(sheets.pour[0]) && Number.isNaN(fallSheets(low,[0,0,256,256]).pour[0]));
});

test('two stretches of a crest that miss each other by a little are joined, and nothing is seen through the joint',()=>{
  const made=()=>[[[0,0],[8,0]],[[8.15,.1],[16,0]],[[16,0],[24,2]],[[30,2],[38,2]]],open=made(),shut=weld(made());
  assert.ok(!barriers(open).parts(8.05,-4,8.1,4) && barriers(shut).parts(8.05,-4,8.1,4));
  assert.deepEqual(shut[0][1],shut[1][0]);
  assert.deepEqual(shut[3],open[3]);
  assert.deepEqual([shut[1][1],shut[2]],[open[1][1],open[2]]);
  const other=weld(made().reverse().map(([a,b])=>[b,a]));
  assert.deepEqual(other[3][0],shut[0][1]);
});

test('past an open end the sheet that lies low is water that has fallen, not the clear edge',()=>{
  const works=[{kind:'weir',width:0,points:[[60,128],[100,128]],box:[60,128,100,128]}],tile={vectors:{works},padded:[-64,-64,320,320],bounds:[0,0,256,256]};
  const falls=fallsOf(tile,{distance:()=>-20,level:(x,z)=>z<128?125:100}),s=fallSheets(falls,[0,0,256,256],{beside:x=>x<60 || x>100?103:100});
  let low=0;
  s.y.forEach((y,i)=>{const x=s.p[i*2];if ((x<59 || x>101) && y<110) {low++;assert.ok(s.pour[i*5+2]>1.5,`${s.pour[i*5+2]}`);}});
  assert.ok(low>6,`${low}`);
});

/** Water everywhere, as high as surface(x,z), surveyed every two metres; bars: mapped lines. */
function leveled(surface,bars=null) {
  const side=193,heights=new Float32Array(side*side),mask=new Uint8Array(side*side).fill(3);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) heights[j*side+i]=surface(-64+i*2,-64+j*2);
  return waterLevels({bounds:[-64,-64],side,step:2,heights},mask,mask,{bars:bars && barriers(bars),rivers:new Set([3]),falls:new Set([3])});
}
/** The river's height a little above its edge, every 4 m along it. */
const lipOf=(l,lo,hi,away=3)=>l.found.filter(([a,b])=>a[1]>lo && b[1]>lo && a[1]<hi && b[1]<hi).map(([a,b])=>{
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,d=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/d*away,nz=(a[0]-b[0])/d*away;
  return Math.max(l.sample(x+nx,z+nz),l.sample(x-nx,z-nz));
});

test('a wide fall has one lip: level all along, though the survey rounds its edge off more in one place than in another',()=>{
  const l=leveled((x,z)=>{const w=10+8*Math.sin(z/17)**2,t=Math.max(0,Math.min(1,(x-96)/w));return 150-50*t;}),lip=lipOf(l,0,250);
  assert.ok(lip.length>20);
  assert.ok(Math.max(...lip)-Math.min(...lip)<.5 && Math.abs(lip[0]-150)<.5,`${Math.min(...lip)} ${Math.max(...lip)}`);
});

test('the ledge between a weir and the fall below it is river to its edge, not pool',()=>{
  // A weir at x=60 with 3 m of drop, then 44 m of river at 117, then 75 m down over some 12 m.
  const l=leveled(x=>x<60?120:x<104?117:Math.max(42,117-(x-104)*6.2),[[[60,-70],[60,330]]]);
  for (let z=20;z<=230;z+=6) for (let x=64;x<=100;x+=4) assert.ok(Math.abs(l.sample(x,z)-117)<.6,`${x},${z} ${l.sample(x,z)}`);
  assert.ok(Math.abs(l.sample(50,128)-120)<.5);
});

test('of two falls one below the other each keeps a lip of its own',()=>{
  const l=leveled(x=>x<90?109:x<130?104:96),at=x=>l.sample(x,128);
  assert.ok(Math.abs(at(72)-109)<.5 && Math.abs(at(108)-104)<.5 && Math.abs(at(118)-104)<.5 && Math.abs(at(144)-96)<.5,`${at(72)} ${at(108)} ${at(118)} ${at(144)}`);
});
