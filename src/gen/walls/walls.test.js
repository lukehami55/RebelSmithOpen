import test from 'node:test';
import assert from 'node:assert/strict';
import {createField,splineSampler} from '../ground/field.js';
import {planYardWalls} from './plan.js';
import {levelWalks} from '../ground/level-walks.js';
import {gradeYardWalls,withYardWalls,wallFootprints} from './field.js';
import {buildYardWalls} from './build.js';
import {wallOf} from './kit.js';
import {laserGround,laserStep,upright} from './laser.js';

const ramp=(v,a,b)=>Math.max(0,Math.min(1,(v-a)/(b-a)));
/** The 1 m survey of the same ground. */
function fineOf(profile,[w,n,e,s]) {
  const box=[w-30,n-30,e+30,s+30],side=box[2]-box[0]+1,heights=new Float32Array(side*side);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) heights[j*side+i]=profile(box[1]+j,box[0]+i);
  return {bounds:box,side,step:1,heights};
}
/** A street along x, eight metres wide with a walk to z=6.5, old houses on 20 m lots behind it, and the ground given by profile(z,x). */
function town(profile,{bounds=[0,-64,128,64],drive=false,year=1920}={}) {
  const [w,n,e,s]=[bounds[0]-64,bounds[1]-64,bounds[2]+64,bounds[3]+64],step=2,side=(e-w)/step+1,heights=new Float32Array(side*side);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) heights[j*side+i]=profile(n+j*step,w+i*step);
  const rawHeight=(x,z)=>{
    const u=Math.max(0,Math.min(side-1.001,(x-w)/step)),v=Math.max(0,Math.min(side-1.001,(z-n)/step)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*side+i;
    return (heights[o]*(1-a)+heights[o+1]*a)*(1-b)+(heights[o+side]*(1-a)+heights[o+side+1]*a)*b;
  };
  const houses=[];
  for (let x=-50;x<200;x+=20) houses.push({id:'h'+x,minHeight:0,box:[x-5,16,x+5,28],outer:[[x-5,16],[x+5,16],[x+5,28],[x-5,28]]});
  const built=(x,z)=>houses.some(h=>x>h.box[0] && x<h.box[2] && z>h.box[1] && z<h.box[3]),edge={id:'e',cls:'residential',half:4,points:[[-60,0],[190,0]],box:[-60,0,190,0]};
  const surface=(x,z)=>built(x,z)?'building':Math.abs(z)<4?'road':z>4.8 && z<6.5?'sidewalk':z>6 && z<16 && Math.abs(((x+50)%20+20)%20-0)<.6?'sidewalk':drive && z>4 && z<16 && Math.abs((x+50)%20-8)<1.6?'driveway':'';
  const lines=houses.map(h=>({half:.6,points:[[(h.box[0]+h.box[2])/2,16],[(h.box[0]+h.box[2])/2,0]]}));
  const tile={bounds,origin:{tile0:[0,0],x:0,z:0,lat:47,lon:-122},rawHeight,dem:{bounds:[w,n],side,step,heights,fine:fineOf(profile,bounds)},region:{biome:'northwest'},vectors:{nearBuildings:houses,landmarks:[]},housing:{at:()=>({year})}};
  const area=bounds.map((v,i)=>i<2?v-24:v+24),out=Float32Array.from(heights),lattice={bounds:[w,n],side,step};
  const about={edges:[edge],surface,built,ground:splineSampler({...lattice,heights:out}),height:rawHeight,area,lines};
  return {tile,out,lattice,about};
}
function stand(t) {
  levelWalks(t.out,t.lattice,t.about);
  const walls=planYardWalls(t.tile,t.about);
  gradeYardWalls(walls,t.out,t.lattice);
  const base={...t.lattice,heights:t.out},plain=createField(base,{curb:()=>99,open:()=>99});
  return {walls,plain,field:withYardWalls(plain,walls,base)};
}
// The survey smears a wall 1.4 m high at the back of the walk over three metres.
const held=z=>1.4*ramp(z,5.7,7.9);

test('a yard held above the walk gets a wall and the ground a true step there',()=>{
  const {walls,plain,field}=stand(town(held)),street=walls.filter(w=>w.use==='street');
  assert.ok(street.reduce((s,w)=>s+w.length,0)>60,'most old lots of the street are held');
  const wall=street.sort((a,b)=>b.length-a.length)[0],q=wall.line.find(p=>p.taper>.99 && !p.kind && !wall.stairs.some(s=>Math.abs(s.s-p.s)<3));
  assert.ok(q.z>6.5 && q.z<7.2,`it stands behind the walk: ${q.z}`);
  assert.ok(q.nz>.9,'its high side is the yard');
  assert.ok(field.height(q.x,q.z-.2)<.2,'level with the walk at its foot');
  assert.ok(field.height(q.x,q.z+.2)>1.1,'level with the yard at its top');
  assert.equal(field.height(q.x,q.z+9),plain.height(q.x,q.z+9));
  assert.equal(field.height(q.x,2),plain.height(q.x,2));
});
test('steps go up where a door’s walk meets the wall, and nothing jumps along them',()=>{
  const {walls,field}=stand(town(held)),steps=walls.flatMap(w=>w.stairs);
  assert.ok(steps.length>1);
  const q=steps[0];
  assert.ok(q.dz>.99 && q.n>=6 && q.long>1.3);
  let last=field.height(q.x,q.z-.4);
  assert.ok(last<.2);
  for (let d=-.3;d<q.long+.6;d+=.1) {const y=field.height(q.x+q.dx*d,q.z+q.dz*d);assert.ok(Math.abs(y-last)<.13,`${d.toFixed(1)}: ${last} to ${y}`);last=y;}
  assert.ok(last>1.2);
});
test('a drive ends the wall on both sides',()=>{
  const {walls,field}=stand(town(held,{drive:true}));
  for (const w of walls) for (const q of w.line) assert.ok(Math.abs((q.x+50)%20-8)>1.5 || q.taper<.05,`a wall stands in the drive at ${q.x}`);
  for (const w of walls) for (const q of [w.line[0],w.line.at(-1)]) assert.ok(Math.abs(field.height(q.x,q.z+.2)-field.height(q.x,q.z-.2))<.35,'it dies into the bank');
});
test('level ground, a plain slope and a mown bank get none',()=>{
  assert.equal(stand(town(()=>0)).walls.length,0);
  assert.equal(stand(town(z=>.2*Math.max(0,z-5))).walls.length,0);
  assert.equal(stand(town(z=>2.4*ramp(z,6,12))).walls.length,0,'two metres and more at 2:5 is a bank');
});
test('a street stays level across to the back of its walk beside a bank',()=>{
  const t=town(z=>3*ramp(z,3.5,10)),before=splineSampler({...t.lattice,heights:Float32Array.from(t.out)});
  levelWalks(t.out,t.lattice,t.about);
  const after=splineSampler({...t.lattice,heights:t.out});
  assert.ok(before(64,6.2)-before(64,2)>.9);
  assert.ok(after(64,6.2)-after(64,2)<.45);
  const flat=town(z=>z*.02),kept=Float32Array.from(flat.out);
  levelWalks(flat.out,flat.lattice,flat.about);
  assert.deepEqual(flat.out,kept,'a level street is left alone');
});
test('two tiles agree about the wall that crosses their border',()=>{
  const wavy=(z,x)=>(1.1+.3*Math.sin(x*.05))*ramp(z,5.2,8.4),a=stand(town(wavy)),b=stand(town(wavy,{bounds:[128,-64,256,64]}));
  let most=0;
  for (let z=5;z<11;z+=.37) most=Math.max(most,Math.abs(a.field.height(128,z)-b.field.height(128,z)));
  assert.ok(most<.02,`they part by ${most}`);
});
test('the walls are built in the building kit’s materials, with colliders, and the ground gives way to them',()=>{
  const t=town(held),{walls,field}=stand(t),{meshes,colliders,count}=buildYardWalls(walls,t.tile,field);
  assert.ok(count.metres>50 && count.steps>0);
  assert.ok(meshes.every(m=>/^bldg(Wall|Trim)$/.test(m.material)));
  assert.ok(colliders.every(c=>c.y1>c.y0 && c.ring.length===4));
  for (const m of meshes) assert.ok(m.position.every(Number.isFinite));
  const tris=meshes.reduce((s,m)=>s+m.index.length/3,0);
  assert.ok(tris/count.metres<30,`${tris/count.metres} triangles a metre`);
  const feet=wallFootprints(walls);
  assert.ok(feet.wall.length && feet.stairs.length===walls.reduce((s,w)=>s+w.stairs.length,0));
});
test('the walls along one side of a street are of one kind, whatever lot and tile, and none is of timber',()=>{
  const kinds=[0,128].flatMap(x0=>{
    const t=town(held,{bounds:[x0,-64,x0+128,64],year:1975});
    Object.assign(t.about.edges[0],{osm:71,points:[[-60,0],[310,0]],box:[-60,0,310,0]});
    const {walls,field}=stand(t);
    buildYardWalls(walls,t.tile,field);
    return walls.flatMap(w=>w.parts.map(p=>p.look.kind));
  });
  assert.ok(kinds.length>4);
  assert.equal(new Set(kinds).size,1,`${kinds}`);
  for (const biome of ['northeast','midwest','southeast','california','northwest','desert']) for (let i=0;i<400;i++) {
    const lot={seed:[i*37,i*91],year:1975,home:{}};
    for (const use of ['street','under','mapped']) assert.notEqual(wallOf({lot:{...lot,face:i*7919,back:false},rise:1,use,biome}).kind,'timber');
  }
  assert.ok(Array.from({length:400},(_,i)=>wallOf({lot:{seed:[i*37,i*91],year:1975,home:{},back:true},rise:1,use:'yard',biome:'midwest'}).kind).includes('timber'),'behind the house it is');
});
/** Laser returns of ground z -> height, a few to the square metre, a hand's breadth of noise. */
function returnsOf(height,[w,n,e,s],a=3) {
  const x=[],z=[],y=[];let k=a*7919;
  const u=()=>(k=(k*48271)%2147483647)/2147483647;
  for (let i=0,m=(e-w)*(s-n)*a;i<m;i++) {const X=w+u()*(e-w),Z=n+u()*(s-n);x.push(X);z.push(Z);y.push(height(Z,X)+.08*(u()-.5));}
  return {bounds:[w,n,e,s],x:Float32Array.from(x),z:Float32Array.from(z),y:Float32Array.from(y)};
}
test('the laser’s own returns part a wall from a mown bank of the same height',()=>{
  const area=[0,-4,40,20],of=h=>laserStep(laserGround(returnsOf(h,area)),20,7,0,1);
  const wall=of((z,x)=>.05*x+(z>7?1.3:0)),bank=of((z,x)=>.05*x+1.3*ramp(z,5.8,8.2)),flat=of(()=>0),slope=of(z=>.3*z);
  assert.ok(upright(wall)>4,`a wall: ${upright(wall)}`);
  assert.ok(Math.abs(wall.rise-1.3)<.15 && Math.abs(wall.shift)<.2,JSON.stringify(wall));
  assert.ok(upright(bank)<1.8,`a bank: ${upright(bank)}`);
  assert.equal(upright(flat),0);
  assert.ok(upright(slope)<1.8);
  assert.equal(laserStep(laserGround(returnsOf(()=>0,[0,-4,40,2])),20,7,0,1),null,'no returns beyond the step');
});
test('returns overrule the survey inside a tile, and at its border both tiles still agree',()=>{
  const bounds=[0,-64,128,64],next=[128,-64,256,64],with_=(t,h,b,a)=>{t.tile.lidar={steps:returnsOf(h,b,a)};return t;};
  const metres=walls=>walls.reduce((q,w)=>q+w.length,0);
  const bank=stand(with_(town(held),z=>1.4*ramp(z,5.6,9.4),bounds,3)).walls,wall=stand(with_(town(held),z=>z>6.9?1.4:0,bounds,3)).walls;
  assert.ok(metres(wall)>60);
  assert.ok(metres(bank)<metres(wall)*.4,`${metres(bank)} of ${metres(wall)}`);
  const a=stand(with_(town(held),z=>z>6.9?1.4:0,bounds,3)),b=stand(with_(town(held,{bounds:next}),z=>z>6.9?1.4:0,next,5));
  let most=0;
  for (let z=5;z<11;z+=.37) most=Math.max(most,Math.abs(a.field.height(128,z)-b.field.height(128,z)));
  assert.ok(most<.02,`they part by ${most}`);
});
// High and steep enough that every lot holds it with a wall.
const tall=z=>2.8*ramp(z,6.4,8.6);
test('at the border of two tiles the bays of both meet, wherever each began to count',()=>{
  const ends=[0,128].map(x0=>{
    const t=town(tall,{bounds:[x0,-64,x0+128,64]});
    t.about.edges[0].points=[[-60,0],[310,0]];t.about.edges[0].box=[-60,0,310,0];
    const {walls,field}=stand(t),{colliders}=buildYardWalls(walls,t.tile,field),xs=colliders.flatMap(c=>c.ring?.map(p=>p[0]) ?? []);
    return x0?Math.min(...xs):Math.max(...xs);
  });
  assert.ok(Math.abs(ends[0]-128)<.02 && Math.abs(ends[1]-128)<.02,`${ends}`);
});
test('a wall runs on where its street is drawn in two pieces, and none stands at the end of a deck',()=>{
  const t=town(tall),e=t.about.edges[0];
  t.about.edges=[{...e,id:'a',points:[[-60,0],[60.4,0]],box:[-60,0,60.4,0]},{...e,id:'b',points:[[60.4,0],[190,0]],box:[60.4,0,190,0]}];
  const {walls}=stand(t),over=x=>walls.some(w=>w.line.some((q,i)=>i && (q.x-x)*(w.line[i-1].x-x)<=0 && q.taper>.9));
  assert.ok(walls.length>1);
  for (let x=57;x<64;x+=.25) assert.ok(over(x),`a gap in the wall at ${x}`);
  const d=town(tall);
  d.about.held=x=>x>40 && x<80;
  for (const w of stand(d).walls) for (const q of w.line) assert.ok(q.x<=41 || q.x>=79,`a wall at the deck's end: ${q.x}`);
});
