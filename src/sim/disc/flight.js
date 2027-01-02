// Golf discs share a 21.2 cm diameter. The launcher's motion is the release velocity.
// Dimensionless lift, drag and pitching moment fits are tuning parameters for the
// three rim profiles, not measurements of a particular manufacturer's mould.
export const discs={
  driver:{name:'Driver',cd:.041,cl:.10,slope:2.12,induced:1.68,turn:.010,fade:.024,trim:18,skip:.32},
  mid:{name:'Midrange',cd:.055,cl:.13,slope:2.32,induced:1.95,turn:.007,fade:.016,trim:15,skip:.22},
  putter:{name:'Putter',cd:.078,cl:.16,slope:2.55,induced:2.25,turn:.003,fade:.009,trim:12,skip:.12},
};
/** The disc a throw of this speed (m/s) is made with: one that flies flat at it. A driver thrown slowly falls short and hooks away. */
export const discFor=speed=>speed<13.5?discs.putter:speed<23.5?discs.mid:discs.driver;
/** hand: which way the disc turns, and so curves away at the end: 1 left (a right-hander's backhand), -1 right. The camera cannot see that. */
export function golfDisc() {
  return {id:'frisbee',name:'Disc Golf USA',disc:true,ground:false,release:1.2,radius:.012,width:.106,
    area:Math.PI*.106**2,mass:.175,plough:2.1,grip:.57,roll:3.4,bounce:.25,color:'#ff6619',
    flight:{profile:discs.mid,hand:1}};
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function releaseDisc(s,plane,flight) {
  const horizontal=Math.hypot(s.vx,s.vz) || 1;
  // It leaves the hand flat along its own way: how it is tilted is not measured.
  const pitch=clamp(Math.atan2(s.vy,horizontal),-.8,1),along=-Math.sin(pitch);
  plane[0]=along*s.vx/horizontal;
  plane[1]=Math.cos(pitch);
  plane[2]=along*s.vz/horizontal;
  // rad/s. Backhand and forehand use opposite signs. No spin sensor is required.
  s.spin=flight.hand*clamp(4.45*Math.hypot(horizontal,s.vy),24,150);
}

// Precession: aerodynamic pitching torque / angular momentum gives the
// rate at which the normal rotates about the direction of travel. High
// speed turn yields to fade as speed falls and angle of attack increases.
export function precess(s,n,ball,dt) {
  if (s.bounces || Math.abs(s.spin)<4) return;
  const v=Math.hypot(s.vx,s.vy,s.vz);
  if (v<2) return;
  const x=s.vx/v,y=s.vy/v,z=s.vz/v,[a,b,c]=n,d=x*a+y*b+z*c;
  const alpha=-Math.asin(clamp(d,-1,1)),p=ball.flight.profile;
  const fast=clamp((v-p.trim)/7,-1,1);
  const cm=p.turn*Math.max(0,fast)-p.fade*clamp(.65-fast+2*(alpha-.08),0,1.6);
  const moment=.5*1.225*v*v*ball.area*ball.width*2*cm;
  const inertia=.72*ball.mass*ball.width**2;
  const angle=clamp(moment/(s.spin*inertia),-1.2,1.2)*dt;
  const si=Math.sin(angle),co=Math.cos(angle),k=d*(1-co);
  n[0]=a*co+(y*c-z*b)*si+x*k;
  n[1]=b*co+(z*a-x*c)*si+y*k;
  n[2]=c*co+(x*b-y*a)*si+z*k;
}

export function golfForces(acc,n,vx,vy,vz,v,q,p) {
  const d=clamp((vx*n[0]+vy*n[1]+vz*n[2])/v,-1,1),a=-Math.asin(d);
  const cl=clamp(p.cl+p.slope*a,-.78,1.04)*clamp((1.4-Math.abs(a))/.96,0,1);
  const cd=p.cd+Math.min(1.2,p.induced*(a+p.cl/p.slope)**2);
  const lift=q*v*v*cl/Math.sqrt(Math.max(.00001,1-d*d)),drag=q*v*cd+lift*d/v;
  acc[0]+=lift*n[0]-drag*vx;
  acc[1]+=lift*n[1]-drag*vy;
  acc[2]+=lift*n[2]-drag*vz;
  return acc;
}

// Reconstruct the short flight to the screen with the same aerodynamic
// model used outside. Gravity alone biases the inferred height on fast throws.
export function screenHeight(launch,depth,ball) {
  const s={vx:launch.side,vy:launch.up,vz:launch.forward},n=[0,1,0],a=[0,0,0];
  const q=.5*1.225*ball.area/ball.mass;
  let z=0,h=0;
  releaseDisc(s,n,ball.flight);
  for (let i=0;i<360 && z<depth && s.vz>.05;i++) {
    const dt=Math.min(1/240,(depth-z)/s.vz);
    precess(s,n,ball,dt);
    a[0]=a[2]=0;a[1]=-9.81;
    golfForces(a,n,s.vx,s.vy,s.vz,Math.hypot(s.vx,s.vy,s.vz),q,ball.flight.profile);
    h+=(s.vy+a[1]*dt/2)*dt;z+=s.vz*dt;
    s.vx+=a[0]*dt;s.vy+=a[1]*dt;s.vz+=a[2]*dt;
    s.spin*=1-.045*dt;
  }
  return z>=depth-.001?h:null;
}

// On a shallow strike a sharp rim skips. Long grass and steep impacts absorb it.
export function skipDisc(s,g,n,p) {
  const normal=s.vx*g.nx+s.vy*g.ny+s.vz*g.nz;
  const speed=Math.hypot(s.vx,s.vy,s.vz);
  if (speed<7 || normal>=0 || -normal>speed*.38 || s.bounces>1) return;
  const flat=Math.max(0,n[0]*g.nx+n[1]*g.ny+n[2]*g.nz);
  const hop=speed*p.skip*flat*g.kind.bounce*Math.max(0,1+normal/speed/.38);
  if (hop<.35) return;
  const k=.72;
  s.vx=k*(s.vx-normal*g.nx)+hop*g.nx;
  s.vy=k*(s.vy-normal*g.ny)+hop*g.ny;
  s.vz=k*(s.vz-normal*g.nz)+hop*g.nz;
  s.spin*=.7;
}
