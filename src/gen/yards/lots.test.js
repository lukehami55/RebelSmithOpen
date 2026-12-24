import test from 'node:test';
import assert from 'node:assert/strict';
import {joinRears,lineSeen,linesOf,lotLines} from './lots.js';
import {blockerIndex,readHouses,readLots} from './read.js';
import {planFences,weighFences} from './fences.js';

const box=(id,x0,z0,x1,z1,area)=>({id,outer:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],holes:[],box:[x0,z0,x1,z1],area:area ?? (x1-x0)*(z1-z0),minHeight:0});
const street=z=>({cls:'residential',points:[[-200,z],[200,z]],box:[-200,z,200,z],width:8});
/** Two rows back to back; the homes stand up to `rough` metres out of line, as built ones do. */
function block({rough=0,wide=12,pitch=22,extra=[],biome='midwest',each=6}={}) {
  const homes=[];
  for (let k=0;k<each;k++) {const x=-pitch*each/2+k*pitch,j=rough*((k*7%5)/2-1),i=rough*((k*3%5)/2-1);homes.push(box(`n${k}`,x,-30+j,x+wide,-18+j),box(`s${k}`,x,14+i,x+wide,26+i));}
  const all=[...homes,...extra];
  return {key:'0,0',bounds:[-128,-128,128,128],padded:[-192,-192,192,192],region:{biome},imagery:null,rawHeight:()=>5,
    vectors:{nearBuildings:all,buildings:all,roads:[street(-48),street(44)],paths:[],rails:[],water:[],pitches:[],parking:[],playgrounds:[],golf:[],pools:[],land:[],landmarks:[]}};
}
const lay=tile=>{const houses=readLots(readHouses(tile),blockerIndex(tile)),lots=lotLines(houses);joinRears(houses,lots);return {houses,lots};};
/** A survey with something standing in the cells `on` picks. */
const survey=on=>{const bounds=[-176,-176,176,176],n=352,car=new Uint8Array(n*n);for (let j=0;j<n;j++) for (let i=0;i<n;i++) if (on(i-176+.5,j-176+.5)) car[j*n+i]=3;return {vehicles:{bounds,step:1,cols:n,rows:n,car}};};

test('the line behind a row runs straighter than the houses stand, and both rows agree on it',()=>{
  let line=0,raw=0;
  for (const rough of [1.2,2.4,3]) {
    const {houses,lots}=lay(block({rough})),bend=list=>{let s=0;for (let k=1;k+1<list.length;k++) s+=Math.abs(list[k-1]-2*list[k]+list[k+1]);return s/(list.length-2);};
    const row=houses.filter(h=>h.id.startsWith('n')),corners=[...new Set(row.flatMap(h=>Object.values(h.sides).map(s=>s.key)))].map(k=>lots.corners.get(k)).sort((a,b)=>a[0]-b[0]);
    line+=bend(corners.map(c=>c[1]));raw+=bend(row.map(h=>h.frame.z+h.frame.hu+h.rear));
    for (const h of houses.filter(h=>h.id.startsWith('s'))) for (const p of [h.rearLine.a,h.rearLine.b]) {
      const near=corners.reduce((a,b)=>Math.abs(b[0]-p[0])<Math.abs(a[0]-p[0])?b:a);
      assert.ok(Math.hypot(near[0]-p[0],near[1]-p[1])<.8,`${near} ${p}`);
    }
  }
  assert.ok(line<raw*.6,`${line} of ${raw}`);
});

test('a yard runs on past its own shed',()=>{
  const plain=lay(block()).houses.find(h=>h.id==='n2').rear,shed=lay(block({extra:[box('shed',-20,-8,-16,-4)]})).houses.find(h=>h.id==='n2').rear;
  assert.ok(Math.abs(plain-shed)<.7,`${plain} ${shed}`);
});

test('a fence in the survey is seen, a hedge-wide block or an empty line is not, and it is followed where it stands',()=>{
  const at=(on)=>lineSeen({lidar:survey(on)},[0,-15],[0,15]);
  assert.ok(at(x=>Math.abs(x-.5)<.6).survey>.8);
  assert.ok(at(()=>true).survey<.1);
  assert.ok(at(()=>false).survey<.1);
  const off=at(x=>Math.abs(x-2.5)<.6);
  assert.ok(off.survey>.8 && Math.abs(Math.abs(off.shift)-2.5)<.8,`${off.shift}`);
  assert.equal(lineSeen({},[0,0],[0,20]).survey,null);
  // Both neighbours still share the line after it moved.
  const tile=block();
  tile.lidar=survey((x,z)=>z>-24 && z<20 && Math.abs(x+27.5+2)<.6);
  const {houses,lots}=lay(tile),look=linesOf(tile);
  for (const h of houses) look(h,lots);
  for (const s of lots.sides.values()) if (s.houses.length===2) assert.ok(Math.abs(lots.corners.get(s.key)[0]-s.p[0])<.05,'line and corner moved together');
});

const closed=(tile,{seen=()=>[],year=null,pool=null}={})=>{
  const {houses}=lay(tile);
  if (pool) for (const h of houses) h.hasPool=pool;
  weighFences(houses,tile.region,seen,year);
  return houses.reduce((s,h)=>s+h.closed,0)/houses.length;
};
test('a block is closed more often with fences in sight, with pools and where lots are small and old; a park of mobile homes is not',()=>{
  const base=closed(block()),line=(survey,photo)=>[{survey,photo,length:20},{survey,photo,length:20}];
  assert.ok(closed(block(),{seen:()=>line(.6,14)})>base+.2);
  assert.ok(closed(block(),{seen:()=>line(0,2)})<base-.1);
  assert.ok(closed(block(),{pool:true})>base+.2);
  assert.ok(Math.abs(closed(block(),{pool:'caged'})-base)<1e-9);
  assert.ok(closed(block(),{year:()=>1930})>base);
  const {houses:park}=lay(block({wide:7,pitch:12,each:14}));
  weighFences(park,{biome:'midwest'},()=>[],()=>1985);
  for (const h of park.filter(h=>Math.abs(h.frame.x)<30)) assert.ok(h.closed<.15,`${h.closed}`);
  assert.ok(closed(block({biome:'desert'}))>.85);
});

test('one block, one habit: most yards of a block agree, and the same block always gives the same fences',()=>{
  let same=0,all=0;
  for (const biome of ['midwest','south','southeast','northeast','plains','florida']) {
    const make=()=>{const t=block({biome}),h=readLots(readHouses(t),blockerIndex(t));return {h,runs:planFences(h,t.region,{skip:()=>false})};},a=make(),b=make(),n=a.h.filter(h=>h.fenced).length;
    assert.deepEqual(a.runs.map(r=>r.spans),b.runs.map(r=>r.spans));
    same+=Math.max(n,a.h.length-n);all+=a.h.length;
  }
  assert.ok(same/all>.7,`${same}/${all}`);
});
