import test from 'node:test';
import assert from 'node:assert/strict';
import {standAt,woodsAt} from './woods.js';
import {BUSH_NAMES,BUSH_QUADS,growBush} from './bushes.js';
import {FORM_SIZE,TREES,chooseSpecies,inStand,paletteFor} from './species.js';
import {regionAt} from '../../core/region.js';

const part=(list,...names)=>{const sum=list.reduce((s,[,w])=>s+w,0);return list.reduce((s,[k,w])=>s+(names.includes(k)?w:0),0)/sum;};

test('the woods of a place are those of the national maps: loblolly in Mississippi, Douglas fir on the Sound, oak and pine in Massachusetts',()=>{
  assert.ok(part(woodsAt(31.2,-89.4).wild,'loblolly','longleaf','slash','shortleaf')>.8);
  assert.ok(part(woodsAt(47.6,-122.1).wild,'douglas','hemlock','redcedar')>.7);
  assert.ok(part(woodsAt(42.5,-71.6).wild,'whitepine')>.4);
  const south=woodsAt(27.3,-98.1);
  assert.ok(south.thorn>.4 && woodsAt(42.5,-71.6).thorn===0);
  assert.ok(part(south.woods,'mesquite')>.6 && south.brush>1 && south.brush<4,'thorn brush, not a tall wood');
});
test('no woods at sea or abroad, and the same answer whoever asks',()=>{
  for (const at of [[35,-140],[52,-100],[null,null]]) {assert.equal(standAt(...at),-1);assert.equal(woodsAt(...at),null);}
  assert.equal(standAt(38.8,-77.2),standAt(38.8,-77.2));
});
test('a palette takes the woods of its place; a yard keeps what people plant',()=>{
  const region=regionAt(31.2,-89.4,80),p=paletteFor(region);
  assert.ok(part(p.wild,'loblolly','longleaf','slash','shortleaf')>.8 && p.natural>=0 && p.natural<=1);
  assert.ok(p.stand && p.leafy<=.3);
});
test('a tall pine in a close stand is a bare pole; at the edge many keep their boughs, and so does a young one',()=>{
  const deep=inStand('loblolly',24,false,.3),edge=inStand('loblolly',24,true,.3);
  assert.notEqual(deep,'loblolly');
  assert.equal(edge,'loblolly');
  assert.equal(inStand('loblolly',7,false,.3),'loblolly');
  assert.equal(inStand('maple',24,false,.3),'maple');
  assert.ok(TREES.includes('tallpine'));
});
test('untrimmed brush is ragged and no two are alike: its top is not a level line, and it stands in its box',()=>{
  const a=growBush('thicket',0),b=growBush('thicket',0),c=growBush('thicket',1),[H,R]=FORM_SIZE.thicket;
  assert.deepEqual(a.quads,b.quads);
  assert.notDeepEqual(a.quads.slice(0,20),c.quads.slice(0,20));
  const top=new Array(12).fill(0);
  for (const q of a.quads) for (let i=0;i<12;i+=3) {const [x,y,z]=q.corners.slice(i,i+3);const k=Math.floor((Math.atan2(z,x)/Math.PI+1)*5.999);top[k]=Math.max(top[k],y);}
  const mean=top.reduce((s,v)=>s+v)/12,spread=Math.sqrt(top.reduce((s,v)=>s+(v-mean)**2,0)/12);
  assert.ok(spread/mean>.05,`${spread/mean}`);
  assert.ok(Math.max(...top)<H*1.6);
});
test('every bush fits its table: finite corners, near its nominal size, within the quads kept for it',()=>{
  for (const form of BUSH_NAMES) {
    const {quads}=growBush(form,1),[H]=FORM_SIZE[form];
    let top=0;
    for (const q of quads) {assert.ok(q.corners.every(Number.isFinite),form);for (let i=1;i<12;i+=3) top=Math.max(top,q.corners[i]);}
    assert.ok(quads.length>8 && quads.length<=BUSH_QUADS*1.1,`${form} ${quads.length}`);
    assert.ok(top>H*.6 && top<H*1.8,`${form} ${top}`);
  }
});
test('what nobody planted is of the wild kinds, in the open too',()=>{
  const palette=paletteFor(regionAt(27.3,-98.1,60));
  let seed=1;const random=()=>(seed=seed*16807%2147483647)/2147483647,share=o=>{let n=0;for (let i=0;i<1500;i++) n+=chooseSpecies(palette,{radius:2,random,...o})==='mesquite';return n/1500;};
  assert.ok(share({grown:true})>.45);
  assert.ok(share({grown:true})>share({})+.2,'a garden keeps its garden trees');
  for (let i=0;i<500;i++) assert.notEqual(chooseSpecies(palette,{radius:2,random,grown:true}),'crepe');
});
