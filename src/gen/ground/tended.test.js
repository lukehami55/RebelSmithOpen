import test from 'node:test';
import assert from 'node:assert/strict';
import {createGrid} from './raster.js';
import {tendedAt,TENDED} from './tended.js';
import {mownOf} from './mown.js';
import {inherit,CLASS} from './cover.js';

const box=(w,n,e,s)=>({box:[w,n,e,s],outer:[[w,n],[e,n],[e,s],[w,s]],holes:[]});
const walk={cls:'footway',surface:'concrete',points:[[0,100],[256,100]],box:[0,100,256,100]};
const park={woods:[],zones:[],land:[{...box(0,0,256,256),kind:'park'}],paths:[walk],roads:[],nearBuildings:[]};
const cell=(grid,x,z)=>Math.floor((z-grid.bounds[1])/grid.step)*grid.cols+Math.floor((x-grid.bounds[0])/grid.step);

test('a park is tended along its paved walks, not along a trail and not deep in its woods',()=>{
  const grid=createGrid([0,0,256,256],1,Uint8Array),at=v=>tendedAt({vectors:v},grid),a=at(park);
  assert.equal(a[cell(grid,120,110)],1);
  assert.equal(a[cell(grid,120,100+TENDED+4)],0);
  assert.equal(at({...park,paths:[{...walk,cls:'path',surface:'dirt'}]}),null);
  assert.equal(at({...park,land:[]}),null);
  assert.ok(mownOf(park,[0,0,256,256])(120,108)>0 && mownOf(park,[0,0,256,256])(120,180)<0);
});

test('two tiles agree on tended ground across their seam',()=>{
  const v={...park,zones:[{...box(40,60,300,180),subtype:'education'}],nearBuildings:[{...box(150,150,170,170),area:400}]};
  const g=createGrid([-64,0,192,256],1,Uint8Array),h=createGrid([64,0,320,256],1,Uint8Array),a=tendedAt({vectors:v},g),b=tendedAt({vectors:v},h);
  for (let z=30;z<226;z+=3) for (let x=94;x<162;x+=3) assert.equal(a[cell(g,x,z)],b[cell(h,x,z)]);
});

test('the crowns of a quad close over grass; those of a wood behind it do not',()=>{
  const cols=80,rows=20,none={data:new Uint8Array(cols*rows)},rest=()=>CLASS.lawn;
  const under=(kept,k)=>{const g={cols,rows,step:1,bounds:[0,0,cols,rows],data:new Uint8Array(cols*rows).fill(255)};for (const c of [0,32]) for (let r=0;r<rows;r++) g.data[r*cols+c]=CLASS.lawn;inherit(g,none,rest,()=>kept);return g.data[10*cols+k];};
  assert.equal(under(3,16),CLASS.lawn);
  assert.equal(under(2,16),CLASS.forest);
  assert.equal(under(3,70),CLASS.forest);
});
