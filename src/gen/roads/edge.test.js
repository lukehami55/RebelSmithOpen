import test from 'node:test';
import assert from 'node:assert/strict';
import {centreShows,edgeReader,edgeStep,kerbOdds,mappedWalks,paleBand,taggedWalks,walkHabit} from './edge.js';
import {buildNetwork} from './network.js';

const line=(points,extra={})=>({points,box:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))],...extra});
const walk=(points,extra)=>line(points,{cls:'footway',sidewalk:true,...extra});
const street=(points,extra)=>line(points,{cls:'residential',...extra});
// Asphalt to 4.5 m, lawn beyond, and on the right a pale walk from 7 to 8.5 m that drives cross.
const picture=walked=>({color(x,z,out=[0,0,0]) {
  const d=Math.abs(z),c=d<4.5?[120,120,122]:walked && z>7 && z<8.5 || x%30<3?[190,188,180]:[96,122,70];
  [out[0],out[1],out[2]]=c;
  return out;
},ndvi:()=>0});

test('a walk is seen in the aerial on the side it lies on, at its distance, and a lawn is no walk',()=>{
  const at=[[0,0],[200,0]],right=paleBand(at,4.5,1,picture(true)),left=paleBand(at,4.5,-1,picture(true));
  assert.ok(right.score>12,`${right.score}`);
  assert.ok(Math.abs(right.at-7.75)<=.75,`${right.at}`);
  assert.ok(left.score<2,`${left.score}`);
  assert.ok(paleBand(at,4.5,1,null).score<0);
});

test('a line along the middle shows; bare pavement, a paler lane and a crossing drive do not',()=>{
  const at=[[0,0],[90,0]],paint=f=>({color:(x,z,out)=>{const c=f(x,z);[out[0],out[1],out[2]]=c;return out;}}),dull=[120,120,122];
  assert.equal(centreShows(at,paint((x,z)=>Math.abs(z-.4)<.2?[150,142,110]:dull)),true);
  assert.equal(centreShows(at,paint(()=>dull)),false);
  assert.equal(centreShows(at,paint((x,z)=>z>0?[150,150,150]:dull)),false);
  assert.equal(centreShows(at,paint(x=>x%30<4?[190,188,180]:dull)),false);
  assert.equal(centreShows(at,null),false);
});

test('mapped walks count on their own side and only where they run along the street',()=>{
  const at=[[0,0],[120,0]];
  assert.deepEqual(mappedWalks(at,[walk([[0,8],[120,8]])]),{share:[0,1],off:[null,8]});
  assert.equal(mappedWalks(at,[walk([[0,-8],[58,-8]])]).share[0]>.4,true);
  assert.deepEqual(mappedWalks(at,[walk([[60,-20],[60,20]]),walk([[0,8],[120,8]],{crosswalk:true})]).share,[0,0]);
  assert.deepEqual(taggedWalks({facts:{walks:['no','separate']}}),[false,true]);
  assert.deepEqual(taggedWalks({}),[null,null]);
});

test('a country lane has no kerb; a closely built old street and a street with walks have one',()=>{
  assert.ok(kerbOdds({built:0,walk:0,near:0,old:0})<.1);
  assert.ok(kerbOdds({built:25,walk:0,near:.3,old:1})>.7);
  assert.ok(kerbOdds({built:6,walk:1,near:.2,old:0})>.6);
  assert.ok(kerbOdds({built:6,walk:0,near:0,old:0})<.4);
});

test('the habit of a neighbourhood is walks to streets about a place',()=>{
  const roads=[street([[-300,0],[300,0]])],both=[walk([[-300,8],[300,8]]),walk([[-300,-8],[300,-8]])];
  assert.ok(walkHabit({roads,paths:both})(0,0)>.9);
  assert.equal(walkHabit({roads,paths:[]})(0,0),0);
  assert.equal(walkHabit({roads,paths:both})(0,900),0);
});

test('a street takes its kerb from its edge reading, not from how built-up it is alone',()=>{
  const roads=[{id:'a',points:[[0,0],[200,0]],cls:'residential',service:'',link:false,oneway:0,bridge:false,level:0,surface:'',name:'A',box:[0,0,200,0]}];
  const built=[];
  for (let i=0;i<6;i++) built.push({box:[i*30,14,i*30+10,24],area:100});
  const read=paths=>buildNetwork(roads,picture(false),built,null,null,null,[],edgeReader({roads,paths,imagery:picture(false),housing:null})).edges[0];
  assert.equal(buildNetwork(roads,picture(false),built).edges[0].curbed,true,'by the count of houses alone');
  assert.equal(read([]).curbed,false);
  assert.equal(read([walk([[0,8],[200,8]]),walk([[0,-8],[200,-8]])]).curbed,true);
});

test('the ground past a pavement is read over both sides, so a street across a slope is level, and what is not known is not said',()=>{
  const line=[[0,0],[120,0]],green={ndvi:(x,z)=>Math.abs(z)>5?.3:0};
  const kerbed=(x,z)=>(Math.abs(z)>4?.12:0)+z*.05,ditch=(x,z)=>(Math.abs(z)>4?-.3:0)+z*.05;
  assert.ok(Math.abs(edgeStep(line,4,kerbed,green).step-.12)<1e-9);
  assert.ok(Math.abs(edgeStep(line,4,ditch,green).step+.3)<1e-9);
  assert.equal(edgeStep(line,4,kerbed,green).green,.3);
  assert.deepEqual(edgeStep(line,4,(x,z)=>z>0?0:null,null),{step:null,green:null});
  assert.deepEqual(edgeStep(line,4,null,null),{step:null,green:null});
});

test('a street made wider for the centre lane in its photograph keeps the kerb its walk speaks for',()=>{
  const at=[[0,0],[200,0]],read=edgeReader({roads:[],paths:[],imagery:picture(true),housing:null}),road={cls:'primary',facts:{}};
  const kerb=section=>read(road,at,{density:3,...section}).kerb,before=kerb({half:4.5});
  assert.ok(kerb({half:7.6})<before-.3);
  assert.equal(kerb({half:7.6,centre:3.6,addCentre:'photo'}),before);
});
