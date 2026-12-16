// Boat handling: a hull that planes, skids in turns, rides the water's level, and
// stops at banks, docks, shallows, other hulls and changes of level. Pure.
//   const boat=createBoatPhysics(world,{kind:'runabout'}); boat.place(x,z,yaw);
//   boat.update(dt,{throttle:-1..1,steer:-1..1},others); boat.state -> {x,y,z,yaw,pitch,roll,vx,vz,spin,speed,aground,hit}
// others: bodies {x,y,z,yaw,vx,vz,wy,length,width,mass}, changed in place when struck (read `struck`).
import {BOATS} from '../../gen/water/moorings.js';
import {discOverlap} from '../physics/shapes.js';
import {MASS,chainOf,collideHulls} from './hulls.js';

// top speed m/s, thrust m/s2, turn rad/s, how strongly the keel resists sideslip
const DRIVE={runabout:[17,4.2,.95,1.7],pontoon:[10,2.2,.6,1.4],fishing:[14,3.6,1,1.6],rowboat:[2.2,.9,.9,1.2],sailboat:[4.5,.5,.4,3],cruiser:[14,2.4,.5,1.6],jetski:[20,7,1.7,2.1],kayak:[2.4,1.3,1,1.4],canoe:[2.2,1.1,.8,1.4],paddleboard:[1.7,.9,.9,1.3]};
// What stands above the deck: bridges and canopies lower than this stop it.
const AIR={sailboat:9.3,cruiser:3.6,pontoon:2.5};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hit={depth:0,nx:0,nz:0,px:0,pz:0},STEP_LEVEL=.7,HEEL=.17;

export function createBoatPhysics(world,{kind='runabout'}={}) {
  const [top,thrust,turn,keel]=DRIVE[kind] ?? DRIVE.runabout,size=BOATS[kind] ?? {l:3.2,b:.8,draft:.15,h:.3},reach=size.l*.42,mass=MASS[kind] ?? 900,chain=chainOf(size.l*.94,size.b*.94),air=AIR[kind] ?? 1.7;
  const s={kind,x:0,y:0,z:0,yaw:0,pitch:0,roll:0,vx:0,vz:0,spin:0,speed:0,plane:0,aground:false,hit:0,struck:null,time:0,afloat:true,level:null};
  const body={x:0,z:0,yaw:0,vx:0,vz:0,wy:0,length:size.l,width:size.b,mass};
  const known=(x,z)=>world.tileAt?world.tileAt(x,z)!==null:true;
  /** Water under a point. Where the tile is still being made, the same water goes on. */
  function water(x,z) {
    const w=world.waterAt(x,z);
    if (w || s.level===null || known(x,z)) return w;
    return open;
  }
  const open={y:0,depth:4,kind:'lake',flowX:0,flowZ:0};
  function place(x,z,yaw=0) {
    const w=world.waterAt(x,z);
    Object.assign(s,{x,z,yaw,vx:0,vz:0,spin:0,speed:0,plane:0,pitch:0,roll:0,aground:false,y:w?.y ?? s.y,level:w?.y ?? null,
      flowX:w?.flowX ?? 0,flowZ:w?.flowZ ?? 0});
  }
  function update(dt,{throttle=0,steer=0}={},others=[]) {
    s.hit=0;s.struck=null;
    // Frozen in: it rides the ice where it is until it thaws.
    const w=world.waterAt(s.x,s.z);
    if (w?.ice>.02) {s.vx=s.vz=s.spin=s.speed=0;s.plane=0;s.y+=(w.y+.03-s.y)*Math.min(1,dt*2);s.pitch*=.9;s.roll*=.9;return s;}
    const n=Math.max(1,Math.ceil(dt/.02));
    for (let i=0;i<n;i++) step(dt/n,clamp(throttle,-.4,1),clamp(steer,-1,1),others);
    return s;
  }
  /** May the hull lie at (x,z,yaw)? Bow, stern and middle must float, all on one level. */
  function floats(x,z,yaw) {
    for (const u of [reach,-reach,0]) {
      const q=water(x+Math.sin(yaw)*u,z+Math.cos(yaw)*u);
      if (!q || q.depth<=size.draft || q.ice>.02 || s.level!==null && q!==open && Math.abs(q.y-s.level)>STEP_LEVEL) return u || 1e-6;
    }
    return 0;
  }
  // Estimate a bank normal only on contact. Cancel the inward motion while
  // preserving the way along the bank. Keep the old pose at a blind corner.
  function slide(x,z,u,dt) {
    const px=x+Math.sin(s.yaw)*u,pz=z+Math.cos(s.yaw)*u;
    const room=(x,z)=>{
      const q=water(x,z);
      return !q || q.ice>.02 || Math.abs(q.y-s.level)>STEP_LEVEL?0:Math.min(size.draft+1,q.depth);
    };
    const gx=room(px+.65,pz)-room(px-.65,pz),gz=room(px,pz+.65)-room(px,pz-.65),l=Math.hypot(gx,gz);
    if (l<.001) return false;
    const nx=gx/l,nz=gz/l,vn=s.vx*nx+s.vz*nz;
    if (vn>=0) return false;
    const vx=(s.vx-1.08*vn*nx)*.92,vz=(s.vz-1.08*vn*nz)*.92;
    if (floats(x+vx*dt,z+vz*dt,s.yaw)) return false;
    s.x=x+vx*dt;s.z=z+vz*dt;s.vx=vx;s.vz=vz;
    s.hit=Math.max(s.hit,-vn);
    return true;
  }
  function step(dt,throttle,steer,others) {
    s.time+=dt;
    open.y=s.level ?? s.y;
    const fx=Math.sin(s.yaw),fz=Math.cos(s.yaw),rx=fz,rz=-fx,w=water(s.x,s.z);
    s.afloat=!!w;
    // Drag acts on speed through the water. A drifting boat approaches the
    // current independently of its heading, and carries momentum out of it.
    s.flowX=w?.flowX ?? 0;s.flowZ=w?.flowZ ?? 0;
    const vx=s.vx-s.flowX,vz=s.vz-s.flowZ;
    let ahead=vx*fx+vz*fz,side=vx*rx+vz*rz;
    // Drag rises until the hull climbs onto the plane, then eases.
    s.plane+=(clamp((ahead/top-.32)/.3,0,1)-s.plane)*Math.min(1,dt*1.6);
    ahead+=(throttle*thrust-ahead*Math.abs(ahead)*thrust/(top*top)*(1+.35*Math.sin(Math.PI*s.plane)))*dt;
    ahead-=ahead*(throttle?.08:.22)*dt;
    side-=side*Math.min(1,keel*(1+s.plane*.5)*dt);
    const bite=clamp(Math.abs(ahead)/3,throttle>.1?.25:.05,1)*Math.sign(ahead || 1);
    s.spin+=(-steer*turn*bite*(1-.35*s.plane)-s.spin)*Math.min(1,dt*2.6);
    const oyaw=s.yaw,ox=s.x,oz=s.z;
    s.yaw+=s.spin*dt;
    s.vx=fx*ahead+rx*side+s.flowX;s.vz=fz*ahead+rz*side+s.flowZ;
    s.x+=s.vx*dt;s.z+=s.vz*dt;
    s.aground=false;
    const end=floats(s.x,s.z,s.yaw);
    if (end) {
      s.aground=true;
      // It may still turn, or still slide, if one of the two keeps it afloat.
      if (!floats(s.x,s.z,oyaw)) {s.yaw=oyaw;s.spin*=.5;}
      else if (slide(ox,oz,end,dt)) s.spin*=.5;
      else {
        s.hit=Math.max(s.hit,Math.hypot(s.vx,s.vz));
        s.x=ox;s.z=oz;s.vx*=-.2;s.vz*=-.2;s.spin*=.5;
        if (floats(s.x,s.z,s.yaw)) s.yaw=oyaw;
        // Hard aground at one end: it works off toward the other.
        const left=floats(s.x,s.z,s.yaw);
        if (left) {const k=left>1e-5?-1:left<-1e-5?1:throttle<0?-1:1;s.x+=Math.sin(s.yaw)*k*dt*.8;s.z+=Math.cos(s.yaw)*k*dt*.8;}
      }
    }
    for (const [u,r] of chain) {
      const x=s.x+Math.sin(s.yaw)*u,z=s.z+Math.cos(s.yaw)*u;
      for (const c of world.colliders(x,z,size.b) ?? []) {
        if (c.gone || c.kind==='car' || c.owner===s || c.y1<s.y+.05 || c.y0>s.y+air || !discOverlap(c,x,z,r,hit)) continue;
        // Out of what it is deep in a little at a time, never in one leap.
        const out=Math.min(hit.depth,.1+4*dt+s.speed*dt);
        s.x+=hit.nx*out;s.z+=hit.nz*out;
        // The struck end carries the turn as well as the way.
        const ax=hit.px-s.x,az=hit.pz-s.z,vn=(s.vx+s.spin*az)*hit.nx+(s.vz-s.spin*ax)*hit.nz;
        if (vn<0) {
          const t=az*hit.nx-ax*hit.nz,I=12/(size.l*size.l+size.b*size.b),j=-vn*1.3/(1+t*t*I);
          s.hit=Math.max(s.hit,-vn);s.struck=c;
          s.vx+=j*hit.nx;s.vz+=j*hit.nz;s.spin+=t*j*I;
        }
      }
    }
    if (others.length) {
      Object.assign(body,{x:s.x,z:s.z,yaw:s.yaw,vx:s.vx,vz:s.vz,wy:s.spin});
      for (const o of others) {
        if (o.y!==undefined && (o.y>s.y+air || o.y+(o.height ?? 1.4)<s.y-.3)) continue;
        const v=collideHulls(body,o,.25,!world.kidsMode);
        if (!v) continue;
        o.touched=true;
        if (v>s.hit) {s.hit=v;s.struck=o;}
        if (v>.3 && !world.kidsMode) o.onBump?.(v,s);
      }
      s.x=body.x;s.z=body.z;s.vx=body.vx;s.vz=body.vz;s.spin=clamp(body.wy,-2.4,2.4);
    }
    s.speed=Math.hypot(s.vx,s.vz);
    const level=w && w!==open?w.y:s.level,chop=.02+.035*Math.min(1,s.speed/8);
    if (w && w!==open) s.level=w.y;
    // A planing hull lifts as its bow rises: the transom stays at the water, never under it.
    if (level!==null && level!==undefined) s.y+=(level+Math.sin(s.time*1.3+s.x*.2)*chop+s.plane*.08+Math.max(0,-s.pitch)*size.l*.4-s.y)*Math.min(1,dt*7);
    const nose=-(.11*Math.sin(Math.PI*clamp(s.plane*1.1,0,1))+.03*s.plane)-(ahead>0?clamp(throttle,0,1)*.03:0);
    s.pitch+=(nose+Math.sin(s.time*2.1)*chop*.5-s.pitch)*Math.min(1,dt*3);
    // Heel in a turn, no further than keeps the gunwale out of the water.
    s.roll+=(clamp(s.spin*ahead*.028,-HEEL,HEEL)*(1-.4*(size.l<4.2))+Math.sin(s.time*1.6+1)*.012-s.roll)*Math.min(1,dt*3.2);
  }
  return {state:s,place,update,size,mass,floats:()=>!floats(s.x,s.z,s.yaw)};
}
