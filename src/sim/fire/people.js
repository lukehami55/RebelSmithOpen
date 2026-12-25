// The people who live here, all of them out long ago: they stand together at the kerb well clear of the fire, watch it, point, and cheer
// when a home is saved. Never anyone at a door or a window, and never anyone hurt; whoever is caught by the water ducks and laughs.
import * as THREE from 'three';
import {createCrowd,clipRow} from '../../game/character/crowd.js';
import {dressFor,someone} from '../../game/character/wardrobe.js';
import {env} from '../../render/environment.js';
import {rng} from '../../core/rng.js';
import {discOverlap} from '../../game/physics/shapes.js';
import {clamp,wrap} from '../../game/core/math.js';

/** Nearer to a seat that could burn than this nobody stands. */
const CLEAR=7.5;
const overlap={depth:0,nx:0,nz:0,px:0,pz:0},up=new THREE.Vector3(),fore=new THREE.Vector3();
/** Both arms up, pumping, on the toes. */
const cheer={frames:24,pose(p,u) {
  const w=u*Math.PI*2,k=Math.sin(w);
  p.locomotion({speed:0,sway:w,armsFree:0});
  for (const side of 'LR') {
    const s=side==='L'?1:-1,lift=.5+.5*Math.sin(w+(s>0?0:.7));
    p.arm(side,up.set(s*(.62-.2*lift),.45+.55*lift,.22),fore.set(s*(.1+.12*k),1,.1-.12*lift));
    p.curl(side,1.2);
  }
  p.solve();
}};
/** One arm out, pointing at what is happening. */
const point={frames:16,pose(p,u) {
  const w=u*Math.PI*2;
  p.locomotion({speed:0,sway:w,armsFree:0});
  p.arm('R',up.set(-.18,.08+.04*Math.sin(w),.95),fore.set(-.02,.16,1));p.curl('R',.5);
  p.arm('L',up.set(.2,-1,.06),fore.set(.06,-.9,.35));
  p.solve();
}};

export function createResidents({scene,assets,view,random:R}) {
  const crowd=createCrowd(scene,assets,{extra:[cheer,point]}),people=[],looks=rng(4417);
  let joy=0,clock=0;
  const r=(a,b)=>a+R()*(b-a);
  /** Whether someone could stand here: level open ground, off the road, clear of everything solid and of every home that may burn. */
  function ground(x,z,y,seats,road) {
    const g=view.floorAt(x,z,y+1.2);
    if (!g || Math.abs(g.y-y)>1.6 || (g.ny ?? 1)<.94) return null;
    if (seats.some(s=>Math.hypot(s.x-x,s.z-z)<CLEAR)) return null;
    for (const c of view.colliders(x,z,.75)) if (!c.gone && c.y1>g.y+.25 && c.y0<g.y+1.9 && discOverlap(c,x,z,.4,overlap)) return null;
    return road(x,z)<3.6?null:g.y;
  }
  /** Where a few groups stand for a round: in sight of each stand, out of the way of the throw, and across the street from it. */
  function begin(plan,homes) {
    people.length=0;joy=0;
    const seats=plan.units.flatMap(u=>u.seats),line=[];
    for (let s=0;s<=plan.road.length;s+=2) line.push(plan.road.at(s));
    const road=(x,z)=>line.reduce((m,p)=>Math.min(m,Math.hypot(p.x-x,p.z-z)),99),spots=[];
    for (const c of plan.stands) {
      const yaw=Math.atan2(c.rx,c.rz),found=[];
      for (let a=-.68;a<.69;a+=.085) for (let d=c.high*1.75;d<36;d+=2.2) {
        const x=c.eye.x+Math.sin(yaw+a)*d,z=c.eye.z+Math.cos(yaw+a)*d,off=road(x,z);
        if (off>14) continue;
        const y=ground(x,z,c.p.y,seats,road);
        if (y!==null) found.push({x,y,z,k:Math.abs(a)*1.3-Math.abs(off-6)*.06-Math.abs(d-22)*.02+R()*.15});
      }
      // Behind the engine: the far pavement, seen on the way in and at the end.
      for (let s=-16;s<=16;s+=4) {
        const p=plan.road.at(clamp(c.s+s,0,plan.road.length)),x=p.x-c.rx*6.4,z=p.z-c.rz*6.4,y=ground(x,z,c.p.y,seats,road);
        if (y!==null) found.push({x,y,z,k:.3-Math.abs(s)*.02,far:true});
      }
      found.sort((a,b)=>b.k-a.k);
      for (const side of [false,true]) {
        let n=0;
        for (const f of found) if (Boolean(f.far)===side && n<(side?1:3) && spots.every(o=>Math.hypot(o.x-f.x,o.z-f.z)>9)) {spots.push(f);n++;}
      }
    }
    for (const at of spots.slice(0,9)) {
      const n=3+Math.floor(R()*3);
      for (let i=0,tries=0;i<n && tries<30;tries++) {
        const a=R()*6.283,d=.55+R()*1.7,x=at.x+Math.cos(a)*d,z=at.z+Math.sin(a)*d,y=ground(x,z,at.y,seats,road);
        if (y===null || people.some(p=>Math.hypot(p.x-x,p.z-z)<.68)) continue;
        const type=someone(looks,k=>people.length<2 || k!==people.at(-1).type && k!==people.at(-2).type);
        people.push({id:people.length,type,dress:dressFor(type,{temp:env.season?.tempC ?? 15,hour:21,weekend:true,R:looks}),x,y,z,home:{x,z},yaw:0,scale:.94+R()*.11,anim:[0,0,0,0],transition:[0,0],t:R()*9,pace:r(.85,1.15),act:'idle',left:r(0,4),shy:R(),soaked:0});
        i++;
      }
    }
  }
  /** Something good happened: 0..1, for a couple of seconds or, at the end, for as long as it lasts. */
  function glad(k) {joy=Math.max(joy,k);}
  /** Water came down here. */
  function splash(x,y,z) {for (const p of people) if (Math.hypot(p.x-x,(p.y-y)*.5,p.z-z)<3.6) {p.soaked=1.3;joy=Math.max(joy,.8);}}
  function update(dt,camera,blaze,sad=false) {
    clock+=dt;joy=Math.max(0,joy-dt*.36);
    let fire=null,most=0;
    for (const u of blaze.units) if (u.fire>most) {most=u.fire;fire=u;}
    for (const p of people) {
      const at=fire ?? blaze.units[0],want=Math.atan2(at.x-p.x,at.z-p.z)+(p.shy-.5)*.5;
      p.yaw+=wrap(want-p.yaw)*Math.min(1,dt*1.6);
      if ((p.left-=dt)<=0) {p.act=p.shy<.35 && !sad?'point':p.shy<.7?'talk':'idle';if (R()<.45) p.act='idle';p.left=r(2.5,7);}
      p.soaked=Math.max(0,p.soaked-dt);
      const act=p.soaked>0?'cower':joy>.12+p.shy*.55 && !sad?'cheer':p.act;
      p.t+=dt*p.pace/(act==='cheer'?.72:act==='point'?3.4:act==='talk'?5:act==='cower'?1.4:4.6);
      // A change of action eases out of the pose it left.
      if (p.clip!==act) {if (p.clip) {p.transition[0]=p.anim[p.anim[2]<.5?0:1];p.blend=1;}p.clip=act;}
      p.blend=Math.max(0,(p.blend ?? 0)-dt/.22);p.transition[1]=p.blend*p.blend*(3-2*p.blend);
      const y=p.ground ??= p.y;
      p.y=y+(act==='cheer'?Math.max(0,Math.sin(p.t*Math.PI*2))**1.5*.13*(1-p.blend):0);
      if (act==='cheer') crowd.own(0,p.t,p.anim);else if (act==='point') crowd.own(1,p.t,p.anim);else clipRow(act,p.t,p.anim);
    }
    crowd.draw(people,camera);
  }
  return {begin,update,glad,splash,people,get ready() {return crowd.ready;},
    clear(camera) {people.length=0;crowd.draw(people,camera);}};
}
