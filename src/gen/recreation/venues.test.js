import assert from 'node:assert/strict';
import {test} from 'node:test';
import {venueRole} from '../../data/venues.js';
import {planVenues} from './venue-plan.js';
import {generateVenues} from './venue-build.js';
import {buildSurfaceIndex,sampleSurface} from '../../world/surface-index.js';

const rectangle=(w,n,e,s)=>({outer:[[w,n],[e,n],[e,s],[w,s]],box:[w,n,e,s],holes:[]});
const site={...rectangle(-8,-24,70,24),id:'venue',name:'Public amphitheatre',role:'venue'};
const stage={...rectangle(-4,-10,6,10),id:'stage',role:'stage',source:'map'};
const seating={...rectangle(11,-16,53,16),id:'seating',role:'seating',source:'map'};
const grade=(x,z)=>x*.22+z*.012;
const make=bounds=>({bounds,rawHeight:grade,surfaceAt:()=> 'ground',vectors:{venues:[site,stage,seating],nearBuildings:[]}});

test('only venue evidence opts a place into the outdoor-site planner',()=>{
  assert.equal(venueRole({class:'theatre'},{'theatre:type':'open_air'}),'venue');
  assert.equal(venueRole({class:'theatre'}),null);
  assert.equal(venueRole({name:'Amphitheater Lot 3'}),null);
  assert.deepEqual(planVenues({...make([-20,-20,60,20]),vectors:{venues:[stage,seating]}}),[]);
});

test('theatre pieces share a stage anchor and emit walkable terraces at a tile boundary',()=>{
  const left=make([-24,-24,32,24]),right=make([32,-24,72,24]);
  const plan=planVenues(left);
  assert.equal(planVenues(left),plan);
  assert.deepEqual(plan[0].seating,planVenues(right)[0].seating);
  assert.equal(plan[0].stage.deck,true);
  assert.ok(plan[0].seating.pieces.length>100);
  const surfaces=[left,right].map(tile=>{
    const generated=generateVenues(tile),packets=generated.meshes;
    assert.equal(generated.colliders.length,tile===left?1:0);
    return {...tile,packets,index:buildSurfaceIndex(packets,tile.bounds)};
  });
  const a=sampleSurface(surfaces[0],31.999,4),b=sampleSurface(surfaces[1],32.001,4);
  assert.equal(a?.surface,'recSurface');
  assert.equal(b?.surface,'recSurface');
  assert.ok(Math.abs(a.y-b.y)<.002);
});
