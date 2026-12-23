import test from 'node:test';
import assert from 'node:assert/strict';
import {generateGround} from './index.js';
import {areaOf,intersect,rectRegion} from './clip.js';
import {project} from '../../core/line.js';
import {latticeSampler,TILE,HALO,DEM_STEP} from '../../data/tile-source.js';

const road=(id,points,extra={})=>({id,points,cls:'residential',service:'',link:false,oneway:0,bridge:false,level:0,surface:'',name:id,
  box:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))],...extra});
const house=(x,z)=>({id:`h${x},${z}`,outer:[[x,z],[x+12,z],[x+12,z+9],[x,z+9]],holes:[],box:[x,z,x+12,z+9],area:108,height:5,minHeight:0});
const houses=[];
for (let i=0;i<12;i++) houses.push(house(10+i*20,100),house(10+i*20,150),house(100,10+i*20),house(150,10+i*20));
function build(roads,parking=[]) {
  const bounds=[0,0,TILE,TILE],padded=[-HALO,-HALO,TILE+HALO,TILE+HALO],side=(TILE+2*HALO)/DEM_STEP+1;
  const dem={bounds:padded,side,step:DEM_STEP,heights:new Float32Array(side*side).fill(100)};
  const empty=['streams','woods','land','zones','pitches','pools','playgrounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees','rails','paths','water'];
  const t={key:'0,0',tx:0,tz:0,bounds,padded,seed:1,region:{biome:'midwest',arid:false},dem,rawHeight:latticeSampler(dem),imagery:null,
    vectors:{roads,parking,buildings:houses,nearBuildings:houses,built:houses.map(b=>({box:b.box,area:b.area})),...Object.fromEntries(empty.map(k=>[k,[]]))}};
  return {t,out:generateGround(t)};
}
const MAIN=[[-300,128],[128,128],[600,128]],SIDE=[[128,-300],[128,128],[128,600]];
/** Curb and gutter vertices within reach of a line's own edge, away from `keep` (a line and the distance it owns). */
function edging(out,line,reach,keep=null) {
  let n=0;
  for (const m of out.meshes) if (m.material==='curb' || m.material==='gutter') for (let i=0;i<m.position.length;i+=3) {
    const x=m.position[i],z=m.position[i+2];
    if (project(line,x,z).distance<reach && !(keep && project(keep[0],x,z).distance<keep[1])) n++;
  }
  return n;
}

test('a gravel street in town has no kerb and no gutter, and its cross street keeps both',()=>{
  const paved=build([road('Main',MAIN,{cls:'secondary'}),road('Elm',SIDE)]).out;
  assert.ok(edging(paved,SIDE,6,[MAIN,16])>100,'the control street is kerbed');
  for (const surface of ['gravel','unpaved','dirt']) {
    const {t,out}=build([road('Main',MAIN,{cls:'secondary'}),road('Elm',SIDE,{surface})]);
    assert.ok(t.network.edges.filter(e=>e.name==='Elm').every(e=>!e.curbed));
    assert.equal(edging(out,SIDE,6,[MAIN,16]),0,surface);
    assert.ok(edging(out,MAIN,9,[SIDE,20])>100,'the paved street keeps its kerb');
    // No kerb return runs round on to the stone: past the paved street's own edge the corners are open.
    const main=t.network.edges.find(e=>e.name==='Main');
    assert.equal(edging(out,SIDE,13,[MAIN,main.half+1.2]),0,'corner '+surface);
  }
});

test('the corners of a gravel junction are gravel, and two gravel roads cross without asphalt',()=>{
  const {t,out}=build([road('Main',MAIN,{surface:'gravel',cls:'unclassified'}),road('Elm',SIDE,{surface:'gravel'})]);
  const street=out.meshes.filter(m=>m.material==='street');
  assert.ok(street.length);
  let stone=0,sealed=0;
  for (const {position:p,index,uv} of street) for (let i=0;i<index.length;i+=3) {
    const [a,b,c]=[0,1,2].map(k=>index[i+k]*3),area=Math.abs((p[b]-p[a])*(p[c+2]-p[a+2])-(p[b+2]-p[a+2])*(p[c]-p[a]))/2;
    if (Math.floor(uv?.[index[i]*2])===1) stone+=area;else sealed+=area;
  }
  assert.ok(stone>3000);
  assert.ok(sealed<.01,`${sealed} m2 of asphalt left in a gravel junction`);
  assert.equal(out.meshes.filter(m=>m.material==='gutter').length,0);
  assert.ok(areaOf(intersect(t.regions.curbed,rectRegion([100,100,156,156])))<.01);
});

test('a private way off a gravel road is gravel unless it says otherwise or reaches a sealed street',()=>{
  const lane=(id,extra)=>road(id,[[40,128],[40,60]],{cls:'service',service:'driveway',...extra});
  const finish=(roads)=>{const {t}=build(roads);return areaOf(t.regions.drives.gravel ?? []);};
  const base=[road('Main',[[-300,128],[40,128],[600,128]],{surface:'gravel',cls:'unclassified'})];
  assert.ok(finish([...base,lane('d')])>100);
  assert.ok(finish([...base,lane('d',{surface:'asphalt'})])<1);
  assert.ok(finish([road('Main',[[-300,128],[40,128],[600,128]]),lane('d')])<1);
  assert.ok(finish([road('Main',[[-300,128],[40,128],[600,128]]),lane('d',{surface:'gravel'})])>100,'a mapped gravel drive is gravel anywhere');
  assert.ok(finish([...base,road('Oak',[[-300,60],[40,60],[600,60]]),lane('d')])<1,'it runs on to a sealed street');
});

test('a gravel lot stands without a kerb and a sealed one keeps it',()=>{
  const lot=surface=>({id:'p',outer:[[190,180],[235,180],[235,215],[190,215]],holes:[],box:[190,180,235,215],area:1575,surface});
  const kerbs=surface=>{
    const {out}=build([road('Main',MAIN)],[lot(surface)]);
    let n=0;
    for (const m of out.meshes) if (m.material==='curb') for (let i=0;i<m.position.length;i+=3) if (m.position[i+2]>172 && m.position[i]>180) n++;
    return n;
  };
  assert.ok(kerbs('asphalt')>20);
  assert.equal(kerbs('gravel'),0);
});
