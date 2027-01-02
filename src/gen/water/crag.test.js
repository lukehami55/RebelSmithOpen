import test from 'node:test';
import assert from 'node:assert/strict';
import {cragsOf,fallSheets,fallsOf,parted} from './falls.js';
import {buildRock} from '../rock/index.js';
import {thinReady} from '../rock/thin.js';

const origin={centerLat:42.78,centerLon:-73.7,mPerDegLat:111130,mPerDegLon:81700};
/** A fall of `drop` metres at x=124, from z=60 to z=140 in pieces of some eight metres; the line wanders a little. */
function fall(drop,wet=true,bounds=[0,0,256,256]) {
  const line=Array.from({length:11},(_,i)=>[124+2*Math.sin(i*1.1),60+i*8]),found=line.slice(1).map((b,i)=>[line[i],b]);
  const tile={bounds,padded:bounds.map((v,i)=>v+(i<2?-64:64)),origin,vectors:{},region:{arid:false},network:{edges:[]},surfaceAt:()=>'water'};
  const edge=z=>{const t=Math.max(0,Math.min(9.999,(z-60)/8)),i=Math.floor(t);return line[i][0]+(line[i+1][0]-line[i][0])*(t-i);};
  const plan={found,distance:(x,z)=>wet || z>60 && z<140?-9:5,level:(x,z)=>x<edge(z)?100+drop:100};
  return {tile,plan,falls:fallsOf(tile,plan)};
}

test('water falls over the blocks of the country\'s own rock: behind it, under its lip, wet and bare',async()=>{
  await thinReady();
  const {tile,plan,falls}=fall(18),[rock]=buildRock(tile,null,()=>100,cragsOf(tile,plan)).meshes;
  assert.equal(rock.material,'rock');
  const s=fallSheets(falls,tile.bounds,{origin,beside:()=>100}),p=rock.position,rows=new Map();
  // How far out the water stands, by the metre along the line and up.
  for (let k=0;k<s.y.length;k++) {const key=`${Math.round(s.p[k*2+1]/2)},${Math.round(s.y[k]/2)}`;rows.set(key,Math.max(rows.get(key) ?? -Infinity,s.p[k*2]));}
  let before=0,over=0,low=Infinity,out=new Set();
  for (let k=0;k<p.length;k+=3) {
    const w=rows.get(`${Math.round(p[k+2]/2)},${Math.round(p[k+1]/2)}`);
    if (p[k+2]>66 && p[k+2]<134) {if (w!==undefined && p[k]>w+.7) before++;if (p[k+1]>118) over++;if (Math.abs(p[k+1]-110)<2) out.add(Math.round(p[k]*5));}
    low=Math.min(low,p[k+1]);
  }
  assert.ok(before<p.length/3*.01,`${before} of ${p.length/3} before the water`);
  assert.equal(over,0,'none stands over the lip');
  assert.ok(low<100.5,'down to the pool');
  assert.ok(out.size>8,`relief ${out.size}`);
  assert.ok(rock.extra.aRock.array.every((v,i)=>i%4 || v===0) && rock.index.length/3<9000,`${rock.index.length/3} triangles`);
});

test('a low step and a brook have no such face, and two tiles lay the same one',()=>{
  const low=fall(2);
  assert.equal(cragsOf(low.tile,low.plan),null);
  const a=fall(18,true,[0,0,256,256]),b=fall(18,true,[0,-256,256,0]),p=cragsOf(a.tile,a.plan),q=cragsOf(b.tile,b.plan);
  for (let z=58;z<80;z+=1.5) for (let x=121;x<132;x+=.7) assert.ok(Math.abs(p.height(x,z)-q.height(x,z))<1e-6 && Math.abs(p.bare(x,z)-q.bare(x,z))<1e-6);
});

test('where the water goes on past the end of a fall it ends in threads, and is thickest under the notches of its lip',()=>{
  const {tile,falls}=fall(18),s=fallSheets(falls,tile.bounds,{origin,beside:()=>100}),near=[],mid=[];
  for (let k=0;k<s.y.length;k++) {const full=s.pour[k*5+3],z=s.pour[k*5+1];if (z<61 || z>139) near.push(full);else if (z>80 && z<120) mid.push(full);}
  const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
  assert.ok(mean(near)<mean(mid)-.35,`${mean(near)} ${mean(mid)}`);
});

test('at an open end in mid-river the rock goes down well under the pool, for the river beside it may lie lower',async()=>{
  await thinReady();
  for (const drop of [7,18]) {
    const {tile,plan}=fall(drop),[rock]=buildRock(tile,null,()=>100,cragsOf(tile,plan)).meshes,p=rock.position,of=new Map(),up=[];
    const root=k=>{while (up[k]!==k) k=up[k]=up[up[k]];return k;},spot=k=>{const key=[0,1,2].map(a=>Math.round(p[k*3+a]*20)).join();if (!of.has(key)) {of.set(key,up.length);up.push(up.length);}return of.get(key);};
    for (let k=0;k<rock.index.length;k+=3) {const [a,b,c]=[0,1,2].map(j=>root(spot(rock.index[k+j])));up[b]=a;up[root(c)]=root(a);}
    // Pieces at the ends, by how low each goes and how large it is.
    const low=new Map(),size=new Map();
    for (let k=0;k<p.length/3;k++) {const q=root(spot(k));low.set(q,Math.min(low.get(q) ?? Infinity,p[k*3+1]));if (p[k*3+2]<60 || p[k*3+2]>140) size.set(q,(size.get(q) ?? 0)+1);}
    const all=[...size.values()].reduce((a,b)=>a+b,0),hung=[...size].reduce((n,[q,c])=>n+(low.get(q)>98?c:0),0);
    if (drop<8) {let past=0;for (let k=0;k<p.length/3;k++) if (p[k*3+2]<58.5 || p[k*3+2]>141.5) past++;assert.equal(past,0,'beside a low fall stands no block');}
    else assert.ok(all>40 && hung<all*.02,`drop ${drop}: ${hung} of ${all} corners hang`);
  }
});

test('a high fall parts into streams near its banks, by its height; a low one and the middle of a wide river do not',()=>{
  const share=(t,drop,out)=>{let gaps=0;for (let k=0;k<4000;k++) if (parted([k*.37,k*.11],t,drop,out,1)<.3) gaps++;return gaps/4000;};
  const top=share(0,70,15),foot=share(1,70,15);
  assert.ok(top>.3 && top<.75,`${top}`);
  assert.ok(foot<top-.15 && foot>.02,`${foot}`);
  assert.equal(share(0,10,5),0);
  assert.equal(share(0,50,40),0);
});

test('the edge of a dry place wanders on its way down, and pieces still agree where they meet',()=>{
  const {tile,falls}=fall(18);
  for (const f of falls) {f.strands=undefined;f.full=Object.assign(crest=>crest[1]<100?0:1,{bank:()=>99});}
  const s=fallSheets(falls,tile.bounds,{origin,beside:()=>100}),rows=new Map(),spots=new Map();
  for (let k=0;k<s.y.length;k++) {
    const [x,z,tau,full]=s.pour.slice(k*5,k*5+4),key=tau.toFixed(3),spot=`${x.toFixed(2)},${z.toFixed(2)},${key}`;
    if (spots.has(spot)) assert.ok(Math.abs(spots.get(spot)-full)<.05,`${spot}: ${spots.get(spot)} ${full}`);
    spots.set(spot,full);
    if (z>88 && z<112) {if (!rows.has(key)) rows.set(key,[]);rows.get(key).push([z,full]);}
  }
  const edges=[...rows.values()].map(list=>{list.sort((a,b)=>a[0]-b[0]);return list.findLast(([,v])=>v<.45)?.[0] ?? 88;});
  assert.ok(Math.max(...edges)-Math.min(...edges)>1,`${edges}`);
});

test('where the bank is near the open end of a high fall the rock runs on into it',()=>{
  const top=bank=>{
    const {tile,plan,falls}=fall(20);
    for (const f of falls) f.bank=[bank,bank];
    const crag=cragsOf(tile,plan),f=falls.find(f=>f.free.some(Boolean)),k=f.free[0]?-1:1,over=f.l/2+7;
    return crag.height(f.x+k*f.dx*over+f.dz*f.o*.6,f.z+k*f.dz*over-f.dx*f.o*.6)-100;
  };
  assert.ok(top(9)>18,`${top(9)}`);
  assert.ok(top(40)<10,`${top(40)}`);
});
