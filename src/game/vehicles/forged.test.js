import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {COAT_FILE,SIDE_FILE,forgedBody,forgedOf,readForged} from './forged.js';
import {buildBody,SPECS} from './bodies.js';
import {LIGHT} from './shell.js';
import {splitDoor} from './doors.js';

const file=readFileSync(new URL('../../../public/assets/game/cars-r13.bin',import.meta.url)),head=readForged(file.buffer.slice(file.byteOffset,file.byteOffset+file.length)).head;
const TYPES=Object.keys(head);
const extent=s=>[0,1,2].map(k=>{let a=Infinity,b=-Infinity;for (let v=k;v<s.p.length;v+=3) if (s.s[v-k+2]<12) {a=Math.min(a,s.p[v]);b=Math.max(b,s.p[v]);}return [a,b];});

test('the file holds eighteen bodies and stays small',()=>{
  assert.deepEqual(TYPES.toSorted(),['ambulance','boxy','bus','coupe','cuvl','cuvm','cuvs','garbage','hatch','minivan','pickup','pickupn','schoolbus','sedan','sedann','suv','truck','van']);
  assert.ok(file.length<1.95e6,`${file.length} bytes`);
  assert.equal(forgedBody('semi','near'),null);
});

for (const type of TYPES) test(`${type}: the forged body fits its numbers, its tiers fit each other, and its door comes off`,()=>{
  const spec=SPECS[type],near=buildBody(type,'near'),mid=buildBody(type,'mid'),low=buildBody(type,'low'),far=buildBody(type,'far');
  assert.ok(near.triangles<(spec.bus?7900:7720) && near.count<11500,`near ${near.triangles} ${near.count}`);
  assert.ok(mid.triangles<(spec.bus?4950:1800),`mid ${mid.triangles}`);
  if (!spec.bus) assert.ok(low.triangles<(spec.tandem?1080:spec.cargo?930:740) && far.triangles<(spec.tandem?780:spec.cargo?640:500),`low ${low.triangles} far ${far.triangles}`);
  for (const s of [near,mid,low,far]) {
    assert.ok(s.p.every(Number.isFinite) && s.i.every(v=>v>=0 && v<s.count));
    for (let v=0;v<s.count;v++) {const l=Math.hypot(s.n[v*3],s.n[v*3+1],s.n[v*3+2]);assert.ok(l>.9 && l<1.1,`normal ${l}`);}
  }
  const a=extent(near);
  // A pickup's step bumper, a spare wheel and a bus's stop arm are only on the forged one.
  assert.ok(Math.abs(a[2][1]-spec.front)<.06 && Math.abs(a[2][0]-spec.front+spec.length)<(spec.bed?.17:spec.spare?.2:.06),`length ${a[2]} for ${spec.length} ${spec.front}`);
  assert.ok(Math.abs(a[1][1]-spec.tall)<.05,`height ${a[1][1]} for ${spec.tall}`);
  // What swaps at 36 m, at 110 m and at 190 m keeps its outline.
  for (const [s,most] of [[mid,.07],[low,.12],[far,.22]]) {const b=extent(s);for (const [k,e] of [[2,0],[2,1],[1,1]]) assert.ok(Math.abs(a[k][e]-b[k][e])<most,`axis ${k} ${a[k]} ${b[k]}`);}
  const {door,body}=splitDoor(type);
  // (The one car with an open door has its cabin fitted out: chairs, dashboard, wheel, lining.)
  if (!spec.bus) assert.ok(door.triangles>200 && door.triangles<2400 && body.triangles<near.triangles+3400,`door ${door.triangles} body ${body.triangles-near.triangles}`);
});

test('lamps, plates and glass of a forged body are told apart for the shader, and turn signals keep their sides',()=>{
  for (const type of TYPES) {
    const s=buildBody(type,'near'),seen=new Set(),sides={3:0,4:0};
    for (let v=0;v<s.count;v++) {
      seen.add(Math.round(s.u[v*2]*100));
      const l=s.s[v*3+2];
      if (l===LIGHT.left || l===LIGHT.right) {assert.ok(l===LIGHT.left?s.p[v*3]>0:s.p[v*3]<0,`${type}: a turn signal on the other side`);sides[l]++;}
    }
    for (const code of [-110,-120,-136]) assert.ok(seen.has(code),`${type} has no ${code}`);
    assert.ok([...seen].some(c=>c<-150),`${type} has no plate`);
    assert.ok(sides[3]>0 && sides[4]>0,`${type} has no turn signals`);
  }
});

test('the school bus: red lamps by turns front and back, and a stop arm hinged at its line',()=>{
  const s=buildBody('schoolbus','near'),at={},[x,z]=SPECS.schoolbus.arm;
  for (let v=0;v<s.count;v++) (at[s.s[v*3+2]]??=[]).push(s.p.slice(v*3,v*3+3));
  for (const k of [LIGHT.schoolA,LIGHT.schoolB]) {assert.ok(at[k].some(p=>p[2]>2) && at[k].some(p=>p[2]<-6));assert.ok(at[k].every(p=>k===LIGHT.schoolA?p[0]>0:p[0]<0));}
  for (const k of [LIGHT.arm,LIGHT.armA,LIGHT.armB]) for (const p of at[k]) assert.ok(Math.abs(p[0]-x)<.05 && p[2]<=z+.001 && p[2]>z-.7,`${p}`);
  assert.ok(forgedOf('schoolbus').whole);
});

test('a roof box stands on the roof there is, and only on tall cars',()=>{
  for (const type of ['suv','cuvs','cuvm','cuvl','minivan','sedan','sedann','hatch']) for (const tier of ['near','mid']) {
    const s=buildBody(type,tier),spec=SPECS[type];let foot=Infinity,roof=0;
    for (let v=0;v<s.count;v++) {
      const [x,y,z]=s.p.slice(v*3,v*3+3);
      if (s.s[v*3+2]===LIGHT.box) foot=Math.min(foot,y);else if (Math.abs(x)>.12 && Math.abs(x)<.6 && z>spec.back[0] && z<spec.screen[1]) roof=Math.max(roof,y);
    }
    if (spec.height<1.56) assert.equal(foot,Infinity,type);else assert.ok(Math.abs(foot-roof)<.03,`${type} ${tier}: box at ${foot}, roof at ${roof}`);
  }
});

test('the pictures have a row for each body that asks for one',()=>{
  // Both are lossless WebP: 14 bits each of width and height less one, after the signature byte.
  const size=name=>{const b=readFileSync(new URL('../../../public/assets/game/'+name,import.meta.url));assert.equal(b.toString('latin1',12,16),'VP8L');const v=b.readUInt32LE(21);return [(v&16383)+1,(v>>>14&16383)+1];};
  for (const [name,part,wide,row] of [[SIDE_FILE,'side',384,128],[COAT_FILE,'coat',1280,288]]) {
    const [w,h]=size(name),rows=TYPES.filter(t=>forgedOf(t)[part]).map(t=>forgedOf(t)[part][0]);
    assert.equal(w,wide);assert.deepEqual(rows.toSorted((a,b)=>a-b),Array.from({length:h/row},(_,k)=>k));
  }
  for (const type of ['schoolbus','bus','truck','ambulance','garbage']) assert.ok(forgedOf(type).coat);
});
