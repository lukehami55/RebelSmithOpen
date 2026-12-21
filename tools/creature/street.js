// The creature in a real place, under the game's own stage: streaming, light, shadows. Not shipped: opened by street.mjs or by `vite`.
//   /tools/creature/street.html?at=44.975858,-93.26976&heading=121&hour=12&quality=high
import {loadSettings,TIERS} from '../../src/settings.js';
import {createStage} from '../../src/sim/stage.js';
import {createCreature} from '../../src/sim/monster/creature/index.js';

const params=new URLSearchParams(location.search),[lat,lon]=params.get('at').split(',').map(Number),heading=(+(params.get('heading') ?? 0))*Math.PI/180;
const settings=loadSettings(params),tier=TIERS[settings.quality],canvas=document.getElementById('scene');
if (params.has('hour')) settings.hour=+params.get('hour');
const stage=await createStage({canvas,settings,tier,base:'/'}),{world,camera,renderer,scene}=stage;
const creature=params.has('empty')?null:await createCreature({scene,base:'/',quality:settings.quality,renderer});
stage.open({lat,lon,name:'Street'});
// the repo's heading: from north, clockwise; north is -z
const way={x:Math.sin(heading),z:-Math.cos(heading)},ground=(x,z)=>world.groundAt(x,z)?.y ?? 0;
const target={x:way.x*400,z:way.z*400},want={x:0,z:0,yaw:0,ground,look:null};
let last=performance.now(),loading={fraction:0,ready:false},linked=false,held=false;
const api=window.street={stage,creature,want,way,ground,renderer,get ready() {return linked;},
  /** Stands it `far` metres along the street, `aside` to its right, facing `turn` degrees off the way back to the start. */
  place(far,aside=0,turn=0) {
    Object.assign(want,{x:way.x*far-way.z*aside,z:way.z*far+way.x*aside,yaw:Math.atan2(-way.x,-way.z)+turn*Math.PI/180});
    creature.place(want.x,want.z,want.yaw);
  },
  /** The eye `far` metres along the street, `aside` to the right, `up` over the ground, looking at a place said the same way. */
  look(eye,to,fov=50) {
    const at=([far,aside,up])=>{const x=way.x*far-way.z*aside,z=way.z*far+way.x*aside;return [x,ground(x,z)+up,z];};
    camera.position.set(...at(eye));camera.lookAt(...at(to));camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld();
  },
  /** Steps the creature without drawing. */
  run(seconds,speed=0) {for (let t=0;t<seconds-1e-6;t+=1/60) step(1/60,speed);},
  /** One frame, as the game draws it. */
  frame(dt=1/60,speed=0) {step(dt,speed);show(performance.now(),dt);},
  hold(on) {held=on;},
  /** The card's time for a frame with it and without, in turns of `n` frames, walking all the while. */
  async measure(turns=8,n=70,speed=6.5) {
    const gl=renderer.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2'),with_=[],without=[],script=[],info={};
    held=true;
    for (let t=0;t<turns*2;t++) {
      const there=t%2===0,wait=[];
      creature.object.visible=there;
      for (let i=0;i<n;i++) {
        await new Promise(requestAnimationFrame);
        const q=gl.createQuery();
        gl.beginQuery(ext.TIME_ELAPSED_EXT,q);
        if (there) {const t0=performance.now();step(1/60,speed);script.push(performance.now()-t0);}
        show(performance.now(),1/60);
        gl.endQuery(ext.TIME_ELAPSED_EXT);
        if (i>=15) wait.push(q);else gl.deleteQuery(q);
      }
      for (const q of wait) {
        while (!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)) await new Promise(requestAnimationFrame);
        if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) (there?with_:without).push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);
        gl.deleteQuery(q);
      }
      info[there?'with':'without']={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
    }
    creature.object.visible=true;held=false;
    return {with:with_,without,script,info};
  },
};
function step(dt,speed) {
  if (!creature?.object.visible) return;
  want.x+=Math.sin(want.yaw)*speed*dt;want.z+=Math.cos(want.yaw)*speed*dt;
  creature.update(dt,want);
}
function show(now,dt) {
  if (creature?.object.visible) {const c=creature.at;world.castersNear(c.x,c.y+25,c.z,60,'moving');}
  stage.tick(now);
  stage.update({x:camera.position.x,z:camera.position.z},dt);
  stage.draw(dt);
}
camera.position.set(0,60,0);
requestAnimationFrame(function frame(now) {
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if (!loading.ready) {
    stage.tick(now);stage.update({x:0,z:0},dt);loading=stage.loading(now,target);
    if (loading.ready) {const t=performance.now();(creature?.programs(stage.view) ?? Promise.resolve()).then(()=>{linked=true;api.linking=performance.now()-t;});}
  } else if (!held) {step(dt,0);show(now,dt);}
  requestAnimationFrame(frame);
});
