// What a throw sounds like: the game's own sounds, weaker with distance from the eye.
import {createAudio} from '../../game/audio.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const HIT={wood:'wood',leaf:'rustle',steel:'pole',sheet:'body',plastic:'body',glass:'glass',concrete:'wall',brick:'wall',stone:'stone',rubber:'thud',net:'pole',cloth:'rustle'};

export function createSound({camera,enabled}) {
  const audio=createAudio({enabled});
  for (const type of ['pointerdown','keydown']) addEventListener(type,()=>audio.unlock(),{capture:true});
  audio.unlock(); // the launcher may allow it without a gesture
  let chain=0,last=0;
  function play(kind,gain=1,rate=1,x=null,y=0,z=0) {
    const p=camera.position,d=x===null?0:Math.hypot(x-p.x,y-p.y,z-p.z),g=gain/(1+d*.02);
    if (g>.03) {
      const m=camera.matrixWorld.elements;
      audio.listen({x:p.x,y:p.y,z:p.z,fx:-m[8],fz:-m[10]});
      audio.play(kind,{gain:g,rate});
    }
  }
  return {
    play,
    throwing() {chain=0;play('grass',.7,1.5);},
    /** q: size against the limit. Each one of a chain sounds higher than the last. */
    broke(matter,q,gain,scale,x,y,z) {
      const now=performance.now(),deep=clamp(1.25-Math.log2(scale)*.07,.55,1.25);
      play(HIT[matter] ?? 'wood',clamp(.35+q,.3,1.1),deep*(1.15-q*.3),x,y,z);
      if (q>.55) play(matter==='steel' || matter==='sheet'?'crash':'thump',clamp(q*.6,.2,.7),deep*.9,x,y,z);
      if (gain && now-last>55) {last=now;chain=Math.min(14,chain+1);play('confirm',.55,.8*2**(chain/12)*Math.sqrt(deep));}
    },
    blocked(matter,speed,x,y,z) {
      const kind=HIT[matter] ?? 'wall';
      if (speed>1.5) play(kind==='rustle'?'thud':kind,clamp(speed/14,.2,1),.8,x,y,z);
    },
    event(type,e) {
      if (type==='collapse') {play('crumble',clamp(e.size/14,.7,1.3),clamp(1.15-e.size*.012,.62,1.1),e.x,e.y,e.z);play('timber',e.material==='wood'?1:.3,1,e.x,e.y,e.z);play('glass',.6,1,e.x,e.y,e.z);}
      else if (type==='fuel') {const p=camera.position,m=camera.matrixWorld.elements;audio.listen({x:p.x,y:p.y,z:p.z,fx:-m[8],fz:-m[10]});audio.blast(e.x,e.y,e.z,{size:1.2,rate:.8});}
      else if (type==='glass') play('glass',clamp(.3+e.n*.05,.3,.9),1,e.x,e.y,e.z);
      else if (type==='thump') play('thump',e.k,1,e.x,e.y,e.z);
      else if (type==='splash') play('splash',clamp((e.speed ?? 3)/9,.25,1),1,e.x,e.y,e.z);
      else if (type==='crash') play(/tree|fence|wood/.test(e.kind)?'wood':/pole/.test(e.kind)?'pole':/wall/.test(e.kind)?'wall':'crash',clamp(e.speed/16,.12,.7),1,e.x,e.y,e.z);
    },
  };
}
