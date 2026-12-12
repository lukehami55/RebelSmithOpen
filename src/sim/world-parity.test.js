import test from 'node:test';
import assert from 'node:assert/strict';
import {loadSettings} from '../settings.js';
import {lampTable} from '../game/traffic/lamps.js';
import {stageSignals} from './stage-signals.js';
import {PROJECTILES} from './projectiles.js';
import {matchBall} from './sandbox/bodies.js';

test('simulator signals cycle by junction and leave world lanes reusable',()=>{
  const lane=(edge,phase,index,turns)=>Object.freeze({edge,index,turns,control:'signal',signal:{node:'A',phase}});
  const network={version:0,lanes:[lane('east',0,0,['left']),lane('east',0,1),lane('north',1,0)]};
  const lamps=stageSignals({network}),colors=new Set(),data=lampTable.image.data;
  const states=()=>data.filter((v,i)=>i%4===3 && v!==0);
  for (let time=0;time<90;time++) {
    lamps.update(time);
    const heads=states();
    assert.equal(lamps.count,1);
    assert.equal(heads.length,2);
    assert.ok(heads.filter(v=>Math.abs(v)===3).length<=1);
    for (const value of heads) colors.add(value);
  }
  for (const value of [-3,1,2,3]) assert.ok(colors.has(value));
  network.lanes=[];network.version++;
  lamps.update(90);
  assert.equal(states().length,0);
  network.lanes=[lane('west',0,0)];
  lamps.reset();
  lamps.update(0);
  assert.equal(states().length,1);
});

test('projector and driving settings keep midnight and fractional hours',()=>{
  for (const hour of [0,6.25,23.5]) assert.equal(loadSettings(new URLSearchParams({hour})).hour,hour);
  for (const hour of ['','bad','Infinity']) assert.equal(loadSettings(new URLSearchParams({hour})).hour,10.2);
});

test('match balls have one opaque shell, inset seams or raised laces and regulation scale',()=>{
  for (const p of [PROJECTILES.soccer,PROJECTILES.football]) {
    const mesh=matchBall(p),g=mesh.geometry;
    assert.equal(mesh.children.length,0);
    assert.equal(mesh.material.transparent,false);
    assert.equal(g.groups.length,0);
    assert.ok(g.index.count/3<2300);
    const {position,normal,color}=g.attributes;
    for (const a of [position,normal,color]) assert.ok(a.array.every(Number.isFinite));
    assert.equal(color.count,position.count);
    assert.ok(new Set(color.array).size>=4);
    g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    assert.ok(Math.abs(max.z-min.z-(p.length ?? 2*p.radius))<.004);
    if (p.oval) assert.ok(max.y>p.radius);
    else assert.ok(Math.abs(max.y-p.radius)<.002);
  }
});
