import test from 'node:test';
import assert from 'node:assert/strict';
import {aboard,bearing,createDescent,createFlight,createTour,film,lift,turnTo} from './flight.js';

/** A downtown: towers of many heights on a grid of streets, and what must be kept off them. */
const tower=(x,z)=>{const i=Math.floor(x/70),j=Math.floor(z/70),h=((i*73856093 ^ j*19349663)>>>0)%100;return x-i*70>16 && z-j*70>16?6+h*1.4:0;};
const need=(x,z)=>{let m=0;for (const a of [-6,0,6]) for (const b of [-6,0,6]) m=Math.max(m,tower(x+a,z+b));return m+8;};
const seat=[.35,1.78,-.1],lean=[1.7,1.7,-.1];
/** Greatest speed, turn a second and jump of either between two moments. */
function measure(f,{loop=false,look=p=>p.yaw}={}) {
  const dt=1/30,m={v:0,turn:0,jerk:0};let a=f.at(0),va=null,wa=null;
  for (let t=dt;t<=f.seconds+(loop?2:0);t+=dt) {
    const b=f.at(t),v=[(b.x-a.x)/dt,(b.y-a.y)/dt,(b.z-a.z)/dt],w=turnTo(look(a),look(b))/dt;
    m.v=Math.max(m.v,Math.hypot(...v));m.turn=Math.max(m.turn,Math.abs(w));
    if (va) {m.jerk=Math.max(m.jerk,Math.hypot(v[0]-va[0],v[1]-va[1],v[2]-va[2])/dt);m.swing=Math.max(m.swing ?? 0,Math.abs(w-wa)/dt);}
    a=b;va=v;wa=w;
  }
  return m;
}
const places=[{building:{x:0,z:0,r:24,base:0,height:30},spot:{x:520,y:0,z:430}},{building:{x:10,z:-20,r:60,base:3,height:160},spot:{x:-600,y:2,z:250}},{building:{x:0,z:0,r:9,base:0,height:7},spot:{x:0,y:-3,z:-450}}];

test('heights keep off what is below and change slowly',()=>{
  const list=Array.from({length:60},(_,i)=>({x:i*10,z:0,y:20})),wall=(x)=>x>290 && x<310?90:0,out=lift(list,wall,{reach:5});
  out.forEach((p,i)=>{assert.ok(p.y>=Math.max(20,wall(p.x))-1e-9);if (i) assert.ok(Math.abs(p.y-out[i-1].y)<22);});
});
test('the tour comes back to where it began, clears every roof and never jerks',()=>{
  for (const place of places) {
    const tour=createTour({...place,need}),a=tour.at(0),b=tour.at(tour.seconds);
    assert.ok(tour.seconds>50 && tour.seconds<130,String(tour.seconds));
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<1e-6 && Math.abs(turnTo(a.yaw,b.yaw))<1e-6);
    for (let t=0;t<tour.seconds;t+=.1) {const p=tour.at(t);assert.ok(p.y>tower(p.x,p.z)+3,`${t.toFixed(1)} s: ${p.y.toFixed(0)} over ${tower(p.x,p.z).toFixed(0)}`);}
    const m=measure(tour,{loop:true});
    assert.ok(m.v<75,`speed ${m.v}`);assert.ok(m.turn<.95,`turn ${m.turn}`);assert.ok(m.jerk<45,`jerk ${m.jerk}`);
  }
});
test('the tour looks at the building, then at the spot',()=>{
  for (const place of places) {
    const tour=createTour({...place,need});let building=0,spot=0;
    for (let t=0;t<tour.seconds;t+=.25) {
      const p=tour.at(t),off=(q,y)=>Math.abs(turnTo(p.yaw,bearing(p,{...q,y}).yaw));
      if (p.near<.02) {building+=.25;assert.ok(off(place.building,0)<.3);}
      if (p.near>.98) {spot+=.25;assert.ok(off(place.spot,0)<.35,`${t}: ${off(place.spot,0)}`);}
    }
    assert.ok(building>18,String(building));assert.ok(spot>10,String(spot));
  }
});
test('from any moment of the tour it goes down to the helicopter without a jerk, and stands there looking at it',()=>{
  const place=places[0],tour=createTour({...place,need}),pad={x:7,y:0,z:80,yaw:0},to={...aboard(pad,[7.5,0,-.1]),y:1.68},face=aboard(pad,[0,1.5,0]);
  for (let t=0;t<tour.seconds;t+=tour.seconds/9) {
    const from=tour.at(t),down=createDescent({from,to,face,need}),a=down.at(0),b=down.at(down.seconds);
    assert.ok(Math.hypot(a.x-from.x,a.y-from.y,a.z-from.z)<1e-6);assert.ok(Math.hypot(b.x-to.x,b.y-to.y,b.z-to.z)<1e-6);
    assert.ok(Math.abs(turnTo(b.yaw,bearing(b,face).yaw))<.01);assert.ok(down.seconds<=16,String(down.seconds));
    assert.ok(measure(down).turn<1.5,`turn ${measure(down).turn}`);
    for (let s=0;s<down.seconds;s+=.05) {const p=down.at(s);assert.ok(p.y>tower(p.x,p.z)-.5,`${t.toFixed(0)}+${s.toFixed(1)}: ${p.y.toFixed(1)} in ${tower(p.x,p.z).toFixed(1)}`);}
  }
});
test('the helicopter leaves its pad, clears the roofs and arrives with its open side to the spot',()=>{
  for (const [pad,stand,spot] of [[{x:7,y:0,z:80,yaw:.4},{x:420,y:30,z:300},{x:520,y:0,z:430}],[{x:10,y:163,z:-20,yaw:2},{x:-500,y:26,z:180},{x:-600,y:2,z:250}],[{x:7,y:0,z:-6,yaw:3},{x:6,y:24,z:-330},{x:0,y:-3,z:-450}]]) {
    const f=createFlight({pad,stand,spot:{...spot,y:spot.y+22},seat,lean,need,protect:{x:0,y:10,z:0}}),a=f.at(0),b=f.at(f.seconds),eye=aboard(b,lean);
    assert.ok(Math.hypot(a.x-pad.x,a.y-pad.y,a.z-pad.z)<1e-6);
    assert.ok(Math.hypot(eye.x-stand.x,eye.y-stand.y,eye.z-stand.z)<.02,JSON.stringify([eye,stand]));
    assert.ok(Math.abs(turnTo(b.yaw+b.off,bearing(stand,spot).yaw))<.02);
    assert.ok(f.seconds>=8 && f.seconds<=24,String(f.seconds));
    for (let t=0;t<f.seconds;t+=.1) {
      const p=f.at(t);
      if (Math.hypot(p.x-pad.x,p.z-pad.z)>5 && Math.hypot(p.x-b.x,p.z-b.z)>10) assert.ok(p.y>tower(p.x,p.z)+1,`${t.toFixed(1)} s: ${p.y.toFixed(1)} over ${tower(p.x,p.z).toFixed(0)}`);
      assert.ok(p.off>.3 && p.off<2,`${t}: looks out of its door, ${p.off}`);
    }
    const m=measure(f,{look:p=>p.yaw+p.off});
    assert.ok(m.turn<1.2,`turn ${m.turn}`);assert.ok(m.v<85,`speed ${m.v}`);assert.ok(m.jerk<60,`jerk ${m.jerk}`);
  }
});
test('a film runs on over the turn of the compass',()=>{
  const f=film([3,3.1,-3.1,-3].map(yaw=>({x:0,y:0,z:0,yaw})),1);
  for (let t=0;t<3;t+=.1) assert.ok(Math.abs(turnTo(f.at(t).yaw,f.at(t+.1).yaw))<.05);
});
