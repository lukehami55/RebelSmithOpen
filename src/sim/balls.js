// Which ball is played with: chosen on the setup, or before it by a launcher that says so in the address.
import {PROJECTILES} from './projectiles.js';
import {withinUsCoverage} from '../data/geography.js';

/** What was chosen before the game was fetched (first.js). */
export const early={ball:null};

const NAMES={golf:'Golf',frisbee:'Frisbee',football:'Football',soccer:'Soccer',beanbag:'Bean Bag'};
export const BALLS=Object.entries(NAMES).filter(([id])=>Object.hasOwn(PROJECTILES,id)).map(([id,name])=>({id,name,picture:`setup/ball-${id}`}));
/** A launcher from before there were cards for the ball has chosen it itself; one that leaves it to the page sets rebelsmith.balls. */
export const offered=()=>Boolean(globalThis.rebelsmith?.balls) || !globalThis.chrome?.webview;
/** The launcher sets its tracker for the ball. */
export const tellBall=id=>{if (globalThis.rebelsmith?.balls) globalThis.chrome?.webview?.postMessage(`rs:ball:${id}`);};

const spot=p=>[p.lat.toFixed(6),p.lon.toFixed(6),encodeURIComponent(p.name ?? '')].join();
/** The address at which this ball starts at once from these pins. They stand behind the #, so that they are never sent anywhere. */
export function addressOf(ball,{start,target}) {
  const url=new URL(location.href);
  url.searchParams.set('projectile',ball);url.searchParams.delete('at');
  url.hash=`go=${[start,target].filter(Boolean).map(spot).join(';')}`;
  return url.href;
}
/** The pins such an address holds, once: {start,target}, or null. */
export function pinsFrom(hash) {
  if (!hash.startsWith('#go=')) return null;
  const [start,target=null]=hash.slice(4).split(';').map(text=>{
    const [lat,lon,name='']=text.split(',');
    return {lat:Number(lat || NaN),lon:Number(lon || NaN),name:decodeURIComponent(name) || null};
  });
  return [start,target].every(p=>!p || withinUsCoverage(p.lat,p.lon))?{start,target}:null;
}
