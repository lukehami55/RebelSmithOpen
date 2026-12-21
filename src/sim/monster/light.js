// The hour of the fight. The monster is seen against the sky, coming at the player: with the sun behind it, it is a black shape. So
// the hour is the one whose sun stands over the player's shoulder for the way it comes, low enough to model it.
import {sunAt} from '../../render/sky.js';
import {SUMMER} from '../../render/season.js';

const OFF=50,HIGH=30; // degrees: how far to one side of the player the sun does best, and how high

/** path: [[lat,lon],…] as the monster walks it. */
export function hourFor(path,phase=SUMMER) {
  const [a,b]=[path[0],path.at(-1)],lat=(a[0]+b[0])/2;
  const heading=Math.atan2((b[1]-a[1])*Math.cos(lat*Math.PI/180),b[0]-a[0])*180/Math.PI;
  let best=10,least=Infinity;
  for (let hour=7;hour<=19.5;hour+=.25) {
    const s=sunAt(hour,lat,phase),off=Math.abs(((s.azimuth-heading)%360+540)%360-180);
    if (s.elevation<15) continue;
    const worse=Math.abs(off-OFF)+Math.abs(s.elevation-HIGH)*(s.elevation>HIGH?.9:1.6);
    if (worse<least) {least=worse;best=hour;}
  }
  return best;
}
