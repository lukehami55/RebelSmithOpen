// Farm fences to geometry: posts set by hand, wire as one sheet a panel (patterns 8 and 9 of the netting material, whose strands fade to an
// even veil before they are too thin to draw), rails and tube gates. Each panel is a thing of its own and gives way to a car.
import {PATTERN} from '../recreation/builder.js';
import {linear} from '../recreation/palette.js';
import {KINDS} from './land.js';

const C=Object.fromEntries(Object.entries({grey:'#857f76',brown:'#70655a',green:'#5f655a',rust:'#6b4a38',tee:'#3f4a3c',tip:'#c9cac4',white:'#d8d6ce',black:'#2c2a27',tube:'#8d9396',red:'#7a3a2c'}).map(([k,v])=>[k,linear(v).map(q=>q*.7)]));
const shade=(c,k)=>c.map(v=>v*k),WOODS=['grey','grey','brown','green'];
const FAR={steel:150,wood:240,rail:300,gate:260};

/** kit: what a recipe's build is handed (recreation/assemble.js); id: the recipe's, so that a broken panel is found by its collider. */
export function buildFarmFence(fence,{build,fabric,tile,own,collide},{owner,index}) {
  const spec=KINDS[fence.kind],y=(x,z)=>tile.height(x,z),tone=shade(C[spec.post==='pipe'?'rust':WOODS[fence.seed%4]],.85+.3*((fence.seed>>>5)%16)/15),white=(fence.seed>>>9)%5;
  const board=white<2?C.white:white<3?C.black:tone;
  fence.posts.forEach((p,k)=>{
    if (!own(p.x,p.z) || p.there) return;
    const h=p.h ?? 0,g=y(p.x,p.z),u=(h&63)/63-.5,v=(h>>6&63)/63-.5,w=(h>>12&31)/31,name=`${index}:${Math.min(k,fence.spans.length-1)}`;
    build.mark(`${owner}:${name}`);
    const stand=(r,high,colour,pattern,fade,lean=.11)=>{
      const a=[p.x,g-.25,p.z],b=[p.x+u*lean,g+high,p.z+v*lean];
      build.bar(a,b,r,colour,pattern,fade);
      // The sawn top.
      build.quad([b[0]-r,b[1],b[2]+r],[b[0]+r,b[1],b[2]+r],[b[0]+r,b[1],b[2]-r],[b[0]-r,b[1],b[2]-r],[[0,0],[r*2,0],[r*2,r*2],[0,r*2]],shade(colour,1.15),PATTERN.plain,fade);
      return b;
    };
    if (p.stout) stand(spec.post==='pipe'?.06:.085,spec.high+.25,spec.post==='square'?board:tone,spec.post==='pipe'?PATTERN.metal:PATTERN.timber,FAR.gate,.04);
    else if (spec.post==='steel' && h%spec.every) {
      const b=stand(.019,spec.high+.08*w,(fence.seed>>>7)%3?C.tee:C.rust,PATTERN.plain,FAR.steel,.16);
      if ((fence.seed>>>7)%3) build.bar([b[0],b[1]-.12,b[2]],[b[0],b[1]+.005,b[2]],.021,C.tip,PATTERN.plain,FAR.steel);
    } else if (spec.post==='square') stand(.055,spec.high+.08,board,PATTERN.timber,FAR.rail,.03);
    else if (spec.post==='pipe') stand(.035,spec.high,tone,PATTERN.metal,FAR.wood,.02);
    else stand((spec.post==='split'?.065:.042)+.02*w,spec.high+.16*w,shade(tone,.85+.3*((h>>17&15)/15)),PATTERN.timber,FAR.wood,.2);
  });
  fence.spans.forEach(({a,b,gate,h=0},k)=>{
    if (!own((a[0]+b[0])/2,(a[1]+b[1])/2)) return;
    const name=`${index}:${k}`,l=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,ya=y(...a),yb=y(...b),A=q=>[a[0],ya+q,a[1]],B=q=>[b[0],yb+q,b[1]];
    build.mark(`${owner}:${name}`);fabric.mark(`${owner}:${name}`);
    if (gate) {gateLeaf(build,a,b,{ya,yb,swing:gate==='open'?fence.turn*1.75:0,red:(fence.seed>>>11)%3===0},(ring,y0,y1)=>collide({type:'prism',kind:'fence',material:'metal',ring,y0,y1},name));return;}
    const H=spec.high,along=(a[0]+a[1])%64;
    if (spec.wire) fabric.quad(A(0),B(0),B(H),A(H),[[along,0],[along+l,0],[along+l,H],[along,H]],spec.wire==='woven'?9:8);
    if (spec.post==='square') for (let r=0;r<spec.rails;r++) plank(build,A(.3+r*.31),B(.3+r*.31),uz,-ux,.013,.07,shade(board,.94+.12*((h>>r&7)/7)),FAR.rail);
    else if (spec.post==='split') for (let r=0;r<spec.rails;r++) build.bar(A(.3+r*.36+((h>>r*3&7)/7-.5)*.08),B(.3+r*.36+((h>>r*3+2&7)/7-.5)*.08),.045,shade(tone,.85+.3*((h>>r*2&7)/7)),PATTERN.timber,FAR.rail);
    else if (spec.post==='pipe') build.bar(A(H-.02),B(H-.02),.034,tone,PATTERN.metal,FAR.rail);
    const t=.05;
    // Wire and a dry post are nothing to a car: they are made of netting as far as a bumper can tell.
    collide({type:'prism',kind:'fence',material:spec.rails>1?'wood':'net',ring:[[a[0]-uz*t,a[1]+ux*t],[b[0]-uz*t,b[1]+ux*t],[b[0]+uz*t,b[1]-ux*t],[a[0]+uz*t,a[1]-ux*t]],y0:Math.min(ya,yb)-.3,y1:Math.max(ya,yb)+H},name);
  });
  build.mark(null);fabric.mark(null);
}
/** A board on edge from post to post: two faces and its top, along whatever slope the ground has. */
function plank(build,a,b,nx,nz,half,high,colour,fade) {
  const l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),at=(p,s,y)=>[p[0]+nx*half*s,p[1]+y,p[2]+nz*half*s];
  build.quad(at(b,1,-high),at(a,1,-high),at(a,1,high),at(b,1,high),[[0,0],[l,0],[l,high*2],[0,high*2]],colour,PATTERN.timber,fade);
  build.quad(at(a,-1,-high),at(b,-1,-high),at(b,-1,high),at(a,-1,high),[[0,0],[l,0],[l,high*2],[0,high*2]],colour,PATTERN.timber,fade);
  build.quad(at(a,-1,high),at(b,-1,high),at(b,1,high),at(a,1,high),[[0,0],[l,0],[l,half*2],[0,half*2]],colour,PATTERN.plain,fade);
}
/** A tube gate of five bars, hung at `a`: shut across the gap, or swung in along the fence. */
function gateLeaf(build,a,b,{ya,yb,swing,red},collide) {
  const gap=Math.hypot(b[0]-a[0],b[1]-a[1]),l=Math.min(4.9,gap-.12),ux=(b[0]-a[0])/gap,uz=(b[1]-a[1])/gap,c=Math.cos(swing),s=Math.sin(swing),dx=ux*c-uz*s,dz=uz*c+ux*s;
  const fall=swing?0:(yb-ya)*l/gap,at=(d,h)=>[a[0]+dx*(d+.06),ya+h+fall*d/l,a[1]+dz*(d+.06)],tone=red?C.red:C.tube;
  for (const h of [.3,.48,.68,.92,1.2]) build.bar(at(0,h),at(l,h),.021,tone,PATTERN.metal,FAR.gate);
  for (const d of [0,l*.5,l]) build.bar(at(d,.3),at(d,1.2),.021,tone,PATTERN.metal,FAR.gate);
  build.bar(at(0,.3),at(l*.5,1.2),.014,tone,PATTERN.metal,FAR.gate*.6);
  const p=at(0,0),q=at(l,0),t=.05;
  collide([[p[0]-dz*t,p[2]+dx*t],[q[0]-dz*t,q[2]+dx*t],[q[0]+dz*t,q[2]-dx*t],[p[0]+dz*t,p[2]-dx*t]],Math.min(ya,yb),Math.max(ya,yb)+1.25);
}
