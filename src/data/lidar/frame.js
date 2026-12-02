// Local metres (x east, z south) to and from Web Mercator. Over one tile the map is linear to within 2 mm.
import {toGeo} from '../geography.js';

const R=6378137;

export function mercatorFrame([w,n,e,s],origin) {
  const mercator=(x,z)=>{
    const [lat,lon]=toGeo(x,z,origin);
    return [lon*Math.PI/180*R,Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))*R];
  };
  const cx=(w+e)/2,cz=(n+s)/2,[mx,my]=mercator(cx,cz);
  const [mx1]=mercator(cx+128,cz),[,my1]=mercator(cx,cz+128);
  const kx=(mx1-mx)/128,kz=(my1-my)/128; // kz is negative: north is up in Mercator
  return {
    kx,kz,
    toX:mercatorX=>cx+(mercatorX-mx)/kx,
    toZ:mercatorY=>cz+(mercatorY-my)/kz,
    /** Mercator [west, south, east, north] of a local box. */
    box:([a,b,c,d])=>[mx+(a-cx)*kx,my+(d-cz)*kz,mx+(c-cx)*kx,my+(b-cz)*kz],
    center:toGeo(cx,cz,origin),
  };
}

export const grow=([w,n,e,s],pad)=>[w-pad,n-pad,e+pad,s+pad];
