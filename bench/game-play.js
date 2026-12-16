import {numberParam} from '../src/core/query.js';
// The whole game on the fake world. ?x=&z=&yaw= spawn, ?hud=0, ?quality=
import {createGame} from '../src/game/index.js';
import {createFakeWorld} from './game-world.js';
import {PAINTS} from '../src/game/vehicles/fleet.js';
import {rng} from '../src/core/rng.js';

export async function startGame({scene,camera,renderer,stage,canvas}) {
  const q=new URLSearchParams(location.search),num=(k,d)=>numberParam(q,k,d,-10000,10000);
  const world=createFakeWorld(scene);
  const own=new Set(scene.children);
  const game=createGame({scene,camera,renderer,world,dom:canvas,options:{quality:q.get('quality') ?? 'balanced',hud:q.get('hud')!=='0',assetBase:'../assets/game/'}});
  game.spawn(num('x',-1.8),num('z',40),num('yaw',0));
  // Parked cars on the lot, delivered the way the world delivers them.
  const R=rng(8),[x0,z0,x1]=world.LOT,rows=[];
  for (let x=x0+5.4;x<x1-4;x+=2.75) for (const [z,yaw] of [[z0+5.4,0],[z0+23.4,Math.PI],[z0+40.5,0]]) {
    if (R()<.45) continue;
    const p=PAINTS[Math.floor(R()*PAINTS.length)][0],g=world.groundAt(x,z);
    rows.push([x,g.y,z,yaw+(R()-.5)*.05,1,1,1,Math.floor(R()*4.4),...p,0]);
  }
  game.fleet.addPacket({kind:'car.parked',count:rows.length,data:Float32Array.from(rows.flat())});
  await game.ready;
  const samples=[],calls=[];
  let last=performance.now();
  Object.assign(window.bench,{game,world,camera,renderer,
    state:()=>game.state(),
    gameCost:()=>{ // draws and triangles with and without the game's objects
      const count=()=>{renderer.info.reset();renderer.render(scene,camera);return [renderer.info.render.calls,renderer.info.render.triangles];},all=count(),hidden=scene.children.filter(c=>!own.has(c) && c.visible && !c.isLight);
      hidden.forEach(c=>{c.visible=false;});
      const base=count();
      hidden.forEach(c=>{c.visible=true;});
      return {draws:all[0]-base[0],tris:all[1]-base[1]};
    },
    perf:()=>{
      const s=[...samples].sort((a,b)=>a-b),f=[...calls].sort((a,b)=>a-b),i=renderer.info;
      return {cpuMedian:s[s.length>>1],cpuP95:s[Math.floor(s.length*.95)],frameMedian:f[f.length>>1],frameP95:f[Math.floor(f.length*.95)],draws:i.render.calls,tris:i.render.triangles,programs:i.programs.length,textures:i.memory.textures,geometries:i.memory.geometries};
    }});
  renderer.info.autoReset=false;
  return ()=>{
    const now=performance.now(),dt=Math.min(.1,(now-last)/1000);
    calls.push(now-last);if (calls.length>300) calls.shift();
    last=now;
    const a=performance.now();
    game.update(dt,now/1000);
    samples.push(performance.now()-a);if (samples.length>300) samples.shift();
    if (window.bench.freeCam) { // look at the active body from an offset in its own frame
      const [a,b,c]=window.bench.freeCam,y=game.mode==='walk'?game.rig.look.yaw:game.state().yaw,f=game.focus;
      camera.position.set(f.x+Math.cos(y)*a+Math.sin(y)*c,f.y+b,f.z-Math.sin(y)*a+Math.cos(y)*c);
      camera.lookAt(f.x,f.y+(window.bench.freeAt ?? 1),f.z);camera.updateMatrixWorld();
    }
    if (window.bench.freeRel && window.bench.follow) {
      const [a,b,c]=window.bench.freeRel,f=window.bench.follow,y=f.yaw;
      camera.position.set(f.x+Math.cos(y)*a+Math.sin(y)*c,f.y+b,f.z-Math.sin(y)*a+Math.cos(y)*c);
      camera.lookAt(f.x,f.y+.8,f.z);camera.updateMatrixWorld();
      game.fleet.update(camera,0,now/1000);
      stage.frame(f);
    } else stage.frame(game.focus);
    renderer.info.reset();
    renderer.render(scene,camera);
  };
}
