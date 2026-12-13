import test from 'node:test';
import assert from 'node:assert/strict';
import {readStock,onTrack} from './read-stock.js';
import {freightRecipe} from './stock.js';
import {readPlatforms,platformParts} from './platforms.js';

function track(x) {
  const points=[[x,-60],[x,60]],list=Array.from({length:61},(_,i)=>({x,z:-60+i*2,s:i*2,dx:0,dz:1,y:i*.018,cross:0}));
  return {points,list,box:[x,-60,x,60],kind:'standard_gauge'};
}
function yard(service='yard') {
  const rail={...track(0),service};
  return {tile:{bounds:[-30,-30,30,30],vectors:{rails:[rail],sites:[]},imagery:{
    color:(x,z)=>Math.abs(x)<1.49 && Math.abs(z)<8.4?[164,96,84]:[78,76,74],ndvi:()=>0}},rail};
}
test('freight requires a body along a service track and wheels share the rail-head grade',()=>{
  const {tile,rail}=yard(),obs=readStock(tile,[rail]);assert.equal(obs.length,1);
  const cars=freightRecipe(tile,[rail]);assert.equal(cars.filter(p=>p.key==='truck').length,2);
  const bogies=cars.filter(p=>p.key==='truck');assert(bogies[1].y>bogies[0].y);
  for (const p of bogies) assert.equal(p.y,onTrack(rail.list,p.z+60).y);
  assert(cars[0].sy>0);
});
test('bare ballast, the main line, passenger track and a crossing inside the body are excluded',()=>{
  const {tile,rail}=yard('');
  assert.deepEqual(readStock(tile,[rail]),[]);
  rail.service='yard';rail.list.find(p=>p.z===6).cross=1;assert.deepEqual(readStock(tile,[rail]),[]);
  rail.list.forEach(p=>p.cross=0);tile.imagery.color=()=>[142,142,139];assert.deepEqual(readStock(tile,[rail]),[]);
  // Paired sunlit stripes on a pale yard bed, with the same ballast beyond them.
  tile.imagery.color=x=>Math.abs(Math.abs(x)-2.2)<.35?[206,199,183]:[169,160,145];
  assert.deepEqual(readStock(tile,[rail]),[]);
  const other=yard();other.rail.streetTags={usage:'main'};assert.deepEqual(readStock(other.tile,[other.rail]),[]);
});
test('mapped narrow platform follows the passenger track and rejects a bus stop or a distant strip',()=>{
  const {tile,rail}=yard('');
  const s={kind:'platform',type:'area',cls:'platform',id:'station',name:'Station',raw:{railway:'platform'},
    outer:[[2,-30],[6,-30],[6,30],[2,30]],box:[2,-30,6,30],holes:[]};tile.vectors.sites=[s];
  const p=readPlatforms(tile);assert.equal(p.length,5);assert(p.every(q=>q.w===4 && q.l===12));
  assert(p.flatMap(platformParts).some(q=>q.key==='stationSign' && q.name==='Station'));
  s.raw.bus='yes';assert(!readPlatforms(tile).length);delete s.raw.bus;tile.vectors.rails=[track(26)];assert(!readPlatforms(tile).length);
});

test('successive roofs form a coupled cut and the adjacent empty siding stays clear',()=>{
  const {tile,rail}=yard(),bare={...track(5),service:'siding'};
  tile.vectors.rails.push(bare);
  tile.imagery.color=(x,z)=>Math.abs(x-.9)<1.5 && Math.abs(z)<48 && Math.abs((z+110)%20-10)>1?
    [163,Math.floor((z+50)/20)%2?103:127,91]:[89,87,83];
  const parts=readStock(tile,[rail,bare]);
  assert(parts.length>=3);assert(parts.every(p=>Math.abs(p.x)<.01));
  assert(parts.some((p,i)=>i>0 && Math.abs((p.s-parts[i-1].s)-(p.length+.24))<.7));
});

test('a blocked freight slot is rejected before the lateral roof probes',()=>{
  const {tile,rail}=yard();
  const colour=tile.imagery.color;
  let probes=0;
  tile.imagery.color=(x,z)=>{
    // The pitch scan only reads the rail centre and its fixed offsets.
    if (Math.abs(Math.abs(x)-1.3)<.001 && Math.abs(z)<8) probes++;
    return colour(x,z);
  };
  tile.vectors.crossings=[{point:[0,0]}];
  assert.deepEqual(readStock(tile,[rail]),[]);
  assert.equal(probes,0);
  tile.vectors.crossings=[];
  tile.imagery.color=(x,z)=>colour(x-1.3,z);
  const [car]=readStock(tile,[rail]);
  assert.equal(car.score,7);
  assert.equal(car.x,0);
  assert.deepEqual(car.c,[164,96,84]);
});
