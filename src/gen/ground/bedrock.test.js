import assert from 'node:assert/strict';
import {test} from 'node:test';
import {formationFinish,rockConfidence,rockFinish,rockLattice,ROCK_SHARP_EDGE} from './bedrock.js';
import {CLASS,readCover,weightMaps} from './cover.js';
import {packCover} from '../horizon.js';

test('bedrock evidence separates bare landforms from smooth soil and vegetation',()=>{
  const face={slope:.83,curvature:.27,texture:.13,ndvi:.01,green:-.11,warm:.32};
  assert.ok(rockConfidence(face)>.7);
  assert.equal(rockConfidence({...face,ndvi:.42}),0);
  assert.equal(rockConfidence({...face,slope:.22}),0);
  assert.equal(rockConfidence({...face,curvature:.03,texture:.03}),0);
  assert.equal(rockFinish(178,125,108),0);
  assert.equal(rockFinish(192,174,130),1);
  assert.equal(rockFinish(148,149,146),2);
  assert.equal(rockFinish(69,67,64),3);
  assert.equal(rockFinish(22,24,26),null);
});

test('mapped rock stays out of roads and packs the same finish on both sides of a tile edge',()=>{
  const bounds=[0,0,32,32],outer=[[2,2],[30,2],[30,30],[2,30]],
    tile={region:{arid:false},vectors:{rocks:[{outer,holes:[],box:[2,2,30,30]}],woods:[],farmland:[],wetland:[],sand:[],zones:[]}};
  const read=area=>readCover(tile,area,1,{taken:()=>false,isRoad:x=>x>=15 && x<17});
  const whole=read(bounds);
  assert.equal(whole.grid.data[16*32+14],CLASS.bedrock);
  assert.notEqual(whole.grid.data[16*32+15],CLASS.bedrock);
  const a=read([0,0,24,32]),b=read([8,0,32,32]),shared=[10,10,22,22];
  const first=weightMaps(a,shared,12),second=weightMaps(b,shared,12);
  assert.deepEqual(first.stone,second.stone);
  const pack=packCover(first),near=packCover(first,null,null,null,true),plane=12*12*4;
  assert.equal(pack.hasRock,true);
  assert.equal(pack.rockLayer,3);
  assert.deepEqual(pack.data.subarray(plane*3),first.stone);
  assert.equal(near.rockLayer,4);
  assert.deepEqual(near.data.subarray(plane*4),first.stone);
  assert.ok(first.stone[3]>200);
});

test('a mapped formation keeps its lit finish across a cast shadow',()=>{
  const shape={outer:[[0,0],[30,0],[30,30],[0,30]],box:[0,0,30,30]};
  const image=lit=>({color:(x,z,out)=>{out.splice(0,3,...(x<17?[28,27,31]:lit));return out;},ndvi:()=>.03});
  const tile={imagery:image([167,113,82])};
  assert.equal(formationFinish(tile,shape),0);
  tile.imagery=image([139,137,132]);
  assert.equal(formationFinish(tile,shape),2);
});

test('inferred bedrock crosses a diagonal vegetation boundary within a lattice cell',()=>{
  const tile={
    rawHeight:x=>x*.92+6*Math.cos(x*.21),
    imagery:{
      ndvi:(x,z)=>z>x*.5+3?.43:.02,
      color:(x,z,out)=>{
        const light=30*Math.sin((x+z)*.63);
        out[0]=150+light;out[1]=105+light;out[2]=80+light;
        return out;
      },
    },
  };
  const first=rockLattice(tile,[-34,-28,10,30]),next=rockLattice({...tile},[-16,-16,28,22]);
  assert.ok(first(-5.5,.5));
  assert.equal(first(-7.5,.5),0);
  for (let z=-12;z<16;z++) for (let x=-12;x<8;x++) {
    assert.equal(first(x+.5,z+.5),next(x+.5,z+.5));
  }
});

test('only a supported rock boundary beside coherent cover gets a narrow blend',()=>{
  const size=12,bounds=[0,0,size,size],grid={bounds,cols:size,rows:size,step:1,data:new Uint8Array(size*size)};
  const rock=new Uint8Array(grid.data.length),condition=new Uint8Array(grid.data.length).fill(145);
  const read=(sharp,mixed)=>{
    for (let z=0,i=0;z<size;z++) for (let x=0;x<size;x++,i++) {
      grid.data[i]=x<6?CLASS.bedrock:mixed && z%2===0?CLASS.soil:CLASS.dry;
      rock[i]=x<6?1|(sharp?ROCK_SHARP_EDGE:0):0;
    }
    return weightMaps({grid,condition,rock},bounds,size);
  };
  const clean=read(true,false),inferred=read(false,false),mixed=read(true,true);
  const inner=(6*size+5)*4,outer=inner+4;
  assert.ok(clean.stone[inner+3]>inferred.stone[inner+3]+40);
  assert.ok(clean.stone[outer+3]<inferred.stone[outer+3]-40);
  assert.equal(mixed.stone[outer+3],inferred.stone[outer+3]);
  assert.equal(clean.a[outer+1]+clean.stone[outer+3],255);
});
