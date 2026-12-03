import test from 'node:test';
import assert from 'node:assert/strict';
import {extent} from '../../data/geography.js';
import {hasTrailerWidth} from './body.js';
import {readRows} from './read-rows.js';
import {readSites} from './read-sites.js';
import {rowBays} from './rows.js';
import {generateIndustry,planIndustry} from './index.js';
import {piece,vehicleSlot} from './recipe.js';
import {assembleIndustry} from './assemble.js';
import {createIndustryPrototypes} from './pieces.js';
import {industry} from '../../catalogue/industry.js';

const rectangle=(x,z,w,l)=>[[x-w/2,z-l/2],[x+w/2,z-l/2],[x+w/2,z+l/2],[x-w/2,z+l/2]];
const site=(kind,outer,raw={})=>({id:kind,cls:kind,kind,type:'area',outer,box:extent(outer),holes:[],raw});
const bounds=[-32,-32,32,32],map=site('industrial',rectangle(0,0,80,80));
function lot({slots=[-12,-8,0,4,8,12],length=16,width=2.6,ground=78,roof=[227,226,221],sites=[map],building=false,green=0}={}) {
  const im={color(x,z,out=[]){const c=slots.some(n=>Math.abs(x-n)<width/2) && Math.abs(z)<length/2?roof:[ground,ground,ground];out[0]=c[0];out[1]=c[1];out[2]=c[2];return out;},ndvi:()=>green};
  return {bounds,padded:[-64,-64,64,64],imagery:im,vectors:{sites,rails:[],nearBuildings:building?[{outer:rectangle(0,0,40,45),holes:[],box:[-20,-22.5,20,22.5]}]:[]},rawHeight:()=>4,height:()=>4,surfaceAt:()=> 'ground'};
}
test('measured row keeps the empty bay and the observed long axis',()=>{
  const t=lot(),slots=readRows(t);
  assert.equal(slots.length,6);
  assert(slots.every(p=>Math.abs(p.dx)<.06 && Math.abs(p.pitch-4)<.15 && p.colour==='white'));
  assert(rowBays(slots).some(r=>r.slots.includes(null)));
  const plans=planIndustry(t),prior=t.kitOutlines.length;
  assert.strictEqual(planIndustry(t),plans);assert.equal(prior,t.kitOutlines.length);
  assert.equal(t.industryStands.length,6);
  const result=generateIndustry(t);
  assert.equal(result.instances.filter(p=>/dryVan|reefer/.test(p.kind)).reduce((n,p)=>n+p.count,0),6);
  assert(result.colliders.length>=6);
});
test('ordinary lots, stripes, solid roofs, shadows, vegetation and unmapped fleet shapes stay empty',()=>{
  for (const options of [{length:4.5},{width:.28},{building:true},{sites:[]},{green:.65},{slots:[0]},{roof:[41,42,42]},{width:32}]) {
    assert.deepEqual(readRows(lot(options)),[]);
  }
  assert.deepEqual(readRows(lot({sites:[site('platform',rectangle(0,0,70,70))]})),[]);
});
test('school, bus and container contexts change the recipe',()=>{
  for (const [kind,name,expected,l] of [['depot','City Bus Garage','transitBus',12],['industrial','Intermodal Container Terminal','container',12],
    ['depot','Parcel Delivery Depot','cargoVan',6.1],['industrial','Boat Storage','boat',7.4],['industrial','RV Storage','rv',9]]) {
    const t=lot({sites:[{...map,kind,name}],length:l});const slots=readRows(t);assert(slots.length>2,name);assert(slots.every(o=>o.kind===expected),name);
  }
  const t=lot({sites:[],roof:[230,180,48],length:12});t.vectors.grounds=[{...map,kind:'school'}];
  assert(readRows(t).some(p=>p.kind==='schoolBus'));
});
test('a vessel requires a treatment site and the outline of dark water',()=>{
  const t=lot(),s=site('wastewater',rectangle(0,0,60,60));t.vectors.sites=[s];
  t.imagery.color=(x,z)=>Math.hypot(x,z)<10?[45,52,50]:[124,126,125];
  assert(readSites(t).some(p=>p.key==='clarifier'));
  t.vectors.sites=[map];assert(!readSites(t).length);
  t.vectors.sites=[s];t.imagery.color=()=>[50,52,51];assert(!readSites(t).length);
});
test('mounds need multidirectional relief inside actual works and avoid a sloping cut face',()=>{
  const t=lot({sites:[site('quarry',rectangle(0,0,75,75))]});t.imagery.color=()=>[174,161,143];
  t.rawHeight=(x,z)=>12+Math.max(0,5-Math.hypot(x,z)*.45);
  assert(readSites(t).some(p=>p.key==='pile' && Math.abs(p.x)<2 && p.h>3));
  t.rawHeight=x=>8+x*.35;assert(!readSites(t).some(p=>p.key==='pile' || p.key==='windrow'));
});
test('half-open ownership and stacking do not duplicate solids or hide ground-level stalls elsewhere',()=>{
  const t=lot(),p=vehicleSlot('container',0,0,0,{stack:2,l:6.06});
  const a=assembleIndustry({...t,bounds:[-32,-32,0,32]},p),b=assembleIndustry({...t,bounds:[0,-32,32,32]},p);
  assert.equal(a.instances.length,0);assert.equal(b.instances[0].count,2);
  assert(Math.abs(b.instances[0].data[13]-b.instances[0].data[1]-2.59)<.001);
});
test('a curb between lawn and pavement lacks the width of a trailer roof',()=>{
  const t=lot(),p={x:0,z:0,yaw:0,l:16};
  t.imagery={color:x=>Math.abs(x)<.6?[200,201,197]:x<0?[89,107,79]:[99,104,115],ndvi:x=>x<-.6?.35:0};
  assert.equal(hasTrailerWidth(t.imagery,p),false);
  assert.equal(hasTrailerWidth(lot({slots:[0]}).imagery,p),true);
});
test('basin walls and their service deck rise from mapped water on a sunken bed',()=>{
  const t={...lot(),height:()=>-5,surfaceAt:()=> 'water',waterLevel:()=>11};
  const o=assembleIndustry(t,[piece('aeration',0,0,0,{water:true}),piece('basinDeck',0,0,0,{water:true}),piece('dryVan',0,0)]);
  assert.equal(o.instances.length,2);
  for (const p of o.instances) assert(Math.abs(p.data[1]-10.69)<.001);
});
test('long repeated bodies in a detached truck lot require an industrial neighbour',()=>{
  const t=lot({sites:[site('industrial',rectangle(0,96,60,25))]});
  t.vectors.parking=[site('parking',rectangle(0,0,45,38))];
  assert(readRows(t).length>=5);
  t.vectors.sites=[];
  assert.equal(readRows(t).length,0);
});
test('catalogue builds every kind with finite transforms within the per-piece geometry budget',()=>{
  const kinds=createIndustryPrototypes({make:geometry=>({geometry})});
  for (const [kind,{geometry}] of Object.entries(kinds)) {
    assert(geometry.index.count/3<=700,kind);
    assert(industry.some(q=>q.kinds.includes(kind)),kind);
    for (const v of geometry.attributes.position.array) assert(Number.isFinite(v),kind);
  }
  for (const e of industry) {
    const p=e.preview({});
    assert(p.instances.length || p.meshes.length,e.id);
    for (const q of p.instances) {assert(kinds[q.kind],q.kind);assert([q.x,q.y,q.z,...q.scale,...q.tint].every(Number.isFinite),e.id);}
  }
});

test('a mapped clarifier takes over only its water polygon and uses surveyed rim grade',()=>{
  const t=lot(),circle=Array.from({length:24},(_,i)=>[12*Math.cos(i*Math.PI/12),12*Math.sin(i*Math.PI/12)]);
  const tank=site('wastewater',circle,{man_made:'clarifier'}),pond=site('pond',rectangle(25,25,5,5));
  const original=[{...tank,kind:'wastewater'},pond];
  t.vectors={...t.vectors,sites:[tank],water:original};t.rawHeight=()=>14;
  const p=planIndustry(t).parts.find(p=>p.key==='clarifier');
  assert.equal(p.y,14);assert.equal(original.length,2);assert.deepEqual(t.vectors.water,[pond]);
  assert(t.kitPads.some(q=>q.outline===tank && q.plane.y===14));
});
test('short and long wheelbases use separate prototypes with equal wheel radii',()=>{
  const kinds=createIndustryPrototypes({make:geometry=>({geometry})});
  const rims=p=>{
    const g=kinds[p.kind].geometry,pos=g.attributes.position,uv=g.attributes.uv,z=[];
    for (let i=0;i<pos.count;i++) if (uv.getY(i)===6 && pos.getX(i)>1 && pos.getZ(i)>0) z.push(pos.getZ(i));
    return Math.max(...z)-Math.min(...z);
  };
  const a=piece('schoolBus',0,0,0,{l:8.4}),b=piece('schoolBus',0,0,0,{l:11.6});
  assert.notEqual(a.kind,b.kind);assert.equal(a.sz,1);assert.equal(b.sz,1);
  assert(Math.abs(rims(a)-rims(b))<.00001);
  assert(vehicleSlot('reefer',0,0,0,{doorStyle:'roll'}).some(p=>p.key==='reeferUnit'));
  assert(vehicleSlot('dryVan',0,0,0,{doorStyle:'roll'}).some(p=>p.key==='rollDoor'));
});
