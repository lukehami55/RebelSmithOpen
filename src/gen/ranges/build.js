// Assemble: the hitting-bay building of a golf venue and the netting of ranges. Worker-safe; generated meshes that follow the
// mapped footprint and the outfield outline. Bays face +v of the venue frame (the outfield).
import {Fabric,PATTERN} from '../recreation/builder.js';
import {linear} from '../recreation/palette.js';
import earcut from 'earcut';
import {grow,insideShape,ringDistance} from '../recreation/geometry.js';
import {DEPTH} from './read.js';

const dim=c=>linear(c).map(v=>v*.62);
const WALL=dim('#d8d5ce'),GLASS=dim('#2b3640'),STEEL=dim('#3a3f44'),SLAB=dim('#a9a59b'),ACCENT=dim('#1f4f8f'),PANEL=dim('#4a5056'),WHITE=dim('#eeeeea'),POLE=dim('#6c7276');
const LIT=dim('#fff1d6'),HEAT=dim('#ff7a3c'),SIGN=dim('#f4f4ee');
const LEVEL=4.6,ROOF=13.8;

/** A shape stood up from y0 to y1 above ground level g: walls round every ring and a lid. Tiles draw what lies in them, by edge midpoints. */
function extrude(build,shape,g,y0,y1,colour,pattern,own,{fade=1400,lid=true,walls=true}={}) {
  if (walls) for (const ring of [shape.outer,...(shape.holes ?? [])]) for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (l<.05 || !own((a[0]+b[0])/2,(a[1]+b[1])/2)) continue;
    // Each wall faces out of the shape, whichever way its ring runs.
    const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l,out=!insideShape(mx+nx*.05,mz+nz*.05,shape);
    if (out) build.quad([b[0],g+y0,b[1]],[a[0],g+y0,a[1]],[a[0],g+y1,a[1]],[b[0],g+y1,b[1]],[[l,y0],[0,y0],[0,y1],[l,y1]],colour,pattern,fade);
    else build.quad([a[0],g+y0,a[1]],[b[0],g+y0,b[1]],[b[0],g+y1,b[1]],[a[0],g+y1,a[1]],[[0,y0],[l,y0],[l,y1],[0,y1]],colour,pattern,fade);
  }
  if (!lid) return;
  const flat=[],holes=[];
  for (const ring of [shape.outer,...(shape.holes ?? [])]) {if (ring!==shape.outer) holes.push(flat.length/2);for (const p of ring) flat.push(p[0],p[1]);}
  const tri=earcut(flat,holes);
  for (let k=0;k<tri.length;k+=3) {
    const P=[tri[k],tri[k+1],tri[k+2]].map(q=>[flat[q*2],flat[q*2+1]]),mx=(P[0][0]+P[1][0]+P[2][0])/3,mz=(P[0][1]+P[1][1]+P[2][1])/3;
    if (!own(mx,mz)) continue;
    const o=build.count,cross=(P[1][0]-P[0][0])*(P[2][1]-P[0][1])-(P[1][1]-P[0][1])*(P[2][0]-P[0][0]);
    for (const q of P) build.vertex([q[0],g+y1,q[1]],[0,1,0],colour,q[0],q[1],pattern===PATTERN.stucco?0:pattern,fade);
    if (cross<0) build.i.push(o,o+1,o+2);else build.i.push(o,o+2,o+1);
  }
}

export function buildVenue(v,{build,tile,own,id}) {
  const L=v.layout,g=tile.height(...v.building.outer[0]),fade=1400;
  const box=(x,z,tx,tz,hu,hv,y0,y1,c,p=PATTERN.plain,o={})=>{if (own(x,z)) build.box(x,z,tx,tz,hu,hv,g+y0,g+y1,c,p,{fade,...o});};
  // The closed back: kitchen, lounges, the entry, as tall as the bays.
  build.mark(`${id}:body`);
  for (const q of L.back) extrude(build,q,g,-.3,ROOF+.8,WALL,PATTERN.stucco,own);
  // Its outer walls: a band of glass along each upper floor between piers, a dark base course.
  const outline=v.building.outer;
  for (const q of L.back) for (let i=0;i<q.outer.length;i++) {
    const a=q.outer[i],b=q.outer[(i+1)%q.outer.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
    if (l<6 || ringDistance(mx,mz,outline)>.3) continue;
    let nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l;
    if (insideShape(mx+nx*.4,mz+nz*.4,{outer:outline,holes:[]})) {nx=-nx;nz=-nz;}
    const tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l,bays=Math.max(1,Math.round((l-2)/7.5)),w=(l-2)/bays;
    for (let k=0;k<bays;k++) {
      const c=-l/2+1+(k+.5)*w,x=mx+tx*c+nx*.06,z=mz+tz*c+nz*.06;
      for (const y of [LEVEL+1.1,LEVEL*2+1.1]) box(x,z,tx,tz,w/2-.6,.05,y,y+2.3,GLASS,PATTERN.plain,{top:false});
    }
    box(mx+nx*.05,mz+nz*.05,tx,tz,l/2,.05,-.3,.6,PANEL,PATTERN.stone,{top:false});
  }
  // The bays: two floors and a roof over the strip, the roof running out over the front.
  for (const q of L.strip) {
    for (const y of [LEVEL,LEVEL*2]) extrude(build,q,g,y-.35,y,SLAB,PATTERN.stone,own);
    for (const r of grow(q,1.2,{round:false})) extrude(build,r,g,ROOF,ROOF+.45,SLAB,PATTERN.plain,own);
  }
  build.mark(null);
  // Bay by bay along the front: glass at the back of each bay, a divider wall to one side, a column every third bay, rails above.
  L.bays.forEach((b,k)=>{
    build.mark(`${id}:bay${k}`);
    const back=[b.x+b.nx*DEPTH,b.z+b.nz*DEPTH],side=[b.x-b.tx*2.3+b.nx*(DEPTH/2+.5),b.z-b.tz*2.3+b.nz*(DEPTH/2+.5)];
    for (let l=0;l<3;l++) {
      box(back[0],back[1],b.tx,b.tz,2.32,.04,l*LEVEL,l*LEVEL+LEVEL-.35,GLASS,PATTERN.plain,{top:false});
      // A light panel in each bay's ceiling, and the heater beside it.
      const top=l<2?(l+1)*LEVEL-.36:ROOF-.02,mid=[b.x+b.nx*2.6,b.z+b.nz*2.6];
      box(mid[0],mid[1],b.tx,b.tz,1.4,.7,top-.06,top,LIT,PATTERN.lit,{top:false,bottom:true});
      box(b.x+b.nx*.9,b.z+b.nz*.9,b.tx,b.tz,.9,.12,top-.2,top,HEAT,PATTERN.lit,{top:false,bottom:true});
      box(side[0],side[1],b.nx,b.nz,DEPTH/2-1,.04,l*LEVEL,l*LEVEL+2.7,PANEL,PATTERN.vinyl);
      if (l) {const p=(s,h)=>[b.x-b.tx*2.3*s-b.nx*.2,g+l*LEVEL+h,b.z-b.tz*2.3*s-b.nz*.2];if (own(b.x,b.z)) {build.bar(p(1,1.05),p(-1,1.05),.03,STEEL,PATTERN.metal,fade);build.bar(p(1,.55),p(-1,.55),.02,STEEL,PATTERN.metal,fade);}}
    }
    if (k%3===0) box(b.x-b.tx*2.3+b.nx*.3,b.z-b.tz*2.3+b.nz*.3,b.tx,b.tz,.18,.18,-.2,ROOF,STEEL,PATTERN.metal);
    // A band of the venue's colour along the roof's edge.
    box(b.x-b.nx*1.15,b.z-b.nz*1.15,b.tx,b.tz,2.32,.06,ROOF-.5,ROOF+.6,ACCENT,PATTERN.metal,{top:false});
  });
  // The entry: a glass front under a canopy, and a plate of the venue's colours standing on the roof above it, lit at night;
  // no lettering of anyone's.
  if (L.entry) {
    const e=L.entry,tx=-e.nz,tz=e.nx,w=Math.min(7,e.l/2-1),[x,z]=[e.x+e.nx*.2,e.z+e.nz*.2];
    build.mark(`${id}:sign`);
    box(x,z,tx,tz,w,.12,-.2,LEVEL-.4,GLASS,PATTERN.plain,{top:false});
    box(x+e.nx*1.8,z+e.nz*1.8,tx,tz,w+1,1.8,LEVEL-.4,LEVEL,SLAB,PATTERN.metal);
    box(x+e.nx*1.8,z+e.nz*1.8,tx,tz,w+.8,1.6,LEVEL-.46,LEVEL-.4,LIT,PATTERN.lit,{top:false,bottom:true});
    for (const s of [-1,1]) box(x+tx*s*(w+.6)+e.nx*3.4,z+tz*s*(w+.6)+e.nz*3.4,tx,tz,.12,.12,-.2,LEVEL-.4,STEEL,PATTERN.metal);
    box(x-e.nx*.3,z-e.nz*.3,tx,tz,w,.15,ROOF+.8,ROOF+5,ACCENT,PATTERN.metal);
    for (const d of [-.13,-.47]) for (let k=0;k<5;k++) box(x+tx*(k-2)*w*.33+e.nx*d,z+tz*(k-2)*w*.33+e.nz*d,tx,tz,w*.11,.04,ROOF+2,ROOF+4.2,SIGN,PATTERN.lit);
  }
  build.mark(null);
}

/** Solids of the bay building: the closed back, and each floor as a slab off the ground. */
export function venueSolids(v) {
  const L=v.layout,out=[];
  L.back.forEach((q,k)=>out.push({ring:q.outer,h:ROOF+.8,material:'concrete',id:`body${k}`}));
  L.strip.forEach((q,k)=>{for (const [j,y] of [LEVEL,LEVEL*2,ROOF].entries()) out.push({ring:q.outer,h:y+.45,lift:y-.35,material:'concrete',id:`floor${k}-${j}`});});
  L.bays.forEach((b,k)=>{if (k%3===0) {const x=b.x-b.tx*2.3+b.nx*.3,z=b.z-b.tz*2.3+b.nz*.3;out.push({ring:[[x-.2,z-.2],[x+.2,z-.2],[x+.2,z+.2],[x-.2,z+.2]],h:ROOF,material:'metal',id:`column${k}`});}});
  return out;
}

/**
 * Netting between poles: [{a,b,ha,hb}]. Hung from a cable that sags between poles, to the ground, with a rope along the foot.
 * Its own packet, kept out to the far edge of the tiles (far): forty metres of net is seen from a long way off.
 */
export function netRun(spans,{build,tile,own,id,far=false}) {
  const fabric=new Fabric();
  for (const [k,s] of spans.entries()) {
    const mx=(s.a[0]+s.b[0])/2,mz=(s.a[1]+s.b[1])/2;
    if (!own(mx,mz)) continue;
    const ya=tile.height(...s.a),yb=tile.height(...s.b),l=Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1]),steps=Math.max(2,Math.round(l/8));
    fabric.mark(`${id}:net${k}`);
    for (let i=0;i<steps;i++) {
      const t0=i/steps,t1=(i+1)/steps,p=t=>[s.a[0]+(s.b[0]-s.a[0])*t,s.a[1]+(s.b[1]-s.a[1])*t],sag=t=>Math.sin(Math.PI*t)*l*.025;
      const [x0,z0]=p(t0),[x1,z1]=p(t1),g0=ya+(yb-ya)*t0,g1=ya+(yb-ya)*t1,h0=s.ha+(s.hb-s.ha)*t0-sag(t0),h1=s.ha+(s.hb-s.ha)*t1-sag(t1);
      fabric.quad([x0,g0+.05,z0],[x1,g1+.05,z1],[x1,g1+h1,z1],[x0,g0+h0,z0],[[t0*l,0],[t1*l,0],[t1*l,h1],[t0*l,h0]],7);
      build.bar([x0,g0+h0,z0],[x1,g1+h1,z1],.025,POLE,PATTERN.metal,far?1400:900);
      build.bar([x0,g0+.12,z0],[x1,g1+.12,z1],.02,POLE,PATTERN.metal,600);
    }
    fabric.mark(null);
  }
  return fabric.packet(far?2600:1200);
}
