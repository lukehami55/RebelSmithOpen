import test from 'node:test';
import assert from 'node:assert/strict';
import {stations,thin,walkLamp,wallEnds,campusFurniture} from './campus.js';
import {groundsOf} from '../ground/tended.js';
import {Placer} from './place.js';
import {Sink} from '../buildings/mesh.js';

const box=(w,n,e,s)=>({box:[w,n,e,s],outer:[[w,n],[e,n],[e,s],[w,s]],holes:[]});
const campus={...box(-200,-200,500,500),id:'z1',subtype:'education',kind:'university'};
const hall={...box(100,20,150,50),id:'b1',area:1500,name:'Wenona Hall',kind:'university'};
const walk=(id,points)=>({path:{id,cls:'footway',points,box:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]},points,half:1.2,kind:'walk'});
const lines=[walk('w1',[[-100,120],[360,120]]),walk('w2',[[125,50.4],[125,120]])];
function furnish(bounds,extra={}) {
  const paved=(x,z)=>Math.abs(z-120)<1.2 || Math.abs(x-125)<1.2 && z>50 && z<120,built=(x,z)=>x>100 && x<150 && z>20 && z<50;
  const tile={bounds,origin:{centerLat:40,centerLon:-90,mPerDegLat:111000,mPerDegLon:85000},height:()=>0,surfaceAt:(x,z)=>built(x,z)?'building':paved(x,z)?'sidewalk':'ground',walkPlan:{lines},
    vectors:{zones:[campus],land:[],nearBuildings:[hall],landmarks:[],streetLamps:[],...extra}};
  const put=new Placer(tile),sink=new Sink();
  campusFurniture(put,sink);
  const out={};for (const p of put.rows.packets()) out[p.kind]=Array.from({length:p.count},(_,i)=>[p.data[i*12],p.data[i*12+2]]);
  return {out,sink};
}

test('a campus walk has lamps along it, a rack and a name board at the door it leads to',()=>{
  const {out,sink}=furnish([0,0,256,256]),lamps=out['lamp.walk'] ?? out['lamp.acorn'];
  assert.ok(lamps.length>=6 && lamps.length<=11,String(lamps.length));
  assert.ok(lamps.every(([x,z])=>Math.abs(z-120)>1.3 || Math.abs(x-125)<4));
  assert.equal(out['rack.row']?.length,1);
  assert.ok(sink.output().meshes.some(m=>/Sign/.test(m.material)));
});

test('two tiles place the same lamps along their seam',()=>{
  const a=furnish([0,0,256,256]).out,b=furnish([256,0,512,256]).out,whole=furnish([0,0,512,256]).out,all=o=>(o['lamp.walk'] ?? o['lamp.acorn'] ?? []).map(p=>p.map(v=>v.toFixed(1)).join()).sort();
  assert.deepEqual([...all(a),...all(b)].sort(),all(whole));
});

test('mapped lamps are not doubled, and no lamp is made up on a school ground or outside any ground',()=>{
  const every=Array.from({length:30},(_,i)=>[-100+i*16,122]);
  assert.ok(((o=>o['lamp.walk'] ?? o['lamp.acorn'])(furnish([0,0,256,256],{streetLamps:every}).out) ?? []).length<=3);
  assert.equal(furnish([0,0,256,256],{zones:[]}).out['lamp.walk'],undefined);
  const school=furnish([0,0,256,256],{zones:[{...campus,kind:'school'}]}).out;
  assert.equal(school['lamp.walk'] ?? school['lamp.acorn'],undefined);
});

test('helpers',()=>{
  assert.deepEqual(stations(93,31).length,3);
  const list=[{x:0,z:0,rank:1},{x:10,z:0,rank:2},{x:20,z:0,rank:1}];
  assert.deepEqual(thin(list,15).map(p=>p.x),[10]);
  assert.equal(groundsOf({zones:[campus]})(0,0).kind,'college');
  assert.equal(walkLamp({kind:'medical',id:'q'}),'lamp.walk');
  const [d]=wallEnds([lines[1]],[hall]);
  assert.ok(Math.abs(d.x-125)<.01 && Math.abs(d.nz-1)<.01);
});
