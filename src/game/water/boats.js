// Boat handling: a hull that planes, skids in turns, rides the water's level, and
// stops at banks, docks and shallows. Pure.
//   const boat=createBoatPhysics(world,{kind:'runabout'}); boat.place(x,z,yaw);
//   boat.update(dt,{throttle:-1..1,steer:-1..1}); boat.state -> {x,y,z,yaw,pitch,roll,vx,vz,speed,aground,hit}
import {BOATS} from '../../gen/water/moorings.js';
import {discOverlap} from '../physics/shapes.js';

// top speed m/s, thrust m/s2, turn rad/s, how strongly the keel resists sideslip
const DRIVE={runabout:[17,4.2,.95,1.7],pontoon:[10,2.2,.6,1.4],fishing:[14,3.6,1,1.6],rowboat:[2.2,.9,.9,1.2],sailboat:[4.5,.5,.4,3],cruiser:[14,2.4,.5,1.6],jetski:[20,7,1.7,2.1],kayak:[2.4,1.3,1,1.4],canoe:[2.2,1.1,.8,1.4],paddleboard:[1.7,.9,.9,1.3]};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hit={depth:0,nx:0,nz:0,px:0,pz:0};

export function createBoatPhysics(world,{kind='runabout'}={}) {
  const [top,thrust,turn,keel]=DRIVE[kind] ?? DRIVE.runabout,size=BOATS[kind] ?? {l:3.2,b:.8,draft:.15},reach=size.l*.42;
  const s={kind,x:0,y:0,z:0,yaw:0,pitch:0,roll:0,vx:0,vz:0,spin:0,speed:0,plane:0,aground:false,hit:0,time:0,afloat:true};
  function place(x,z,yaw=0) {Object.assign(s,{x,z,yaw,vx:0,vz:0,spin:0,pitch:0,roll:0,aground:false,y:world.waterAt(x,z)?.y ?? s.y});}
  function update(dt,{throttle=0,steer=0}={}) {
    s.hit=0;
    const n=Math.max(1,Math.ceil(dt/.02));
    for (let i=0;i<n;i++) step(dt/n,clamp(throttle,-.4,1),clamp(steer,-1,1));
    return s;
  }
  function step(dt,throttle,steer) {
    s.time+=dt;
    const fx=Math.sin(s.yaw),fz=Math.cos(s.yaw),rx=fz,rz=-fx,w=world.waterAt(s.x,s.z);
    s.afloat=!!w;
    let ahead=s.vx*fx+s.vz*fz,side=s.vx*rx+s.vz*rz;
    // Drag rises until the hull climbs onto the plane, then eases.
    s.plane+=(clamp((ahead/top-.32)/.3,0,1)-s.plane)*Math.min(1,dt*1.6);
    ahead+=(throttle*thrust-ahead*Math.abs(ahead)*thrust/(top*top)*(1+.35*Math.sin(Math.PI*s.plane)))*dt;
    ahead-=ahead*(throttle?.08:.22)*dt;
    side-=side*Math.min(1,keel*(1+s.plane*.5)*dt);
    const bite=clamp(Math.abs(ahead)/3,throttle>.1?.25:.05,1)*Math.sign(ahead || 1);
    s.spin+=(-steer*turn*bite*(1-.35*s.plane)-s.spin)*Math.min(1,dt*2.6);
    s.yaw+=s.spin*dt;
    s.vx=fx*ahead+rx*side+(w?.flowX ?? 0)*dt*.5;s.vz=fz*ahead+rz*side+(w?.flowZ ?? 0)*dt*.5;
    const ox=s.x,oz=s.z;
    s.x+=s.vx*dt;s.z+=s.vz*dt;
    // Bow, stern and middle must stay afloat.
    s.aground=false;
    for (const u of [reach,-reach,0]) {
      const x=s.x+Math.sin(s.yaw)*u,z=s.z+Math.cos(s.yaw)*u,q=world.waterAt(x,z);
      if (q && q.depth>size.draft) continue;
      s.aground=true;
      s.hit=Math.max(s.hit,Math.hypot(s.vx,s.vz));
      s.x=ox;s.z=oz;
      s.vx*=-.2;s.vz*=-.2;s.spin*=.5;
      // A grounded boat can always back off the way its deeper end lies.
      if (u && !(world.waterAt(s.x,s.z)?.depth>size.draft*.5)) {s.x-=Math.sin(s.yaw)*Math.sign(u)*dt*.8;s.z-=Math.cos(s.yaw)*Math.sign(u)*dt*.8;}
      break;
    }
    for (const u of [reach*.75,0,-reach*.75]) {
      const x=s.x+Math.sin(s.yaw)*u,z=s.z+Math.cos(s.yaw)*u;
      for (const c of world.colliders(x,z,size.b) ?? []) {
        if (c.gone || c.owner===s || c.y1<s.y+.05 || c.y0>s.y+1.6 || !discOverlap(c,x,z,size.b*.45,hit)) continue;
        s.x+=hit.nx*hit.depth;s.z+=hit.nz*hit.depth;
        const vn=s.vx*hit.nx+s.vz*hit.nz;
        if (vn<0) {s.hit=Math.max(s.hit,-vn);s.vx-=vn*1.3*hit.nx;s.vz-=vn*1.3*hit.nz;s.spin+=(hit.nx*Math.cos(s.yaw)-hit.nz*Math.sin(s.yaw))*Math.sign(u)*-vn*.06;}
      }
    }
    s.speed=Math.hypot(s.vx,s.vz);
    const level=world.waterAt(s.x,s.z)?.y,chop=.02+.035*Math.min(1,s.speed/8);
    if (level!==undefined) s.y+=(level+Math.sin(s.time*1.3+s.x*.2)*chop+s.plane*.08-s.y)*Math.min(1,dt*7);
    const nose=-(.11*Math.sin(Math.PI*clamp(s.plane*1.1,0,1))+.03*s.plane)-(ahead>0?clamp(throttle,0,1)*.03:0);
    s.pitch+=(nose+Math.sin(s.time*2.1)*chop*.5-s.pitch)*Math.min(1,dt*3);
    s.roll+=(clamp(s.spin*ahead*.028,-.32,.32)+Math.sin(s.time*1.6+1)*.012-s.roll)*Math.min(1,dt*3.2);
  }
  return {state:s,place,update,size};
}
