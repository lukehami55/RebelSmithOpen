import test from 'node:test';
import assert from 'node:assert/strict';
import {firstLanes} from './first-lanes.js';
import {roadStart} from '../../game/core/road-start.js';

const box=points=>[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
const road=(id,points,extra={})=>({id,points,cls:'residential',service:'',link:false,oneway:0,bridge:false,level:0,surface:'',name:'',box:box(points),...extra});

test('the street map alone says where the player will start and which way they look',()=>{
  const vectors={roads:[road('west',[[20,100],[128,100]]),road('east',[[128,100],[240,100]]),road('side',[[128,100],[128,230]])],built:[],paths:[],buildings:[],nearBuildings:[],farmland:[]};
  const {lanes,walks}=firstLanes({bounds:[0,0,256,256],padded:[-64,-64,320,320],origin:{centerLat:41,centerLon:-88,mPerDegLat:111000,mPerDegLon:84000},vectors,housing:null,region:{}});
  assert.ok(lanes.length>=4 && Array.isArray(walks));
  const flat=lanes.map(l=>({...l,points:l.points.map(([x,z])=>[x,0,z])})),start=home=>roadStart(flat,home,()=>({y:0,surface:'road'}));
  // A house north of the street: the near lane runs west; one south of it: east.
  const north=start({x:60,z:80}),south=start({x:60,z:120});
  assert.ok(north.z<100 && Math.sin(north.yaw)<-.99,JSON.stringify(north));
  assert.ok(south.z>100 && Math.sin(south.yaw)>.99,JSON.stringify(south));
});
