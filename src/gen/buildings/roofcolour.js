// Strong colour in a roof as seen from above. Evidence only: it picks palette entries.
import {inside} from './poly.js';
import {linear,nearest,ROOFS,rgb} from './palette.js';

const COOL={2:['#3f5a4c','#2f6b4a','#6f8f7a'],3:['#3f5a4c','#5f8a8c','#55626b','#7c9bb8'],4:['#34599c','#4a6f9c','#55626b','#7c9bb8','#6a8fb0']};
/** The painted metal nearest to a seen tint; a washed-out blue is still a blue. */
export const paintOf=tint=>nearest(tint.cool?COOL[tint.hue].map(rgb):ROOFS.seam,tint.colour);

/**
 * -> {share, colour (linear, of the strongly coloured part), clear} or null without imagery.
 * clear: enough of the roof was seen to say that a colour is absent.
 */
export function roofTint(tile,ring,box) {
  const im=tile.imagery;
  if (!im) return null;
  const step=Math.max(.8,Math.sqrt((box[2]-box[0])*(box[3]-box[1])/420)),c=[0,0,0],strong=new Map();
  let seen=0,all=0;
  for (let z=box[1]+step/2;z<box[3];z+=step) for (let x=box[0]+step/2;x<box[2];x+=step) {
    if (!inside(x,z,ring)) continue;
    all++;
    const n=im.ndvi(x,z);
    if (n!==null && n>.16 || !im.color(x,z,c)) continue;
    seen++;
    const m=Math.max(...c),d=m-Math.min(...c);
    if (d<24 || d<m*.13) continue;
    // Hue sextants, offset so that blue, red and green each fall inside one.
    const h=(((m===c[0]?(c[1]-c[2])/d:m===c[1]?2+(c[2]-c[0])/d:4+(c[0]-c[1])/d)*60+390)%360)/60|0,q=strong.get(h) ?? [0,0,0,0];
    // Weathered red and tan are ordinary; blue and green are paint even when the sun washes them out.
    if ((h<2 || h>4) && (d<34 || d<m*.2)) continue;
    q[0]+=c[0];q[1]+=c[1];q[2]+=c[2];q[3]++;
    strong.set(h,q);
  }
  if (seen<12 || seen<all*.35) return null;
  const [hue,best]=[...strong].sort((a,b)=>b[1][3]-a[1][3])[0] ?? [];
  return {share:best?best[3]/seen:0,hue,cool:hue>=2 && hue<=4,colour:best?best.slice(0,3).map(v=>linear(v/best[3]/255)):null,clear:seen>all*.75};
}
