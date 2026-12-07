// The few numbers to compare with the real thing, before and after a change: node tools/look/physics-check.mjs
import {createBall} from '../../src/sim/ball.js';
import {groundOf,PROJECTILES} from '../../src/sim/projectiles.js';

const rad=d=>d*Math.PI/180,deg=r=>r*180/Math.PI,none=()=>null,P=PROJECTILES;
const S={green:groundOf('grass',16),fairway:groundOf('grass',15),grass:groundOf('grass'),rough:groundOf('ground',undefined,2),concrete:groundOf('concrete'),sand:groundOf('sand')};
const env=(kind=S.grass,extra={})=>({ground:()=>({y:0,nx:0,ny:1,nz:0,kind}),solid:none,water:none,...extra});
const r=(v,n=2)=>Number(v.toFixed(n));

function flight(p,v,a,{spin,pitch}={}) {
  const b=createBall(p,env(S.fairway));
  b.place(0,p.ground?p.radius:1.5,0);
  b.launch({vx:0,vy:v*Math.sin(rad(a)),vz:v*Math.cos(rad(a))});
  if (spin!==undefined) b.state.spin=spin*Math.PI/30;
  if (pitch!==undefined) b.plane.splice(0,3,0,Math.cos(rad(pitch)),-Math.sin(rad(pitch)));
  let apex=0,s=b.state,land=null;
  for (let i=0;i<240*20 && s.mode==='air';i++) {b.update(1/240);apex=Math.max(apex,s.y);if (s.bounces && !land) land={carry:s.carry,t:s.time};}
  for (let i=0;i<240*60 && s.mode!=='rest';i++) b.update(1/240);
  return {carry:r(land?.carry ?? s.z,1),apex:r(apex,1),time:r(land?.t ?? s.time),total:r(Math.hypot(s.x,s.z),1)};
}
function drop(p,kind,h=2) {
  const b=createBall(p,env(kind));
  b.place(0,h+p.radius,0);b.launch({vx:0,vy:-1e-3,vz:0});
  const s=b.state;let up=0,hit=false;
  for (let i=0;i<240*6;i++) {b.update(1/240);if (s.bounces) hit=true;if (hit) up=Math.max(up,s.y-p.radius);if (hit && s.vy<0 && up>0) break;if (s.mode!=='air') break;}
  return r(up);
}
function roll(p,kind,v) {
  const b=createBall(p,env(kind));
  b.place(0,p.radius,0);b.launch({vx:0,vy:0,vz:v});b.state.mode='roll';
  for (let i=0;i<240*60 && b.state.mode!=='rest';i++) b.update(1/240);
  return r(b.state.z);
}
function wall(p,v) {
  const b=createBall(p,{ground:()=>({y:-50,nx:0,ny:1,nz:0,kind:S.concrete}),water:none,solid:(ax,ay,az,dx,dy,dz,d)=>{const t=(10-az)/dz;return dz>0 && t>=0 && t<=d?{t,nx:0,ny:0,nz:-1}:null;}});
  b.place(0,10,0);b.launch({vx:0,vy:0,vz:v});b.state.spin=0;
  for (let i=0;i<240*2 && b.state.vz>0;i++) b.update(1/240);
  return r(-b.state.vz/v);
}
const out={
  'golf driver 76.4 m/s 10.4° 2545 rpm (TrackMan tour: carry 258, apex 32)':flight(P.golf,76.4,10.4,{spin:2545}),
  'golf 7-iron 55 m/s 16.1° 7124 rpm (TrackMan tour: carry 161, apex 31)':flight(P.golf,55,16.1,{spin:7124}),
  'golf driver 70 m/s 11°, spin as guessed':flight(P.golf,70,11),
  'frisbee 14 m/s 6° pitch 11° (Hummel: 25 m, apex 2.55, 3.5 s)':flight(P.frisbee,14,6,{pitch:11}),
  'football 23 m/s 35°':flight(P.football,23,35),
  'soccer 27 m/s 20°':flight(P.soccer,27,20),
  'drop 2 m, rebound m (FIFA soccer: grass 0.6-1.0, concrete 1.35; golf concrete ~1.4, green ~0.2)':Object.fromEntries(['golf','frisbee','football','soccer'].map(k=>[k,Object.fromEntries(['green','grass','rough','concrete','sand'].map(g=>[g,drop(P[k],S[g])]))])),
  'roll m (golf green 1.83 m/s: 3.05-3.66 at stimp 10-12; soccer grass 3.43 m/s: FIFA 4-10)':{golfGreen:roll(P.golf,S.green,1.83),golfFairway:roll(P.golf,S.fairway,1.83),soccerGrass:roll(P.soccer,S.grass,3.43),soccerConcrete:roll(P.soccer,S.concrete,3.43)},
  'wall 20 m/s head-on, share of speed back (golf ~0.7, soccer ~0.7)':Object.fromEntries(['golf','soccer','football'].map(k=>[k,wall(P[k],20)])),
};
console.log(JSON.stringify(out,null,1));
