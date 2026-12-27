import test from 'node:test';
import assert from 'node:assert/strict';
import {drawHeights,drawPorches,createLocalSky,localUniforms} from './local-sky.js';
import {displayLights} from './lamps.js';
import {Sink} from '../gen/buildings/mesh.js';
import {OPEN,shopPane,pane} from '../gen/buildings/openings.js';
import {PerspectiveCamera,Vector3,Vector4} from 'three';
import {projectScatter} from './sun-scatter.js';

test('forward scatter requires a visible low sun and tracks the actual lens',()=>{
  const camera=new PerspectiveCamera(62,1.6,.22,16000),screen=new Vector4(),tint=new Vector3();
  const sun=new Vector3(.1,.13,-1).normalize();
  projectScatter(camera,sun,0,screen,tint);
  assert.ok(screen.x>.5 && screen.y>.5 && screen.w>.99 && tint.x>tint.z);
  const span=screen.z,offset=screen.x-.5;
  camera.fov=82;camera.updateProjectionMatrix();
  projectScatter(camera,sun,.5,screen,tint);
  // A wider lens covers more of the scene and moves the disc toward the centre.
  assert.ok(screen.z>span && screen.x-.5<offset && screen.w===.5);
  for (const [direction,cloud] of [[sun,1],[sun.clone().negate(),0],[new Vector3(0,.95,-.3),0],[new Vector3(0,.13,1),0],[new Vector3(1,.1,-.01),0]]) {
    projectScatter(camera,direction,cloud,screen,tint);
    assert.equal(screen.w,0);
  }
});

const house={kind:'building',y0:12,y1:18,ring:[[0,0],[6,0],[6,6],[3,6],[3,3],[0,3]]};
function tile() {
  return {bounds:[0,0,64,64],shown:true,colliders:[house,{kind:'tree',x:9,z:3,y0:11.5}],
    meta:{vegetation:{list:[{x:9,z:3,h:10,r:5}]}}};
}
const at=(data,x,z)=>Array.from(data.subarray((x+z*256)*4,(x+z*256)*4+4));

test('local silhouettes keep concave corners, upper and lower bounds and canopy openings',()=>{
  const a=tile(),data=new Uint8Array(256*256*4);
  drawHeights(data,[a],0,0,0);
  assert.deepEqual(at(data,1,5),[0,0,0,0]);
  assert.deepEqual(at(data,6,5),[18,12,0,255]);
  assert.deepEqual(at(data,12,4),[22,15,255,255]);
  const before=data.slice();
  a.colliders.reverse();
  drawHeights(data,[a],0,0,0);
  assert.deepEqual(data,before);
  a.colliders[0].gone=true;
  drawHeights(data,[a],0,0,0);
  assert.equal(at(data,12,4)[3],0);
  a.shown=false;
  drawHeights(data,[a],0,0,0);
  assert.equal(data.some(Boolean),false);
});

test('indexed silhouettes match raw footprints across split rows, clipping and overlaps',()=>{
  const ring=[[-4,0],[-4,9],[12,9],[12,0],[8,0],[8,6],[3,6],[3,0]];
  const wings={...house,ring,y1:28,box:[-4,0,12,9]};
  const indexed={...tile(),colliders:[wings,{...house,box:[0,0,6,6]}]};
  const raw={...indexed,colliders:indexed.colliders.map(({box,...c})=>c)};
  const a=new Uint8Array(256*256*4),b=a.slice();
  for (const x of [-192,-186,-12,0,12]) for (const z of [-192,-186,0,12]) {
    drawHeights(a,[indexed],x,0,z);
    drawHeights(b,[raw],x,0,z);
    assert.deepEqual(a,b);
    if (x===0 && z===0) {
      assert.equal(at(a,1,2)[0],28);
      assert.equal(at(a,5,2)[0],18);
      assert.equal(at(a,9,2)[0],0);
      assert.equal(at(a,9,10)[0],28);
    }
  }
});

test('the camera crosses a snap boundary without moving the house or re-uploading on every frame',()=>{
  const t=tile(),world={tiles:new Map([['a',t]]),destroyed:new Set(),onTile(fn){this.change=fn;return ()=>this.change=null;}};
  assert.equal(createLocalSky(world,false),null);
  const field=createLocalSky(world),pos={x:0,y:12,z:0},data=localUniforms.localHeights.value.image.data;
  field.update(pos);
  const first=at(data,129,129);
  assert.equal(first[3],255);
  field.update({...pos,x:3});
  assert.equal(field.stats.updates,1);
  field.update({...pos,x:7});
  assert.deepEqual(at(data,113,129),first);
  world.change('replace',t);
  field.update({...pos,x:7});
  assert.equal(field.stats.updates,3);
  world.destroyed.add('tree');
  field.update({...pos,x:7});
  assert.equal(field.stats.updates,4);
  field.dispose();
  assert.equal(localUniforms.localBox.value.w,0);
  assert.equal(world.change,null);
});

test('display spill follows the real facade and shares the food tenant schedule',()=>{
  const sink=new Sink(),color=[.5,.5,.5],F=(s,y,o)=>[s,y,o];
  sink.owner='b:restaurant';
  shopPane(sink,F,4,18,true)(10,4.5,9,2,OPEN.store,color,3);
  sink.owner='b:office';
  pane(sink,F,3,4,1.5,2,OPEN.hung,color,25);
  pane(sink,(s,y,o)=>[-o,y,s],6,4,2,2,OPEN.lobby,color,29);
  const packet=sink.buf('bldgOpening','all',false).packet();
  const list=displayLights({packets:[packet]});
  assert.equal(list.length,3);
  const [a,b,lobby]=list;
  assert.deepEqual(list.map(l=>l.owner),['b:restaurant','b:restaurant','b:office']);
  assert.equal(a.suite,274);
  assert.equal(b.suite,274);
  assert.deepEqual([a.x,b.x],[7.75,12.25]);
  assert.ok(a.z>0 && Math.abs(a.y-5.7)<1e-5);
  assert.ok(lobby.lobby && lobby.suite===29 && lobby.x<0 && lobby.z===6);
  packet.index.fill(0);
  assert.deepEqual(displayLights({packets:[packet]}),[]);
});

test('a porch is dark at the wall, light at its open side, and says nothing of the lawn before it or of a porch without a roof',()=>{
  const data=new Uint8Array(256*256*4),porch={kind:'porch',under:74.4,ring:[[20,20],[32,20],[32,26],[20,26]]},at=(x,z)=>[...data.slice((Math.floor(z/.75)*256+Math.floor(x/.75))*4).slice(0,4)];
  const t={bounds:[0,0,64,64],shown:true,colliders:[porch,{kind:'porch',ring:[[40,20],[46,20],[46,23],[40,23]]}]};
  drawPorches(data,[t],0,0,0);
  const wall=at(26,20.5),edge=at(26,25.6);
  assert.equal(wall[3],255);assert.ok(Math.abs(wall[0]/4+wall[2]/1020+48-74.4)<.01);
  assert.ok(wall[1]/42>4.8 && edge[1]/42<1);
  assert.equal(at(26,28)[3],0);assert.equal(at(43,21.5)[3],0);
  // The wall itself asks a step into the house as well: the porch reaches there.
  assert.equal(at(26,19.6)[3],255);
  porch.gone=true;drawPorches(data,[t],0,0,0);
  assert.ok(data.every(v=>v===0));
});
