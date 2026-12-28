import test from 'node:test';
import assert from 'node:assert/strict';
import {buildYardWalls} from './build.js';
import {legs,standingWalls} from './standing.js';

const origin={tile0:[0,0],x:0,z:0,lat:40,lon:-100};
const tileOf=(bounds,walls,extra={})=>({origin,bounds,padded:bounds.map((v,i)=>i<2?v-64:v+64),vectors:{walls,zones:[],land:[]},surfaceAt:()=>'ground',...extra});
const wall=(points,o={})=>({id:'w',kind:'wall',points,box:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))],surface:'',wallType:'',...o});
const field={height:(x,z)=>.03*x};
const topOf=o=>{const m=o.meshes.find(p=>p.material==='bldgTrim');let y=-Infinity;for (let i=0;i<m.position.length;i+=3) y=Math.max(y,m.position[i+1]-.03*m.position[i]);return y;};

test('a mapped wall stands on the ground as high as the map says, and stops at a road',()=>{
  const tile=tileOf([0,0,256,256],[wall([[20,20],[60,20]],{height:.8})],{surfaceAt:x=>x>36 && x<44?'street':'ground'}),w=standingWalls(tile,field);
  assert.equal(w.length,2);
  const o=buildYardWalls(w,tile,field);
  assert.ok(o.count.metres>27 && o.count.metres<33,`${o.count.metres}`);
  // (Bays of brick step by a course or two along a slope.)
  assert.ok(topOf(o)>.74 && topOf(o)<1.05,`${topOf(o)}`);
  assert.ok(o.colliders.length && o.colliders.every(c=>c.y1-c.y0<1.6));
});

test('two tiles build a wall that crosses their border once',()=>{
  const list=[wall([[230,40],[290,40]],{height:.6})],len=b=>{const t=tileOf(b,list);return buildYardWalls(standingWalls(t,field),t,field).count.metres;};
  assert.ok(Math.abs(len([0,0,256,256])+len([256,0,512,256])-60)<.4);
});

test('the rim of a basin is the basin\'s own',()=>{
  const tile=tileOf([0,0,256,256],[wall([[20,20],[60,20]])],{surfaceAt:(x,z)=>z>21 && z<30?'water':'sidewalk'});
  assert.equal(standingWalls(tile,field).length,0);
});

test('a corner parts a wall, a bend does not',()=>{
  assert.equal(legs([[0,0],[10,0],[10,10]]).length,2);
  assert.equal(legs([[0,0],[10,0],[20,3]]).length,1);
});
