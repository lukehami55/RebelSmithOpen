import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGeometryJobs} from './geometry-jobs.js';
import {packMeshes,restoreMeshes} from './mesh-packet.js';
import {polygonsMeshes} from './mesh.js';

test('dropping a chunk cancels both queued and running geometry before the next chunk starts',()=>{
  const workers=[];
  const jobs=createGeometryJobs(()=>{
    const worker={sent:[],postMessage(input){this.sent.push(input);},terminate(){this.stopped=true;}};
    workers.push(worker);
    return worker;
  });
  jobs.submit('previous',{kind:'surfaces'});
  jobs.submit('previous',{kind:'aerial roads'});
  const keep=jobs.submit('ahead',{kind:'surfaces'});
  assert.equal(workers.length,1);
  assert.equal(workers[0].sent.length,1);
  jobs.cancel('previous');
  assert.equal(workers[0].stopped,true);
  assert.equal(workers[1].sent.length,1);
  workers[0].onmessage({data:{records:['stale']}});
  assert.equal(keep.ready,false);
  workers[1].onmessage({data:{records:['current']}});
  assert.deepEqual(keep.data.records,['current']);
});

test('a worker failure settles queued and future geometry jobs for the renderer fallback',()=>{
  const worker={postMessage(){},terminate(){}};
  const jobs=createGeometryJobs(()=>worker);
  const active=jobs.submit('one',{kind:'surfaces'});
  const queued=jobs.submit('two',{kind:'aerial roads'});
  worker.onerror({message:'unavailable'});
  const future=jobs.submit('three',{kind:'surfaces'});
  for (const job of [active,queued,future]) {
    assert.equal(job.ready,true);
    assert.equal(job.data.error,'unavailable');
  }
});

test('mesh transfer keeps positions, normals, water coordinates, and shadow flags',()=>{
  const pond={outer:[[2,2],[27,2],[27,27],[2,27]],holes:[],box:[2,2,27,27]};
  const bounds=[0,0,36,36], terrain={bounds,side:2,heights:[20,21,21,20]};
  const materials={land:'land',soil:'soil',roads:'roads',water:'water'};
  const features={parking:[],courts:[],water:[pond]};
  const request=structuredClone({features,terrain,waterPlan:new Map([[pond,{level:20.6}]])});
  const built=polygonsMeshes(request.features,request.terrain,materials,request.waterPlan);
  const mesh=built.at(-1);
  mesh.receiveShadow=true;
  const expected=Object.fromEntries(Object.entries(mesh.geometry.attributes).map(([name,attr])=>[name,attr.array.slice()]));
  const {records,transfer}=packMeshes([mesh]);
  const [finished]=restoreMeshes(structuredClone(records,{transfer}),materials);
  assert.equal(finished.material,'water');
  assert.equal(finished.receiveShadow,true);
  for (const [name,array] of Object.entries(expected)) assert.deepEqual(finished.geometry.attributes[name].array,array);
  assert.ok([...finished.geometry.attributes.position.array].some((value,index)=>index%3===1 && Math.abs(value-20.6)<1e-4));
});
