import test from 'node:test';
import assert from 'node:assert/strict';
import {Model,PLASTIC,triangles} from '../recreation/model.js';
import {createBuildingPrototypes} from './prototypes.js';
import {createRooftopPrototypes} from '../rooftop/pieces.js';
import {siteModels} from '../rural/models-site.js';
import {utilityModels} from '../industry/site-models.js';
import {rangePieces} from '../ranges/pieces.js';
import {Sink} from './mesh.js';
import {tankStairs} from '../landmarks/tank-stairs.js';

function check(g,limit) {
  assert.ok(triangles(g)>0 && triangles(g)<=limit);
  for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite));
  assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
}

test('roof glass faces the sky on the table slope, with one exposed quad per module',()=>{
  const all=createRooftopPrototypes({make:g=>g});
  for (const kind of ['Mono','Poly']) {
    const g=all['roof.table2x24'+kind],{position,normal,uv}=g.attributes;
    check(g,124);
    let corners=0;
    for (let i=0;i<position.count;i++) if (uv.getY(i)===PLASTIC) {
      assert.ok(normal.getY(i)>.7 && normal.getZ(i)>.7);
      assert.ok(Math.abs(position.getY(i)+position.getZ(i)-.018)<1e-6);
      corners++;
    }
    assert.equal(corners,48*4);
  }
  for (const [key,limit] of Object.entries({hvac:192,hvacTwin:288,coolingCell:288,coolingSingle:192,inverter:84,endDoor:48})) check(all['roof.'+key],limit);
});

test('instanced building fittings stay within the original prototype budgets',()=>{
  const p=createBuildingPrototypes();
  for (const [key,limit] of Object.entries({bldgMeter:70,bldgRTU:124,bldgCondenser:174})) {
    const g=p[key].lods[0].parts[0].geometry;
    check(g,limit);
    assert.ok(g.attributes.normal.array.every((_,i,a)=>i%3 || Math.hypot(a[i],a[i+1],a[i+2])>.99));
  }
  for (const [draw,limit] of [[siteModels.grainBin,700],[siteModels.binFittings,656],[utilityModels.controlHouse,60],
    [utilityModels.transformer,504],[utilityModels.digester,416],[utilityModels.padGear,36]]) {
    const m=new Model();draw(m);check(m.build(),limit);
  }
  check(rangePieces(g=>g)['range.bay'],168);
});

test('tank flights meet the shell, reach the rim and stay in the owned near packet',()=>{
  for (const [r,h] of [[1.2,3],[6,8.6],[27,24]]) {
    const sink=new Sink();
    sink.own('tank','metal');
    tankStairs(sink,1,-3,100,r,h,123456789,[.3,.31,.32]);
    const [p]=sink.output().meshes;
    assert.equal(p.lod,'near');assert.equal(p.parts[0].id,'tank');
    assert.ok(p.index.length/3<=Math.round(h/.25)*10);
    assert.ok(Math.abs(p.bounds[4]-(101+h))<1e-4);
    let treads=0;
    for (let k=0;k<p.position.length;k+=12) if (p.normal[k+1]===32767) {
      const radius=i=>Math.hypot(p.position[k+i]-1,p.position[k+i+2]+3);
      assert.ok(radius(0)<r && radius(6)>r+.7);
      treads++;
    }
    assert.equal(treads,Math.round(h/.25));
  }
});
