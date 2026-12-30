// A distant building on its own outline rather than as one box: its walls edge by edge, its roof, and what stands on that. Pure.
import earcut from 'earcut';

const area=ring=>ring.reduce((s,[x,z],i)=>{const [p,q]=ring[(i+1)%ring.length];return s+x*q-p*z;},0)/2;
/** Points nearer than this to the line of their neighbours, metres, are left out: nobody sees them from half a kilometre. */
const SLIGHT=.6,MOST=48;
function plainer(ring) {
  const out=ring.filter(([x,z],i)=>{const [p,q]=ring[(i+1)%ring.length];return Math.hypot(p-x,q-z)>.05;});
  for (let i=0;i<out.length && out.length>4;) {
    const [ax,az]=out[(i+out.length-1)%out.length],[x,z]=out[i],[bx,bz]=out[(i+1)%out.length],l=Math.hypot(bx-ax,bz-az);
    if (l>.05 && Math.abs((bx-ax)*(z-az)-(bz-az)*(x-ax))/l<SLIGHT) out.splice(i,1);else i++;
  }
  return out;
}
export function within([x,z],ring) {
  let on=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const [ax,az]=ring[j],[bx,bz]=ring[i];if (az>z!==bz>z && x<(bx-ax)*(z-az)/(bz-az)+ax) on=!on;}
  return on;
}

/** {rings, walls: [[from,to]…] each seen from outside, roof: [[a,b,c]…] seen from above}, or null: too fine or broken an outline. */
export function outlined({outer,holes=[]}) {
  const rings=[outer,...(holes ?? []).filter(h=>Math.abs(area(h))>60)].map(plainer).filter(r=>r.length>2);
  if (!rings.length || rings.reduce((n,r)=>n+r.length,0)>MOST || Math.abs(area(rings[0]))<100) return null;
  // Outside to the same hand all the way round, a court's walls turned inward.
  rings.forEach((r,i)=>{if (area(r)>0===i>0) r.reverse();});
  const flat=rings.flat(),starts=[];let n=0;
  for (const r of rings.slice(0,-1)) starts.push(n+=r.length);
  const tri=earcut(flat.flat(),starts,2),roof=[];
  for (let i=0;i<tri.length;i+=3) {const t=[flat[tri[i]],flat[tri[i+1]],flat[tri[i+2]]];roof.push(area(t)>0?t.reverse():t);}
  // A ring that crosses itself is not closed by its triangles.
  const whole=rings.reduce((s,r,i)=>s+(i?-1:1)*Math.abs(area(r)),0),got=roof.reduce((s,t)=>s+Math.abs(area(t)),0);
  if (Math.abs(got-whole)>whole*.03) return null;
  return {rings,walls:rings.flatMap(r=>r.map((p,i)=>[p,r[(i+1)%r.length]])),roof};
}

const DUCT=[[.34,.34,.33],[.22,.22,.22],[.42,.41,.39]];
/** The lifts' and fans' housings on a flat roof: [{x,z,u,v half sizes along and across its long side,h,tone or null for the wall's own}]. h: how high the roof is. */
export function rooftop(b,{rings},h,seed) {
  const [ring,...courts]=rings,[x0,z0,x1,z1]=b.box,out=[],big=b.area,free=(x,z,r)=>[[0,0],[r,r],[-r,r],[r,-r],[-r,-r]].every(([a,c])=>within([x+a,z+c],ring) && !courts.some(q=>within([x+a,z+c],q)));
  const roll=k=>((Math.imul(seed ^ k*0x9e3779b1,0x2c1b3c6d)>>>8)%1000)/1000,add=(x,z,u,v,high,tone)=>{
    const r=Math.max(u,v)*1.1+.8;
    if (free(x,z,r) && !out.some(q=>Math.hypot(q.x-x,q.z-z)<Math.max(q.u,q.v)+r)) {out.push({x,z,u,v,h:high,tone});return true;}
    return false;
  };
  if (h>11 && big>240) {
    const s=Math.min(11,Math.sqrt(big)*(.13+.05*roll(1)));
    for (let k=0;k<7;k++) if (add((x0+x1)/2+(roll(20+k)-.5)*(x1-x0)*k*.12,(z0+z1)/2+(roll(40+k)-.5)*(z1-z0)*k*.12,s,s*(.55+.3*roll(2)),h>60?5.5:3.4,null)) break;
  }
  const units=Math.min(5,Math.floor(big/450)+(big>300?1:0));
  for (let k=0,n=0;k<units*3 && n<units;k++) if (add(x0+(x1-x0)*(.1+.8*roll(60+k)),z0+(z1-z0)*(.1+.8*roll(90+k)),1.1+1.1*roll(120+k),.9+.5*roll(150+k),1.3+.8*roll(180+k),DUCT[k%3])) n++;
  return out;
}
