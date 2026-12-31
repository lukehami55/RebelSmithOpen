// Three shadow cascades around the viewer. Each box snaps to whole texels in
// light space and keeps a fixed size, so shadow edges never swim. The two outer
// maps are redrawn only when their box steps, with identical texels, or when
// casters change where they are read (caster-change.js).
import * as THREE from 'three';
import {figure,setCascades,turned} from './cascades.js';
import {joinChanges,servedBy,within} from './caster-change.js';
import {env} from './environment.js';

// Half width in metres, texels across. The first two are as deep at every level (deepOf): chunks.js counts in shares of their depth.
const LEVELS={
  low:[[34,1024],[100,1024],[420,1024]],
  balanced:[[42,2048],[110,2048],[520,2048]],
  high:[[42,4096],[170,4096],[640,4096]],
};
// Toward the sun a map reaches far, for tall casters under a low sun; away from it only one box deep: what lies beyond casts nothing on the box (a low
// winter sun would draw a whole town into the nearest map), and what is seen there is the next map's.
const deepOf=(quality,i)=>{const [half]=LEVELS[i<2?'high':quality][i];return Math.min(half*2+900,half*3+450);};
// A sun just down, a moon not yet up: below this strength no shadow can be told from none.
const FAINT=.005;
// Frames between two redraws of a map for changes it alone shows (the widest map draws a kilometre of town).
const EVERY=[1,1,3],HELD=64;
// And of the middle map for what changed beside the player, where it says only what hangs high (below): a felled crown's shadow is gone within a fifth of a second.
const HUNG=12;

/** What throws a shadow from more than HANG metres above has a soft edge (chunks.js), here as a share of the first two maps' depth.
 * The coarser map starts OVERLAP lower: its depths are out by a texel and its bias, and a roof just HANG above a wall, which neither
 * map then took for its own, let a line of sun through onto the wall under porches and eaves. */
export const HANG=2.2,OVERLAP=.7,HANGS=[0,1].map(i=>(HANG-OVERLAP*i)/(deepOf('high',i)-1));
/** The coarser map's filter is as wide as a head: past noon a man's shadow lost its head, later on it was a smear from the hips up. So where the
 * player's own body throws its shadow, the finest map answers for all that hangs no higher than he is, however far up the ray; the leaves above
 * him are the other map's as before. The window lies in the map, round the middle of him: half as wide and half as long as here, in metres. */
const FIGURE={middle:.95,wide:.75,long:1.2};
/** The boxes lie ahead of whoever goes, by this share of their half width: the way he goes, not the way he looks. With every turn of the head
 *  the sharp map swung round by half its width, and shade a street's width off went soft and sharp again. It comes round over ROUND metres of way,
 *  and stays where it is while he stands. Further than LEAP in one frame is a jump: then ahead is where he looks. */
const LEAN=[.35,.25,.25],ROUND=25,LEAP=20;
/** For chunks.js: the window's size as shares of the finest map. */
export const WINDOW=[FIGURE.wide,FIGURE.long].map(q=>LEVELS.high[0][0]*2/q);
/** rests: the maps are left as they are while the light is too faint to show them. */
export function createSun(scene,direction,quality='balanced',color=[1,.95,.86],intensity=3.4,{rests=false}={}) {
  if (!Object.hasOwn(LEVELS,quality)) quality='balanced';
  const levels=LEVELS[quality];
  direction=direction.clone();
  const right=new THREE.Vector3(),top=new THREE.Vector3();
  const aim=()=>{
    right.crossVectors(Math.abs(direction.y)>.99?new THREE.Vector3(0,0,1):new THREE.Vector3(0,1,0),direction).normalize();
    top.crossVectors(direction,right).normalize();
  };
  aim();
  const cascades=levels.map(([half,size],i)=>{
    const light=new THREE.DirectionalLight(new THREE.Color(...color),i===0?intensity:1);
    // The outer two light nothing: only the first is ever read as a light. They carry the air (environment.js).
    if (i) light.color=env.air[i-1];
    light.castShadow=true;
    light.shadow.mapSize.set(size,size);
    const cam=light.shadow.camera;
    cam.left=cam.bottom=-half;cam.right=cam.top=half;
    cam.near=1;cam.far=deepOf(quality,i);
    light.shadow.bias=-[.023,.03,.00028*(cam.far-1)][i]/(cam.far-1);
    light.shadow.normalBias=half*2/size*1.35;
    light.shadow.autoUpdate=false;
    light.shadow.needsUpdate=true;
    scene.add(light,light.target);
    return {light,half,size,texel:half*2/size,x:NaN,y:NaN,w:NaN,again:0,behind:cam.far-half-450,far:cam.far,drawn:-1e9,stale:[],owed:false};
  });
  setCascades(cascades,right,top,direction);
  const p=new THREE.Vector3(),light={right,top,direction};
  const ahead=new THREE.Vector3(),last=new THREE.Vector3(NaN),way=new THREE.Vector3();
  let frame=0,resting=false;
  // The player's window goes to the shader by three numbers of these lights that no shader of ours reads: its middle, and the depth of the top of him.
  const look=()=>{
    const [c,b,a]=cascades;
    if (c.half!==LEVELS.high[0][0]) return; // (chunks.js knows the window by its share of that map; the low level's texels are as wide as its fingers)
    const deep=c.far-c.light.shadow.camera.near;
    p.set(figure.x,figure.y+FIGURE.middle,figure.z);
    c.light.shadow.radius=figure.on?(p.dot(right)-c.x)/(c.half*2)+.5:-9;
    b.light.shadow.intensity=(p.dot(top)-c.y)/(c.half*2)+.5;
    a.light.shadow.intensity=(c.w+c.half+450-p.dot(direction)-c.light.shadow.camera.near-FIGURE.long)/deep;
  };
  // Beside the player what hangs HANG metres up the ray is asked of the middle map (chunks.js), so the first answers there only for what is lower.
  const high=s=>2*s[3]>(HANG-OVERLAP)*direction.y;
  const redraw=(c,x,y,w)=>{
    Object.assign(c,{x,y,w,drawn:frame,owed:false,hung:false});
    c.stale.length=0;
    c.light.target.position.set(0,0,0).addScaledVector(right,x).addScaledVector(top,y).addScaledVector(direction,w);
    c.light.position.copy(c.light.target.position).addScaledVector(direction,c.half+450);
    c.light.target.updateMatrixWorld();
    c.light.updateMatrixWorld();
    c.light.shadow.needsUpdate=true;
  };
  return {
    cascades,direction,ahead,
    /** A new hour: aim, colour and strength. */
    set(next,colour,strength) {
      // The front changes light strength without changing the direction or any shadow texel.
      const moved=!direction.equals(next);
      direction.copy(next);
      if (moved) aim();
      for (const [i,c] of cascades.entries()) {
        if (i===0) {c.light.color.copy(colour);c.light.intensity=strength;}
        if (moved || resting && strength>=FAINT) c.x=c.y=c.w=NaN;
      }
      resting=rests && strength<FAINT;
      if (moved) turned();
    },
    /**
     * Focus is the player. Each of `changes`: true when casters changed anywhere (every map is redrawn), or [x,y,z,r,...] spheres
     * where they changed: an outer map is redrawn for one only where the maps inside it do not answer for every pixel it can shadow.
     */
    update(focus,forward,...changes) {
      frame++;
      if (resting && cascades.every(c=>c.light.shadow.map)) return;
      const dirty=changes.reduce(joinChanges,false),all=dirty===true,list=dirty || null;
      way.subVectors(focus,last).setY(0);last.copy(focus);
      if (way.length()<LEAP) ahead.addScaledVector(way,1/ROUND).clampLength(0,1);else ahead.copy(forward);
      let middleMoved=false;
      cascades.forEach((c,i)=>{
        p.copy(focus).addScaledVector(ahead,c.half*LEAN[i]);
        // In depth the finest goes with the viewer, for past its depth the next map answers (chunks.js): with steps of 24 m that border jumped,
        // and with it the shade of all that stood there. The others are drawn anew for every such step.
        // Move the middle map in whole blocks of texels. Its blend
        // still follows the viewer continuously, independent of redraws.
        const step=c.texel*(i===0?1:i===1?c.size/32:32);
        const u=p.dot(right),v=p.dot(top);
        const x=Math.round(u/step)*step,y=Math.round(v/step)*step,deep=i?24:.25,w=Math.round(p.dot(direction)/deep)*deep;
        if (i===1) {
          // Our fixed PCF kernel leaves both outer shadowRadius uniforms
          // free. Carry the blend centre in half-widths (chunks.js).
          c.light.shadow.radius=1+(u-x)/c.half;
          cascades[2].light.shadow.radius=1+(v-y)/c.half;
        }
        const moved=x!==c.x || y!==c.y || w!==c.w;
        // After a leap the casters are sorted anew over the next frames: those maps are drawn again when they have been.
        if (!(Math.hypot(x-c.x,y-c.y)<step*1.6)) c.again=3;
        // When both outer boxes step, hold the wide map AND its transform
        // together for one frame. Only one ordinary translation may wait:
        // depth steps, turns/leaps, new casters and outstanding work never do.
        if (i===1) middleMoved=moved;
        if (i===2 && moved && middleMoved && w===c.w && !dirty && !c.again &&
            !c.owed && !c.stale.length && !c.deferred) {
          c.deferred=true;
          return;
        }
        c.deferred=false;
        if (i===0 || moved || all || c.again) {
          if (c.again) c.again--;
          redraw(c,x,y,w);
          return;
        }
        const inner=cascades.slice(0,i);
        // What changed where only inner maps are read waits; it is looked at again every frame, as the inner maps move.
        if (list) for (let k=0;k<list.length;k+=4) {
          const s=list.slice(k,k+4);
          if (!within(c,s,light)) continue;
          if (!inner.some(q=>servedBy(q,s,light,c.texel))) c.owed=true;
          else {c.stale.push(s);if (i===1 && high(s)) c.hung=true;}
        }
        if (!c.owed && c.stale.some(s=>!inner.some(q=>servedBy(q,s,light,c.texel)))) c.owed=true;
        if (c.owed && frame-c.drawn>=EVERY[i] || c.hung && frame-c.drawn>=HUNG || c.stale.length>HELD) redraw(c,x,y,w);
      });
      look();
    },
    dispose() {for (const {light} of cascades) {scene.remove(light,light.target);light.dispose();}},
  };
}
