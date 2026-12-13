import test from 'node:test';
import assert from 'node:assert/strict';
import {pairedYellow,centreLine} from './marking-rules.js';
import {openFrontage} from './network.js';
import {stopLine} from './control.js';
import {yieldPaint} from './turn-paint.js';
import {approachStations} from './sections.js';
import {roundReturn} from '../ground/regions.js';
import {readRoad} from '../streetscape/read-road.js';

const edge={cls:'secondary',rank:6,lanes:[1,1],half:5,laneWidth:3.4,rural:true,
  length:100,points:[[0,0],[100,0]],streetTags:{},facts:{tags:{}}};

test('a long two-lane farm road needs sustained field evidence and respects mapped walks',()=>{
  const e={...edge,rural:false,curbed:true,density:1.16,length:600,points:[[0,0],[600,0]],planned:true,laneSpec:[{kind:'lane'},{kind:'lane'}]};
  const field={box:[0,15,600,150],outer:[[0,15],[600,15],[600,150],[0,150]]};
  const walk={...e,streetTags:{sidewalk:'both'}},suburb={...e,density:2.5};
  openFrontage([e],[{...field,holes:[[[20,20],[460,20],[460,70],[20,70]]]}]);
  assert.ok(!e.rural);
  const kerb={...e,facts:{hpms:{shoulderType:7}}},bike={...e,laneSpec:[...e.laneSpec,{kind:'bike'}]};
  openFrontage([e,walk,suburb,kerb,bike],[field]);
  assert.ok(kerb.curbed && bike.curbed);
  assert.ok(e.rural && !e.curbed && walk.curbed && suburb.curbed);
});

test('repeated paired yellow upgrades a silent rural line only',()=>{
  const yellow=[220,180,60],grey=[103,109,111];
  const im={color:(x,z)=>Math.abs(Math.abs(z)-.16)<.08?yellow:grey};
  assert.ok(pairedYellow(edge,im));
  assert.equal(centreLine(edge,7),'dash');
  assert.equal(centreLine({...edge,pairedYellow:true},7),'double');
  for (const t of [{oneway:true},{facts:{tags:{divider:'dashed'}}},{facts:{tags:{overtaking:'yes'}}}])
    assert.ok(!pairedYellow({...edge,...t},im));
  assert.ok(!pairedYellow(edge,{color:()=>yellow}));
  assert.ok(!pairedYellow(edge,{color:(x,z)=>x<65?im.color(x,z):grey}));
});

test('an isolated farm frontage borrows the two open verges without overriding mapped paths or accesses',()=>{
  const a={edges:[]},b={edges:[]};
  const e={...edge,a,b,rural:false,curbed:true,density:1.1};
  a.edges.push({edge:{...edge,b:a,points:[[-80,0],[0,0]]}});
  b.edges.push({edge:{...edge,a:b,points:[[100,0],[190,0]]}});
  const walk={...e,streetTags:{'sidewalk:right':'separate'}};
  openFrontage([e,walk]);
  assert.ok(e.rural && !e.curbed && !walk.rural && walk.curbed);
  b.edges.push({edge:{service:'driveway'}});
  const drive={...walk,streetTags:{}};
  openFrontage([drive]);
  assert.ok(!drive.rural);
});

test('yield teeth separate from a setback pedestrian crossing, leaving the original vehicle wait point',()=>{
  const ring={roundabout:true,streetTags:{junction:'roundabout'},half:2.8};
  const a={edges:[{edge:ring}]},e={...edge,a,roundApproach:true};
  const arm=(s,k=0)=>stopLine({edge:e,end:'a',out:true,control:'yield',trim:3,line:{s,k},crosswalk:true},[]);
  const wide=arm(13);
  assert.equal(wide.yieldStation,4.3);
  assert.ok(yieldPaint(wide));
  assert.ok(wide.stop>15);
  assert.equal(arm(7).yieldStation,undefined);
  assert.equal(arm(9,.5).yieldStation,undefined);
  assert.ok(roundReturn([{edge:ring},{edge:ring},{edge:e}])>3);
  assert.equal(roundReturn([{edge:ring},{edge:ring},{edge:{...e,length:6}}]),1.55);
  delete ring.streetTags;
  assert.equal(arm(13).yieldStation,undefined);
  assert.ok(!yieldPaint(arm(13)));
});

test('cycle separators require supported hardware and room on the correct side',()=>{
  const band=(part,buffer='.6')=>readRoad({},edge,{'cycleway:left':'track','cycleway:both:buffer':buffer,
    'cycleway:left:separation':part},true)[0];
  assert.equal(band('bollard').side,1);
  assert.equal(band('bollard').separator,'bollard');
  assert.equal(band('kerb').separator,'kerb');
  for (const value of ['grass_verge','paint','no','temporary',undefined]) assert.equal(band(value).separator,'');
  assert.equal(band('kerb','0').separator,'');
});

test('one upstream repeat fits an established arrow pitch, never a taper or a map split',()=>{
  const e={leftHeads:[18,39,60]},run={length:120,parts:[{length:120}]};
  const fit=last=>approachStations(run,e,{side:-1},18,last,5);
  assert.deepEqual(fit(90),[18,39,60,81]);
  assert.deepEqual(fit(78),e.leftHeads);
  run.parts=[{length:36},{length:84}];
  assert.deepEqual(fit(90),e.leftHeads);
});
