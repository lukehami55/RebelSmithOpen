import test from 'node:test';
import assert from 'node:assert/strict';
import {gateways,layStairs,yardsOf} from './campus-grounds.js';

test('steps climb a bank from its foot to its head, never under the ground',()=>{
  for (const [length,drop] of [[3,1],[6,1.9],[12,3.6],[20,2.2]]) {
    const height=x=>drop*(1-x/length),plan=layStairs([[length,0],[0,0]],height);
    assert.ok(plan,`${length} ${drop}`);
    assert.deepEqual(plan.line[0],[0,0]);
    const last=plan.flights.at(-1);
    assert.ok(Math.abs(last.layout.end-length)<1e-6 && Math.abs(last.layout.foot)<.1);
    for (const f of plan.flights) {
      assert.ok(f.layout.rise>.1 && f.layout.rise<.2 && f.layout.n<=12);
      assert.ok(f.from>=height(f.start-f.flat));
      for (let i=1;i<=f.layout.n;i++) assert.ok(f.from-i*f.layout.rise>=height(f.start+(i-1)*f.layout.run)-1e-6);
    }
  }
});
test('no steps on the level, up a cliff, round a bend or over a hump',()=>{
  assert.equal(layStairs([[0,0],[6,0]],()=>0),null);
  assert.equal(layStairs([[0,0],[2,0]],x=>x*2),null);
  assert.equal(layStairs([[0,0],[4,0],[4,4]],(x,z)=>(x+z)*.2),null);
  assert.equal(layStairs([[0,0],[8,0]],x=>x*.2+(x>3 && x<5?1.5:0)),null);
});

const campus={id:'c',holes:[],subtype:'education',kind:'college',name:'Example State University',box:[0,0,300,300],outer:[[0,0],[300,0],[300,300],[0,300]]};
const node=(x,z)=>({x,z,edges:[]}),join=(a,b,o)=>{const edge={a,b,points:[[a.x,a.z],[b.x,b.z]],length:Math.hypot(a.x-b.x,a.z-b.z),half:3,...o};a.edges.push({edge,out:true});b.edges.push({edge,out:false});return edge;};
function town() {
  const west=node(-100,-10),gate=node(150,-10),east=node(400,-10),end=node(150,120);
  join(west,gate,{cls:'secondary',name:'Main Street',half:6});join(gate,east,{cls:'secondary',name:'Main Street',half:6});join(gate,end,{cls:'service',half:3});
  const hall={id:'h',area:1500,box:[130,125,170,165],outer:[[130,125],[170,125],[170,165],[130,165]]};
  return {origin:{centerLat:40,centerLon:-90,mPerDegLat:111000,mPerDegLon:85000},vectors:{zones:[campus],nearBuildings:[hall]},network:{nodes:new Map([west,gate,east,end].map((n,i)=>[i,n]))}};
}
test('a campus has its name where its road leaves the main street, and a yard where the road ends at a hall',()=>{
  const tile=town(),gates=gateways(tile),yards=yardsOf(tile);
  assert.equal(gates.length,1);
  assert.ok(Math.abs(gates[0].x-150)<.1 && gates[0].z>-10 && gates[0].z<20 && gates[0].nz<-.9);
  assert.equal(yards.length,1);
  assert.equal(gateways({...tile,vectors:{zones:[{...campus,name:''}]}}).length,0);
  assert.equal(yardsOf({...tile,vectors:{zones:[]}}).length,0);
});
