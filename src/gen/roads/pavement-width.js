// How wide a street's pavement is, read twice. The infrared reading (network.js measureSides) finds where plants begin: it runs on past a
// walk poured to the kerb and over a dry verge. This one finds where the pavement's own colour ends: it stops short at shade, a patch or a
// parking lane of another age. Each goes wrong where the other does not, so a width is believed where the two agree.
import {samples} from '../../core/line.js';

const CELL=.25,FROM=2,TO=12.5,APART=12,RUN=4,AGREE=1.5;
const middle=list=>{const s=list.sort((a,b)=>a-b);return s[s.length>>1];};

/** Metres from the line to where the pavement's colour ends, [left, right], each null when it does not; null without a photograph. */
export function colourSides(points,imagery,blocked=null) {
  if (!imagery?.color) return null;
  const all=samples(points,4),rows=all.length>12?all.slice(3,-3):all,cols=Math.round(TO/CELL),c=[0,0,0],road=[[],[],[]];
  if (rows.length<5) return null;
  for (const p of rows) for (let o=-1.5;o<=1.5;o+=.5) if (imagery.color(p.x-p.dz*o,p.z+p.dx*o,c)) for (const k of [0,1,2]) road[k].push(c[k]);
  if (road[0].length<20) return null;
  const [r,g,b]=road.map(middle),light=(r+g+b)/3,green=g-(r+b)/2,warm=r-b;
  return [-1,1].map(side=>{
    const limit=blocked?rows.map(p=>blocked(p,side)):null;
    let run=0;
    for (let j=Math.round(FROM/CELL);j<=cols;j++) {
      const d=j*CELL,seen=[[],[],[]];
      for (const [i,p] of rows.entries()) {
        if (limit && d>limit[i] || !imagery.color(p.x-p.dz*d*side,p.z+p.dx*d*side,c)) continue;
        // A shadow says nothing of what it lies on.
        if ((c[0]+c[1]+c[2])/3<light*.72) continue;
        for (const k of [0,1,2]) seen[k].push(c[k]);
      }
      if (seen[0].length<Math.max(4,rows.length*.2)) {run=0;continue;}
      const [R,G,B]=seen.map(middle),off=Math.max(Math.abs((R+G+B)/3-light),2*Math.abs(G-(R+B)/2-green),Math.abs(R-B-warm));
      run=off>APART?run+1:0;
      if (run===RUN) return d-(RUN-1)*CELL-CELL/2;
    }
    return null;
  });
}

/**
 * Half the pavement of a two-way street, kerb to kerb, or null where the photograph is no sure witness. planted: the infrared reading of it
 * (metres, null when no plants line the street: then colour alone tells, as in a desert town).
 */
export function pavementHalf(points,imagery,planted,blocked=null) {
  const sides=colourSides(points,imagery,blocked);
  if (!sides || sides[0]==null || sides[1]==null) return null;
  const colour=(sides[0]+sides[1])/2;
  if (planted==null) {
    // No plants found is an answer only where none grow: under trees the reading found nothing for want of light.
    const v=[];
    for (const p of samples(points,8)) for (const [k,side] of [-1,1].entries()) for (const o of [1.5,3]) {
      const d=(sides[k]+o)*side,n=imagery.ndvi(p.x-p.dz*d,p.z+p.dx*d);
      if (n!=null) v.push(n);
    }
    return v.length && middle(v)<.08?colour:null;
  }
  return Math.abs(colour-planted)<=AGREE?(colour+planted)/2:null;
}
