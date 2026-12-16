import test from 'node:test';
import assert from 'node:assert/strict';
import {blocks,canopyPoints,forestRelief} from './horizon.js';
import {computeWorldOrigin,geoBounds,toGeo} from '../data/geography.js';
import {latLonToTileXY} from '../data/upstream-geo.js';
import {createGrid} from './ground/raster.js';
import {cityMasses,heightOf,lowHouses} from './buildings/city-masses.js';
import {CLASS} from './ground/cover.js';

test('forest relief agrees across shared sides and corners, including a water cut',()=>{
  const box=(a,b)=>({outer:[[a,a],[b,a],[b,b],[a,b]],box:[a,a,b,b],holes:[]});
  const v={woods:[box(-5000,5000)],water:[box(-50,50)]};
  for (const x of [-4096,0]) for (const z of [-4096,0]) {
    const grid=createGrid([x,z,x+4096,z+4096],16,Uint8Array),taken={data:grid.data.slice()};
    grid.data.fill(CLASS.forest);
    const relief=forestRelief(grid,taken,v);
    assert.equal(relief(0,0),0);
    assert.equal(relief(x+64,0),9);
    assert.equal(relief(0,z+64),9);
    assert.equal(relief(x+4096,z+4096),x===-4096 && z===-4096?0:9);
  }
});

test('outer city reads grouped footprints once, honours height then levels then land use',async()=>{
  assert.equal(heightOf({render_height:78,levels:2},'retail'),78);
  assert.equal(heightOf({'building:levels':6},'residential'),21);
  assert.equal(heightOf({},'industrial'),10);
  const o=computeWorldOrigin(44.976,-93.271),bounds=[0,0,256,256];
  const rect=x=>({outer:[[x,5],[x+20,5],[x+20,35],[x,35]].map(p=>toGeo(...p,o)),holes:[]});
  const get=async(theme,z,x,y)=>({address:[z,x,y],building:[
    {type:3,tags:{render_height:60},geom:[rect(15),rect(80),rect(260)]},
    {type:3,tags:{render_height:90,hide_3d:true},geom:[rect(130)]}
  ]});
  const sites=await cityMasses({tile:get},geoBounds(bounds,o),bounds,o,{});
  assert.equal(sites.length,2);
  assert.ok(sites.every(b=>b.height===60));
});

test('far crowns are read from a patch that has its picture (it threw for every one)',()=>{
  // A green, rough picture: grass with darker crowns on a 6 m checker.
  const imagery={color:(x,z,out=[0,0,0])=>{const dark=(Math.floor(x/6)+Math.floor(z/6))%2;out[0]=dark?40:90;out[1]=dark?80:140;out[2]=dark?35:70;return out;},ndvi:()=>.45,nir:()=>null};
  const tile={imagery,origin:computeWorldOrigin(40.43,-80)},no=()=>0;
  const crowns=canopyPoints(tile,[0,0,256,256],no,no,()=>200,()=>true,no);
  assert.ok(crowns.length>100,`${crowns.length}`);
  for (const c of crowns) assert.ok(c.x>=0 && c.x<256 && c.z>=0 && c.z<256 && c.y===200 && c.wooded);
  assert.deepEqual(canopyPoints({imagery:null,origin:tile.origin},[0,0,256,256],no,no,()=>0,no,no),[],'without a picture, none');
});

test('light shells keep courtyard roofs open and wall normals facing away from the solid',()=>{
  const ring=(a,b)=>[[a,a],[b,a],[b,b],[a,b]];
  for (const reverse of [false,true]) {
    const outer=ring(0,40),hole=ring(10,30);
    if (reverse) outer.reverse();
    const [part]=blocks([{outer,holes:[hole],area:1200,box:[0,0,40,40],height:20}],()=>5);
    const {position:v,normal:n}=part;
    let roof=0,walls=0;
    for (let i=0;i<v.length;i+=9) {
      const j=i/3*4;
      if (n[j+1]) {
        assert.equal(n[j+1],127);
        roof+=Math.abs((v[i+3]-v[i])*(v[i+8]-v[i+2])-(v[i+6]-v[i])*(v[i+5]-v[i+2]))/2;
      } else {
        const distance=((v[i]-20)*n[j]+(v[i+2]-20)*n[j+2])/127;
        assert.ok(distance===20 || distance===-10);
        walls++;
      }
    }
    assert.equal(roof,1200);
    assert.equal(walls,16);
  }
});

test('a stepped tower spanning a tile boundary has a single owner',()=>{
  const rect=(x,w,height)=>({box:[x,0,x+w,20],outer:[[x,0],[x+w,0],[x+w,20],[x,20]],area:w*20,height});
  const parts=blocks([{...rect(230,60,15),parts:[rect(230,24,22),rect(258,32,90)]}],()=>0);
  assert.equal(parts.length,1);
  assert.equal(parts[0].tx,1);
  assert.equal(parts[0].solid.length,16);
});

test('outer houses take one surveyed low roof per slot and ignore towers and adjacent patch centres',async()=>{
  const origin=computeWorldOrigin(44.976,-93.271),bounds=[0,0,256,256];
  const rect=(x,w)=>({outer:[[x,5],[x+w,5],[x+w,15],[x,15]].map(p=>toGeo(...p,origin)),holes:[]});
  const features=[{type:3,tags:{},geom:[rect(5,10),rect(20,22),rect(65,19),rect(270,16)]},
    {type:3,tags:{height:65},geom:[rect(190,18)]}];
  const map={async theme(theme,geo,context) {
    assert.equal(theme,'buildings');
    assert.equal(context.maxZoom,13);
    const [x,y]=latLonToTileXY(...toGeo(31,10,origin),13);
    return {tiles:[{address:[13,x,y],building:features},{address:[13,x+1,y],building:features}]};
  }};
  const read=()=>lowHouses(map,geoBounds(bounds,origin),bounds,origin,{},()=>200);
  const houses=await read();
  assert.equal(houses.length,16);
  assert.deepEqual([...houses.slice(0,3)],[31,200,10]);
  assert.equal(houses[5]*houses[6]*4,220);
  features.reverse();
  assert.deepEqual(await read(),houses);
});

test('shell floor attributes separate homes, offices and plain service buildings',()=>{
  const codes=(kind,height)=>{
    const [part]=blocks([{kind,height,box:[0,0,20,20],area:400,outer:[[0,0],[20,0],[20,20],[0,20]]}],()=>0);
    return new Set(part.color.filter((v,i)=>i%4===3));
  };
  assert.deepEqual(codes('house',7),new Set([0,129,131]));
  assert.deepEqual(codes('office',35),new Set([0,1,11]));
  assert.deepEqual(codes('warehouse',12),new Set([0]));
});
