import test from 'node:test';
import assert from 'node:assert/strict';
import {buildNetwork} from '../roads/network.js';
import {paintLines} from '../roads/sections.js';
import {Paint} from '../roads/markings.js';
import {readCrossing} from './read-crossing.js';
import {crosswalk} from './paint.js';
import {assembleStreet} from './assemble.js';
import {polygonRegion} from '../ground/clip.js';

test('walk joints follow the concrete on each side of road cuts and tile seams',()=>{
  const tile={
    network:{nodes:new Map(),edges:[]},field:{height:()=>.15,normal:()=>{}},height:()=>.15,
    surfaceAt:(x,z)=>x>=6&&x<10?'road':z<.6?'sidewalk':'ground',
    vectors:{paths:[],sites:[]},walkPlan:{lines:[{kind:'walk',points:[[0,0],[20,0]],half:1}]}
  };
  function cuts(w,e) {
    const result=assembleStreet({...tile,bounds:[w,-10,e,10]},{shade:[],stands:[]});
    return result.meshes.find(m=>m.material==='paint');
  }
  const {position,index}=cuts(0,20);
  assert.equal(index.length,8*6);
  for (let i=0;i<position.length;i+=3) {
    assert.equal(tile.surfaceAt(position[i],position[i+2]),'sidewalk');
    assert.ok(Math.abs(position[i+1]-.156)<1e-6);
  }
  assert.deepEqual([...cuts(0,14).position,...cuts(14,20).position],[...position]);
  // Brick is laid, not poured: no joint is cut into it.
  tile.regions={laid:[{finish:'brick',region:polygonRegion([{outer:[[-2,-3],[6,-3],[6,3],[-2,3]],holes:[]}])}]};
  const poured=cuts(0,20);
  assert.ok(poured.index.length>0 && poured.index.length<index.length);
  for (let i=0;i<poured.position.length;i+=3) assert.ok(poured.position[i]>=10);
});

test('one exposure per crossing, with marks worn only along actual wheel paths',()=>{
  const p={x:0,z:0,dx:1,dz:0};
  const read=contrast=>readCrossing({color(x,z) {
    const bar=x>=0 && x<3 && Math.abs(z-Math.round(z/1.25)*1.25)<.3;
    return Array(3).fill(bar?90+contrast:90);
  }},p,6);
  const emit=look=>{
    const row=[];
    crosswalk({polygon(o,dx,dz,shape,rgb){row.push({shape,rgb});}},p,6,look,{k:.24});
    return row;
  };
  const bright=read(120),faded=read(24);
  assert.ok(Math.abs(bright.contrast-120)<1e-6);
  assert.ok(Math.abs(faded.contrast-24)<1e-6);
  const clean=emit(bright),tracks=[.88];
  const fresh=emit({...bright,tracks}),old=emit({...faded,tracks});
  assert.deepEqual(clean.map(q=>q.shape),old.map(q=>q.shape));
  const mid=Math.floor(old.length/2);
  assert.ok(old[mid].rgb[0]<old[0].rgb[0]);
  assert.ok(old[0].rgb[0]<fresh[0].rgb[0]);
  assert.ok(old.every(q=>q.rgb[0]>.55));
  for (const look of [{rainbow:true},{style:'brick'},{style:'decorative'}]) {
    assert.deepEqual(emit(look),emit({...look,tracks,contrast:20}));
  }
});

test('braking wear strengthens approaching tracks without moving paint or darkening departing tracks',()=>{
  const [edge]=buildNetwork([{id:'r',name:'Main',points:[[0,0],[120,0]],cls:'secondary',
    oneway:0,level:0,facts:{lanes:4},box:[0,0,120,0]}]).edges;
  function tracks(options) {
    const paint=new Paint([-10,-15,130,15],{base:()=>0,normal:()=>{}});
    paint.wear=Object.assign(new Paint(paint.bounds,paint.field),{uv:[]},options);
    paintLines(paint,edge,16,104);
    return paint.wear;
  }
  const normal=tracks({});
  for (const side of [-1,1]) {
    const worn=tracks(side>0?{brakeB:16}:{brakeA:16});
    assert.deepEqual(worn.position,normal.position);
    assert.deepEqual(worn.index,normal.index);
    let count=0;
    for (let i=0;i<worn.position.length/3;i++) {
      const a=worn.color[4*i],old=normal.color[4*i];
      if (a===old) continue;
      const x=worn.position[3*i],z=worn.position[3*i+2];
      assert.ok(a>old && a<=1 && z*side>0);
      assert.ok((side>0?120-x:x)<40);
      count++;
    }
    assert.ok(count>0);
  }
});
