// What each event sounds like, and who it frightens.
import {isPaved} from './physics/surfaces.js';
import {clamp} from './core/math.js';

export function wireSounds({events,audio,rig,people,traffic,focus,survival=()=>null}) {
  const near=e=>Math.hypot(e.x-focus.x,e.z-focus.z);
  events.on('crash',e=>{
    const kind=/tree|fence|bench|wood|play|dock/.test(e.kind)?'wood':/sign|pole|signal|hydrant|lamp/.test(e.kind)?'pole':/building|wall|pier/.test(e.kind)?'wall':'crash';
    audio.play(kind,{gain:clamp(e.speed/12,.15,1.2),x:e.x,y:e.y,z:e.z});
    if (e.speed>5) audio.play('crash',{gain:clamp(e.speed/16,.2,1),x:e.x,y:e.y,z:e.z});
    if (e.kind==='tree' && e.speed>6) audio.play('timber',{gain:.9,x:e.x,y:e.y,z:e.z});
    rig.shake(clamp(e.speed/18,0,.9)*(near(e)<6?1:.1));
  });
  events.on('land',e=>{audio.play('land',{gain:clamp(e.speed/6,.25,1.2)});rig.shake(clamp(e.speed/14,0,.5));});
  events.on('shot',e=>{
    if(!survival()?.shot()) audio.play('shot',{x:e.x,y:e.y,z:e.z});
    people.scare(e.x,e.z,60);traffic.scare(e.x,e.z,7);
  });
  events.on('impact',e=>audio.play(e.kind==='glass'?'glass':e.kind==='vehicle' || e.kind==='metal'?'ping':e.kind==='ground' && !isPaved(e.surface) || e.kind==='person' || e.kind==='wood' || e.kind==='tree'?'thud':'stone',{gain:e.kind==='glass'?.4:1,x:e.x,y:e.y,z:e.z}));
  events.on('dry',()=>survival()?.foley('dry') || audio.play('dry'));
  events.on('weapon',e=>{
    if(survival()?.foley(e.stage)) return;
    const kind={magOut:'magOut',magIn:'magIn',tap:'tap',bolt:'bolt',draw:'draw',holster:'holster',lock:'dry'}[e.stage];
    if (kind) audio.play(kind,{gain:e.stage==='lock'?.6:1});
  });
  events.on('rocket',e=>audio.play('rocket',{x:e.x,y:e.y,z:e.z}));
  events.on('boom',e=>{audio.play('boom',{gain:e.big?1.3:1,rate:e.big?.85:1,x:e.x,y:e.y,z:e.z});people.scare(e.x,e.z,110,12);traffic.scare(e.x,e.z,10);});
  // A vehicle going up: the thump, the sheet metal, then glass.
  events.on('wreck',e=>{
    audio.play('boom',{gain:1.1,rate:.94,x:e.x,y:e.y,z:e.z});audio.play('crash',{gain:.9,rate:.7,x:e.x,y:e.y,z:e.z});audio.play('glass',{gain:.7,x:e.x,y:e.y,z:e.z});
    people.scare(e.x,e.z,110,12);traffic.scare(e.x,e.z,10);
    rig.shake(clamp(18/Math.max(8,near(e)),0,.9));
  });
  events.on('fuel',e=>{audio.play('boom',{gain:1.3,rate:.8,x:e.x,y:e.y,z:e.z});rig.shake(clamp(24/Math.max(8,near(e)),0,1));});
  events.on('collapse',e=>{
    audio.play('crumble',{gain:clamp(e.size/14,.6,1.3),rate:clamp(1.15-e.size*.012,.62,1.1),x:e.x,y:e.y,z:e.z});audio.play('timber',{gain:e.material==='wood'?1:.3,x:e.x,y:e.y,z:e.z});audio.play('glass',{gain:.6,x:e.x,y:e.y,z:e.z});
    rig.shake(clamp(e.size*2/Math.max(10,near(e)),0,.9));
  });
  events.on('thump',e=>{audio.play('thump',{gain:e.k,x:e.x,y:e.y,z:e.z});audio.play('rustle',{gain:e.k,rate:.8,x:e.x,y:e.y,z:e.z});rig.shake(clamp(e.k*8/Math.max(8,near(e)),0,.4));});
  events.on('glass',e=>audio.play('glass',{gain:clamp(.4+e.n*.06,.4,1),x:e.x,y:e.y,z:e.z}));
  events.on('crackle',e=>audio.play('crackle',{gain:e.k,rate:.9+Math.random()*.25,x:e.x,y:e.y,z:e.z}));
  events.on('strike',e=>{audio.play('confirm');audio.play('incoming',{x:e.x,y:e.y+40,z:e.z});});
  events.on('target',()=>audio.play('tick'));
  events.on('cancel',()=>audio.play('tick',{rate:.8}));
  events.on('horn',e=>audio.play('honk',{x:e.x,y:e.y,z:e.z}));
  events.on('bump',e=>{audio.play('body',{gain:clamp(e.speed/10,.3,1),x:e.x,y:e.y,z:e.z});});
}
