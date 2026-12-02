import {test} from 'node:test';
import assert from 'node:assert/strict';
import {project,unproject} from './pin-map.js';
import {compileCourtPlans,courtPoint} from './recreation-plan.js';
import {extent,surfaceHeight} from './geography.js';
import {courtGrade} from './court-grade.js';
import {inferCourtEndScreens,inferCourtFinishes} from './court-finish.js';
import {buildRecreationDetails} from './recreation-kit.js';
import {buildSurfaceFinishes,showSurfaceFinishes} from './surface-finish-kit.js';
import {polygonsMeshes} from './mesh.js';
import {crossingFinish,explicitCurbSides} from './street-evidence.js';
import {buildStreetDetails} from './street-kit.js';
import {makeMaterials} from './materials.js';
import {buildTransportation,refineRecreation,refineTransportation} from './scene-kits.js';
import {splitBaseRoad} from './road-comparison.js';
import {packMeshes,restoreMeshes} from './mesh-packet.js';
import {prepareRoads} from './roads.js';
import {fitRoadWidths} from './road-widths.js';
import {buildJunctionAprons} from './road-junctions.js';

test('rotated court plans keep rule markings within mapped geometry and reject unidentified compounds',()=>{
  const axis=[Math.SQRT1_2,Math.SQRT1_2], center=[-80,141];
  const frame={axis,center};
  const coordinates=[[-12,-5.67],[0,-5.67],[12,-5.67],[12,5.67],[-12,5.67]];
  const outer=coordinates.map(p=>courtPoint(frame,...p));
  const inputs=[
    {id:'court',source:'Overture',sport:'tennis',outer,holes:[]},
    {id:'unknown',sport:'',outer,holes:[]},
    {id:'facility',sport:'tennis',outer:[[-35,-30],[35,-30],[35,30],[-35,30]],holes:[]},
  ];
  const [plan,...others]=compileCourtPlans(inputs);
  assert.equal(others.length,0);
  assert.equal(plan.id,'court');
  assert.ok(Math.abs(plan.halfLength*2-23.77)<.03);
  assert.ok(Math.abs(plan.halfWidth*2-10.97)<.03);
});

test('street details require marked-crossing or raised-curb evidence and stay on the road',()=>{
  assert.equal(crossingFinish({crossing:'unmarked','crossing:markings':'yes'}),null);
  assert.equal(crossingFinish({'crossing:markings':'zebra'}),'bars');
  assert.equal(crossingFinish({crossing:'marked'}),'lines');
  assert.deepEqual(explicitCurbSides({kerb:'lowered'}),[]);
  assert.deepEqual(explicitCurbSides({'kerb:left':'raised','kerb:right':'lowered'}),[-1]);
  const bounds=[-30,-30,30,30];
  const terrain={bounds,side:2,heights:[84,86,80,88]};
  const materials=makeMaterials();
  const stations=[-20,-15,-10,-5,0,5,10,15,20].map(x=>[x,0]);
  const road={id:8,source:'Overture',stations,box:[-20,0,20,0],width:6,kind:'residential',paved:true,curbSides:[-1]};
  const features={roads:[road],crossings:[{id:'marked',point:[0,0],finish:'lines'},{id:'far',point:[0,20],finish:'bars'}]};
  const output=buildStreetDetails({terrain,features,materials});
  assert.deepEqual(output.records.map(r=>r.id),['marked',8]);
  const positions=output.mesh.geometry.getAttribute('position');
  assert.ok(positions.count>12);
  for (let i=0;i<positions.count;i++) assert.ok(Number.isFinite(positions.getY(i)));
  output.mesh.geometry.dispose();
});

test('connecting paved streets have terrain-fitted corners that respect mapped obstructions',()=>{
  const terrain={bounds:[-28,-28,28,28],side:3,heights:[76,81,85,74,79,83,72,77,81]};
  const materials=makeMaterials();
  const road=(points,fields={})=>({points,box:extent(points),width:6,kind:'residential',paved:true,source:'Overture',...fields});
  const through=road([[-24,0],[0,0],[24,0]]), branch=road([[0,0],[0,24]]);
  const withRoads=(a,b)=>buildJunctionAprons({terrain,materials,features:{roads:prepareRoads([a,b])}});
  const {mesh,records}=withRoads(through,branch);
  assert.equal(records.length,1);
  assert.equal(records[0].corners,2);
  assert.ok(records[0].representative);
  const positions=mesh.geometry.attributes.position;
  for (let i=0;i<positions.count;i++) {
    const x=positions.getX(i),z=positions.getZ(i);
    const offset=positions.getY(i)-surfaceHeight(terrain,x,z);
    assert.ok(offset>=.0249 && offset<=.1301);
    assert.ok(Math.abs(x)>=2.999 && Math.abs(x)<6.2 && z>=2.999 && z<6.2);
  }
  assert.equal(withRoads(through,{...branch,bridge:true}).mesh,null);
  assert.equal(withRoads(through,{...branch,curbSides:[1]}).mesh,null);
  assert.equal(withRoads(through,road([[0,1.5],[0,24]])).mesh,null);
  const building={box:[3.03,3.05,3.7,3.8]};
  const features={roads:prepareRoads([through,branch]),buildings:[building]};
  assert.equal(buildJunctionAprons({terrain,features,materials}).records[0].corners,1);
});

test('aerial road adjustments return to mapped widths before connected junction corners',()=>{
  const stations=Array.from({length:35},(_,i)=>[3*(i-17),0]);
  const road={stations,width:6,junctionClearance:[[17,4]]};
  const observed=stations.slice(1,-1).map((_,i)=>[i+1,3.8,3.8,.83,.83]);
  const fit=fitRoadWidths(road,observed,[-150,-80,150,80]);
  assert.ok(fit.some(([i,left])=>i<13 && left>3.1));
  assert.ok(fit.some(([i,,right])=>i>21 && right>3.1));
  assert.ok(fit.every(([i])=>Math.abs(stations[i][0])>7.5));
});

test('dropping a map pin round-trips coordinates at the date line and in the continental U.S.',()=>{
  const scale=256*2**12;
  for (const [lat,lon] of [[45.05256,-93.44262],[51.999,179.995],[27.81,-82.62]]) {
    const [a,b]=unproject(...project(lat,lon,scale),scale);
    assert.ok(Math.abs(a-lat)<1e-8 && Math.abs(b-lon)<1e-8);
  }
});

test('court markings can shift within a slightly trapezoidal mapped outline',()=>{
  const outer=[[-12.87,-14.35],[-1.04,-14.35],[-1.04,9.23],[-12.03,10.07]];
  const [plan]=compileCourtPlans([{source:'Overture',sport:'tennis',outer,holes:[]}]);
  assert.ok(plan);
  assert.ok(Math.hypot(plan.center[0]+6.955,plan.center[1]+2.14)<.6);
  assert.ok(plan.halfLength*2>23);
});

test('graded pads share a measured plane across the court and its markings',()=>{
  const outer=[[-17,-10],[17,-10],[17,10],[-17,10]];
  const outline={id:'school',source:'Overture',sport:'basketball',outer,holes:[],box:extent(outer)};
  const bounds=[-24,-24,24,24],side=13;
  const heights=Array.from({length:side*side},(_,i)=>30+.028*(i%side)+.08*Math.sin(Math.floor(i/side)));
  const terrain={bounds,side,heights};
  const courtPlans=compileCourtPlans([outline]);
  const plan=courtPlans[0],grade=courtGrade(plan,terrain);
  assert.ok(grade && grade.slope<=.012 && grade.maxRaise<.465);
  const features=structuredClone({courts:[outline],courtPlans,parking:[],water:[]});
  const materials=makeMaterials();
  assert.deepEqual(polygonsMeshes(features,terrain,materials),[]);
  const {objects,courtSurface,courtSpans,records}=buildRecreationDetails({features,terrain,materials});
  assert.equal(records[0].hoops,2);
  assert.equal(courtSurface.geometry.attributes.position.count,6);
  for (const [mesh,lift] of [[courtSurface,0],[objects[2],.012]]) {
    const position=mesh.geometry.attributes.position;
    for (let i=0;i<position.count;i++) {
      const x=position.getX(i),z=position.getZ(i),y=position.getY(i);
      assert.ok(Math.abs(y-grade.height(x,z)-lift)<.00001);
      assert.ok(y-surfaceHeight(terrain,x,z)>=.044);
    }
  }
  assert.equal(courtGrade(plan,{...terrain,missing:1}),null);
  assert.equal(courtGrade(plan,{...terrain,bounds:[-8,-24,24,24]}),null);
  assert.equal(courtGrade(plan,{...terrain,heights:heights.map((y,i)=>y+(i%side)*.3)}),null);

  const sample=(x,z)=>[136,148,174];
  const observations=inferCourtFinishes(courtPlans,bounds,sample);
  assert.deepEqual(observations,[{index:0,finish:'blue',confidence:1}]);
  assert.deepEqual(inferCourtFinishes(courtPlans,bounds,x=>x<0?sample():[112,140,104]),[]);
  assert.deepEqual(inferCourtFinishes(courtPlans,bounds,()=>[36,47,63]),[]);
  const colors=courtSurface.geometry.attributes.color.array;
  const previous=colors.slice();
  const evidence=buildSurfaceFinishes('court',courtSurface,courtSpans,observations);
  showSurfaceFinishes(evidence,true);
  assert.notDeepEqual(colors,previous);
  showSurfaceFinishes(evidence,false);
  assert.deepEqual(colors,previous);
});


test('aerial road refinement shares the original buffer and preserves both comparison ranges',()=>{
  const bounds=[-26,-26,26,26];
  const terrain={bounds,side:3,heights:[80,81,82,79,83,90,85,88,83]};
  const materials=makeMaterials();
  const roads=[-14,-3,11].map((z,id)=>({id,kind:'residential',paved:true,width:5.6,
    stations:[[-20,z],[-9,z],[0,z],[9,z],[20,z]],box:[-20,z,20,z]}));
  const kit={terrain,features:{roads},materials};
  const {baseRoad}=buildTransportation(kit);
  baseRoad.material='roads';
  const {records,transfer}=packMeshes([baseRoad]);
  const [stable]=restoreMeshes(structuredClone(records,{transfer}),materials);
  const {geometry}=stable;
  const index=geometry.index;
  const primary=stable.userData.roadSpans;
  const [middle,count]=primary.get(1);
  const vertices=geometry.attributes.position;
  const old=Array.from(index.array);
  assert.equal(splitBaseRoad(stable,[9]),null);
  assert.deepEqual(Array.from(index.array),old);
  const evidence={roads:[{id:1,records:[[2,3.8,3.4,.9,.9]]}]};
  const refined=refineTransportation(kit,evidence,materials.landmarks);
  assert.deepEqual(refined.changedRoads,[1]);
  assert.deepEqual([...refined.after.userData.roadSpans.keys()],[1]);

  const before=splitBaseRoad(stable,refined.changedRoads);
  assert.equal(before.geometry.attributes.position,vertices);
  assert.equal(geometry.index,index);
  assert.equal(before.geometry.index,index);
  const kept=old.length-count;
  assert.deepEqual(geometry.drawRange,{start:0,count:kept});
  assert.deepEqual(before.geometry.drawRange,{start:kept,count});
  assert.deepEqual(Array.from(index.array.slice(0,kept)),[...old.slice(0,middle),...old.slice(middle+count)]);
  assert.deepEqual(Array.from(index.array.slice(kept)),old.slice(middle,middle+count));
});

test('stop bars use mapped signals and stay outside the intersection on real approaches',()=>{
  const make=(points,kind='secondary')=>({points,box:extent(points),kind,paved:true,width:9});
  const roads=prepareRoads([make([[-28,0],[0,0],[28,0]]),make([[0,-28],[0,0]])]);
  const terrain={bounds:[-30,-30,30,30],side:2,heights:[8,8,9,9]};
  const signal={id:'source-node',kind:'traffic_signals',point:[.3,.4],source:'Overture'};
  const input={terrain,features:{roads,landmarks:[signal]},materials:makeMaterials()};
  const {mesh,records}=buildStreetDetails(input);
  assert.ok(mesh);
  const bars=records.filter(record=>record.kind==='signal stop bar');
  assert.equal(bars.length,3);
  assert.ok(bars.every(record=>Math.hypot(...record.point)>7));
  assert.ok(buildStreetDetails({...input,features:{roads}}).records.every(record=>record.kind!=='signal stop bar'));
});

test('a court end fence needs bilateral image contrast and keeps mapped paths open',()=>{
  const outer=[[-14,-10],[14,-10],[14,10],[-14,10]];
  const courtAprons=[{outer,holes:[],confidence:.82}];
  const green=[104,135,95],shadow=[64,73,64];
  assert.deepEqual(inferCourtEndScreens(courtAprons,x=>x<14?green:shadow),[]);
  const courtEndScreens=inferCourtEndScreens(courtAprons,x=>Math.abs(x-14)<.45?shadow:green);
  assert.equal(courtEndScreens.length,1);
  const evidence={courtAprons,courtEndScreens};
  const terrain={bounds:[-24,-24,24,24],side:2,heights:[80,80,80,80]};
  const input={terrain,features:{},materials:makeMaterials()};
  assert.equal(refineRecreation(input,evidence).userData.courtEndScreens,1);
  const travel={box:[10,0,23,0],stations:[[10,0],[23,0]]};
  assert.equal(refineRecreation({...input,features:{roads:[travel]}},evidence).userData.courtEndScreens,0);
});
