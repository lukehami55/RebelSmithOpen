// Assemble: fence runs to geometry. Tiles own each panel and post by position.
import {COLOURS,PATTERN} from './builder.js';
import {laneNear} from '../roads/indoors.js';

const FADE={chain:360,backstop:480,cage:300,wood:420,vinyl:420,picket:240,block:520,iron:260,rail:300};
const rand=(x,z)=>{const s=Math.sin(x*12.9898+z*78.233)*43758.5453;return s-Math.floor(s);};

const lanes=new WeakMap();
/** No fence of any kind crosses a lane or a drive, whoever planned it. */
function clearOfLanes(run,tile) {
  if (!tile.network) return run;
  if (!lanes.has(tile.network)) lanes.set(tile.network,laneNear(tile.network,tile.bounds));
  const lane=lanes.get(tile.network),spans=run.spans.map((s,k)=>({...s,k:s.k ?? k})).filter(({a,b})=>![.04,.28,.5,.72,.96].some(t=>{
    const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
    return lane(x,z) || /road|driveway|water|parking/.test(tile.surfaceAt?.(x,z) ?? '');
  }));
  if (spans.length===run.spans.length) return run;
  const on=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.02;
  return {...run,spans,posts:run.posts.filter(p=>spans.some(s=>on(s.a,p) || on(s.b,p)))};
}
/** run from fence.js. collide(ring,y0,y1) is called per panel. */
/** whole: this tile builds all of it, panels past its edge too. */
export function buildFence(asked,{build,fabric,tile,whole=false,collide=()=>{},heightAt=tile.height,id=''}) {
  const run=clearOfLanes(asked,tile);
  const {style,height:H,colour}=run,fade=FADE[style] ?? 300,[w,n,e,s]=tile.bounds,own=(x,z)=>whole || x>=w && x<e && z>=n && z<s;
  const paint=COLOURS[colour] ?? COLOURS.galv,y=(x,z)=>heightAt(x,z);
  const chain=style==='chain' || style==='backstop' || style==='cage';
  const spanAt=(x,z)=>{const k=run.spans.findIndex(q=>Math.hypot(q.a[0]-x,q.a[1]-z)<.03);const q=k<0?run.spans.findIndex(s=>Math.hypot(s.b[0]-x,s.b[1]-z)<.03):k;return run.spans[q]?.k ?? q;};
  // A hood angled toward home plate catches high fouls. The inward
  // projection is identical at shared posts, even across a tile edge.
  const hood=style==='backstop' && run.home?([x,h,z])=>{
    const dx=run.home[0]-x,dz=run.home[1]-z,k=1.25/Math.max(2,Math.hypot(dx,dz));
    return [x+dx*k,h+.92,z+dz*k];
  }:null;
  for (const [x,z,terminal] of run.posts) {
    if (!own(x,z)) continue;
    if (id) build.mark(`${id}:${spanAt(x,z)}`);
    const g=y(x,z);
    if (hood) build.bar([x,g+H,z],hood([x,g+H,z]),.035,paint,PATTERN.metal,fade);
    if (chain) post(build,x,z,g-.2,g+H+.06,terminal?.042:.03,paint,fade);
    else if (style==='wood') {if (terminal) build.box(x,z,1,0,.06,.06,g-.2,g+H+.03,COLOURS.brown,PATTERN.timber,{fade});}
    else if (style==='vinyl') {build.box(x,z,1,0,.065,.065,g-.2,g+H+.08,COLOURS.white,PATTERN.plain,{fade});build.box(x,z,1,0,.08,.08,g+H+.08,g+H+.11,COLOURS.white,PATTERN.plain,{fade});}
    else if (style==='picket') build.box(x,z,1,0,.05,.05,g-.2,g+H+.1,COLOURS.white,PATTERN.plain,{fade});
    else if (style==='iron') {build.box(x,z,1,0,.03,.03,g-.2,g+H+.05,paint,PATTERN.plain,{fade});}
    else if (style==='rail') build.box(x,z,1,0,.07,.07,g-.2,g+H,COLOURS.weathered,PATTERN.timber,{fade});
    else if (style==='block' && terminal) build.box(x,z,1,0,.16,.16,g-.3,g+H+.12,paint,PATTERN.block,{fade});
  }
  for (const [order,{a,b,s:along,k}] of run.spans.entries()) {
    const index=k ?? order;
    const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
    if (!own(mx,mz)) continue;
    if (id) {build.mark(`${id}:${index}`);fabric.mark(`${id}:${index}`);}
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,ya=y(...a),yb=y(...b),A=h=>[a[0],ya+h,a[1]],B=h=>[b[0],yb+h,b[1]];
    if (chain) {
      if (hood) {
        const a=hood(A(H)),b=hood(B(H));
        build.bar(a,b,.026,paint,PATTERN.metal,fade);
        fabric.quad(A(H),B(H),b,a,[[along,H],[along+l,H],[along+l,H+1.55],[along,H+1.55]],0);
      }
      build.bar(A(H),B(H),.024,paint,PATTERN.metal,fade);
      if (H>2.8) build.bar(A(H*.5),B(H*.5),.02,paint,PATTERN.metal,fade*.8);
      if (H>2) build.bar(A(.08),B(.08),.018,paint,PATTERN.metal,fade*.6);
      fabric.quad(A(.04),B(.04),B(H),A(H),[[along,0],[along+l,0],[along+l,H],[along,H]],style==='cage'?3:colour==='black'?4:0);
    } else if (style==='wood' || style==='vinyl') {
      // Panels step: level across each span, sitting just off the higher end.
      const g=Math.max(ya,yb)-Math.min(.12,Math.abs(ya-yb)),low=Math.min(ya,yb)-.12,tone=style==='wood'?shade(COLOURS[colour] ?? COLOURS.cedar,.86+.28*rand(Math.round(mx),Math.round(mz))):COLOURS.white,code=style==='wood'?PATTERN.boards:PATTERN.vinyl;
      build.slab(mx,mz,ux,uz,l/2,.011,low,g+H,tone,code,fade,along);
      if (style==='wood') {
        build.slab(mx,mz,ux,uz,l/2,.035,g+H,g+H+.035,shade(tone,.9),PATTERN.plain,fade,0,true);
        for (const h of [.3,H-.3]) build.slab(mx-uz*.03,mz+ux*.03,ux,uz,l/2,.022,g+h-.045,g+h+.045,shade(tone,.85),PATTERN.plain,fade*.5);
      } else for (const h of [.12,H]) build.slab(mx,mz,ux,uz,l/2,.03,g+h-.07,g+h+.07,tone,PATTERN.plain,fade,0,h===H);
    } else if (style==='picket') {
      const g=(ya+yb)/2,n2=Math.max(4,Math.round(l/.15));
      for (const h of [.25,.8]) build.box(mx,mz,ux,uz,l/2,.018,g+h-.04,g+h+.04,COLOURS.white,PATTERN.plain,{fade});
      for (let k=0;k<n2;k++) {
        const t=(k+.5)/n2,x=a[0]+(b[0]-a[0])*t-uz*.03,z=a[1]+(b[1]-a[1])*t+ux*.03,p=(u,h)=>[x+ux*u,ya+(yb-ya)*t+h,z+uz*u];
        for (const q of [1,-1]) build.quad(...(q>0?[p(-.042,.06),p(.042,.06),p(.042,H-.06),p(-.042,H-.06)]:[p(.042,.06),p(-.042,.06),p(-.042,H-.06),p(.042,H-.06)]),[[0,0],[.08,0],[.08,1],[0,1]],COLOURS.white,PATTERN.plain,fade);
      }
    } else if (style==='iron') {
      for (const h of [.12,H-.12]) build.bar(A(h),B(h),.016,paint,PATTERN.plain,fade);
      fabric.quad(A(.05),B(.05),B(H),A(H),[[along,0],[along+l,0],[along+l,H],[along,H]],6);
    } else if (style==='rail') {
      for (const h of [.4,.75,1.05]) build.bar(A(h),B(h),.05,COLOURS.weathered,PATTERN.timber,fade);
    } else if (style==='block') {
      const g=Math.round(Math.max(ya,yb)*5)/5,low=Math.min(ya,yb)-.3,brick=/brick/.test(colour);
      build.slab(mx,mz,ux,uz,l/2,.1,low,g+H,paint,colour==='stucco'?PATTERN.stucco:PATTERN.block,fade,along*(brick?2:1),false,brick?2:1,brick?3:1); // a brick is half a block long and a third as high
      build.slab(mx,mz,ux,uz,l/2+.02,.13,g+H,g+H+.07,shade(paint,.92),PATTERN.plain,fade,0,true);
    }
    const t=chain?.04:.08,ring=[[a[0]-uz*t,a[1]+ux*t],[b[0]-uz*t,b[1]+ux*t],[b[0]+uz*t,b[1]-ux*t],[a[0]+uz*t,a[1]-ux*t]];
    collide(ring,Math.min(ya,yb)-.3,Math.max(ya,yb)+H,id?`${id}:${index}`:undefined);
  }
  if (id) {build.mark(null);fabric.mark(null);}
}
const shade=(c,k)=>c.map(v=>v*k);

function post(build,x,z,y0,y1,r,colour,fade) {
  // Six-sided pipe with a cap.
  const n=6,ring=k=>{const a=k/n*Math.PI*2;return [Math.cos(a),Math.sin(a)];};
  for (let k=0;k<n;k++) {
    const p=ring(k),q=ring(k+1),o=build.count;
    for (const [d,y] of [[p,y0],[q,y0],[q,y1],[p,y1]]) build.vertex([x+d[0]*r,y,z+d[1]*r],[d[0],0,d[1]],colour,0,y-y0,PATTERN.metal,fade);
    build.i.push(o,o+2,o+1,o,o+3,o+2);
  }
}
export {post};
