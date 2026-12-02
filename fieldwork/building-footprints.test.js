import assert from 'node:assert/strict';
import {test} from 'node:test';
import {bindWaterTowerFootprints,selectBuildings} from './building-footprints.js';
import {MapSource} from './sources.js';
import {buildingsMesh,buildingsMeshSteps} from './mesh.js';
import {Vector3} from '../vendor/three.module.js';
import {setWindowDetail} from './building-detail.js';
import {decodeMvtTile} from './upstream-geo.js';

const origin={centerLat:0,centerLon:0,mPerDegLat:1,mPerDegLon:1};
const bounds=[-32,-32,32,32];
const rectangle=(id,[w,n,e,s],tags={})=>({
  id,type:3,tags:{id,...tags},
  geom:[{outer:[[-n,w],[-n,e],[-s,e],[-s,w]],holes:[]}],
});

test('part-only buildings and unique supplemental houses survive using Overture as primary',()=>{
  const result=selectBuildings([{building:[
    rectangle('house',[0,0,11,8],{is_underground:'false'}),
    rectangle('cellar',[0,14,11,22],{is_underground:'true'}),
  ],building_part:[rectangle('part-only',[14,0,24,9],{height:7,min_height:2,roof_shape:'hipped'})]}],
  [{building:[rectangle('same-house',[.1,.2,10.9,8.2]),rectangle('next-door',[0,9,11,13])]}],bounds,origin);
  assert.deepEqual(result.buildings.map(b=>b.id),['house','part-only','next-door']);
  assert.deepEqual(result.coverage,{overture:1,parts:1,supplemental:1,merged:1,replacedParents:0});
  assert.equal(result.buildings[1].minHeight,2);
  assert.equal(result.buildings[1].roofShape,'hipped');
});

test('a clipped duplicate does not remove distinct parts and ground parts may replace a covered shell',()=>{
  const parent=rectangle('house',[0,0,12,8],{has_parts:true});
  const result=selectBuildings([{building:[
    rectangle('house',[0,0,6,8],{has_parts:true}),parent
  ],building_part:[
    rectangle('east',[6,0,12,8],{building_id:'house',height:4}),
    rectangle('west',[0,0,6,8],{building_id:'house',height:6}),
    rectangle('upper',[0,0,6,8],{building_id:'house',height:8,min_height:6}),
  ]}],[],bounds,origin);
  assert.deepEqual(result.buildings.map(b=>b.id),['east','west','upper']);
  assert.equal(result.coverage.merged,1);
  assert.equal(result.coverage.replacedParents,1);
});

test('a failed tile leaves the other tiles from the building theme available',async()=>{
  const source=new MapSource(()=>{});
  source.archive=()=>({getHeader:async()=>({maxZoom:2})});
  source.tile=async (_theme,_z,x,y)=>{
    if (x===2 && y===2) throw new Error('HTTP 503');
    return {building:[rectangle(`${x},${y}`,[0,0,12,8])]};
  };
  const result=await source.readTheme('buildings',[-1,-1,1,1],{signal:new AbortController().signal},'archive','release');
  assert.equal(result.tiles.length,3);
  assert.deepEqual(result.errors,['buildings: HTTP 503']);
});

test('a partial Overture read asks the same-release mirror for only the failed tile',async()=>{
  const source=new MapSource(()=>{});
  const calls=[];
  source.release=async()=> '2026-11-18.0';
  source.archive=()=>({getHeader:async()=>({maxZoom:2})});
  source.tile=async (_theme,_z,x,y,_context,_archive,url)=>{
    const isMirror=url.includes('amazonaws.com');
    calls.push({x,y,isMirror});
    if (!isMirror && x===2 && y===2) throw new Error('HTTP 503');
    return {building:[rectangle(`${x},${y}`,[0,0,12,8])]};
  };
  const context={signal:new AbortController().signal};
  const result=await source.theme('buildings',[-1,-1,1,1],context);
  assert.equal(result.tiles.length,4);
  assert.ok(result.tiles.some(tile=>tile.building[0].id==='2,2'));
  assert.deepEqual(result.errors,[]);
  assert.deepEqual(calls.filter(call=>call.isMirror),[{x:2,y:2,isMirror:true}]);

  const tile=source.tile;
  source.tile=async (...args)=>{
    if (args[6].includes('amazonaws.com')) throw new Error('HTTP 504');
    return tile(...args);
  };
  const partial=await source.theme('buildings',[-1,-1,1,1],context);
  assert.equal(partial.tiles.length,3);
  assert.deepEqual(partial.errors,['buildings: HTTP 503']);
});

test('a raised building part renders its mapped hipped roof above its mapped bottom',()=>{
  const result=selectBuildings([{building_part:[rectangle('porch',[-5,-6,5,6],{
    height:7,min_height:3,roof_shape:'hipped',roof_height:1.5,
  })]}],[],bounds,origin);
  const geometry=buildingsMesh(result,{bounds,side:2,heights:[100,100,100,100]},{});
  assert.equal(geometry.rendered,1);
  assert.equal(geometry.renderedFootprints[0].id,'porch');
  const position=geometry.meshes.flatMap(mesh=>Array.from(mesh.geometry.attributes.position.array).filter((_,i)=>i%3===1));
  assert.equal(Math.min(...position),103);
  assert.equal(Math.max(...position),107);
});

test('a foundation follows terrain between footprint corners and keeps window rows level',()=>{
  const map=selectBuildings([{building:[rectangle('house',[0,4,12,12],{height:9,roof_shape:'flat'})]}],[],bounds,origin);
  const terrain={bounds:[0,0,12,12],side:4,heights:[
    108,108,108,108,
    109, 99,105,110,
    110,107,108,111,
    111,111,112,112,
  ]};
  const {meshes}=buildingsMesh(map,terrain,{});
  const {position,uv}=meshes[0].geometry.attributes;
  const sills=[];
  const section=[];
  for (let i=0;i<position.count;i++) {
    if (uv.getY(i)===0) sills.push(position.getY(i));
    if (position.getX(i)===4 && position.getZ(i)===4) section.push(position.getY(i));
  }
  assert.ok(sills.length>0);
  assert.equal(new Set(sills).size,1);
  assert.ok(section.some(y=>Math.abs(y-98.58)<1e-4));
});

test('a compact unclassified structure near a mapped field retains its height without a window grid',()=>{
  const base=selectBuildings([{building:[rectangle('utility',[0,0,5,9],{height:3.7})]}],[],bounds,origin);
  const terrain={bounds,side:2,heights:[40,40,40,40]};
  const {meshes,roof,rendered}=buildingsMesh({...base,courts:[{sport:'baseball',box:[6,0,28,30]}]},terrain,{});
  assert.equal(rendered,1);
  assert.ok(meshes[0].geometry.attributes.uv.array.every(v=>v===-1));
  const heights=roof.geometry.attributes.position.array.filter((_,i)=>i%3===1);
  assert.ok(Math.abs(Math.max(...heights)-43.7)<1e-4);
});

test('a mapped low-rise house gets bounded window relief without moving its shell or roof',()=>{
  const map=selectBuildings([{building:[rectangle('house',[0,0,12,9],{
    class:'house',height:6,roof_shape:'flat',num_floors:2,
  })]}],[],bounds,origin);
  const terrain={bounds,side:2,heights:[40,40,40,40]};
  const result=buildingsMesh(map,terrain,{});
  const {position,uv,color}=result.meshes[0].geometry.attributes;
  assert.equal(result.detailedFacades,1);
  assert.equal(result.renderedFootprints[0],map.buildings[0]);
  assert.ok(Array.from({length:uv.count},(_,i)=>uv.getX(i)).every(value=>value<=-1));
  assert.ok(Array.from({length:uv.count},(_,i)=>uv.getX(i)).some(value=>value<=-2));
  assert.equal(color.count,position.count);
  const detail=result.windowMeshes[0].geometry.attributes.position;
  const windows=Array.from({length:detail.count},(_,i)=>detail.getX(i)).filter(x=>x<0);
  assert.ok(windows.some(x=>x<-.06));
  assert.ok(windows.every(x=>x>=-.073));
  assert.ok(result.roof.geometry.attributes.position.array.filter((_,i)=>i%3===1).every(y=>y===46));
});

test('a mapped house receives a representative door only at a clear street-facing edge',()=>{
  const house=rectangle('house',[0,0,12,9],{class:'house',height:6,roof_shape:'flat',num_floors:2});
  const obstruction=rectangle('wall',[-3,-5,15,-1],{class:'shed',height:4});
  const roads=[{kind:'residential',width:6,points:[[-24,-10],[24,-10]]}];
  const terrain={bounds,side:2,heights:[40,40,40,40]};
  const build=building=>buildingsMesh({...selectBuildings([{building}],[],bounds,origin),roads},terrain,{});
  const open=build([house]);
  const detail=open.facadeDetails.get('house');
  assert.equal(detail.style,'house');
  assert.ok(detail.entryPoint[1]>40 && detail.entryPoint[1]<40.55);
  assert.ok(Math.abs(detail.entryPoint[0]-6)<.001 && Math.abs(detail.entryPoint[2]+.082)<.001);
  assert.equal(build([house,obstruction]).facadeDetails.get('house').entryPoint,undefined);
  assert.equal(Math.max(...open.roof.geometry.attributes.position.array.filter((_,i)=>i%3===1)),46);
});

test('use-specific glazing is physical on the first floors and retains the upper-wall rendering',()=>{
  const map=selectBuildings([{building:[rectangle('shop',[-8,0,12,10],{
    class:'retail',height:12,roof_shape:'flat',num_floors:3,
  })]}],[],bounds,origin);
  const terrain={bounds,side:2,heights:[40,40,40,40]};
  const roads=[{kind:'service',width:4,points:[[-24,-9],[24,-9]]}];
  const {facadeDetails,meshes,roof}=buildingsMesh({...map,roads},terrain,{});
  const details=facadeDetails.get('shop');
  assert.equal(details.style,'storefront');
  assert.ok(details.entryPoint && details.windows>10);
  const {position,uv}=meshes[0].geometry.attributes;
  const points=Array.from({length:position.count},(_,i)=>[position.getY(i),position.getZ(i),uv.getX(i)]);
  assert.ok(points.some(([y,z,u])=>y<48 && z<-.012 && z>=-.095 && u===-1));
  assert.ok(points.some(([y,,u])=>y>48 && u>0));
  assert.equal(Math.max(...roof.geometry.attributes.position.array.filter((_,i)=>i%3===1)),52);
});

test('a supported irregular hip keeps source eaves and height while a mapped flat roof remains flat',()=>{
  const outline=[[0,0],[14,0],[14,7],[9,7],[9,13],[0,13]];
  const house={id:'house',kind:'house',outer:outline,holes:[],area:152,box:[0,0,14,13],height:6,
    roofHeight:1.7,minHeight:0};
  const terrain={bounds,side:2,heights:[40,40,40,40]};
  const hip=buildingsMesh({buildings:[house]},terrain,{});
  const {position}=hip.roof.geometry.attributes;
  const heights=position.array.filter((_,i)=>i%3===1);
  assert.equal(hip.fittedHipRoofs,1);
  assert.ok(Math.abs(Math.min(...heights)-44.3)<1e-4);
  assert.equal(Math.max(...heights),46);
  for (const [x,z] of outline) assert.ok(Array.from({length:position.count},(_,i)=>i).some(i=>
    position.getX(i)===x && position.getZ(i)===z && Math.abs(position.getY(i)-44.3)<1e-4));
  const flat=buildingsMesh({buildings:[{...house,roofShape:'flat'}]},terrain,{});
  assert.equal(flat.fittedHipRoofs,0);
  assert.ok(flat.roof.geometry.attributes.position.array.filter((_,i)=>i%3===1).every(y=>y===46));
});

test('mapped saltbox, gabled and skillion roofs cover a concave footprint at the recorded height',()=>{
  const outer=[[0,0],[14,0],[14,9],[10,9],[10,12],[0,12]];
  const terrain={bounds,side:2,heights:[108,108,108,108]};
  for (const shape of ['saltbox','gabled','skillion']) {
    const map=selectBuildings([{building:[{type:3,tags:{id:'roof',height:8,roof_shape:shape,roof_height:2.1},
      geom:[{outer:outer.map(([x,z])=>[-z,x]),holes:[]}]}]}],[],bounds,origin);
    const result=buildingsMesh(map,terrain,{});
    const detail=result.roofDetails.get('roof');
    assert.equal(detail.profile,shape);
    assert.ok(Math.abs(detail.roofHeight-2.1)<1e-8);
    assert.equal(detail.eaveDepth,0);
    const {position}=result.roof.geometry.attributes;
    let area=0,low=Infinity,high=-Infinity;
    for (let i=0;i<position.count;i+=3) {
      const x=position.getX(i),z=position.getZ(i);
      const u=position.getX(i+1)-x,v=position.getZ(i+1)-z;
      const a=position.getX(i+2)-x,b=position.getZ(i+2)-z;
      area+=Math.abs(u*b-v*a)*.5;
      for (let j=i;j<i+3;j++) {
        low=Math.min(low,position.getY(j));high=Math.max(high,position.getY(j));
      }
    }
    assert.ok(Math.abs(area-156)<1e-5);
    assert.equal(high,116);
    assert.ok(Math.abs(low-113.9)<1e-4);
    const wall=result.meshes[0].geometry.attributes.position.array;
    assert.ok(wall.some((value,i)=>i%3===1 && Math.abs(value-(high-.11))<1e-4));
  }
});

test('an isolated pitched building receives fascia and soffits when its mapped edges have room',()=>{
  const house=rectangle('main',[-9,-5,9,5],{class:'house',roof_shape:'gabled',roof_height:2,height:7});
  const terrain={bounds,side:2,heights:[108,108,108,108]};
  const mapped=selectBuildings([{building:[house]}],[],bounds,origin);
  const isolated=buildingsMesh(mapped,terrain,{});
  const detail=isolated.roofDetails.get('main');
  assert.ok(detail.eaveDepth>.2 && detail.eaveDepth<=.32);
  const {position}=isolated.roof.geometry.attributes;
  const points=Array.from({length:position.count},(_,i)=>[position.getX(i),position.getY(i),position.getZ(i)]);
  assert.ok(points.some(([x,,z])=>Math.abs(z)>5.2 && Math.abs(x)>9.2));
  assert.equal(Math.max(...points.map(p=>p[1])),115);
  assert.ok(isolated.meshes[0].geometry.attributes.position.count>points.length);
  assert.deepEqual(isolated.renderedFootprints,mapped.buildings);
  const fenceLine=rectangle('annex',[9.1,-4,12.3,5],{roof_shape:'flat',height:3});
  const tight=selectBuildings([{building:[house,fenceLine]}],[],bounds,origin);
  const connected=buildingsMesh(tight,terrain,{});
  assert.equal(connected.roofDetails.has('main'),false);
});

test('yielding building assembly keeps the same footprint order, roof spans and vertex buffers',()=>{
  const source=selectBuildings([{building:[
    rectangle('first',[-22,0,-10,9],{class:'house',height:5}),
    rectangle('second',[0,0,9,12],{class:'house',height:6}),
    rectangle('third',[12,0,21,12],{height:7}),
  ]}],[],bounds,origin);
  const terrain={bounds,side:2,heights:[40,40,40,40]};
  const immediate=buildingsMesh(source,terrain,{});
  const assembly=buildingsMeshSteps(source,terrain,{},0);
  assert.equal(assembly.next().done,false);
  assert.equal(assembly.next().done,false);
  assert.equal(assembly.next().done,false);
  let completed=assembly.next();
  while (!completed.done) completed=assembly.next();
  assert.deepEqual(completed.value.renderedFootprints,immediate.renderedFootprints);
  assert.deepEqual(completed.value.roofSpans,immediate.roofSpans);
  assert.deepEqual(completed.value.meshes.map(mesh=>mesh.geometry.attributes.position.array),
    immediate.meshes.map(mesh=>mesh.geometry.attributes.position.array));
});

test('distant windows draw the same glazing vertices and restore the frame without replacing buffers',()=>{
  const map=selectBuildings([{building:[rectangle('house',[0,0,12,9],{class:'house',height:6})]}],[],bounds,origin);
  const {windowMeshes:[mesh],facadeDetails}=buildingsMesh(map,{bounds,side:2,heights:[40,40,40,40]},{});
  const {geometry}=mesh;
  const {array:index}=geometry.index;
  const {position,color,normal}=geometry.attributes;
  const count=facadeDetails.get('house').windows;
  assert.equal(geometry.drawRange.count,count*42);
  assert.ok(color.normalized && normal.normalized);
  assert.equal(setWindowDetail(mesh,new Vector3(390,41,0),1),true);
  const {start,count:shaded}=geometry.drawRange;
  assert.equal(shaded,count*6);
  for (let i=0;i<count;i++) {
    const near=i*42+24,far=start+i*6;
    assert.deepEqual(index.subarray(far,far+6),index.subarray(near,near+6));
  }
  assert.equal(setWindowDetail(mesh,new Vector3(6,42,-9),1),true);
  assert.deepEqual(geometry.drawRange,{start:0,count:count*42});
  assert.equal(geometry.index.array,index);
  assert.equal(geometry.attributes.position,position);
});

test('a tightly matching tower footprint has one visual owner and preserves nearby buildings',()=>{
  const source=selectBuildings([{building:[rectangle('same',[-8,-8,8,8],{height:36}),
    rectangle('house',[6,4,14,14],{class:'house',height:6}),
  ]}],[],bounds,origin);
  const tower={kind:'water_tower',id:'tower',box:[-8,-8,8,8],outer:[[-8,-8],[8,-8],[8,8],[-8,8]],holes:[]};
  bindWaterTowerFootprints([tower],source.buildings,bounds);
  assert.equal(tower.replacesBuilding,'same');
  assert.equal(tower.height,36);
  const reconstructed=buildingsMesh(source,{bounds,side:2,heights:[40,40,40,40]},{});
  assert.deepEqual(reconstructed.renderedFootprints.map(f=>f.id),['house']);
});

test('the MVT decoder skips unknown length-delimited fields and continues to decode buildings',()=>{
  const block=(tag,bytes)=>[tag,bytes.length,...bytes];
  const name=[...new TextEncoder().encode('building')];
  const feature=[24,3,...block(34,[9,0,0,26,20,0,0,20,19,0,15])];
  const tile=Uint8Array.from([...block(10,[11,12,13]),...block(26,[
    ...block(10,name),...block(58,[8,9,10]),...block(18,feature)
  ])]);
  const decoded=decodeMvtTile(tile,2,1,1,new Set(['building']));
  assert.equal(decoded.building.length,1);
  assert.equal(decoded.building[0].geom[0].outer.length,4);
});

test('residential streets and nearby compact footprints support a representative pitched form',()=>{
  const bounds=[-65,-65,65,65];
  const outline=[[0,0],[14,0],[14,7],[9,7],[9,13],[0,13]];
  const house={id:'target',kind:'',outer:outline,holes:[],area:152,box:[0,0,14,13],height:6,minHeight:0};
  const neighbours=[-21,19].map((offset,i)=>({...house,id:'near'+i,
    outer:outline.map(([x,z])=>[x+offset,z]),box:[offset,0,offset+14,13]}));
  const road={kind:'residential',points:[[-65,-9],[65,-9]]};
  const terrain={bounds,side:2,heights:[40,40,40,40]};
  const input={buildings:[house,...neighbours],roads:[road]};
  const result=buildingsMesh(input,terrain,{});
  assert.deepEqual(result.residentialForms.get('target'),{roof:'hip',entry:true});
  assert.equal(result.renderedFootprints[0],house);
  assert.equal(result.rendered,3);
  assert.equal(Math.max(...result.roof.geometry.attributes.position.array.filter((_,i)=>i%3===1)),46);

  assert.equal(buildingsMesh({...input,roads:[{...road,kind:'tertiary'}]},terrain,{}).residentialForms.size,0);
  assert.equal(buildingsMesh({...input,buildings:[house]},terrain,{}).residentialForms.size,0);
  const tagged=buildingsMesh({...input,buildings:[{...house,roofShape:'flat'},...neighbours]},terrain,{});
  assert.equal(tagged.residentialForms.has('target'),false);
});
