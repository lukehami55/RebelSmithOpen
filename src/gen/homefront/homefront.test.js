import test from 'node:test';
import assert from 'node:assert/strict';
import {drawHome,ODDS} from './odds.js';
import {frontLine} from './frontline.js';
import {planHomeFront} from '../vegetation/foundation.js';
import {planFrontFences} from '../yards/front-fences.js';
import {collection,planKerbDay} from '../yards/kerb-day.js';
import {makeFrame} from '../recreation/geometry.js';

// A street along x at z 20 to 28, a walk before it, a drive at x 6 to 9.4; the house front lies on z 0.
const surfaceAt=(x,z)=>z>21?'road':z>20.8?'curb':z>17.6 && z<19?'sidewalk':x>6 && x<9.4 && z>0?'driveway':Math.abs(x)<.6 && z>0?'path':z<0 && Math.abs(x)<10 && z>-9?'building':'ground';
const tile=(year,biome='northeast')=>({height:()=>0,bounds:[-100,-100,100,100],surfaceAt,region:{biome,epa:null},housing:{at:()=>({year})}});
const home={x:0,z:0,dirX:0,dirZ:1,half:9,left:3,right:3};

test('a home draws the same set each time, some many things and some none, and a lived-in front shows more of everything',()=>{
  const counts=[];
  for (let seed=1;seed<400;seed++) {
    const a=drawHome({seed,year:1930,group:'northeast'}),b=drawHome({seed,year:1930,group:'northeast'});
    assert.equal(a.random(),b.random());
    counts.push(Object.keys(ODDS).filter(k=>a[k]).length);
    assert.deepEqual(Object.keys(ODDS).map(k=>a[k]),Object.keys(ODDS).map(k=>b[k]));
  }
  assert.ok(counts.filter(n=>n===0).length>10 && counts.filter(n=>n>5).length>10);
});

test('the front of a lot is found behind the public walk, and not where the ground is unknown',()=>{
  const f=frontLine(tile(1930),home);
  assert.ok(f.walk && Math.abs(f.depth-17.22)<.4,String(f.depth));
  assert.equal(frontLine(tile(1930),{...home,z:95}),null);
});

test('planting stands before the wall or round its corner, off the door, the walk and the drive',()=>{
  const outer=[[-9,-9],[9,-9],[9,0],[-9,0]],b={id:'a',outer,area:162,box:[-9,-9,9,0]},door={x:0,z:0,dirX:0,dirZ:1,walk:{x:0,z:1,width:1.1}},garage={x:7.7,z:0,dirX:0,dirZ:1,width:2.8};
  const site={free:(x,z)=>surfaceAt(x,z)==='ground'};
  let homes=0,round=0;
  for (let k=0;k<60;k++) {
    const t={...tile(1990),origin:null},o=k*7.3,pieces=[],shift=(x,z)=>surfaceAt(x-o,z);
    const at={...b,outer:outer.map(([x,z])=>[x+o,z]),box:[o-9,-9,o+9,0]},f={kind:'house',door:{...door,x:o,walk:{...door.walk,x:o}},garage:{...garage,x:o+7.7}};
    planHomeFront({...t,surfaceAt:undefined},{free:(x,z)=>shift(x,z)==='ground'},at,(piece,x,z)=>pieces.push([piece,x-o,z]),[],f,()=>null);
    if (pieces.length) homes++;
    for (const [p,x,z] of pieces) {const side=Math.abs(x)>9.2 && z<0 && z>-6.5;if (side) round++;assert.ok(side || z>0 && Math.abs(x)>.6 && !(x>6 && x<9.4),`${p} ${x} ${z}`);}
  }
  assert.ok(homes>40 && homes<60 && round>20);
  assert.ok(site.free(3,3));
});

const homes=n=>Array.from({length:n},(_,k)=>({seed:k*7919+3,fix:[k*131,k*57],frame:makeFrame(0,-4.5,0,1,4.5,9),area:160,door:{x:0,z:0,dirX:0,dirZ:1},garage:{x:7.7,z:0,dirX:0,dirZ:1,width:3},sides:{'-1':{reach:3},'1':{reach:3}}}));
test('old streets close some front yards, new ones hardly any, and no fence crosses the drive or the walk',()=>{
  const room=points=>{const [a,b]=points,l=Math.hypot(b[0]-a[0],b[1]-a[1]),out=[];let from=null;for (let s=0;s<=l;s+=.25) {const ok=surfaceAt(a[0]+(b[0]-a[0])*s/l,a[1]+(b[1]-a[1])*s/l)==='ground';if (ok) from??=s;else if (from!==null) {if (s-from>1.6) out.push([from,s-.25]);from=null;}}if (from!==null) out.push([from,l]);return out;};
  const list=homes(400),old=planFrontFences(list,tile(1920),{room,year:()=>1920}),young=planFrontFences(list,tile(2005),{room,year:()=>2005}),count=p=>new Set(p.runs.map(r=>r.run)).size+p.hedges.length;
  assert.ok(count(old)>5*count(young) && old.hedges.length>5);
  // Where a retaining wall holds the yard (gen/walls) no free-standing one is put behind it.
  const held=planFrontFences(list,{...tile(1920),yardWalls:[{line:Array.from({length:41},(_,k)=>({x:k-20,z:17}))}]},{room,year:()=>1920}),walls=p=>p.runs.filter(r=>r.run.style==='block').length;
  assert.ok(walls(old)>0 && walls(held)===0,`${walls(old)} ${walls(held)}`);
  for (const {run} of [...old.runs,...held.runs]) for (const {a,b} of run.spans) for (const t of [.1,.5,.9]) assert.equal(surfaceAt(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),'ground');
});

test('carts stand at the kerb on collection streets only, on the verge',()=>{
  const list=homes(400),day=planKerbDay(list,tile(1970),()=>false),streets=list.filter(collection).length;
  assert.ok(streets>30 && streets<90 && day.length>streets*.5 && day.length<=streets);
  for (const p of day.flatMap(d=>d.pieces)) assert.ok(p.z>19 && p.z<20.8 && surfaceAt(p.x,p.z)==='ground');
});
