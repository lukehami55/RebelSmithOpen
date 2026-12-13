import test from 'node:test';
import assert from 'node:assert/strict';
import {discoverLandmarks} from '../../data/landmarks.js';
import {recreationTags} from '../../data/recreation-data.js';
import {boundsOf,makeFrame} from './geometry.js';
import {readPlayground} from './read-playground.js';
import {planPlayground} from './plan-playground.js';
import {readCourts} from './read-courts.js';
import {readFields} from './read-field.js';
import {planCourt} from './plan-court.js';
import {planDocks} from './plan-park.js';

const tile=(landmarks=[])=>({bounds:[-128,-128,128,128],region:{biome:'midwest'},
  vectors:{paths:[],roads:[],water:[],parking:[],nearBuildings:[],pitches:[],landmarks}});
const rect=(l,w,tags={})=>{
  const outer=makeFrame(0,0,1,0).rect(-l/2,-w/2,l/2,w/2);
  return {id:1,outer,holes:[],box:boundsOf(outer),...recreationTags({},tags)};
};
const origin={centerLat:0,centerLon:0,mPerDegLon:1,mPerDegLat:1};
const mapped=(equipment,type,geom,raw={})=>({id:equipment,type,geom,tags:{class:equipment,subtype:'playground'},raw});
const read=(features,bounds=[-128,-128,128,128])=>discoverLandmarks([{infrastructure:features}],[],bounds,origin).features;
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} differs from ${b}`);

test('mapped playground surface, seat count and direction survive a tile boundary',()=>{
  const records=[mapped('swing',1,[[0,-7]],{direction:'NE',seats:4}),mapped('sandpit',1,[[0,6]])];
  const pad=rect(32,19,{surface:'sand'});
  const plans=[[-128,-128,0,128],[0,-128,128,128]].map(bounds=>{
    const obs=readPlayground(tile(read(records,bounds)),pad);
    assert.equal(obs.finish,'playsand');
    assert.equal(obs.mapped.length,2);
    return planPlayground(obs);
  });
  assert.deepEqual(plans[0].pieces,plans[1].pieces);
  const swings=plans[0].pieces.filter(q=>q.id==='set1');
  assert.deepEqual(swings.map(p=>p.kind),['play.swingBay','play.swingToddler']);
  close((swings[0].x+swings[1].x)/2,-7);
  close((swings[0].z+swings[1].z)/2,0);
  close(Math.abs(swings[0].x-swings[1].x),3.4/Math.SQRT2);
  assert.ok(plans[0].pieces.some(p=>p.kind==='play.sandbox' && p.x===6));
});

test('a directed chute uses the mapped length and one coloured run, leaving other aerial clues usable',()=>{
  const features=read([mapped('slide',2,[[[0,-9],[0,-5]]]),mapped('balancebeam',2,[[[7,5],[4,5]]])]);
  const obs=readPlayground(tile(features),rect(38,26,{surface:'rubber'}));
  assert.match(obs.finish,/^rubber-/);
  obs.slides=[{x:-7,z:0,length:4,width:.8,ux:-1,uz:0,hue:'blue'}];
  obs.blobs=[{x:9,z:6,ux:1,uz:0,long:6.8,short:1.7,area:10,dark:0,confidence:.9}];
  const plan=planPlayground(obs),slides=plan.pieces.filter(p=>p.kind==='play.slideWave' && p.id.startsWith('slide'));
  assert.equal(slides.length,1);
  close(slides[0].yaw,Math.PI/2);
  close(slides[0].sz*2.5,4);
  assert.ok(plan.pieces.some(p=>p.kind==='play.balanceBeam' && p.x===5));
  assert.ok(plan.pieces.some(p=>p.kind==='play.swingBay' && Math.abs(p.z-6)<.01));
  for (const p of plan.pieces) for (const k of ['sx','sy','sz','yaw','x','z']) if (p[k]!=null) assert.ok(Number.isFinite(p[k]));
});

test('a mapped hoop count outranks pad size and key paint chooses the active end',()=>{
  const t=tile();
  const play=(l,hoops,sport='basketball')=>planCourt(readCourts(t,[rect(l,14,{sport,hoops,surface:'concrete'})])[0]);
  const hoops=r=>r.pieces.filter(q=>q.kind==='sport.hoop');
  assert.equal(hoops(play(22,1,'multi')).length,1);
  assert.equal(hoops(play(15,2)).length,2);
  assert.equal(hoops(play(15,0)).length,1);
  const large=rect(38,32,{sport:'multi',hoops:3,surface:'artificial_turf'});
  assert.deepEqual(readFields(t,large),[]);
  assert.equal(hoops(planCourt(readCourts(t,[large])[0])).length,3);
  assert.equal(play(22,1).regions[0].finish,'concrete');
  const stripe=(x,z)=>x>=-10.8 && x<=-5 && Math.abs(Math.abs(z)-1.83*6.8/7.62)<.26 || Math.abs(x+5.62)<.26 && Math.abs(z)<1.7;
  t.imagery={ndvi:()=>0,color(x,z,c=[]) {const l=stripe(x,z)?245:92;c[0]=c[1]=c[2]=l;return c;}};
  assert.ok(hoops(play(22,1))[0].x<0);
});

test('futsal uses opposed small goals with arcs instead of basketball hoops',()=>{
  const [pad]=readCourts(tile(),[rect(40,20,{sport:'futsal'})]),r=planCourt(pad);
  const goals=r.pieces.filter(p=>p.kind==='sport.soccerGoal');
  assert.equal(goals.length,2);
  assert.equal(r.pieces.filter(p=>p.kind==='sport.soccerNet').length,2);
  assert.equal(r.pieces.filter(p=>p.kind==='sport.hoop').length,0);
  for (const g of goals) {
    close(g.sx*7.32,3);close(g.sy*2.44,2);
    assert.ok(Math.sin(g.yaw)*g.x<0);
  }
  for (const line of r.paint) for (const [x,z] of line.points) assert.ok(Math.abs(x)<=20 && Math.abs(z)<=10);
});

test('dock recipe retains a mapped deck finish',()=>{
  const [r]=planDocks(tile([{profile:'deck',type:2,kind:'boardwalk',points:[[1,1],[9,1]],surface:'concrete'}]));
  assert.equal(r.dock.surface,'concrete');
});
