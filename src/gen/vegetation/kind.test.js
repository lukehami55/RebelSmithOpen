import test from 'node:test';
import assert from 'node:assert/strict';
import {coneOf,coniferChance,judgeKinds} from './kind.js';
import {chooseSpecies,CONIFERS,paletteFor,SPECIES} from './species.js';
import {regionAt} from '../../core/region.js';
import {rng} from '../../core/rng.js';

const broad=()=>({radius:4,height:12,slim:3,look:[.95,.8,.8,.74,.8],habit:[.82,.98]});
const spruce=()=>({radius:2.6,height:14,slim:5.4,look:[.72,.6,.8,.68,.8],habit:[.72,.85]});

test('a dark, slim crown among broad ones is judged a conifer, by laser and photo or by the photo alone',()=>{
  const crowns=[...Array.from({length:30},broad),spruce()];
  judgeKinds(crowns);
  assert.ok(crowns.at(-1).needles>1,crowns.at(-1).needles);
  assert.ok(crowns[0].needles<0,crowns[0].needles);
  const seen=[...Array.from({length:30},()=>({...broad(),habit:null,height:null})),{...spruce(),habit:null,height:null}];
  judgeKinds(seen);
  assert.ok(seen.at(-1).needles>seen[0].needles+1);
});

test('a hazier flight over the same trees gives the same answer',()=>{
  const run=shift=>{
    const crowns=[...Array.from({length:40},broad),spruce()];
    for (const c of crowns) {c.look[0]+=shift;c.look[3]+=shift;}
    judgeKinds(crowns);
    return [crowns.at(-1).needles,crowns[0].needles];
  };
  const [a,b]=run(0),[c,d]=run(.08);
  assert.ok(a>1 && c>1 && b<0 && d<0 && Math.abs(a-c)<.5 && Math.abs(b-d)<.7,[a,b,c,d].join(' '));
});

test('no evidence leaves the usual share; bare branches are no evergreen; odds stay within reason',()=>{
  const crowns=[{radius:3,height:9},{...spruce(),bare:true},{...spruce(),look:[-9,0,0,-9,0]}];
  judgeKinds(crowns);
  assert.equal(crowns[0].needles,null);
  assert.ok(crowns[1].needles<-2);
  assert.ok(crowns[2].needles<3);
  assert.equal(coniferChance(.16,null),.16);
  assert.equal(coniferChance(0,3),0);
  assert.equal(coniferChance(1,-3),1);
  assert.ok(coniferChance(.16,1.5)>.6 && coniferChance(.16,-1)<.06);
});

test('evidence of needles draws conifers, and none where the land cover knows only leaves',()=>{
  const palette=paletteFor(regionAt(45,-93.4)),random=rng(7);
  const share=o=>{let n=0;for (let i=0;i<2000;i++) n+=CONIFERS.has(SPECIES[chooseSpecies(palette,{radius:5.5,random,...o})][0]);return n/2000;};
  assert.ok(share({needles:2})>.7);
  assert.ok(share({needles:-2})<.03);
  assert.equal(share({needles:2,stand:0,wooded:true}),0);
});

test('a flight that darkened every crown does not turn a town into a pine wood',()=>{
  const crowns=Array.from({length:60},(_,i)=>i%6?{...broad(),look:[.8,.7,.8,.7,.8]}:{...spruce(),look:[.6,.5,.8,.62,.8]});
  judgeKinds(crowns,[],.16);
  const mean=crowns.reduce((s,c)=>s+coniferChance(.16,c.needles),0)/crowns.length;
  // (A quarter of what the crowns say of their number is kept: a street of spruces is one.)
  assert.ok(mean>.13 && mean<.3,mean);
  assert.ok(crowns[0].needles>crowns[1].needles+1);
});

test('the foothills of the dry southwestern ranges are juniper country, their heights pine country, and both count as dry',()=>{
  const low=regionAt(34.87,-111.76,1300),high=regionAt(35.2,-111.65,2200),share=(r,s)=>{const l=paletteFor(r).wild,n=l.reduce((a,[,w])=>a+w,0);return (l.find(([k])=>k===s)?.[1] ?? 0)/n;};
  assert.ok(low.arid && high.arid && !regionAt(40.38,-105.52,2300).arid);
  assert.ok(share(low,'juniperus')>.5 && !share(low,'ponderosa'));
  assert.ok(share(high,'ponderosa')>.5);
});

test('a crown that begins low and tapers is a spruce among the conifers, a round one over a clear stem a pine',()=>{
  const palette=paletteFor(regionAt(44.3,-96.8)),random=rng(3);
  const share=(cone,height)=>{const n={};for (let i=0;i<1500;i++) {const f=SPECIES[chooseSpecies(palette,{radius:3.6,needles:3,cone,height,random})][0];n[f]=(n[f] ?? 0)+1/1500;}return n;};
  const low=coneOf({habit:[.66,.86],height:14,crownBase:2.6}),high=coneOf({habit:[.8,.9],height:14,crownBase:4.6});
  assert.ok(low>1 && high<-1,[low,high].join(' '));
  assert.ok(share(low,14).spruce>.75 && share(high,14).ponderosa>.75);
  assert.equal(coneOf({height:12}),0);
});

test('a wild wood keeps the share its map gives it, one half of it conifers and the next none too many',()=>{
  // The same crowns in two woods of one tile and on a lawn; the photo leans to conifers everywhere.
  const crowns=Array.from({length:180},(_,i)=>({...(i%3?broad():spruce()),look:i%3?[.78,.68,.8,.7,.8]:[.6,.5,.8,.62,.8],x:i%180<60?0:i<120?1:2}));
  judgeKinds(crowns,[],.2,c=>c.x===0?.5:c.x===1?.07:null);
  const mean=(k,share)=>{const l=crowns.filter(c=>c.x===k);return l.reduce((s,c)=>s+coniferChance(share,c.needles),0)/l.length;};
  assert.ok(Math.abs(mean(0,.5)-.5)<.03,mean(0,.5));assert.ok(Math.abs(mean(1,.07)-.07)<.03,mean(1,.07));
});
