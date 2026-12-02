import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {Box3,Group,Matrix4,Vector3} from '../vendor/three.module.js';
import {treeAssets,makeMaterials} from './materials.js';
import {inferredTreeMeshes,polygonsMeshes,roadMesh,treeMeshes,updateTreeDetail} from './mesh.js';
import {treeDetailGroup,visibleTreeDetail} from './tree-detail.js';
import {WindowBuffer,setWindowDetail} from './building-detail.js';
import {packMeshes,restoreMeshes} from './mesh-packet.js';
import {interpretVegetation} from './canopy.js';
import {refineVegetation} from './scene-kits.js';
import {surfaceHeight} from './geography.js';
import {prepareRoads,roadConnectionCounts,roadSection} from './roads.js';
import {buildStreetDetails} from './street-kit.js';

const surface={bounds:[0,0,40,40],side:2,heights:[30,30,30,30]};
const empty={land:[],woods:[],trees:[],roads:[],buildings:[],parking:[],courts:[],water:[]};
const trees=treeAssets();
const pond={outer:[[2,2],[26,2],[26,26],[2,26]],holes:[],box:[2,2,26,26]};
const activeParts=group=>group.children.filter(mesh=>mesh.visible);

test('worker mesh transfer keeps full and distant window detail ranges',()=>{
  const material=makeMaterials().windows;
  const buffer=new WindowBuffer();
  const tint={r:.12,g:.18,b:.22};
  buffer.quad([0,1,0],[2,1,0],[2,3,0],[0,3,0],tint,true);
  buffer.quad([0,3,0],[2,3,0],[2,3.1,0],[0,3.1,0],tint);
  const original=buffer.mesh('windows');
  original.castShadow=original.receiveShadow=true;
  const {records,transfer}=packMeshes([original]);
  const [mesh]=restoreMeshes(structuredClone(records,{transfer}),{windows:material});
  assert.equal(mesh.material,material);
  assert.ok(mesh.castShadow && mesh.receiveShadow);
  assert.deepEqual(mesh.geometry.drawRange,{start:0,count:12});
  assert.ok(setWindowDetail(mesh,new Vector3(210,1,0),1));
  assert.deepEqual(mesh.geometry.drawRange,{start:12,count:6});
  assert.ok(setWindowDetail(mesh,new Vector3(0,1,0),1));
  assert.deepEqual(mesh.geometry.drawRange,{start:0,count:12});
});

test('mapped trees are retained through an overlapping interpretation',()=>{
  const {meshes}=treeMeshes({...empty,trees:[[20,20]]},surface,trees,{canopies:[[20,20,5,12,.82]]});
  assert.equal(meshes.reduce((sum,group)=>sum+group.userData.treeCount,0),1);
});

test('confirmed open turf clears representative lawn trees while retaining map evidence',()=>{
  const bounds=[0,0,176,176], padding=[-16,-16,192,192];
  const terrain={...surface,bounds};
  const area=(east)=>({outer:[[0,0],[east,0],[east,176],[0,176]],holes:[],box:[0,0,east,176]});
  const features={...empty,land:[area(176)],woods:[area(44)],trees:[[150,150]]};
  const evidence=interpretVegetation(features,bounds,padding,()=>[137,158,83]);
  const trunks=groups=>groups.flatMap(group=>activeParts(group).filter(mesh=>!mesh.userData.treeCrowns)).flatMap(mesh=>
    Array.from({length:mesh.count},(_,i)=>[mesh.instanceMatrix.array[i*16+12],mesh.instanceMatrix.array[i*16+14]]));
  const base=trunks(treeMeshes(features,terrain,trees).meshes);
  const refined=refineVegetation({features,terrain,models:trees},evidence);
  const retained=trunks(refined.children);
  assert.ok(refined.userData.cleared>0);
  assert.equal(refined.userData.canopyPlacements,0);
  assert.equal(retained.length,base.length-refined.userData.cleared);
  assert.deepEqual(retained.filter(([x])=>x<44),base.filter(([x])=>x<44));
  assert.ok(retained.some(([x,z])=>x===150 && z===150));
});

test('interpreted foliage stays on terrain and switches shared geometry by distance',()=>{
  const root=new Group();
  root.add(...inferredTreeMeshes({...empty,water:[pond]},surface,trees,[
    [34,35,5,12,.81],
    [5,9,4,10,.82],
    [48,2,6,14,.84],
  ]));
  assert.equal(root.children.length,1);
  const [group]=root.children;
  const [trunk,canopy]=activeParts(group);
  assert.equal(trunk.count,1);
  assert.ok(Math.abs(trunk.instanceMatrix.array[13]-29.88)<.001);
  const far=canopy.geometry;
  assert.ok(updateTreeDetail(root,new Vector3(34,32,35),100));
  const [,nearCrown]=activeParts(group);
  assert.ok(nearCrown.geometry.getAttribute('position').count>far.getAttribute('position').count);
  assert.equal(nearCrown.castShadow,true);
  assert.equal(updateTreeDetail(root,new Vector3(145,32,35),100),false,'hysteresis retains fine detail');
  assert.ok(updateTreeDetail(root,new Vector3(173,32,35),100));
  const [midTrunk,midCrown]=activeParts(group);
  assert.notEqual(midCrown.geometry,far,'medium detail keeps cutout leaves');
  assert.equal(midCrown.castShadow,false);
  assert.ok(midTrunk.geometry.index.count>trunk.geometry.index.count,'middle distance retains major branches');
  const medium=midCrown.geometry;
  assert.equal(updateTreeDetail(root,new Vector3(285,32,35),100),false,'distant changes leave the ground shadow pass alone');
  assert.equal(activeParts(group)[1].geometry,far);
  assert.ok(far.getAttribute('position').count<medium.getAttribute('position').count);
  assert.ok(canopy.material.alphaTest>0,'distant crowns retain leaf silhouettes');
  assert.ok(canopy.material.map.generateMipmaps);
  assert.ok((far.index.count+trunk.geometry.index.count)/3<=56,'distant trees fit the foliage triangle budget');
});

test('a spatial tree batch keeps high detail on its close trees and the same far placement',()=>{
  const placement=(x,z)=>{
    const transform=new Matrix4().makeTranslation(x,29.88,z);
    return {matrix:transform.toArray(),scale:1,leaves:[.1,.2,.05],bark:[.4,.3,.2],
      bounds:trees[0].bounds.clone().applyMatrix4(transform)};
  };
  const group=treeDetailGroup(trees[0],[placement(8,8),placement(124,108)],{});
  assert.deepEqual(visibleTreeDetail(group).trees,[0,0,2]);
  assert.ok(updateTreeDetail(group,new Vector3(9,31,10),48));
  assert.deepEqual(visibleTreeDetail(group).trees,[1,0,1]);
  for (const mesh of activeParts(group)) {
    const origin=mesh.userData.treeTier===0?8:124;
    assert.equal(mesh.count,1);
    assert.equal(mesh.instanceMatrix.array[12],origin);
    assert.ok(mesh.boundingBox.min.x>=origin-15 && mesh.boundingBox.max.x<=origin+15);
    assert.equal(mesh.castShadow,mesh.userData.treeTier===0);
  }
});

test('distant crowns use closed clumps within the foliage triangle budget',()=>{
  for (const {canopyFar,trunkFar} of trees) {
    const edges=new Map(), indices=canopyFar.index.array;
    for (let i=0;i<indices.length;i+=3) for (let j=0;j<3;j++) {
      const a=indices[i+j],b=indices[i+(j+1)%3];
      const key=a<b?`${a}:${b}`:`${b}:${a}`;
      edges.set(key,(edges.get(key) ?? 0)+1);
    }
    assert.ok((indices.length+trunkFar.index.count)/3<=56);
    assert.ok([...edges.values()].every(count=>count===2),'No exposed card edges in the distant mesh');
  }
});

test('middle-distance foliage keeps the near crown envelope and has room for separate branch silhouettes',()=>{
  for (const {canopy,canopyMid,trunkMid} of trees) {
    const near=canopy.boundingBox.getSize(new Vector3());
    const mid=canopyMid.boundingBox.getSize(new Vector3());
    assert.ok(mid.toArray().every((size,i)=>size>=near.getComponent(i)*.80 && size<=near.getComponent(i)*1.17));
    const {uv}=canopyMid.attributes;
    const sprayVertices=Array.from({length:uv.count},(_,i)=>uv.getX(i)).filter(u=>u<.5).length;
    assert.ok(sprayVertices>=104,'paired sprays span the branch tips');
    assert.ok((canopyMid.index.count+trunkMid.index.count)/3<=260);
  }
});

test('foliage planes retain opaque atlas texels after removing transparent margins',()=>{
  for (const {nearLeaf,leaf,bark,distantBark} of [trees[0],trees[3]]) {
    assert.ok(nearLeaf.isMeshStandardMaterial && bark.isMeshStandardMaterial);
    assert.ok(leaf.isMeshLambertMaterial && distantBark.isMeshLambertMaterial);
    for (const {map} of [nearLeaf,leaf]) {
      const {width,height,data}=map.image;
      const [west,south,east,north]=map.userData.sprayBounds;
      assert.ok((east-west)*(north-south)<1);
      for (let row=0;row<height;row++) for (let col=0;col<width/2;col++) {
        if (!data[(row*width+col)*4+3]) continue;
        const u=((col+.5)/width-.008)/.484,v=(row+.5)/height;
        if (u<0 || u>1) continue;
        assert.ok(u>=west && u<=east && v>=south && v<=north);
      }
    }
  }
});

test('a fitted crown uses both inferred horizontal axes while retaining its ground contact and height',()=>{
  const heading=Math.PI/3;
  const record=[34,35,5,12,.81];
  const [baseGroup]=inferredTreeMeshes(empty,surface,trees,[record]);
  const [group]=inferredTreeMeshes(empty,surface,trees,[[...record,-2,6.6,3.3,heading]]);
  const [baseTrunk,baseCrown]=activeParts(baseGroup);
  const [trunk,crown]=activeParts(group);
  const axis=trunk.instanceMatrix.array, initial=baseTrunk.instanceMatrix.array;
  const {crownRadii:[rx,rz]}=trees.find(asset=>asset.canopyFar===crown.geometry);
  assert.ok(Math.abs(Math.atan2(axis[2],axis[0])-heading)<1e-5);
  assert.ok(Math.abs(rx*Math.hypot(axis[0],axis[2])-6.6)<1e-5);
  assert.ok(Math.abs(rz*Math.hypot(axis[8],axis[10])-3.3)<1e-5);
  assert.equal(axis[5],initial[5]);
  assert.deepEqual(axis.slice(12,15),initial.slice(12,15));
  assert.deepEqual(crown.instanceMatrix.array,axis);
  assert.notDeepEqual(crown.instanceColor.array,baseCrown.instanceColor.array);
  assert.equal(group.userData.fittedCrownShapes,1);
  assert.equal(group.userData.observedCrownTones,1);
});

test('mapped foliage type and dimensions place the correct grounded representative form',()=>{
  const {meshes}=treeMeshes({...empty,trees:[[20,20,{leafType:'needleleaved',height:23,radius:4}]]},surface,trees);
  assert.equal(meshes.length,1);
  const [trunk,crown]=activeParts(meshes[0]);
  const fir=trees[3];
  assert.equal(crown.geometry,fir.canopyFar);
  const matrix=trunk.instanceMatrix.array;
  assert.ok(Math.abs(matrix[5]*fir.bounds.max.y-23)<1e-5);
  assert.ok(Math.abs(matrix[13]-29.88)<1e-5);
  assert.ok(Math.abs(fir.crownRadii[0]*Math.hypot(matrix[0],matrix[2])-4)<1e-5);
  assert.equal(meshes[0].userData.mappedLeafType,1);
  assert.equal(meshes[0].userData.mappedTreeDimensions,1);
});

test('water carries bounded shore-distance and bottom-attenuation attributes',()=>{
  const meshes=polygonsMeshes({...empty,water:[pond]},surface,makeMaterials());
  const {geometry}=meshes.at(-1);
  const shore=geometry.getAttribute('uv');
  assert.equal(geometry.getAttribute('position').count,shore.count);
  assert.ok(shore.array.every(Number.isFinite));
  assert.ok([...shore.array].some((value,index)=>index%2===0 && value>5));
  assert.ok([...shore.array].some((value,index)=>index%2===0 && value<.1));
});

test('paired mapped path ends share a terrain-conforming cross section through a bend',()=>{
  const bounds=[-16,-10,16,14], terrain={bounds,side:3,heights:[80,81,81,82,81,84,83,85,87]};
  const input=[{kind:'footway',paved:true,points:[[-10,0],[0,0]]},
    {kind:'path',paved:true,points:[[0,0],[6,8]]}];
  const roads=prepareRoads(input);
  assert.deepEqual(roadConnectionCounts(roads,bounds),{joins:1,junctions:0});
  assert.deepEqual(roads.map(r=>r.points),input.map(r=>r.points));
  const a=roadSection(roads[0],roads[0].stations.length-1),b=roadSection(roads[1],0);
  assert.deepEqual(a,b);
  assert.ok(a.nx<-.3 && a.miter>1.05);
  const body=roadMesh(roads,terrain,makeMaterials().roads).geometry.attributes.position;
  for (const sign of [-1,1]) {
    const x=a.x+a.nx*a.left*a.miter*sign,z=a.z+a.nz*a.left*a.miter*sign;
    assert.ok(Array.from({length:body.count},(_,idx)=>idx).some(i=>
      Math.hypot(body.getX(i)-x,body.getZ(i)-z)<1e-4 &&
      Math.abs(body.getY(i)-surfaceHeight(terrain,x,z)-.087)<1e-4));
  }
  const bridge=prepareRoads([input[0],{...input[1],bridge:true}]);
  assert.equal(roadConnectionCounts(bridge,bounds).joins,0);
  const separated=prepareRoads([input[0],{...input[1],points:[[.42,0],[6,8]]}]);
  assert.equal(roadConnectionCounts(separated,bounds).joins,0);
});

test('road markings clear a mapped T-junction without erasing the approaches',()=>{
  const terrain={bounds:[-25,-25,25,25],side:2,heights:[100,101,101,102]};
  const a={kind:'tertiary',paved:true,width:8,points:[[-23,0],[0,0],[23,0]]};
  const b={kind:'residential',paved:true,width:6,points:[[0,0],[0,23]]};
  const roads=prepareRoads([a,b]);
  assert.deepEqual(roadConnectionCounts(roads,terrain.bounds),{joins:0,junctions:1});
  const materials=makeMaterials();
  const {uv}=roadMesh(roads,terrain,materials.roads).geometry.attributes;
  assert.ok(uv.array.every(value=>value===-1));
  const {mesh,records}=buildStreetDetails({terrain,features:{roads},materials});
  const paint=mesh.geometry.attributes.position;
  assert.ok(records.some(record=>record.kind==='corridor paint'));
  assert.ok(Array.from({length:paint.count},(_,i)=>Math.abs(paint.getX(i))).every(x=>x>4));
});

test('a paved footpath stays on the DEM between samples and meets the ground along both edges',()=>{
  const terrain={bounds:[0,0,8,8],side:3,heights:[4,11,6,2,7,1,3,0,10]};
  const path={id:'path',kind:'footway',walk:true,paved:true,width:1.7,
    stations:[[-.5,2.7],[3.7,3.3],[8.5,3.9]]};
  const {geometry}=roadMesh([path],terrain,makeMaterials().roads);
  const p=geometry.toNonIndexed().attributes.position;
  const offset=(x,y,z)=>y-surfaceHeight(terrain,x,z);
  const edges=[];
  for(let i=0;i<p.count;i+=3) {
    const vertices=[i,i+1,i+2].map(index=>[p.getX(index),p.getY(index),p.getZ(index)]);
    const midpoint=vertices[0].map((_,axis)=>vertices.reduce((sum,v)=>sum+v[axis]/3,0));
    assert.ok(offset(...midpoint)>=.0179 && offset(...midpoint)<=.0871);
    for(const v of vertices) {
      assert.ok(v[0]>=-1e-6 && v[0]<=8+1e-6);
      edges.push(offset(...v));
    }
  }
  assert.ok(edges.some(lift=>lift<.02));
  assert.ok(edges.some(lift=>lift>.085));
});

test('a parking surface follows the terrain between samples and preserves its islands',()=>{
  const terrain={bounds:[0,0,8,8],side:3,heights:[0,7,4,5,11,1,4,9,6]};
  const lot={outer:[[.4,.4],[7.7,.4],[7.7,7.5],[.4,7.5]],holes:[[[2,2],[3,2],[3,3],[2,3]]]};
  const [paved]=polygonsMeshes({...empty,parking:[lot]},terrain,makeMaterials());
  const p=paved.geometry.attributes.position;
  for (let i=0;i<p.count;i+=3) {
    const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3;
    const y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3;
    const z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3;
    assert.ok(Math.abs(y-surfaceHeight(terrain,x,z)-.10)<1e-5);
    assert.ok(!(x>2 && x<3 && z>2 && z<3));
  }
});

test('road bodies and paint follow the terrain and side shoulders respect mapped curbs',()=>{
  const terrain={bounds:[0,0,16,16],side:4,heights:[0,6,2,4,2,11,3,0,6,4,0,9,0,3,2,6]};
  const road={id:8,kind:'tertiary',width:7,paved:true,curbSides:[-1],stations:[[-1,8],[7,8],[17,8]]};
  const {geometry}=roadMesh([road],terrain,makeMaterials().roads);
  assert.ok(geometry.index.count>geometry.attributes.position.count);
  const {position:p,uv}=geometry.toNonIndexed().attributes;
  const painted=[],shoulders=[];
  for (let i=0;i<p.count;i+=3) {
    const center=[0,1,2].map(axis=>[p.getComponent(i,axis),p.getComponent(i+1,axis),p.getComponent(i+2,axis)]
      .reduce((a,b)=>a+b,0)/3);
    const [x,y,z]=center,lift=y-surfaceHeight(terrain,x,z);
    if (uv.getY(i)>=0) {
      assert.ok(Math.abs(lift-.13)<1e-5);
      assert.ok(z>=4.5 && z<=11.5);
      painted.push(i);
    } else {
      assert.ok(lift>=.0249 && lift<=.1301);
      assert.ok(z>=11.5,'the side with a mapped curb begins at the road edge');
      shoulders.push(i);
    }
  }
  assert.ok(painted.length && shoulders.length);
});

test('artist trees retain their materials and exact transforms at every geometry detail',()=>{
  const asset=trees[0];
  const placements=[{matrix:new Matrix4().makeTranslation(5,7,9).toArray(),scale:1,
    artistLeaves:[1,1,1],bounds:asset.bounds.clone().translate(new Vector3(5,7,9))}];
  const qualityTiers=[asset.canopy,asset.canopyMid,asset.canopyFar].map(geometry=>[
    {geometry,material:asset.leaf,tint:'artistLeaves',crown:true},
  ]);
  const group=treeDetailGroup({...asset,qualityTiers},placements,{});
  for (const [level,x] of [[2,230],[1,65],[0,5],[2,230]]) {
    updateTreeDetail(group,new Vector3(x,9,9),60);
    const [tree]=activeParts(group);
    assert.equal(tree.material.map,asset.leaf.map);
    assert.equal(tree.material.alphaTest,asset.leaf.alphaTest);
    assert.equal(tree.geometry,qualityTiers[level][0].geometry);
    assert.deepEqual(Array.from(tree.instanceMatrix.array),placements[0].matrix);
    assert.equal(visibleTreeDetail(group).artistTrees[level],1);
  }
  updateTreeDetail(group,new Vector3(35,7,9),60);
  const blended=activeParts(group);
  assert.deepEqual(blended.map(mesh=>mesh.userData.treeTier).sort(),[0,1]);
  assert.ok(blended.every(mesh=>mesh.instanceMatrix.array[12]===5));
});

test('a mapped parking aisle shares the lot floor while the approach retains its road surface',()=>{
  const lot={box:[3,4,35,35],outer:[[3,4],[35,4],[35,35],[3,35]],holes:[]};
  const make=points=>({kind:'service',paved:true,width:4,points,box:[0,14,29,20]});
  const aisle=prepareRoads([make([[8,18],[29,18]])]);
  const approach=prepareRoads([make([[.5,18],[29,18]])]);
  const material=makeMaterials().roads;
  assert.ok(roadMesh(aisle,surface,material));
  assert.equal(roadMesh(aisle,surface,material,null,[lot]),null);
  const retained=roadMesh(approach,surface,material,null,[lot]);
  assert.ok(retained);
  assert.ok(retained.geometry.attributes.position.array.filter((_,i)=>i%3===0).every(x=>x<7));
});
