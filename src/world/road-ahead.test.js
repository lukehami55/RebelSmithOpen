import test from 'node:test';
import assert from 'node:assert/strict';
import {roadAhead} from './road-ahead.js';
import {needOf as etaOf,pathOf} from './arrival.js';

// A road east, then bending north (z down) at x=600 in a quarter circle of 300 m, then a ramp off it at x=300.
const arc=Array.from({length:16},(_,i)=>{const a=i/15*Math.PI/2;return [600+300*Math.sin(a),0,-300+300*Math.cos(a)];});
const lanes=[{id:'a',points:[[0,0,0],[300,0,0]],next:['b','ramp']},{id:'ramp',points:[[300,0,0],[400,0,60]],next:[]},{id:'b',points:[[300,0,0],[600,0,0]],next:['c']},{id:'c',points:arc,next:['d']},{id:'d',points:[[900,0,-300],[900,0,-1300]],next:[]}];
const byId=new Map(lanes.map(l=>[l.id,l]));
const nearest=(x,z,r,f)=>{
  let best=null;
  for (const lane of lanes) if (!f || f(lane)) for (let i=1;i<lane.points.length;i++) {
    const [a,b]=[lane.points[i-1],lane.points[i]],ux=b[0]-a[0],uz=b[2]-a[2],l=Math.hypot(ux,uz),t=Math.max(0,Math.min(1,((x-a[0])*ux+(z-a[2])*uz)/l/l)),d=Math.hypot(x-a[0]-ux*t,z-a[2]-uz*t);
    let s=t*l;for (let k=1;k<i;k++) s+=Math.hypot(lane.points[k][0]-lane.points[k-1][0],lane.points[k][2]-lane.points[k-1][2]);
    if (d<r && d<(best?.d ?? Infinity)) best={lane,s,d,y:0,dx:ux/l,dz:uz/l};
  }
  return best;
};

test('the way ahead follows the road round its bend and past the ramp',()=>{
  const road=roadAhead({nearest,byId},{x:100,z:1,vx:30,vz:0},1500);
  assert.ok(road.length>10);
  assert.ok(road.some(([x,z])=>x>880 && z<-250),'round the bend');
  assert.ok(!road.some(([,z])=>z>20),'not down the ramp');
  assert.equal(roadAhead({nearest,byId},{x:100,z:1,vx:0,vz:30},1500),null,'crossing the road is not driving it');
  assert.equal(roadAhead({nearest,byId},{x:100,z:1,y:60,vx:30,vz:0},1500),null,'flying over it is not driving it');
});

test('on a road, a tile round the bend is wanted sooner, and one straight on later, than the turning guess says',()=>{
  const player={x:100,z:1,vx:30,vz:0,turn:0,view:150},road={...player,road:roadAhead({nearest,byId},player,1500)};
  const bend=[920,-400,980,-340],straight=[1150,-30,1210,30];
  assert.ok(etaOf(bend,road)<etaOf(bend,player)-5);
  assert.ok(etaOf(straight,road)>etaOf(straight,player)+5);
  assert.ok(etaOf(bend,road)<etaOf(straight,road));
  assert.ok(pathOf(road).length>3);
});
