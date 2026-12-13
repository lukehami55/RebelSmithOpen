import test from 'node:test';
import assert from 'node:assert/strict';
import {pointAt} from '../../core/line.js';
import {Space} from '../../world/clearance.js';
import {Sink} from '../buildings/mesh.js';
import {Placer} from './place.js';
import {medianMarker,stopSite} from './signals.js';
import {roadNames} from './names.js';
import {contactLines} from './contact.js';
import {lampFrontage} from './index.js';

function site(surfaceAt=()=> 'ground') {
  const tile={bounds:[0,0,120,120],height:()=>0,surfaceAt,vectors:{}};
  tile.space=new Space(tile);
  return new Placer(tile);
}

test('the raised nose carries one approach-facing marker only with a full clear setback',()=>{
  const put=site((x,z)=>x<31 || z>56?'road':'court'),{tile}=put;
  const body={box:[31,53,90,56],outer:[[31,53],[90,53],[90,56],[31,56]],fill:'concrete'};
  tile.medianPlan={bodies:[body]};
  const edge={oneway:true,rank:5,length:80,half:4,lanes:[2,0],laneWidth:3.25,points:[[25,60],[105,60]]};
  const arm={edge,out:true,leaves:true,trim:6};
  const marker=()=>medianMarker(tile,arm,put);
  const {spot,yaw}=marker();
  assert.ok(spot[0]>31 && spot[0]<34 && spot[1]<56);
  assert.ok(Math.sin(yaw)<-.99 && Math.cos(yaw)>0);
  body.paint=true;
  assert.equal(marker(),null);
  body.paint=false;
  body.holes=[[[30,53],[34,53],[34,56],[30,56]]];
  assert.equal(marker(),null);
  body.holes=[];
  const sink=new Sink();
  roadNames(tile,sink,put).keepRight(spot,yaw);
  assert.equal(put.colliders.length,1);
  assert.ok(sink.output().meshes.length);
  assert.equal(marker(),null);
  const blocked=site(tile.surfaceAt);
  blocked.tile.medianPlan=tile.medianPlan;
  blocked.space.claim('queue',{x:32,z:55,r:3});
  assert.equal(medianMarker(blocked.tile,arm,blocked),null);
});

test('a stop steps back from the landing and faces the outer lane, including a reverse approach',()=>{
  const put=site((x,z)=>Math.abs(z-60)<4?'road':'ground');
  put.space.claim('queue',{x:47,z:55,r:1});
  const edge={points:[[40,60],[90,60]],lanes:[1,1],length:50,laneWidth:3.2,half:4};
  const at=d=>pointAt(edge.points,d);
  for (const out of [true,false]) {
    const {spot,yaw}=stopSite({edge,trim:5,out},at,put);
    assert.ok(spot[1]<56 && spot[0]>=46 && spot[0]<52);
    const x=66.6-spot[0],z=58.25-spot[1];
    assert.ok((Math.sin(yaw)*x+Math.cos(yaw)*z)/Math.hypot(x,z)>.999);
  }
});

test('a short mapped trolley branch shares a cross-span and suspends both pairs on grade',()=>{
  const put=site((x,z)=>Math.abs(z-60)<5?'road':'sidewalk'),{tile}=put;
  tile.height=(x,z)=>z*.05;
  const edge={points:[[40,60],[58,60]],half:5,facts:{}};
  contactLines(tile,put,[edge]);
  assert.equal(put.rows.packets().length,0);
  edge.facts.trolley=true;
  contactLines(tile,put,[edge]);
  const packets=Object.fromEntries(put.rows.packets().map(q=>[q.kind,q]));
  assert.equal(packets['wire.span'].count,1);
  assert.equal(packets['pole.catenary'].count,2);
  assert.equal(packets['wire.trolley'].count,4);
  const {data,count}=packets['wire.hanger'];
  assert.equal(count,4);
  for (const i of [0,12,24,36]) {
    const lane=60+Math.sign(data[i+2]-60)*2.75;
    assert.ok(Math.abs(Math.abs(data[i+2]-lane)-.3)<1e-5);
    assert.ok(Math.abs(data[i+1]-(lane*.05+5.6))<1e-5);
    assert.ok(data[i+5]>1.58 && data[i+5]<1.8);
  }
});

test('short rail sections meet at a switch and use only supported overhead',()=>{
  const put=site((x,z)=>Math.abs(z-60)<5?'road':'sidewalk'),{tile}=put;
  const rail={points:[[38,60],[51,60]],kind:'tram'};
  for (const overrides of [{bridge:true},{tunnel:true},{construction:true},{disused:true},{electrified:'rail'},{electrified:'no'}]) {
    tile.vectors.rails=[{...rail,...overrides}];
    contactLines(tile,put,[]);
    assert.equal(put.rows.packets().length,0);
  }
  tile.vectors.rails=[rail,{...rail,points:[[51,60],[62,60]]}];
  contactLines(tile,put,[]);
  const packets=Object.fromEntries(put.rows.packets().map(q=>[q.kind,q]));
  const spans=packets['wire.contact'];
  assert.equal(packets['wire.hanger'].count,2);
  assert.equal(spans.count,4);
  for (let i=0;i<spans.count-1;i++) assert.equal(spans.data[i*12]+spans.data[i*12+6],spans.data[(i+1)*12]);
  assert.equal(spans.data[24],51);
  const blocked=site((x,z)=>z<55?'sidewalk':'road');
  blocked.tile.vectors.rails=[rail];
  contactLines(blocked.tile,blocked,[]);
  assert.equal(blocked.rows.packets().length,0);
});

test('a verified boarding strip carries an overhead mast only behind the boarding edge and away from walks',()=>{
  const run=(pad,paths=[])=>{
    const put=site(()=>'court'),{tile}=put;
    tile.vectors={rails:[{points:[[38,60],[51,60]],kind:'tram'}],paths};
    tile.railPlan={signs:pad?[{x:47,z:64,yaw:Math.PI/2,outer:[[36,61.6],[52,61.6],[52,64.6],[36,64.6]]}]:[]};
    contactLines(tile,put,[]);
    return put.rows.packets().find(p=>p.kind==='pole.catenary');
  };
  assert.equal(run(false),undefined);
  const p=run(true);
  assert.equal(p.count,1);
  assert.ok(p.data[2]>63.6 && p.data[2]<64.4);
  assert.equal(run(true,[{box:[36,64,52,64],points:[[36,64],[52,64]]}]),undefined);
});

test('urban density alone does not extend speculative lighting across a field',()=>{
  const fields=[{box:[-20,-20,20,20]}],p={x:0,z:0},edge={density:2.2};
  assert.equal(lampFrontage(edge,p,fields,[]),false);
  assert.equal(lampFrontage(edge,p,fields,[],true),true);
  assert.equal(lampFrontage({...edge,rural:true,curbed:true},p,[],[]),false);
  assert.equal(lampFrontage({...edge,facts:{tags:{lit:'no'}}},p,[],[],true),false);
});

test('compact guide panels use a tagged ramp and its supported approach, including a left exit',()=>{
  function guide(sign,{tag=true,bridge=false,split=true}={}) {
    const put=site(),sink=new Sink();
    const from={rank:5,oneway:true,half:4,points:[[20,60],[100,60]],length:80,bridge};
    const edges=[{edge:from,out:false}];
    if (split) edges.push({edge:{points:[[100,60],[130,60]],length:30},out:true});
    const link={link:true,bridge:true,points:[[100,60],[120,60+sign*15]],length:25,box:[100,45,120,75],a:{edges},
      leads:tag?[{labels:[{type:'street',value:'Main Street'}]}]:[]};
    roadNames(put.tile,sink,put).routes([link]);
    return sink.colliders;
  }
  for (const side of [1,-1]) {
    const posts=guide(side);
    assert.equal(posts.length,2);
    assert.ok(posts.every(q=>q.x<100 && (q.z-60)*side>5));
  }
  for (const options of [{tag:false},{bridge:true},{split:false}]) assert.equal(guide(1,options).length,0);
});
