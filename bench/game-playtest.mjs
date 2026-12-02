// node bench/game-shoot.mjs bench/game-playtest.mjs   - keyboard play-test with numbers.
export default async({page,open,shot,hold,state,log})=>{
  const ev=(f,a)=>page.evaluate(f,a),wait=ms=>page.waitForTimeout(ms),down=k=>page.keyboard.down(k),up=k=>page.keyboard.up(k),press=k=>page.keyboard.press(k);
  const spawn=async(x,z,yaw,keepTraffic=false)=>{await ev(([x,z,yaw,t])=>{const g=window.bench.game;g.traffic.setEnabled(true);g.spawn(x,z,yaw);if (!t) {g.traffic.density=0;g.people.density=0;g.traffic.reset();g.people.reset();}},[x,z,yaw,keepTraffic]);await wait(700);};
  // Records the car every frame while keys are held.
  const record=()=>ev(()=>{const b=window.bench;b.rec=[];b.recording=true;});
  const stop=()=>ev(()=>{const b=window.bench;b.recording=false;return b.rec;});
  await open('');
  await ev(()=>{const g=window.bench.game,u=g.update;g.update=(dt,t)=>{u(dt,t);const b=window.bench;if (b.recording) {const s=g.state();b.rec.push({t,dt,x:s.car.x,y:s.car.y,z:s.car.z,v:s.car.forward,air:s.car.airTime,up:s.car.upY,h:s.car.health,wx:s.walker.x,wy:s.walker.y,wz:s.walker.z,dx:s.drone.x,dy:s.drone.y,dz:s.drone.z,vy:g.vehicle.state.vy,sp:s.speed});}};});
  // Acceleration and top speed along Main Street (rolling hills).
  await spawn(-1.8,-560,0);
  await record();await down('KeyW');await wait(9500);await up('KeyW');
  let r=await stop();
  const t0=r.find(q=>q.v>.2).t,at=mph=>{const q=r.find(q=>q.v*2.237>mph);return q?(q.t-t0).toFixed(2):'-';};
  log('0-30',at(30),'0-60',at(60),'0-100',at(100),'max mph',(Math.max(...r.map(q=>q.v))*2.237).toFixed(1));
  // Brake from about 60.
  await spawn(-1.8,-300,0);
  await down('KeyW');await page.waitForFunction(()=>window.bench.state().car.forward*2.237>61,null,{timeout:9000});await up('KeyW');
  await record();await down('KeyS');await page.waitForFunction(()=>window.bench.state().car.forward<.3);await up('KeyS');r=await stop();
  const a=r.findIndex(q=>q.v*2.237<60);
  log('60-0 m',Math.hypot(r.at(-1).x-r[a].x,r.at(-1).z-r[a].z).toFixed(1));
  // Curb climb, straight across a verge.
  for (const v of [3,14,28]) { // off Central Avenue over its curb and sidewalk
    await spawn(-1.8,40,0);
    await ev(v=>{const g=window.bench.game;g.vehicle.place(-60,v>20?6:0,Math.PI);g.vehicle.state.vz=-v;window.bench.rec=[];window.bench.recording=true;},v);
    await down('KeyW');await wait(v<5?2200:v<20?900:650);await up('KeyW');r=await stop();
    const over=r.filter(q=>q.z<-6 && q.z>-14);
    log('curb at m/s',v,'crossed',r.at(-1).z.toFixed(1),'max vy',Math.max(...over.map(q=>q.vy)).toFixed(2),'min up',Math.min(...over.map(q=>q.up)).toFixed(4),'v in',over[0]?.v.toFixed(1),'v out',over.at(-1)?.v.toFixed(1));
  }
  // Ramp jump.
  await spawn(0,232,0);
  await record();await down('KeyW');await wait(5600);await up('KeyW');r=await stop();
  log('jump air s',Math.max(...r.map(q=>q.air)).toFixed(2),'min up',Math.min(...r.map(q=>q.up)).toFixed(3),'speed at ramp',Math.max(...r.map(q=>q.v)).toFixed(1));
  // Into a building.
  await ev(()=>{const w=window.bench.world,g=window.bench.game;g.spawn(20,-95,0);});
  const wall=await ev(()=>{const w=window.bench.world,c=w.colliders(0,0,600).find(c=>c.kind==='building' && c.y1-c.y0>6 && Math.abs(c.ring[0][0])<200),x=(c.ring[0][0]+c.ring[1][0])/2,z=c.ring[0][1];window.bench.game.vehicle.place(x,z-13,0);return {x,z};});
  await wait(500);await record();await down('KeyW');await down('ShiftLeft');await wait(1700);
  await up('KeyW');await up('ShiftLeft');r=await stop();
  log('wall z',wall.z.toFixed(1),'stopped at nose',(Math.max(...r.map(q=>q.z))+2.22).toFixed(2),'impact v',Math.max(...r.map(q=>q.v)).toFixed(1),'health',r.at(-1).h.toFixed(0));
  await shot('p1-wall');
  // Drift.
  await spawn(-1.8,-300,0);
  await down('KeyW');await wait(3600);await down('KeyD');await down('Space');await wait(650);await up('Space');await shot('p2-drift');await wait(700);await up('KeyD');await up('KeyW');await shot('p3-drift');
  const s1=await state();log('after drift v',s1.car.forward.toFixed(1),'up',s1.car.upY.toFixed(2));
  // Parked car hit.
  const parked=await ev(()=>{const g=window.bench.game,f=[...g.fleet.cars].filter(c=>c.parked)[3];g.vehicle.place(f.x,f.z-14*Math.cos(f.yaw)*(Math.cos(f.yaw)>0?1:1),0);return [f.x,f.z];});
  await wait(400);await down('KeyW');await wait(1900);await up('KeyW');await wait(300);await shot('p4-parked-hit');
  const moved=await ev(([x,z])=>{const g=window.bench.game;return Math.max(...[...g.fleet.cars].filter(c=>c.owner && c.owner.mode!=='parked').map(c=>Math.hypot(c.x-x,c.z-z)),0);},parked);
  log('parked car moved',moved.toFixed(2));
  // Walking: curb step, wall, jump.
  await spawn(-1.8,40,0);await press('KeyE');await wait(1000);
  await ev(()=>{const g=window.bench.game;g.walker.place(5.5,46);g.rig.look.yaw=Math.PI/2;});await wait(300);
  await record();await down('KeyW');await wait(1700);await up('KeyW');r=await stop();
  log('walk over curb: rise',(r.at(-1).wy-r[0].wy).toFixed(2),'max step per frame',Math.max(...r.slice(1).map((q,i)=>Math.abs(q.wy-r[i].wy))).toFixed(3),'speed',r.at(-1).sp.toFixed(2));
  await record();await press('Space');await wait(900);r=await stop();log('jump height',(Math.max(...r.map(q=>q.wy))-r[0].wy).toFixed(2));
  await down('KeyW');await down('ShiftLeft');await wait(1600);log('sprint',(await state()).speed.toFixed(2));await up('KeyW');await up('ShiftLeft');
  // Drone.
  await press('Digit3');await wait(500);await down('Space');await wait(1500);await up('Space');
  await record();await down('KeyW');await wait(3500);log('drone cruise',(await state()).speed.toFixed(1));await down('ShiftLeft');await wait(3000);log('drone boost',(await state()).speed.toFixed(1));await up('ShiftLeft');await up('KeyW');await stop();
  await shot('p5-drone');
  // Traffic soak: 60 s of simulated flow in small steps.
  await ev(()=>{const g=window.bench.game;g.traffic.density=1.4;g.people.density=1;g.spawn(-1.8,40,0);});await wait(400);
  const soak=await ev(()=>{const g=window.bench.game,t=g.traffic;let overlaps=0,n=0,stuck=0;const start=performance.now();
    for (let i=0;i<60*60;i++) {g.update(1/60,window.bench.clock=(window.bench.clock ?? 1000)+1/60);
      if (i%10) continue;
      const c=t.cars.filter(q=>q.mode==='drive');
      for (let a=0;a<c.length;a++) for (let b=a+1;b<c.length;b++) if (Math.hypot(c[a].x-c[b].x,c[a].z-c[b].z)<1.6) overlaps++;
      n+=c.reduce((s,q)=>s+q.v,0)/Math.max(1,c.length);
    }
    stuck=t.cars.filter(q=>q.stuck>40).length;
    return {cars:t.cars.length,overlaps,meanSpeed:n/360,stuck,msPerStep:(performance.now()-start)/3600,people:g.people.people.length};});
  log('soak',JSON.stringify(soak));
  await wait(400);await shot('p6-traffic');
  // Frame cost driving through busy streets.
  await spawn(-1.8,-200,0,true);await ev(()=>{window.bench.game.traffic.density=1;window.bench.game.people.density=1;window.bench.game.traffic.reset();});
  await down('KeyW');await wait(5500);await up('KeyW');
  log('perf',JSON.stringify(await ev(()=>window.bench.perf())));
  await shot('p7-street');
  log('game share',JSON.stringify(await ev(()=>window.bench.gameCost())));
};
