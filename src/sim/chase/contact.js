import {SPECS} from '../../game/vehicles/specs.js';
import {policeBodies} from './tumble.js';

export function bodyOf(car) {
  if (car.kind==='truck') return 'pickup';
  if (car.kind==='police') return policeBodies[car.variant] ?? 'police';
  return car.bodyType ?? 'sedan';
}

// The fleet origin is between the axles, not halfway between the bumpers.
// Project the rolling shell onto its heading, crosswise axis and vertical.
function footprint(car) {
  const spec=car.spec ?? SPECS[bodyOf(car)],{width,length,height,front,end,mass}=spec;
  const fx=Math.sin(car.yaw),fz=Math.cos(car.yaw),offset=(front+end)/2;
  const c=Math.abs(Math.cos(car.roll ?? 0)),s=Math.abs(Math.sin(car.roll ?? 0));
  const p=Math.abs(Math.cos(car.pitch ?? 0)),q=Math.abs(Math.sin(car.pitch ?? 0));
  const h=(height*c+width*s)/2,halfY=h*p+length*q/2;
  const y=car.y+(car.lift ?? 0)+height/2;
  return {fx,fz,x:car.x+offset*fx,z:car.z+offset*fz,mass,
    halfWidth:(width*c+height*s)/2,halfLength:length*p/2+h*q,
    bottom:y-halfY,top:y+halfY};
}

const radius=(b,x,z)=>b.halfLength*Math.abs(x*b.fx+z*b.fz)+b.halfWidth*Math.abs(x*b.fz-z*b.fx);

// Separating axes of both vehicles. The normal points from a to b.
export function contact(a,b) {
  if ((a.x-b.x)**2+(a.z-b.z)**2>64) return null;
  const u=footprint(a),v=footprint(b);
  if (u.top<=v.bottom || v.top<=u.bottom) return null;
  const dx=v.x-u.x,dz=v.z-u.z;
  let depth=Infinity,nx,nz;
  for (const [x,z] of [[u.fx,u.fz],[u.fz,-u.fx],[v.fx,v.fz],[v.fz,-v.fx]]) {
    const d=dx*x+dz*z,overlap=radius(u,x,z)+radius(v,x,z)-Math.abs(d);
    if (overlap<=0) return null;
    if (overlap<depth) {
      const sign=d<0?-1:1;
      depth=overlap;nx=x*sign;nz=z*sign;
    }
  }
  const closing=(a.vx-(b.vx ?? 0))*nx+(a.vz-(b.vz ?? 0))*nz;
  const offset=(radius(u,nx,nz)-radius(v,nx,nz))/2;
  return {nx,nz,depth,closing,share:v.mass/(u.mass+v.mass),
    x:(u.x+v.x)/2+offset*nx,z:(u.z+v.z)/2+offset*nz,y:Math.max(u.bottom,v.bottom),
    above:u.bottom>v.bottom?a:b,vertical:Math.min(u.top-v.bottom,v.top-u.bottom)};
}
