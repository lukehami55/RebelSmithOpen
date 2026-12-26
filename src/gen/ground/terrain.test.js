import test from 'node:test';
import assert from 'node:assert/strict';
import {createGrid,distanceTo} from './raster.js';
import {areaOf,rectRegion} from './clip.js';
import {openFinish,weightMaps,shoulders,grownOver,CLASS} from './cover.js';
import {enclosedPads} from './pads.js';
import {workApron} from './work-apron.js';
import {repairStrips,roadWearAt} from './road-wear.js';
import {privateJoin} from './drives/plan.js';
import {markGround,marksAt} from '../vegetation/ground-marks.js';
import {createGroundMaterials} from '../../render/ground-materials.js';
import {env} from '../../render/environment.js';
import {S} from '../water/shore.js';

test('lane repair follows consistent contrast across tile borders and spares fresh paving',()=>{
  const edge={points:[[-24,12],[84,12]],box:[-24,12,84,12],cls:'residential',half:3.6,length:108};
  const imagery={ndvi:()=>0,color(x,z,c){
    const l=(x>14 && x<35 || x>42 && x<45) && z>12?126:155;
    c.fill(l);return c;
  }};
  const tile={imagery,network:{edges:[edge]},surfaceAt:(x,z)=>z<15?'road':'parking'};
  function run(w,level=212) {
    const n=64,age=new Uint8Array(n*n).fill(level);
    repairStrips(tile,age,[w,0,w+n,n],n);
    const at=(x,z)=>age[z*n+x-w];
    for (const z of [10,11,12,15]) assert.equal(at(22,z),level);
    assert.equal(at(43,13),level);
    return Array.from({length:24},(_,k)=>at(k+13,13));
  }
  assert.deepEqual(run(0),run(-12));
  assert.ok(run(0).filter(v=>v===96).length>=16);
  assert.ok(run(0,95).every(v=>v===95));
  const cover={size:2,bounds:[-2,4,0,6],data:new Uint8Array(48)};
  [80,100,120,180].forEach((v,i)=>cover.data[33+4*i]=v);
  assert.equal(roadWearAt(cover,-1,5),120/255);
  assert.equal(roadWearAt(cover,-1.5,4.5),80/255);
});

const bounds=[0,0,48,48],blank=()=>createGrid(bounds,1,Uint8Array),at=(x,z)=>z*48+x;

test('sparse and dense verge probes agree with the full distance grid at corners and wear thresholds',()=>{
  const grid=blank(),paths=blank(),mask=blank(),values=v=>new Float32Array(grid.data.length).fill(v);
  grid.data.fill(CLASS.lawn);
  for (const i of [0,at(47,1),at(3,46),at(20,24)]) {grid.data[i]=0;paths.data[i]=1;}
  const q={fields:mask,woods:blank(),marsh:mask,shadow:values(0),lum:values(135),warm:values(.18),fresh:values(-.1),
    texture:values(1),cast:values(0),veg:values(.2),span:values(1),paved:values(0),condition:values(80),surfaceAt:()=>'path'};
  const d=distanceTo(paths,1).data;
  for (const stride of [47,1]) {
    for (let i=0;i<grid.data.length;i++) {
      q.lum[i]=i%stride?0:135;
      q.woods.data[i]=Number(i%stride===0 && i%2===0);
      q.shadow[i]=q.woods.data[i]*255;
    }
    const result=openFinish(grid,false,q);
    for (let i=0;i<result.length;i++) {
      const expected=!grid.data[i] || !q.lum[i]?0:q.shadow[i]?(d[i]>3?CLASS.rough:0):(d[i]<=4?CLASS.dry:0);
      assert.equal(result[i],expected,`stride ${stride}, cell ${i}`);
    }
  }
});
test('a dark rectangular enclosure needs a bright core, open earth and four returns',()=>{
  const grid=blank(),bytes=v=>new Uint8Array(grid.data.length).fill(v);
  const px={known:bytes(1),v:bytes(0),r:bytes(166),g:bytes(151),b:bytes(136)};
  const put=(x,z,l)=>{px.r[at(x,z)]=px.g[at(x,z)]=px.b[at(x,z)]=l;};
  for (let x=12;x<=24;x++) for (let z=7;z<=16;z++) if (x===12 || x===24 || z===7 || z===16) put(x,z,79);
  assert.deepEqual(enclosedPads(grid,px),[]);
  for (let x=14;x<=19;x++) for (let z=9;z<=11;z++) put(x,z,207);
  assert.deepEqual(enclosedPads(grid,px),[[12,7,25,17]]);
  const reserved=createGrid(bounds,2,Uint8Array);
  reserved.data[5*reserved.cols+9]=1;
  assert.deepEqual(enclosedPads(grid,px,reserved),[]);
  grid.data[at(19,10)]=1;
  assert.deepEqual(enclosedPads(grid,px),[]);
  grid.data.fill(0);
  for (let x=12;x<=24;x++) put(x,16,129);
  assert.deepEqual(enclosedPads(grid,px),[]);
});

test('a wide service run at a rail works leaves room for loading but preserves mapped lots',()=>{
  const shape={outer:[[0,0],[48,0],[48,48],[0,48]],holes:[],box:bounds};
  const edge={points:[[1,22],[47,22]],box:[1,22,47,22],length:46,half:5,cls:'service'};
  const vectors={rails:[{points:[[0,0],[48,0]],box:[0,0,48,0]}],nearBuildings:[{...shape,area:2304}],zones:[{...shape,kind:'industrial'}],parking:[]};
  const area=e=>areaOf(workApron({vectors,padded:bounds},[e],rectRegion(bounds)));
  assert.ok(area(edge)>800);
  assert.equal(area({...edge,half:3}),0);
  assert.equal(area({...edge,service:'parking_aisle'}),0);
  vectors.parking=[shape];
  assert.equal(area(edge),0);
});

test('mineral parcels, worn approaches, canopy and shores change the finish without moving kit placements',()=>{
  const grid=blank(),mask=blank(),values=v=>new Float32Array(grid.data.length).fill(v);
  grid.data.fill(CLASS.gravel);
  const q={fields:mask,woods:mask,beach:mask,marsh:mask,lum:values(134),warm:values(.2),texture:values(.03),
    fresh:values(-.06),cast:values(0),span:values(.4),paved:values(0),veg:values(.2),condition:values(82),shadow:values(0),surfaceAt:()=>'path'};
  for (let i=0;i<grid.data.length;i++) if (i%48>24) q.lum[i]=164;
  q.lum[at(8,8)]=172;
  const mineral=openFinish(grid,true,q);
  assert.equal(mineral[at(12,8)],CLASS.soil);
  assert.equal(mineral[at(36,8)],CLASS.sand);
  assert.equal(mineral[at(8,8)],0);
  grid.data.fill(CLASS.lawn);
  for (let i=0;i<48;i++) grid.data[at(12,i)]=0;
  q.woods=blank();
  q.shadow[at(32,12)]=q.shadow[at(30,12)]=255;
  q.woods.data[at(32,12)]=1;
  const finish=openFinish(grid,false,q);
  assert.equal(finish[at(13,12)],CLASS.soil);
  assert.equal(finish[at(15,12)],CLASS.dry);
  assert.equal(finish[at(18,12)],0);
  assert.equal(finish[at(32,12)],CLASS.rough);
  assert.equal(finish[at(30,12)],0);
  const water={distance:x=>48-x,shore:{at:(x,z)=>z<24?S.wild:S.lawn}};
  const {a}=weightMaps({grid,condition:q.condition,finish},bounds,48,water);
  assert.ok(a[at(45,10)*4+2]>210);
  assert.equal(a[at(45,35)*4+2],0);
  assert.equal(grid.data[at(45,10)],CLASS.lawn);
});

test('a freeway ditch follows measured lows past six metres, ending at a competing surface',()=>{
  const grid=blank(),road=blank(),kerb=blank(),read={grid,condition:new Uint8Array(48*48).fill(130)};
  grid.data.fill(CLASS.lawn);
  for (let x=0;x<48;x++) road.data[at(x,10)]=1;
  const edge={freeway:true,box:[0,6,48,6],half:4,points:[[0,6],[48,6]]};
  const tile={network:{edges:[edge]},region:{},rawHeight:(x,z)=>z===19.5?-.45:0};
  const maps=weightMaps(read,bounds,48);
  shoulders(maps,bounds,tile,read,distanceTo(road,1),distanceTo(kerb,1),x=>x<30?20:1);
  const rough=(x,z)=>maps.a[at(x,z)*4+2];
  assert.ok(rough(12,19)>175 && rough(12,18)<65);
  assert.equal(rough(12,26),0);
  assert.equal(rough(34,19),0);
  tile.rawHeight=(x,z)=>z*.43;
  grid.data.fill(CLASS.soil);
  const cut=weightMaps(read,bounds,48);
  shoulders(cut,bounds,tile,read,distanceTo(road,1),distanceTo(kerb,1),()=>20);
  assert.ok(cut.b[at(12,19)*4+1]>155);
  assert.equal(cut.b[at(12,26)*4+1],0);
});

test('where it rains brown ground beside a country road is grass as far as the fence, in the desert it stays earth',()=>{
  const lay=arid=>{
    const grid=blank(),road=blank(),kerb=blank(),read={grid,condition:new Uint8Array(48*48).fill(130)};
    grid.data.fill(CLASS.soil);for (let x=0;x<48;x++) {road.data[at(x,10)]=1;for (let z=14;z<18;z++) grid.data[at(x,z)]=CLASS.sand;}
    const maps=weightMaps(read,bounds,48),tile={network:{edges:[]},region:{arid},rawHeight:()=>0,origin:{}};
    shoulders(maps,bounds,tile,read,distanceTo(road,1),distanceTo(kerb,1),()=>20,{at:(x,z)=>({wide:.3,thin:.3,mow:4,clear:3,keep:arid?0:6,d:z-10.5})});
    return z=>(maps.b[at(12,z)*4]+maps.b[at(12,z)*4+1]+maps.b[at(12,z)*4+2])/255;
  };
  const rain=lay(false),dry=lay(true);
  for (const z of [12,13,15]) {assert.ok(rain(z)<.2,`${z}: ${rain(z)}`);assert.ok(dry(z)>.6);}
  assert.ok(rain(24)>.9,'the field behind is the field');
});
test('brown pasture and marsh in a winter picture are grass, a ploughed field is not',()=>{
  const ohio={lon:-83,lat:41},oklahoma={lon:-98,lat:35};
  assert.deepEqual([176,190,141,1,0].map(c=>grownOver(c,ohio)),[CLASS.rough,CLASS.rough,CLASS.forest,0,0]);
  assert.equal(grownOver(176,oklahoma),CLASS.dry);
  assert.equal(grownOver(1,ohio,true),CLASS.rough,'the margin of the corn is weeds');
});

test('a short garage approach can end on a mapped drive, never through a blocked cell or on a parking aisle',()=>{
  const edge={points:[[8,2],[20,2]],service:'driveway',half:2},field={cell:x=>Math.floor(x),blocked:new Uint8Array(24)};
  const join=()=>privateJoin('garage',[[1,2],[4,2],[8,2]],edge,field);
  assert.ok(join());
  field.blocked[5]=1;
  assert.ok(!join());
  field.blocked.fill(0);edge.service='parking_aisle';
  assert.ok(!join());
});

test('contact marks preserve exact support centres and skip overhead, reservations and existing trunks',()=>{
  const size=48,plane=size*size*4,cover={size,bounds,data:new Uint8Array(plane*3)};
  const claim=(kind,x,y0=0)=>({kind,shape:{x,z:18.3,r:.2},y0});
  const claims=[claim('lamp',15.9),claim('lamp',20,3),claim('door',25),claim('sign',32)];
  markGround({cover,space:{claims}},{trees:[{x:32,z:18.3}],rings:[{kind:'grass',r:.5}]});
  const code=x=>cover.data[3*plane+at(x,18)*4+2];
  assert.equal(code(15),102);
  assert.equal(code(20),0);
  assert.equal(code(25),0);
  assert.ok(Math.abs((cover.data[3*plane+at(15,18)*4]-128)/32-.4)<.02);
  assert.equal(marksAt(cover,15.9,18.3).trunk,null);
  assert.equal(marksAt(cover,32,18.3).trunk.kind,1);
  const kit=createGroundMaterials({}),source={key:'tile',cover:{image:{depth:4,width:size}},bounds};
  for (const kind of ['sidewalk','lot','apron','ground','street']) {
    const p={vertexShader:'',fragmentShader:'#include <common>\n#include <map_fragment>',uniforms:{}};
    kit.get(kind,source).onBeforeCompile(p);
    assert.equal(p.uniforms.cover.value,source.cover);
    assert.equal(p.uniforms.roadFilm,env.uWet);
    if (kind==='street') assert.match(p.fragmentShader,/snowShelter\(vGround\)/);
    else assert.match(p.fragmentShader,/texelFetch\(cover/);
  }
  kit.release(source);
});
