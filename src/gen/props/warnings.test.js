import test from 'node:test';
import assert from 'node:assert/strict';
import {buildNetwork} from '../roads/network.js';
import {bendsOf,warningsOf} from './warnings.js';

const arc=(r,turn,n=24)=>Array.from({length:n+1},(_,i)=>{const a=turn*i/n;return [300+r*Math.sin(Math.abs(a)),Math.sign(turn)*r*(1-Math.cos(a))];});
const road=(points,extra={})=>{const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);return {id:'r',osm:1,name:'Hill Road',cls:'secondary',oneway:0,level:0,facts:{speed:22},points,box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],...extra};};
/** 300 m straight, a bend, 300 m straight. */
function bent(r,turn) {
  const a=arc(r,turn),[x,z]=a.at(-1),h=Math.abs(turn)*Math.sign(turn);
  return [[0,0],...a,[x+300*Math.cos(h),z+300*Math.sin(h)]];
}

test('a bend is signed only where it asks a driver to slow, and by which way it goes',()=>{
  assert.equal(bendsOf(bent(700,.6),22).length,0);
  const [b]=bendsOf(bent(90,1.2),22);
  assert.ok(b.turn>.9 && b.turn<1.3 && b.speed>10 && b.speed<17,JSON.stringify(b));
  assert.ok(bendsOf(bent(90,-1.2),22)[0].turn<-.9);
  assert.equal(bendsOf([[0,0],[300,0],[600,6]],22).length,0);
});

test('each way gets its sign on its own right, before the bend, and chevrons stand on the outside',()=>{
  const net=buildNetwork([road(bent(90,1.2))]),list=warningsOf(net.edges),[e]=net.edges;
  const near=list.find(q=>q.kind==='sign.curve'),far=list.find(q=>q.kind==='sign.curve.left');
  assert.equal(list.filter(q=>/curve/.test(q.kind)).length,2);
  // Met from the start: right of travel is +z, and the plate looks back at the driver.
  assert.ok(near.x>200 && near.x<270 && near.z>e.half && Math.abs(Math.sin(near.yaw)+1)<.01);
  assert.ok(far);
  const outside=list.filter(q=>/chevron/.test(q.kind));
  assert.ok(outside.length>=4);
  // The bend turns towards +z round a centre at (300, 90): every chevron is farther from it than the road.
  for (const q of outside) assert.ok(Math.hypot(q.x-300,q.z-90)>90+e.half);
});

test('a road that runs out at another gets the arrow board across from its end; a side street its limit once inside',()=>{
  const net=buildNetwork([road([[0,0],[0,200]],{id:'stem'}),road([[-200,0],[0,0]],{id:'w',osm:2,name:'Main'}),road([[0,0],[200,0]],{id:'e',osm:2,name:'Main'})]);
  const list=warningsOf(net.edges),board=list.filter(q=>q.kind==='sign.arrows');
  assert.equal(board.length,1);
  assert.ok(board[0].z<-4 && Math.abs(board[0].x)<.1 && Math.abs(Math.sin(board[0].yaw))<.01 && Math.cos(board[0].yaw)>.99);
  assert.ok(list.some(q=>q.kind==='sign.speed' && q.variant===50 && q.z>50));
});
