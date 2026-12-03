// Quadcopter flight and its swept collision with everything drawn. Pure.
import {clamp,damp,dampAngle,smoothstep} from '../core/math.js';
import {discOverlap} from './shapes.js';
import {Soup,segmentSoup,sphereSoup} from './solid.js';

export const R=.42;
const CRUISE=24,BOOST=58,CLIMB=11;
const flat={depth:0,nx:0,nz:0,px:0,pz:0},contact={depth:0,nx:0,ny:0,nz:0};

/** Sphere against an upright vehicle: body box and cabin box. Fills out. */
export function sphereVehicle(v,x,y,z,r,out) {
  const c=Math.cos(v.yaw),s=Math.sin(v.yaw),dx=x-v.x,dz=z-v.z,h=v.height ?? 1.45;
  if (dx*dx+dz*dz>(v.length/2+r+1)**2 || y>v.y+h+r || y<v.y-r) return false;
  const lx=dx*c-dz*s,lz=dx*s+dz*c,ly=y-v.y;
  let best=0;
  for (const [hx,y0,y1,z0,z1] of [[v.width/2,.15,h*.62,-v.length/2,v.length/2],[v.width*.4,h*.6,h,-v.length*.37,v.length*.23]]) {
    const qx=clamp(lx,-hx,hx),qy=clamp(ly,y0,y1),qz=clamp(lz,z0,z1);
    let ox=lx-qx,oy=ly-qy,oz=lz-qz,d=Math.hypot(ox,oy,oz),depth;
    if (d>=r) continue;
    if (d>1e-5) {ox/=d;oy/=d;oz/=d;depth=r-d;} else { // centre inside: leave by the nearest face
      const g=[[hx-Math.abs(lx),Math.sign(lx) || 1,0,0],[y1-ly,0,1,0],[Math.min(z1-lz,lz-z0),0,0,lz>(z0+z1)/2?1:-1]].sort((a,b)=>a[0]-b[0])[0];
      depth=r+g[0];ox=g[1];oy=g[2];oz=g[3];
    }
    if (depth<=best) continue;
    best=depth;
    out.nx=ox*c+oz*s;out.ny=oy;out.nz=-ox*s+oz*c;
  }
  out.depth=best;
  return best>0;
}

export function createFlight(world) {
  const s={x:0,y:10,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,roll:0,bump:0,bumpKind:'',ax:0,az:0,boosting:false,spin:0,time:0,brush:0,bx:0,by:0,bz:0,rattle:0,recovered:0,wet:0};
  const soup=new Soup(),wires=[],crowns=[],wetMemory={};
  let near=[],bodies=[],indexed=false;
  function place(x,y,z,yaw) {Object.assign(s,{x,y,z,vx:0,vy:0,vz:0,yaw,pitch:0,roll:0,rattle:0});}
  const ground=(x,z,y)=>(world.floorAt ?? world.groundAt)(x,z,y);

  /** vehicles: bodies near the drone. */
  function update(dt,input,yaw,{hover=false,vehicles=[]}={}) {
    s.time+=dt;
    s.brush=0;
    bodies=vehicles;
    // Everything the body could meet this frame, gathered once.
    const speed=Math.hypot(s.vx,s.vy,s.vz)+6,reach=speed*dt+R+.6;
    const x0=s.x-reach,x1=s.x+reach,y0=s.y-reach,y1=s.y+reach,z0=s.z-reach,z1=s.z+reach;
    soup.clear();
    indexed=world.solids?.indexed(s.x,s.z) ?? false;
    if (world.solids) {
      world.solids.gather(x0,y0,z0,x1,y1,z1,soup);
      world.solids.wires(x0,y0,z0,x1,y1,z1,wires);
      world.solids.crowns(s.x,s.z,reach,crowns);
    }
    near=(world.colliders(s.x,s.z,reach) ?? []).filter(c=>!c.gone && c.kind!=='car' && c.y1>y0 && c.y0<y1 && !(indexed && c.type==='prism' && c.kind!=='rubble' && !c.unseen));
    // Never further than half a radius at a time: nothing thin can be stepped over.
    const n=clamp(Math.max(Math.ceil(dt*120),Math.ceil(speed*dt/(R*.45))),1,48);
    for (let i=0;i<n;i++) sub(dt/n,input,yaw,hover);
    const kit=world.water?.droneInWater;
    if (kit) { // skims, ditches and floats as the water kit says
      const w=kit(world,s,wetMemory,dt,{radius:R*.7,climb:input.rise || 0});
      if (w.event) s.wet=Math.max(s.wet,w.event==='skim'?2.5:5);
      s.floating=Boolean(wetMemory.down);
    }
    if (!Number.isFinite(s.x+s.y+s.z)) place(0,60,0,yaw);
  }
  function sub(dt,input,yaw,hover) {
    s.boosting=!!input.boost && !hover;
    const top=s.boosting?BOOST:CRUISE;
    let mx=hover?0:input.moveX || 0,my=hover?0:input.moveY || 0;
    const l=Math.hypot(mx,my);
    if (l>1) {mx/=l;my/=l;}
    const fx=Math.sin(yaw),fz=Math.cos(yaw);
    const wx=(fx*my-fz*mx)*top,wz=(fz*my+fx*mx)*top,wy=(hover?0:input.rise || 0)*CLIMB*(s.boosting?1.6:1);
    // The controller asks for an acceleration; tilt lags behind it, which gives the weight.
    const max=s.boosting?26:15,k=l>.05?1.5:2.1;
    let ax=(wx-s.vx)*k,az=(wz-s.vz)*k;
    const al=Math.hypot(ax,az);
    if (al>max) {ax*=max/al;az*=max/al;}
    s.ax=damp(s.ax,ax,7.5,dt);s.az=damp(s.az,az,7.5,dt);
    const wind=.14+.1*smoothstep(2,12,Math.hypot(s.vx,s.vz));
    s.vx+=(s.ax+Math.sin(s.time*.7+s.x*.02)*wind)*dt;s.vz+=(s.az+Math.cos(s.time*.9+s.z*.02)*wind)*dt;
    s.vy+=(clamp((wy-s.vy)*3.6,-16,13)+Math.sin(s.time*1.9)*.12)*dt;
    const px=s.x,py=s.y,pz=s.z;
    s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;
    s.yaw=dampAngle(s.yaw,yaw,6,dt);
    s.rattle=damp(s.rattle,0,3.2,dt);
    const c=Math.cos(s.yaw),sn=Math.sin(s.yaw),along=s.ax*sn+s.az*c,side=-s.ax*c+s.az*sn;
    const cruise=(s.vx*sn+s.vz*c)/top,drift=(-s.vx*c+s.vz*sn)/top;
    s.pitch=damp(s.pitch,clamp(along*.028+cruise*.17,-.5,.5)+Math.sin(s.time*31)*s.rattle*.35,9,dt);
    s.roll=damp(s.roll,clamp(side*.028+drift*.15,-.5,.5)+Math.cos(s.time*27)*s.rattle*.4,9,dt);
    collide(dt,px,py,pz);
    s.trace?.push(s.x,s.y,s.z);
  }
  function bounce(nx,ny,nz,depth,kind='wall',give=1.35) {
    s.x+=nx*depth;s.y+=ny*depth;s.z+=nz*depth;
    const vn=s.vx*nx+s.vy*ny+s.vz*nz;
    if (vn<0) {
      if (-vn>s.bump) {s.bump=-vn;s.bumpKind=kind;s.bx=s.x-nx*R;s.by=s.y-ny*R;s.bz=s.z-nz*R;}
      if (vn<-5) s.rattle=Math.min(1,s.rattle+(-vn-4)*.05);
      const k=-vn*give;
      s.vx+=nx*k;s.vy+=ny*k;s.vz+=nz*k;
      s.vx*=.96;s.vz*=.96;
    }
  }
  function collide(dt,px,py,pz) {
    for (let pass=0;pass<4;pass++) {
      let touched=false;
      if (sphereSoup(soup,s.x,s.y,s.z,R,contact)) {bounce(contact.nx,contact.ny,contact.nz,contact.depth+1e-4);touched=true;}
      for (const c of near) {
        if (c.gone || s.y-R>c.y1 || s.y+R<c.y0 || !discOverlap(c,s.x,s.z,R,flat)) continue;
        const overTop=c.y1-(s.y-R),under=s.y+R-c.y0;
        // Leave by the cheapest face: side, roof or underside.
        if (overTop<flat.depth && overTop<R*1.5) bounce(0,1,0,overTop,c.kind);
        else if (under<flat.depth && under<R*1.5) bounce(0,-1,0,under,c.kind);
        else bounce(flat.nx,0,flat.nz,flat.depth,c.kind);
        touched=true;
      }
      for (const w of wires) {
        const ux=w[3]-w[0],uy=w[4]-w[1],uz=w[5]-w[2],t=clamp(((s.x-w[0])*ux+(s.y-w[1])*uy+(s.z-w[2])*uz)/(ux*ux+uy*uy+uz*uz || 1),0,1);
        const ox=s.x-w[0]-ux*t,oy=s.y-w[1]-uy*t,oz=s.z-w[2]-uz*t,d=Math.hypot(ox,oy,oz);
        if (d<R && d>1e-5) {bounce(ox/d,oy/d,oz/d,R-d,'wire',1.15);touched=true;}
      }
      for (const v of bodies) if (sphereVehicle(v,s.x,s.y,s.z,R,contact)) {bounce(contact.nx,contact.ny,contact.nz,contact.depth,'vehicle');touched=true;}
      if (!touched) break;
    }
    // A squeeze between two faces must not push the centre through either.
    if (soup.count) {
      const t=segmentSoup(soup,px,py,pz,s.x,s.y,s.z,contact);
      if (t>=0) {
        const k=Math.max(0,t-.1);
        s.x=px+(s.x-px)*k+contact.nx*.01;s.y=py+(s.y-py)*k+contact.ny*.01;s.z=pz+(s.z-pz)*k+contact.nz*.01;
        const vn=s.vx*contact.nx+s.vy*contact.ny+s.vz*contact.nz;
        if (vn<0) {s.vx-=vn*1.2*contact.nx;s.vy-=vn*1.2*contact.ny;s.vz-=vn*1.2*contact.nz;s.bump=Math.max(s.bump,-vn);}
      }
    }
    // Leaves slow it and shake; they never stop it dead.
    for (const t of crowns) {
      const gy=t.gy ??= world.groundAt(t.x,t.z)?.y ?? 0,ry=t.h*.4,cy=gy+t.h*.62,e=((s.x-t.x)**2+(s.z-t.z)**2)/(t.r*t.r)+((s.y-cy)/ry)**2;
      if (e>=1) continue;
      const speed=Math.hypot(s.vx,s.vy,s.vz),k=Math.exp(-dt*(1.1+2.2*(1-e)));
      s.vx*=k;s.vy*=k;s.vz*=k;
      if (speed>1.2) {s.brush=Math.max(s.brush,clamp(speed/14,0,1)*(1-e*.5));s.rattle=Math.min(.5,s.rattle+dt*speed*.08);}
    }
    // Only what is under the body: a deck's road just above a drone beneath it is not its floor.
    const g=ground(s.x,s.z,s.y-.35);
    if (!g) return;
    const low=s.y-R*.7;
    if (low<g.y) {
      const deep=g.y-low;
      if (deep<.6) bounce(g.nx,g.ny,g.nz,deep*Math.max(.3,g.ny)+.001,'ground');
      else {s.y=g.y+R+.1;s.vy=Math.max(0,s.vy);s.recovered++;} // under every surface: come back up
    }
    if (world.water?.droneInWater) return;
    const water=world.waterAt?.(s.x,s.z);
    if (water && s.y-R*.6<water.y && water.y-s.y<4) {s.wet=Math.max(s.wet,-s.vy);bounce(0,1,0,water.y-(s.y-R*.6),'water',1.1);}
  }
  return {state:s,place,update,
    /** The ground here was replaced: leave whatever stands where the drone is. */
    settle() {
      const g=world.groundAt(s.x,s.z,s.y-.35);
      if (g && s.y-R<g.y) {s.y=g.y+R+.05;s.vy=Math.max(0,s.vy);}
    }};
}
