// What each event sounds like, and who it frightens.
import {isPaved} from './physics/surfaces.js';
import {clamp} from './core/math.js';
import {travel} from './audio.js';

export function wireSounds({events,audio,rig,people,traffic,focus,survival=()=>null}) {
  const near=e=>Math.hypot(e.x-focus.x,e.z-focus.z),late=e=>travel(near(e));
  // The street answers a blast: who is near runs, who is further off stands and looks, traffic stops short of it, and the
  // alarms of cars left at the kerb go off as the wave reaches them.
  const alarms=[];
  function witness(e,big=false) {
    people.scare(e.x,e.z,110,12);people.witness?.(e.x,e.y,e.z);
    traffic.scare(e.x,e.z,10);traffic.block?.(e.x,e.y,e.z,big?15:11,big?55:40);
    if (alarms.length>5) return;
    const reach=big?60:42,list=(traffic.reachable?.(e.x,e.z,reach) ?? []).filter(c=>c.mode==='parked' && c.hp>40 && !c.fire?.lit && !alarms.some(a=>a.car===c)).map(car=>({car,d:Math.hypot(car.x-e.x,car.z-e.z)})).sort((a,b)=>a.d-b.d);
    for (const {car,d} of list.slice(0,12)) if (alarms.length<6 && Math.random()<.42) alarms.push({car,next:d/343+.15+Math.random()*.9,left:9+Math.random()*15,variant:car.id%3,rate:.92+(car.id*37%17)/100});
  }
  events.on('reset',()=>{alarms.length=0;});
  function update(dt) {
    for (let i=alarms.length-1;i>=0;i--) {
      const a=alarms[i],c=a.car;
      a.left-=dt;
      if (a.left<=0 || c.hp<=0 || c.mode==='wreck' || c.mode==='claimed') {alarms.splice(i,1);continue;}
      if ((a.next-=dt)>0) continue;
      a.next+=4/a.rate;
      audio.play('alarm',{x:c.x,y:c.y+1,z:c.z,variant:a.variant,rate:a.rate,most:34});
    }
  }
  events.on('crash',e=>{
    const kind=/tree|fence|bench|wood|play|dock/.test(e.kind)?'wood':/sign|pole|signal|hydrant|lamp/.test(e.kind)?'pole':/building|wall|pier/.test(e.kind)?'wall':'crash';
    audio.play(kind,{gain:clamp(e.speed/12,.15,1.2),x:e.x,y:e.y,z:e.z});
    if (e.speed>5) audio.play('crash',{material:null,gain:clamp(e.speed/16,.2,1),x:e.x,y:e.y,z:e.z});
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
  events.on('boom',e=>{audio.blast(e.x,e.y,e.z,{size:e.big?1.35:1,rate:e.big?.85:1});witness(e,e.big);});
  // A vehicle going up: the thump, the sheet metal, then glass.
  events.on('wreck',e=>{
    audio.blast(e.x,e.y,e.z,{size:1,rate:.94,falling:.6});audio.play('crash',{gain:.9,rate:.7,x:e.x,y:e.y,z:e.z});audio.play('glass',{gain:.7,x:e.x,y:e.y,z:e.z});
    witness(e);
    rig.shake(clamp(18/Math.max(8,near(e)),0,.9),late(e));
  });
  events.on('fuel',e=>{audio.blast(e.x,e.y,e.z,{size:1.25,rate:.8,falling:.5});witness(e,true);rig.shake(clamp(24/Math.max(8,near(e)),0,1),late(e));});
  events.on('collapse',e=>{
    const at={x:e.x,y:e.y,z:e.z},metal=e.material==='metal' || e.material==='steel';
    audio.play('crumble',{...at,gain:clamp(e.size/14,.6,1.3),rate:clamp(1.15-e.size*.012,.62,1.1)});
    audio.play(metal?'crash':'timber',{...at,gain:metal || e.material==='wood'?1:.3});
    audio.play('glass',{...at,gain:.6});
    rig.shake(clamp(e.size*2/Math.max(10,near(e)),0,.9),late(e));
  });
  events.on('thump',e=>{audio.play('thump',{gain:e.k,x:e.x,y:e.y,z:e.z});audio.play('rustle',{gain:e.k,rate:.8,x:e.x,y:e.y,z:e.z});rig.shake(clamp(e.k*8/Math.max(8,near(e)),0,.4));});
  events.on('glass',e=>audio.play('glass',{gain:clamp(.4+e.n*.06,.4,1),x:e.x,y:e.y,z:e.z}));
  events.on('crackle',e=>audio.play('crackle',{gain:e.k,rate:.9+Math.random()*.25,x:e.x,y:e.y,z:e.z}));
  events.on('strike',e=>{audio.play('confirm');audio.play('incoming',{x:e.x,y:e.y+40,z:e.z});});
  events.on('target',()=>audio.play('tick'));
  events.on('cancel',()=>audio.play('tick',{rate:.8}));
  events.on('horn',e=>audio.play('honk',{x:e.x,y:e.y,z:e.z}));
  events.on('bump',e=>{audio.play('body',{gain:clamp(e.speed/10,.3,1),x:e.x,y:e.y,z:e.z});});
  return {update};
}
