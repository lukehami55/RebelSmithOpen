import test from 'node:test';
import {planMarket} from '../src/gen/recreation/plan-market.js';

test('temporary market pitches require opt-in and a clear plaza, with both rows off the aisle',()=>{
 const site={id:41,plaza:{outer:[[-13,-8],[13,-8],[13,8],[-13,8]],holes:[]},clear:q=>q.x>0};
 assert.equal(planMarket(site),null);
 assert.equal(planMarket({...site,active:true,clear:()=>false}),null);
 const r=planMarket({...site,active:true});
 assert.equal(r.pieces.length,4);
 assert.ok(r.pieces.every(p=>p.x>0 && Math.abs(p.z)>4.4));
 assert.equal(r.regions.length,0);
});
import assert from 'node:assert/strict';
import {examples} from './kits.js';

const defaults=kit=>Object.fromEntries(Object.entries(kit.inputs).map(([k,d])=>[k,d.value]));
function check(out){
 const meshes=out.packets?.meshes??[];
 const count=meshes.length+(out.packets?.instances?.length??0)+(out.surfaces?.length??0)+(out.objects?.length??0);
 assert.ok(count,'The example must contain preview geometry');
 for(const m of meshes)assert.ok(m.position.every(Number.isFinite) && m.index.length>=3);
 for(const m of out.packets?.instances??[])assert.ok(m.data.every(Number.isFinite) && m.count*12===m.data.length);
}
for(const [name,kit] of Object.entries(examples))test(name+' example and input limits',()=>{
 check(kit.run(defaults(kit)));
 for(const [opt,d] of Object.entries(kit.inputs)){
  const options=d.options??(d.min===undefined?[!d.value]:[d.min,d.max]);
  for(const value of options)check(kit.run({...defaults(kit),[opt]:value}));
 }
});
test('changing court count creates more equipment',()=>{
 const kit=examples.recreation, netCount=n=>kit.run({...defaults(kit),count:n}).packets.instances.find(p=>p.kind==='sport.net').count;
 assert.ok(netCount(4)>netCount(1));
});
