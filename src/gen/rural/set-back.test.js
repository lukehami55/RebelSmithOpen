import test from 'node:test';
import assert from 'node:assert/strict';
import {areaOf,fromRing,toPolygons} from '../ground/clip.js';
import {area,boxRing,inside} from './layout.js';
import {smoothCells} from './label-edge.js';
import {plantable,setBack} from './set-back.js';
import {readFields} from './read-field.js';

const bounds=[0,0,256,256];
const home=(id,x,z,w=12,d=9,kind='house')=>({id,kind,area:w*d,box:[x-w/2,z-d/2,x+w/2,z+d/2],outer:boxRing([x-w/2,z-d/2,x+w/2,z+d/2])});
const lane={cls:'tertiary',points:[[-60,40],[320,40]],box:[-60,40,320,40]};
const field=box=>({outer:boxRing(box),holes:[],box});
const image={color:(x,z,out=[0,0,0])=>{out[0]=48;out[1]=96+9*Math.cos(z*1.7);out[2]=56;return out;},ndvi:()=>.48};
const shapes=r=>toPolygons(r).map(p=>area(fromRing(p.outer),p.holes.map(fromRing)));
const grown=(out,x,z)=>out.some(o=>inside(o.shape,x,z));

test('a home on a planted outline keeps a yard, the road its verge, and the rest stays a field',()=>{
  const at=[128,64],tile={bounds,vectors:{farmland:[{...field([-40,-40,300,300]),id:'f',kind:'farmland'}],roads:[lane],buildings:[home('h',...at)],nearBuildings:[home('h',...at)]},imagery:image,cdl:{code:()=>5,of:()=>null}};
  const {out,yards}=readFields(tile);
  for (const [dx,dz] of [[0,0],[14,0],[-14,0],[0,18],[0,-12],[24,10]]) assert(!grown(out,at[0]+dx,at[1]+dz),`crop ${dx},${dz} from the house`);
  for (let x=8;x<256;x+=16) assert(!grown(out,x,46),'crop on the verge');
  assert(grown(out,30,120) && grown(out,220,120) && grown(out,128,150));
  assert(yards.some(p=>inside(p,at[0]+14,at[1])));
});

test('the edge along a road is one straight line',()=>{
  const cut=setBack({bounds,vectors:{roads:[lane]}},[bounds]),[p,q]=plantable(field([0,0,256,256]),cut.open);
  const low=[p,q].find(s=>s.box[1]>30);
  assert(low.outer.filter(([x])=>x>1 && x<255).every(([,z])=>z>250 || Math.abs(z-low.box[1])<.02));
  assert(Math.abs(low.box[1]-50)<.1);
});

test('neighbouring tiles cut the same yard',()=>{
  const homes=Array.from({length:9},(_,i)=>home(`h${i}`,80+i*40,70)),v={roads:[{...lane,points:[[-60,40],[600,40]],box:[-60,40,600,40]}],nearBuildings:homes,built:homes};
  const west=setBack({bounds,vectors:v},[bounds]).open,east=setBack({bounds:[256,0,512,256],vectors:v},[[256,0,512,256]]).open;
  const on=(r,x,z)=>shapes(r).some(p=>inside(p,x,z));
  for (let x=240;x<272;x+=4) for (let z=40;z<130;z+=5) assert.equal(on(west,x,z),on(east,x,z),`${x},${z}`);
});

test('a barn is no home, and a grove stands closer to the house than corn',()=>{
  const v=kind=>({nearBuildings:[home('b',128,128,14,14,kind)]}),size=(kind,which)=>areaOf(setBack({bounds,vectors:v(kind)},[bounds])[which]);
  assert(size('barn','open')<size('house','open')*.45);
  assert(size('house','grove')<size('house','open')*.6);
});

test('smoothed cells keep a straight side and lose the steps of a slanting one',()=>{
  const [flat]=shapes(smoothCells((i,j)=>j>=6 && i>=-20 && i<40 && j<40,[0,0,20,20],0,0,16));
  const edge=flat.outer.filter(([x,z])=>x>20 && x<300 && z<200);
  assert(edge.every(([,z])=>Math.abs(z-96)<.1));
  const slope=shapes(smoothCells((i,j)=>j>=i,[0,0,20,20],0,0,16)),on=(x,z)=>slope.some(p=>inside(p,x,z));
  let step=null;
  for (let x=60;x<260;x+=3) {let z=x-40;while (!on(x,z)) z+=.5;step??=z-x;assert(Math.abs(z-x-step)<2,`${x}: ${z-x} against ${step}`);}
});

test('old farmland outlines are not planted where the survey says streets and lots, but a lone road takes only its verge',()=>{
  const tile=dev=>({bounds,vectors:{farmland:[{...field([-40,-40,300,300]),id:'f',kind:'farmland'}]},imagery:image,cdl:{code:(x,z)=>dev(x,z)?122:5,of:()=>({crop:'corn',share:.9})}});
  const suburb=readFields(tile(x=>x>128)).out,road=readFields(tile(x=>x>112 && x<144)).out;
  assert(grown(suburb,60,128) && !grown(suburb,200,128));
  assert(grown(road,60,128) && grown(road,200,128) && grown(road,128,128));
});
