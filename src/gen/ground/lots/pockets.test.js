import test from 'node:test';
import assert from 'node:assert/strict';
import {aislePockets,pocketBorders} from './pockets.js';
import {layGrid} from './lay-grid.js';
import {backFittedRows} from './backing.js';
import {areaOf,intersect,rectRegion,union} from '../clip.js';

const grid={c:1,s:0,theta:0,alpha:Math.PI/2,pitch:2.74,depth:5.5,source:'aisle',key:'a'};
const run={u0:0,u1:60,v:0};
const outer=[[0,-3],[4,-3],[4,-8],[23,-8],[23,-3],[35,-3],[35,-8],[52,-8],[52,-3],[60,-3],[60,12],[0,12]];
const lot={polys:[{outer}],mapped:true};
const local={window:[-20,-20,80,40],open:()=>true,green:(x,z)=>z<-4.6,building:()=>false,cut:()=>false,claims:()=>true};

test('banks on the same aisle fit separate kerbs and leave the entrance clear',()=>{
  for (const ring of [outer,[...outer].reverse()]) {
    const pockets=aislePockets({polys:[{outer:ring}]},run,grid).sort((a,b)=>a.phase-b.phase);
    assert.deepEqual(pockets.map(g=>g.pocket),[7,6]);
    const rows=pockets.flatMap(g=>layGrid(g,lot,local).rows);
    assert.deepEqual(rows.map(r=>r.stalls.length),[7,6]);
    assert.ok(rows[0].stalls.every(p=>p.x+p.pitch/2<23 && p.fz<0));
    assert.ok(rows[1].stalls.every(p=>p.x-p.pitch/2>35 && p.fz<0));
    for (const overrides of [{green:()=>true},{cut:()=>true},{building:()=>true},{open:()=>false}])
      assert.equal(layGrid(pockets[0],lot,{...local,...overrides}).rows.length,0);
  }
  assert.deepEqual(aislePockets(lot,{...run,v:6},grid),[]);
});

test('continuous planting restores only the excess asphalt beyond the mapped kerb',()=>{
  const [g]=aislePockets(lot,run,grid),[row]=layGrid(g,lot,local).rows;
  row.grid=g;
  const clear=()=>true;
  assert.deepEqual(pocketBorders([row],()=>false,clear),[]);
  assert.deepEqual(pocketBorders([row],clear,(x,z)=>z>-10),[]);
  const borders=pocketBorders([row],clear,clear);
  assert.equal(borders.length,1);
  const asphalt=rectRegion([0,-12,60,-8]),lots=rectRegion([4,-8,23,-3]);
  const regions={hardGround:{all:asphalt,asphalt},hard:asphalt,ground:[],lots,pavement:union(asphalt,lots)};
  backFittedRows(regions,{plan:{rows:[row],borders},stalls:row.stalls});
  const strip=rectRegion([5,-12,22,-8]);
  for (const r of [regions.hard,regions.hardGround.all,regions.hardGround.asphalt,regions.pavement])
    assert.equal(areaOf(intersect(r,strip)),0);
  assert.equal(areaOf(intersect(regions.ground,strip)),areaOf(strip));
  assert.equal(areaOf(intersect(regions.pavement,lots)),areaOf(lots));
});
