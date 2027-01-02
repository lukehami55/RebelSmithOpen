// For the tests only: the flyer with its real skeleton over a small town of boxes, without a picture. Counts what no eye would catch in a still.
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {rng} from '../../../core/rng.js';
import {Rig} from '../creature/rig.js';
import {createFlyer} from './mover.js';
import {FLYER} from './kind.js';

const file=readFileSync(new URL('../../../../public/assets/game/flyer.glb',import.meta.url)),json=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)).toString());
const parent={},at={},skin=json.skins[0];
json.nodes.forEach((n,i)=>n.children?.forEach(c=>{parent[c]=i;}));
export const bones=skin.joints.map(i=>{const p=parent[i],t=json.nodes[i].translation ?? [0,0,0];at[i]=t.map((v,k)=>v+(at[p]?.[k] ?? 0));return {name:json.nodes[i].name,parent:p===undefined || !skin.joints.includes(p)?null:json.nodes[p].name,at:at[i]};});

/** wall: [x0,x1,z0,z1], as high as the sky, between it and the player. houses: false for none; hole(x,z): where nobody knows the ground; water: how high it stands over the ground everywhere, or null; heap(x,z): how deep fallen stuff lies. */
export function bench({seed=5,length=420,water=null,heap=null,houses=true,deck=null,wall=null,hole=null}={}) {
  const random=rng(seed),town=[],struck=[],landed=[],bridged=[],p=new Vector3();
  // A street 22 m wide along z, houses to both sides, two towers.
  if (houses) for (let z=-60;z<length+60;z+=26) for (const m of [-1,1]) for (const [d,w] of [[24,20],[52,24]]) {const h=Math.round(z/26)%7===3 && d>40?64:8+random()*22,x=m*d;town.push({id:town.length,x,z,r:Math.hypot(w,22)/2,ring:[[x-w/2,z-11],[x+w/2,z-11],[x+w/2,z+11],[x-w/2,z+11]],base:0,height:h,area:w*22,mark:99});}
  const inside=(x,z)=>town.find(h=>x>h.ring[0][0] && x<h.ring[1][0] && z>h.ring[0][1] && z<h.ring[2][1]),top=(x,z)=>inside(x,z)?.height ?? 0,gap=(h,x,z)=>Math.hypot(Math.max(h.ring[0][0]-x,0,x-h.ring[1][0]),Math.max(h.ring[0][1]-z,0,z-h.ring[2][1]));
  const wrecking={about:(x,z,r)=>town.filter(h=>gap(h,x,z)<r).sort((a,b)=>gap(a,x,z)-gap(b,x,z)),great:h=>h.height>34,prepare:h=>h.fall={ready:true,go:false,release() {this.go=true;}},grand:()=>null,gone:()=>false,struck:e=>struck.push(e),limbs() {},graze() {},trample() {},shake() {},bridge:(x,z)=>bridged.push([x,z])};
  const arena={topAt:(x,z)=>({y:top(x,z)}),view:{raycast:(x,y,z,dx,dy,dz,far)=>{if (wall) for (let t=0;t<far;t++) if (x+dx*t>wall[0] && x+dx*t<wall[1] && z+dz*t>wall[2] && z+dz*t<wall[3]) return {t};return null;},waterAt:()=>water===null?null:{y:water},groundAt:()=>({y:deck ?? 0})}},none=()=>{},spray=[],effects={smoke:p=>spray.push(p),particles:{drop:p=>spray.push(p),lump:(kind,p)=>spray.push(p)},debris:{piece:none}};
  // The body without its picture (creature/index.js).
  const o=new Vector3(),rig=new Rig(bones),volumes=FLYER.body.map(b=>({part:b[0],ax:0,ay:0,az:0,bx:0,by:0,bz:0,r:b[9]}));
  const creature={object:{visible:true},at:{x:0,y:0,z:0,yaw:0},mouth:{x:0,y:0,z:0},onStrike:null,onBeat:null,reset() {motion.stop();},place(x,z,yaw) {motion.place(x,z,yaw,()=>0);},stop() {motion.stop();},act:(n,q)=>motion.start(n,q ?? {}),
    update(dt,{ground,...want}) {motion.update(dt,want);},get motion() {return motion;},
    volumes() {FLYER.body.forEach((b,i)=>{const v=volumes[i];rig.carry(p,b[1],b[2],b[3],b[4]).add(motion.origin);[v.ax,v.ay,v.az]=p.toArray();rig.carry(p,b[5],b[6],b[7],b[8]).add(motion.origin);[v.bx,v.by,v.bz]=p.toArray();});return volumes;}};
  const motion=FLYER.motion(rig,{strike:e=>creature.onStrike?.(e),beat:e=>creature.onBeat?.(e)});
  const eye={x:4,y:34,z:110},giant=createFlyer({creature,arena,ground:(x,z)=>hole?.(x,z)?null:{y:0},wrecking,destruct:heap && {heap:{depth:heap}},effects,eye:()=>eye,hooks:{land:e=>landed.push(e),plunge:e=>plunged.push(e)}}),plunged=[];
  const way={length,at:s=>({x:0,z:Math.max(0,Math.min(length,s)),dx:0,dz:1,yaw:0})},survey=giant.survey(way);
  let r;do r=survey.next(); while (!r.done);
  let clock=0,was=null,yaw=0,places=null;
  return {giant,creature,motion,rig,way,length,town,top,struck,landed,bridged,plunged,spray,random,eye,
    /** each(dt,t) before each moment; look({step,turn,bone,under,mode}) after it: m/s, rad/s, the fastest bone in m/s, metres its trunk is in a roof. */
    run(seconds,each,look,how='update') {
      for (let k=0;k<Math.round(seconds*60);k++) {
        const dt=1/60;clock+=dt;each(dt,clock);eye.z=giant.s+110;giant[how](dt);
        const q=giant.at,now=rig.p.map(v=>v.clone().add(motion.origin));
        if (was && look) {
          let bone=0,under=0,which='';now.forEach((v,i)=>{const d=v.distanceTo(places[i])*60;if (d>bone) {bone=d;which=bones[i].name;}});
          for (const v of creature.volumes()) if (/^(chest|belly|head|neck)/.test(v.part)) under=Math.max(under,top(v.ax,v.az)-v.ay,top(v.bx,v.bz)-v.by);
          look({step:Math.hypot(q.x-was.x,q.y-was.y,q.z-was.z)*60,turn:Math.abs(Math.atan2(Math.sin(q.yaw-yaw),Math.cos(q.yaw-yaw)))*60,bone,which,under,mode:giant.mode,t:clock});
        }
        was={...q};yaw=q.yaw;places=now;
      }
    }};
}
