// What destruction costs, the same scene on any build: the frame a house falls in, the frames while it falls and burns,
// and the frames after. node tools/look/damage-cost.mjs --dist DIR --nobuild --gpu radeon [--at lat,lon] [--hour 20]
import {arg,launch,openGame} from './lib.mjs';
import {installDamage} from './damage-page.js';
const session=await launch({gpu:arg('gpu','radeon'),width:1600,height:900}),at=arg('at','45.0372,-93.4174').split(',').map(Number);
const {page}=await openGame(session,at,{query:`quality=${arg('quality','balanced')}`,settle:240});
await page.evaluate(`(${installDamage.toString()})()`);
const out=await page.evaluate(async hour=>{
  const D=window.damage,r=window.rebel,gl=r.renderer.getContext(),px=new Uint8Array(4),houses=[];
  r.game.setPaused(true);r.setHour(hour);
  for (let k=0;k<400 && r.game.world.solids.pending;k++) r.game.world.solids.update(0,0,true);
  for (const t of r.world.tiles.values()) for (const b of t.meta.buildings?.structures ?? []) {const a=(b.box[3]-b.box[0])*(b.box[5]-b.box[2]);if (b.material==='wood' && a>130 && a<420) houses.push(b);}
  const H=r.home ?? {x:0,z:0};
  houses.sort((a,b)=>Math.hypot(a.centre[0]-H.x,a.centre[2]-H.z)-Math.hypot(b.centre[0]-H.x,b.centre[2]-H.z));
  const h=houses[0],eye=[h.centre[0]+20,0,h.centre[2]+18],look=[h.centre[0],h.base+2,h.centre[2]];
  eye[1]=D.ground(eye[0],eye[2])+12;
  const wait=()=>{gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);};
  const draw=n=>{const list=[];for (let k=0;k<n;k++) {const t=performance.now();D.view(eye,look);wait();list.push(performance.now()-t);}list.sort((a,b)=>a-b);return +list[list.length>>1].toFixed(1);};
  const steps=s=>{const list=[];for (let k=0;k<s*30;k++) {const t=performance.now();D.sim(1/30);list.push(performance.now()-t);}list.sort((a,b)=>a-b);return {median:+list[list.length>>1].toFixed(1),worst:+list.at(-1).toFixed(1)};};
  steps(1);draw(20);
  const o={before:draw(40),idle:steps(2)};
  r.game.destruct.warm();await new Promise(f=>setTimeout(f,4000));
  let t=performance.now();
  D.rocket([look[0]+6,look[1]+60,look[2]+4],look,true);
  o.blow=+(performance.now()-t).toFixed(1);
  o.falling=steps(2);o.fallingDraw=draw(20);
  o.burning=steps(10);o.burningDraw=draw(40);
  // Three more, so the worst there can be is on the screen.
  for (const b of houses.slice(1,4)) {t=performance.now();D.rocket([b.centre[0]+6,b.base+60,b.centre[2]+4],[b.centre[0],b.base+2,b.centre[2]],true);o.blows=(o.blows ?? []).concat(+(performance.now()-t).toFixed(1));steps(.5);}
  o.four=steps(8);o.fourDraw=draw(40);
  const without={};
  for (const re of [/^flames/,/^particles/,/^fallen/,/^rubble|^ruined/,/^fire (light|bloom)/,/^decals/,/^loose/,/^debris/]) {const off=[];r.scene.traverse(q=>{if (q.visible && re.test(q.name)) {q.visible=false;off.push(q);}});without[String(re)]=draw(30);for (const q of off) q.visible=true;}
  o.without=without;
  steps(60);o.settled=steps(2);o.settledDraw=draw(40);
  o.state=r.game.destruct.state();o.particles=r.game.effects.particles.live;o.calls=r.renderer.info.render.calls;o.tris=r.renderer.info.render.triangles;
  return o;
},Number(arg('hour','17')));
console.log(JSON.stringify(out));
await session.close();process.exit(0);
