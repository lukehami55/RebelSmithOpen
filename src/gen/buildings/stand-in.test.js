import test from 'node:test';
import assert from 'node:assert/strict';
import {planBuildings} from './plan.js';
import {standIns,tonesOf} from './stand-in.js';
import {blocks} from '../horizon.js';
import {regionAt} from '../../core/region.js';

const NONE=['paths','rails','water','streams','woods','land','zones','parking','pitches','pools','playgrounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees','places'];
// A street of houses and a school, from the map alone.
function patch(size=512) {
  const buildings=[],put=(id,x,z,w,d,kind='',height=5)=>buildings.push({id,outer:[[x,z],[x+w,z],[x+w,z+d],[x,z+d]],holes:[],box:[x,z,x+w,z+d],area:w*d,part:false,height,minHeight:0,levels:0,kind});
  for (let i=0;i<14;i++) for (const z of [40,86]) put(`home ${i} ${z}`,20+i*24,z,11+i%4,9+i%3,i%5?'house':'',4.5+i%3);
  put('school',380,150,70,44,'school',6);
  const vectors=Object.fromEntries(NONE.map(k=>[k,[]])),line=z=>({id:'r'+z,cls:'residential',service:'',points:[[-64,z],[size,z]],box:[-64,z,size,z],bridge:false,level:0});
  Object.assign(vectors,{buildings,nearBuildings:buildings,roads:[line(68)]});
  return {origin:{},region:regionAt(41.75,-88.3),vectors,imagery:null,housing:null,evidence:null};
}
const flat=()=>200;

test('a far block has the walls and the roof its tile plans',()=>{
  const far=patch(),looks=standIns(far,[0,0,1024,1024],flat),near=patch();
  const plans=planBuildings({...near,bounds:[0,0,256,256],padded:[-64,-64,320,320],height:flat,rawHeight:flat,lidar:null,decisions:{}}).buildings.filter(p=>p.center[0]<256);
  assert.ok(plans.length>18);
  for (const p of plans) {
    const look=looks.get(p.id);
    assert.deepEqual({wall:look.wall,roof:look.roof},tonesOf(p),`${p.id}`);
    if (p.kind==='house') assert.equal(Boolean(look.top),Boolean(p.design),`${p.id} pitched or flat`);
  }
  assert.ok(new Set(plans.map(p=>looks.get(p.id).wall.join())).size>3,'a street is not one colour');
  for (const l of looks.values()) for (const c of [l.wall,l.roof]) assert.ok(c.length===3 && c.every(v=>v>=0 && v<1));
  assert.equal(looks.get('school').top,null,'a school is flat');
});

test('the planner leaves the buildings of the patch as they were',()=>{
  const far=patch(),before=JSON.stringify(far.vectors.buildings);
  standIns(far,[0,0,1024,1024],flat);
  assert.equal(JSON.stringify(far.vectors.buildings),before);
});

test('blocks are drawn in their looks: colours, ridge and hipped ends, every face outward',()=>{
  const {vectors:{buildings}}=patch(),b=buildings[1],wall=[.5,.25,.125],roof=[.25,.5,.75];
  for (const top of [null,{eave:3,slope:.5,ridge:[1,0],hip:false},{eave:3,slope:.5,ridge:[0,1],hip:false},{eave:3,slope:.5,ridge:[1,0],hip:true}]) {
    const [part]=blocks([b],flat,{centerLat:41,centerLon:-88},[],new Map([[b.id,{wall,roof,top}]])),{position:P,normal:N,color:C}=part,cx=b.box[0]+b.outer[1][0]-b.outer[0][0],mid=[(b.box[0]+b.box[2])/2,(b.box[1]+b.box[3])/2];
    assert.deepEqual([...C.subarray(0,3)],wall.map(v=>Math.round(v*255)));
    let high=-Infinity,roofed=0;
    for (let i=0;i<P.length/3;i++) high=Math.max(high,P[i*3+1]);
    for (let i=0;i<P.length/3;i++) {
      const out=(P[i*3]-mid[0])*N[i*4]+(P[i*3+2]-mid[1])*N[i*4+2]+(P[i*3+1]-201)*N[i*4+1];
      assert.ok(out>0,'outward');
      if (C[i*4]===64) roofed++;
    }
    const half=(top?.ridge[1]?b.box[2]-b.box[0]:b.box[3]-b.box[1])/2;
    if (top) assert.ok(Math.abs(high-(203.2+half*.5))<.01,`${high}`);
    assert.equal(roofed,top?top.hip?18:12:6);
  }
  assert.ok(blocks([b],flat,{centerLat:41,centerLon:-88})[0].position.length>0,'without looks as before');
});

test('a patch made in haste asks only about what stands tall and close to it, and is told the same as the fine one',()=>{
  const town=()=>{
    const far=patch(1024),{buildings,places}=far.vectors,put=(id,x,z,w,d,height,kind='')=>buildings.push({id,outer:[[x,z],[x+w,z],[x+w,z+d],[x,z+d]],holes:[],box:[x,z,x+w,z+d],area:w*d,part:false,height,minHeight:0,levels:0,kind});
    for (let i=0;i<5;i++) put(`tower ${i}`,420+i*70,300,34,30,24+i*17,['office','apartments','hotel','commercial',''][i]);
    for (let i=0;i<8;i++) put(`shop ${i}`,420+i*40,350,22,18,5,'retail');
    places.push({name:'Inn',category:'hotel',confidence:.9,x:577,z:315},{name:'Far off',category:'hotel',confidence:.9,x:60,z:900});
    return far;
  };
  const tall=b=>b.height>=14,fine=standIns(town(),[0,0,1024,1024],flat),quick=standIns(town(),[0,0,1024,1024],flat,tall);
  assert.ok([0,1,2,3,4].every(i=>quick.has(`tower ${i}`)),'every tower');
  assert.ok(![...quick.keys()].some(id=>/^home/.test(id)),'the street of houses far off is left alone');
  for (const [id,look] of quick) if (/^tower/.test(id)) assert.deepEqual(look,fine.get(id),id);
  assert.ok([...quick.values()].some(l=>l.face),'their walls are open');
});
