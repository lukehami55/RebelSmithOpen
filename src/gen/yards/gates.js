// Gate leaves of lot-line fences: a gate reads as a gate, hung on its post and standing open into the yard it serves.
import {COLOURS,PATTERN} from '../recreation/builder.js';

const OPEN=1.2;
/** The leaf of a gate g {a,b,swing?} of run, as a hinge point, unit direction and length. Pure. */
export function leafOf(g) {
  const dx=g.b[0]-g.a[0],dz=g.b[1]-g.a[1],l=Math.hypot(dx,dz) || 1,ux=dx/l,uz=dz/l;
  const [sx,sz]=g.swing ?? [-uz,ux],side=Math.sign(-uz*sx+ux*sz) || 1,c=Math.cos(OPEN),s=Math.sin(OPEN)*side;
  return {x:g.a[0]+ux*.04,z:g.a[1]+uz*.04,ux:ux*c-uz*s,uz:uz*c+ux*s,length:Math.max(.5,l-.1)};
}

/** -> collider footprints [{ring,h,material,id}] for the leaves it built. */
export function buildGates(run,{build,tile,own},id) {
  const solids=[],H=Math.min(run.height,1.83),wood=COLOURS[run.colour] ?? COLOURS.cedar,fade=300;
  for (const [k,g] of run.gates.entries()) {
    if (run.style==='chain' || g.open) continue;
    const {x,z,ux,uz,length:L}=leafOf(g),mx=x+ux*L/2,mz=z+uz*L/2;
    if (!own(mx,mz)) continue;
    const y=tile.height(x,z),p=(t,h)=>[x+ux*t,y+h,z+uz*t];
    if (run.style==='wood' || run.style==='block') {
      build.slab(mx,mz,ux,uz,L/2,.012,y+.06,y+H-.04,wood,PATTERN.boards,fade);
      // Ledges and a brace on the yard face: the brace climbs away from the hinge.
      const nx=-uz*.03,nz=ux*.03,q=(t,h)=>[x+ux*t+nx,y+h,z+uz*t+nz];
      for (const h of [.28,H-.3]) build.bar(q(.05,h),q(L-.05,h),.035,wood.map(v=>v*.86),PATTERN.timber,fade);
      build.bar(q(.08,.3),q(L-.08,H-.32),.03,wood.map(v=>v*.86),PATTERN.timber,fade);
    } else if (run.style==='vinyl') {
      build.slab(mx,mz,ux,uz,L/2,.02,y+.08,y+H-.05,COLOURS.white,PATTERN.vinyl,fade);
      for (const h of [.1,H-.06]) build.slab(mx,mz,ux,uz,L/2,.03,y+h-.06,y+h+.06,COLOURS.white,PATTERN.plain,fade,0,h>.5);
    } else if (run.style==='picket' || run.style==='iron') {
      const white=run.style==='picket',c=white?COLOURS.white:COLOURS[run.colour] ?? COLOURS.black,r=white?.035:.012,step=white?.15:.12;
      for (const h of white?[.25,.8]:[.12,H-.12]) build.bar(p(0,h),p(L,h),white?.02:.016,c,PATTERN.plain,fade);
      for (let t=step/2;t<L;t+=step) build.bar(p(t,.06),p(t,(white?run.height:H)-.04),r,c,PATTERN.plain,fade);
    } else if (run.style==='rail') {
      for (const h of [.35,.65,.95]) build.bar(p(0,h),p(L,h),.04,COLOURS.weathered,PATTERN.timber,fade);
      build.bar(p(.05,.35),p(L-.05,.95),.035,COLOURS.weathered,PATTERN.timber,fade);
    } else continue;
    const t=.05,ring=[[x-uz*t,z+ux*t],[x+ux*L-uz*t,z+uz*L+ux*t],[x+ux*L+uz*t,z+uz*L-ux*t],[x+uz*t,z-ux*t]];
    solids.push({ring,h:H,material:run.style==='iron'?'metal':'wood',id:`${id}:gate${k}`});
  }
  return solids;
}
