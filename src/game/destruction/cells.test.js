import test from 'node:test';
import assert from 'node:assert/strict';
import {at,blocks,floorUnder,hit,index,makeCells,reached,settle,solidsOf,standing} from './cells.js';
import {carve,holeSolids,inRing} from '../../world/destruction.js';
import {Sink} from '../../gen/buildings/mesh.js';
import {buildVenues} from '../../gen/venues/build.js';
import {venuesOf} from '../../gen/venues/find.js';
import {ACROSS,BLIND,HUNG} from './buildings.js';
import {OPEN} from '../../gen/buildings/openings.js';
import {rng} from '../../core/rng.js';

const rect=(w,d)=>[[0,0],[w,0],[w,d],[0,d]];
const house=(o={})=>{const ring=rect(14,10);return makeCells({ring,base:0,roof:6,floors:2,material:'wood',bodies:[{ring,y0:-1,y1:6}],...o});};
const fall=(d,r)=>d>=r?0:Math.min(1,1.25*(1-d/r));

test('a sound building stands',()=>{
  const S=house();
  assert.equal(S.nu,4);assert.equal(S.nv,3);assert.equal(S.nk,2);
  assert.deepEqual(settle(S),[]);
  assert.equal(standing(S),24);
});
test('blows at one corner take that corner, not the house',()=>{
  const S=house();
  let down=0;
  for (let n=0;n<2;n++) down+=settle(S,hit(S,0,1,0,8.5,225,fall)).flat().length;
  assert.ok(down>=2,`${down}`);
  assert.ok(standing(S)>=14,`${standing(S)} stand`);
  assert.ok(S.down[index(S,0,0,0)] && S.down[index(S,0,0,1)],'what it carried went too');
  assert.ok(!S.down[index(S,3,2,0)]);
});
test('a strike levels a wooden house',()=>{
  const S=house();
  settle(S,hit(S,7,3,5,23,535,fall));
  assert.equal(standing(S),0);
});
test('a tower loses a corner and stands',()=>{
  const ring=rect(30,30),S=makeCells({ring,base:0,roof:60,floors:18,material:'concrete',bodies:[{ring,y0:-1,y1:60}]});
  const before=standing(S);
  const waves=settle(S,hit(S,30,30,30,23,535,fall));
  assert.ok(before-standing(S)<before*.2);
  for (let n=0;n<2;n++) settle(S,hit(S,30,2,30,23,535,fall));
  assert.ok(standing(S)>before*.5 && standing(S)<before,`${standing(S)} of ${before}`);
  assert.ok(waves.length<30);
});
test('an arm through a tower takes the rooms it goes through and no others',()=>{
  const ring=rect(36,36),S=makeCells({ring,base:0,roof:72,floors:20,material:'concrete',bodies:[{ring,y0:-1,y1:72}]});
  // Along one wall, four metres in, thirty metres up.
  const arm={ax:-6,ay:30,az:1,bx:20,by:32,bz:1,r:3.5},cells=reached(S,[arm]);
  assert.ok(cells.length>=6 && cells.length<=24,`${cells.length}`);
  for (const c of cells) {const k=Math.floor(c/(S.nu*S.nv)),r=c%(S.nu*S.nv),[x,z]=at(S,r%S.nu+.5,Math.floor(r/S.nu)+.5);assert.ok(z<7 && x<28 && k*S.h>20 && k*S.h<38,`${x},${z},${k}`);}
  assert.deepEqual(reached(S,[{...arm,az:-4,bz:-4}]),[],'beside it');
  assert.deepEqual(reached(S,[{...arm,ay:80,by:80}]),[],'over it');
  for (const c of cells) {S.s[c]=0;S.down[c]=1;}
  settle(S,cells);
  assert.ok(standing(S)>S.total*.5,'the tower stands');
});
test('blows to every column at the foot bring all of it down',()=>{
  const ring=rect(18,18),S=makeCells({ring,base:0,roof:40,floors:12,material:'concrete',bodies:[{ring,y0:-1,y1:40}]});
  for (let n=0;n<6;n++) for (const [x,z] of [[2,2],[16,2],[2,16],[16,16],[9,9]]) settle(S,hit(S,x,1,z,23,535,fall));
  assert.equal(standing(S),0);
});
test('an upper storey broken out leaves the one below',()=>{
  const S=house();
  settle(S,hit(S,0,5.5,0,5,320,fall));
  assert.ok(S.down[index(S,0,0,1)]);
  assert.ok(!S.down[index(S,0,0,0)]);
  const [x,z]=at(S,.5,.5);
  assert.equal(floorUnder(S,x,z,5),3);
});
test('what is flung into a room lies on its floor, not under the next one, and not where the floor is broken away',()=>{
  const S=house(),[x,z]=at(S,1.5,1.5);
  assert.equal(floorUnder(S,x,z,4.5),3);
  assert.equal(floorUnder(S,x,z,1.5),-Infinity,'the ground');
  assert.equal(floorUnder(S,x,z,6.4),6,'the roof');
  assert.equal(floorUnder(S,x,z,4.5,(px,y)=>y===3),-Infinity);
  assert.equal(floorUnder(S,x,z,6.4,(px,y)=>y===6),3);
  assert.equal(floorUnder(S,-1,-1,4.5),-Infinity);
});
test('blocks cover exactly the bays given and their solids hold them',()=>{
  const S=house(),cells=[index(S,0,0,0),index(S,0,0,1),index(S,1,0,0),index(S,1,0,1),index(S,3,2,1)];
  for (const c of cells) S.down[c]=1;
  const list=blocks(S,cells);
  assert.equal(list.reduce((n,b)=>n+(b.i1-b.i0+1)*(b.j1-b.j0+1)*(b.k1-b.k0+1),0),5);
  for (const b of list) {
    const [x,z]=at(S,(b.i0+b.i1+1)/2,(b.j0+b.j1+1)/2),y=S.base+(b.k0+.5)*S.h,body=solidsOf(S,b)[0];
    assert.ok(body.every(p=>p[0]*x+p[1]*y+p[2]*z<=p[3]));
  }
});

const wall=()=>({material:'bldgWall',stride:3,layout:[{name:'position',size:3,type:Float32Array}],data:Float32Array.from([0,0,0, 10,0,0, 10,4,0, 0,0,0, 10,4,0, 0,4,0]),count:6});
const area=p=>{let a=0;for (let t=0;t<p.count;t+=3) {const d=p.data,o=t*3,u=[d[o+3]-d[o],d[o+4]-d[o+1],d[o+5]-d[o+2]],v=[d[o+6]-d[o],d[o+7]-d[o+1],d[o+8]-d[o+2]];a+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;}return a;};
test('a cut by many bodies loses nothing and rims run round the hole',()=>{
  for (const matter of ['wood','brick','concrete','metal']) {
    const h=holeSolids(5,2,0,0,0,1,1.3,1.1,.8,rng(4),matter),r=carve(wall(),h.solids);
    assert.ok(Math.abs(area(r.inside)+area(r.outside)-40)<.01,matter);
    assert.ok(area(r.inside)>2.5 && area(r.inside)<9,`${matter} ${area(r.inside)}`);
    const length=r.rims.reduce((s,e)=>s+Math.hypot(e[0]-e[3],e[1]-e[4],e[2]-e[5]),0);
    assert.ok(length>6,`${matter} rim ${length}`);
    // No edge crosses the hole where two courses of a wall meet: only the outline has a rim.
    for (const e of r.rims) for (const t of [.1,.5,.9]) {
      const p=[0,1,2].map(i=>e[i]+(e[i+3]-e[i])*t);
      assert.ok(!h.solids.some(s=>s.every(q=>q[0]*p[0]+q[1]*p[1]+q[2]*p[2]<q[3]-2e-3)),`${matter}: a rim inside the hole`);
    }
  }
});
test('a cut follows a curved shell',()=>{
  // A drum of 48 sides, radius 9: everything within the body of the blow goes, whatever way it faces.
  const data=[],n=48,R=9;
  for (let k=0;k<n;k++) {const a=k/n*6.2832,b=(k+1)/n*6.2832,p=(q,y)=>[Math.cos(q)*R,y,Math.sin(q)*R];data.push(...p(a,0),...p(b,0),...p(b,20),...p(a,0),...p(b,20),...p(a,20));}
  const piece={...wall(),data:Float32Array.from(data),count:data.length/3},h=holeSolids(R,10,0,1,0,0,4,4,3.8,rng(2),'metal'),r=carve(piece,h.solids);
  for (let v=0;v<r.outside.count;v++) {const o=v*3,x=r.outside.data[o],y=r.outside.data[o+1]-10,z=r.outside.data[o+2];assert.ok(x<0 || Math.hypot(y,z)>2.4,'nothing is left in the middle of it');}
});
test('the openings a blast breaks are the ones that have glass',()=>{
  const names=list=>list.map(n=>Object.keys(OPEN).find(k=>OPEN[k]===n));
  assert.deepEqual(names(BLIND),['door','doorLite','garage','service','dock']);
  assert.equal(OPEN.hung,HUNG);
  assert.deepEqual(names(Object.keys(ACROSS).map(Number)),['pair','triple','slider','patio','casement']);
});

test('the bays of a tower cut out of it leave no strip of wall between them, up to its roof',()=>{
  const ring=[[0,0],[30,0],[30,24],[0,24]],S=makeCells({ring,base:0,roof:160,floors:44,material:'concrete',bodies:[{ring,y0:-1,y1:160}],seed:5}),cuts=[];
  for (let j=0;j<S.nv;j++) for (let i=0;i<S.nu;i++) cuts.push(solidsOf(S,{i0:i,i1:i,j0:j,j1:j,k0:0,k1:S.nk-1})[0]);
  const inBox=(b,p)=>p.every((v,i)=>v>=b[i] && v<=b[i+3]);
  for (const y of [3,60,120,159]) for (let x=.1;x<30;x+=.35) for (let z=.1;z<24;z+=.35) {
    assert.ok(inRing(ring,x,z));
    assert.ok(cuts.some(q=>inBox(q.box,[x,y,z]) && q.every(p=>p[0]*x+p[1]*y+p[2]*z<=p[3]+1e-6)),`${x.toFixed(2)},${y},${z.toFixed(2)}`);
  }
});

// --- which bays a building fills: as it was asked before, point by point and storey by storey ---
const asked=(S,bodies)=>{
  const occ=new Uint8Array(S.count),y=k=>S.base+(k+.5)*S.h,in_=(c,x,z)=>c.ring?inRing(c.ring,x,z):Math.hypot(x-c.x,z-c.z)<c.r;
  for (let k=0;k<S.nk;k++) for (let j=0;j<S.nv;j++) for (let i=0;i<S.nu;i++) for (const [a,b] of [[.5,.5],[.2,.2],[.8,.2],[.2,.8],[.8,.8]]) {
    const [x,z]=at(S,i+a,j+b);
    if (bodies.some(c=>c.y0<y(k) && c.y1>y(k)-.4 && in_(c,x,z))) occ[index(S,i,j,k)]=1;
  }
  return occ;
};
const turned=(ring,a,x0=0,z0=0)=>ring.map(([x,z])=>[x0+x*Math.cos(a)-z*Math.sin(a),z0+x*Math.sin(a)+z*Math.cos(a)]);
/** A bowl of seats as the game builds it, round a football field. */
function bowl() {
  const outer=[[40,60],[220,60],[220,190],[40,190]],field=[[75,100],[185,100],[185,150],[75,150]],step=1.5,cols=Math.ceil(180/step),rows=Math.ceil(130/step),top=new Float32Array(cols*rows);
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {const x=40+(i+.5)*step,z=60+(j+.5)*step,d=Math.hypot(Math.max(75-x,0,x-185),Math.max(100-z,0,z-150));top[j*cols+i]=100+(d<4?0:1.5+d*.5);}
  const sink=new Sink(),s={id:'b',outer,holes:[],box:[40,60,220,190],area:23400,kind:'grandstand',name:'',height:0,stand:true,plain:false};
  const tile={bounds:[0,0,256,256],vectors:{stands:[s],grounds:[],places:[],pitches:[{id:'p',sport:'american_football',outer:field,box:[75,100,185,150]}]},height:()=>100,imagery:null};
  tile.lidar={venues:{[venuesOf(tile)[0].id]:{x0:40,z0:60,step,cols,rows,top,low:top}}};buildVenues(sink,tile);
  return {ring:outer,base:100,roof:122,floors:6,material:'concrete',bodies:sink.colliders.filter(q=>(q.kind ?? 'building')==='building' || q.kind==='step').map(q=>q.kind==='step'?{...q,y0:Math.min(q.y0,99)}:q)};
}
test('the bays a building fills are the same as when every storey was asked by itself',()=>{
  const wall=(a,b,c,d,y1=11)=>({ring:[[a,b],[c,b],[c,d],[a,d]],y0:-1,y1}),el=turned([[0,0],[14,0],[14,6],[7,6],[7,11],[0,11]],.37,30,-12);
  const shapes={
    bowl:bowl(),
    // A hall round an open court, a dome in one corner; the ways into the court are lower.
    hall:{ring:[[0,0],[70,0],[70,50],[0,50]],base:0,roof:11,floors:3,material:'brick',bodies:[wall(0,0,70,14),wall(0,36,70,50),wall(0,14,16,36,7.1),wall(54,14,70,36,3.4),{x:60,z:42,r:6.3,y0:9,y1:19}]},
    house:{ring:el,base:2,roof:8.4,floors:2,material:'wood',bodies:[{ring:el,y0:1,y1:7.7},{ring:turned([[14,0],[18,0],[18,5],[14,5]],.37,30,-12),y0:1,y1:4.2}]},
    tower:{ring:turned([[0,0],[42,0],[42,36],[0,36]],-.8),base:5,roof:215,floors:58,material:'glass',bodies:[{ring:turned([[0,0],[42,0],[42,36],[0,36]],-.8),y0:4,y1:60},{ring:turned([[5,5],[34,3],[30,30],[8,33]],-.8),y0:60,y1:170},{x:0,z:28,r:9,y0:170,y1:215}]},
  };
  for (const [name,o] of Object.entries(shapes)) {
    const S=makeCells(o),was=asked(S,o.bodies);
    assert.ok(o.bodies.length>(name==='bowl'?100:1),`${name}: ${o.bodies.length} bodies`);
    assert.ok(S.total>0,name);assert.deepEqual(S.occ,was,name);assert.equal(S.total,was.reduce((a,b)=>a+b,0),name);
  }
  // And whatever else may stand somewhere.
  const r=rng(77);
  for (let n=0;n<120;n++) {
    const bodies=Array.from({length:1+Math.floor(r()*7)},()=>{const x=r()*40,z=r()*40,y0=r()*20-3,y1=y0+r()*18;return r()<.3?{x,z,r:1+r()*9,y0,y1}:{ring:turned(rect(2+r()*20,2+r()*20),r()*6.3,x,z),y0,y1};});
    const S=makeCells({ring:turned(rect(8+r()*50,8+r()*50),r()*6.3),base:0,roof:3+r()*30,floors:1+Math.floor(r()*9),material:'brick',bodies});
    assert.deepEqual(S.occ,asked(S,bodies),`case ${n}`);
  }
});
