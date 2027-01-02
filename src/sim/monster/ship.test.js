import test from 'node:test';
import assert from 'node:assert/strict';
import {FRAME,LEAST,SPIN,createShip,follow,frameOf,margins,seatFor,thrown} from './ship.js';

const open=(fov,aspect=16/9)=>({h:Math.tan(fov*Math.PI/360),w:Math.tan(fov*Math.PI/360)*aspect});
test('the door\'s frame stands at the edges of the picture and never in its middle, whatever the look',()=>{
  for (const fov of [36,44,52,64]) for (const aspect of [4/3,16/10,16/9]) for (let pitch=-.9;pitch<=.75;pitch+=.075) for (const aside of [-.3,-.15,0,.15,.3]) {
    const q={...open(fov,aspect),rise:pitch,aside},f=frameOf(seatFor(q,LEAST,seatFor({...q,aside:aside*.5})),q);
    for (const side of ['front','back']) assert.ok(f[side]>=LEAST[side]-.02 || f[side]<0,`${side} ${f[side].toFixed(2)} at fov ${fov}, pitch ${pitch.toFixed(2)}, aside ${aside}`);
    if (Math.abs(pitch)<.62) for (const side of ['high','low']) assert.ok(f[side]>=LEAST[side]-.03 || f[side]<0,`${side} ${f[side].toFixed(2)} at fov ${fov}, pitch ${pitch.toFixed(2)}, aside ${aside}`);
  }
});
test('looking up a little at the monster, the front post and the upper edge are in the picture',()=>{
  for (const fov of [40,50]) for (const pitch of [.03,.12,.2]) {const q={...open(fov),rise:pitch},f=frameOf(seatFor(q),q);assert.ok(Math.abs(f.front-FRAME.front)<.12,`front ${f.front}`);assert.ok(f.high<1,`high ${f.high}`);}
});
test('a value is followed without a jump in its speed and never past',()=>{
  const s={x:0,v:0};let last=0,v=0;
  for (let i=0;i<400;i++) {follow(s,1,1/60,.6);const now=(s.x-last)*60;assert.ok(Math.abs(now-v)<.25);assert.ok(s.x<=1+1e-9);v=now;last=s.x;}
  assert.ok(Math.abs(s.x-1)<1e-4);
});
test('a blow throws it aside, down, and back to where it was, no faster than an eye can follow',()=>{
  const dt=1/120,full={k:1,side:1,room:1};let before=thrown(0,full),speed=0,most=0,far=0;
  for (let t=dt;t<SPIN+.2;t+=dt) {
    const p=thrown(t,full),v=(p.turn-before.turn)/dt;
    assert.ok(Math.abs(v)<1.05,`the look turns ${v}`);assert.ok(Math.abs(v-speed)/dt<9,'a jerk');
    assert.ok(Math.abs(p.turn)<.56 && Math.abs(p.tilt)<.45 && p.drop<=7.01 && p.jolt>=0 && p.jolt<=1);most=Math.max(most,Math.abs(p.tilt));far=Math.max(far,Math.abs(p.turn));
    speed=v;before=p;
  }
  // The horizon stands between twenty and thirty degrees aslant at the worst of it, and after three seconds all but level.
  assert.ok(most>.35 && most<.52 && far>.4);assert.ok(Math.abs(thrown(3,full).tilt)<.03 && Math.abs(thrown(3,full).turn)<.03);
  assert.ok(Math.abs(thrown(.45,{...full,gust:true}).tilt)<.2 && Math.sign(thrown(.45,full).tilt)===-Math.sign(thrown(.45,{...full,side:-1}).tilt));
  assert.deepEqual(thrown(SPIN,full),{turn:0,body:0,tilt:0,drop:0,away:0,jolt:0});
  for (let t=0;t<SPIN;t+=.05) {const p=thrown(t,full,true);assert.ok(Math.abs(p.turn)<.06 && Math.abs(p.tilt)<.02 && p.drop<.8 && p.jolt===0);}
});
test('never two spins in a row: the next is a gust, and one in the middle of another is nothing',()=>{
  const ship=createShip(),step=s=>{for (let t=0;t<s;t+=1/60) ship.update(1/60,{look:{yaw:0,pitch:0},speed:{x:0,y:0,z:0},...open(50)});};
  step(1);assert.equal(ship.knock({k:1}),'spin');step(1);assert.equal(ship.knock({k:1}),null);step(3);assert.equal(ship.knock({k:1}),'gust');step(9);assert.equal(ship.knock({k:.6}),'spin');
});
test('it leans into its way and its door turns after the look, all without a jump',()=>{
  const ship=createShip(),dt=1/60;let last=null,most=0;
  for (let i=0;i<900;i++) {
    const t=i*dt,p=ship.update(dt,{look:{yaw:3+.9*Math.sin(t*.5),pitch:.1},speed:{x:18*Math.sin(t*.7),y:0,z:12*Math.cos(t*.6)},...open(50)}),now=[p.yaw,p.nose,p.bank,p.l,p.u,p.f];
    if (last) {const v=now.map((x,k)=>(x-last.p[k])/dt);if (last.v) most=Math.max(most,...v.map((x,k)=>Math.abs(x-last.v[k])/dt));last={p:now,v};} else last={p:now};
    assert.ok(Math.abs(p.nose)<.18 && Math.abs(p.bank)<.18);
  }
  assert.ok(most<45,`${most}`);
});
test('however far down it is looked, the floor and the frame stay at the edge of the picture',()=>{
  for (const down of [20,50,75,85]) for (const fov of [38,55]) {
    const ship=createShip(),h=Math.tan(fov*Math.PI/360),w=h*16/9;
    for (let t=0;t<12;t+=1/60) {
      const pitch=-down/57.3*Math.sin(Math.min(1,Math.max(0,(t-1)/9))*Math.PI)**2,p=ship.update(1/60,{look:{yaw:1,pitch},speed:{x:12,y:0,z:4},w,h}),e=frameOf(p.seat,{aside:Math.atan2(Math.sin(1-p.yaw-Math.PI/2),Math.cos(1-p.yaw-Math.PI/2)),rise:pitch+p.bank,w,h});
      if (t>.1) for (const k in e) assert.ok(e[k]>.65,`${down} ${fov} ${t.toFixed(1)} ${k} ${e[k]}`);
    }
  }
});
test('flown right over the monster, the look going down and round at once, no side of the frame comes in, and the seat never jumps',()=>{
  for (const aside of [6,14,-10]) for (const speed of [14,24]) for (const fov of [44,64]) {
    const ship=createShip(),h=Math.tan(fov*Math.PI/360),w=h*16/9,dt=1/60;let last=null,most=0;
    for (let t=0;t<200/speed;t+=dt) {
      const x=-100+speed*t,look={yaw:Math.atan2(-x,-aside),pitch:Math.max(-1.35,Math.atan2(-42,Math.hypot(x,aside)))},p=ship.update(dt,{look,speed:{x:speed,y:0,z:0},w,h});
      if (t>.1) for (const q of margins(p.seat,p,look,{w,h})) assert.ok(q.deep<=0 || q.out/q.deep>.62,`${aside} ${speed} ${fov} at ${x.toFixed(0)}: ${q.side} ${(q.out/q.deep).toFixed(2)}`);
      const now=[p.seat.d,p.seat.z,p.seat.y];if (last) most=Math.max(most,...now.map((v,i)=>Math.abs(v-last[i])));last=now;
    }
    assert.ok(most<.08,`the seat jumps ${most}`);
  }
});
