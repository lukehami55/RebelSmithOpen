// A great flat roof is seldom one roof. It was laid wing by wing over the years, white beside grey beside ballast, and from
// the air that patchwork is what tells one big building from the next. The picture shows where it changes; the deck is then
// cut by straight lines along the building's own axes, and each wing gets one clean covering.
import {area,inside,frame as makeFrame} from './poly.js';
import {deckTone,roofSample} from './style.js';
import {fromRing,intersect,polygonRegion,toPolygons} from '../ground/clip.js';

const LEAST=15,STEP=.07,MOST=12;
/** Best straight cut of a box of cells, or null when it is one covering. S: prefix sums of n, l, l*l. */
function bestCut(S,w,[i0,j0,i1,j1],least) {
  const sum=(a,b,c,d)=>{const at=(i,j)=>(j*w+i)*3,o=[0,0,0];for (let k=0;k<3;k++) o[k]=S[at(c,d)+k]-S[at(a,d)+k]-S[at(c,b)+k]+S[at(a,b)+k];return o;};
  const spread=q=>q[0]?q[2]-q[1]*q[1]/q[0]:0,all=sum(i0,j0,i1,j1),total=spread(all);
  if (all[0]<24 || total/all[0]<.0016) return null;
  let best=null;
  const weigh=(a,b,cut)=>{
    if (a[0]<12 || b[0]<12) return;
    const gain=(total-spread(a)-spread(b))/total;
    if (Math.abs(a[1]/a[0]-b[1]/b[0])>STEP && gain>.05 && !(gain<=best?.gain)) best={gain,cut};
  };
  for (let i=i0+least;i<=i1-least;i++) weigh(sum(i0,j0,i,j1),sum(i,j0,i1,j1),[[i0,j0,i,j1],[i,j0,i1,j1]]);
  for (let j=j0+least;j<=j1-least;j++) weigh(sum(i0,j0,i1,j),sum(i0,j,i1,j1),[[i0,j0,i1,j],[i0,j,i1,j1]]);
  return best;
}
/** Boxes of one tone each, in cells. tone(i,j): brightness 0..1, or null off the roof. */
export function cutTones(cols,rows,tone,least) {
  const w=cols+1,S=new Float64Array(w*(rows+1)*3);
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const l=tone(i,j),v=l==null?[0,0,0]:[1,l,l*l];
    for (let k=0;k<3;k++) S[((j+1)*w+i+1)*3+k]=v[k]+S[(j*w+i+1)*3+k]+S[((j+1)*w+i)*3+k]-S[(j*w+i)*3+k];
  }
  let boxes=[[0,0,cols,rows]];
  while (boxes.length<MOST) {
    const next=boxes.map(b=>bestCut(S,w,b,least)),k=next.reduce((m,q,i)=>q && !(q.gain<=next[m]?.gain)?i:m,-1);
    if (k<0) break;
    boxes=[...boxes.slice(0,k),...next[k].cut,...boxes.slice(k+1)];
  }
  return boxes;
}
/** The way most of the outline runs: a building of many parts can lie askew in its own box. Angle of the long axis. */
export function grain(ring) {
  const bins=new Float64Array(36),part=Math.PI/2/36;
  const at=ring.map((a,i)=>{const b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),t=((Math.atan2(b[1]-a[1],b[0]-a[0])%(Math.PI/2))+Math.PI/2)%(Math.PI/2);return {l,t};});
  for (const {l,t} of at) bins[Math.floor(t/part)%36]+=l;
  let k=0;
  for (let i=0;i<36;i++) if (bins[i]+bins[(i+1)%36]>bins[k]+bins[(k+1)%36]) k=i;
  // The mean of the edges in the two fullest neighbours, measured from the first so that 89 and 1 degree meet.
  let sum=0,n=0;
  for (const {l,t} of at) {const d=((t-k*part)%(Math.PI/2)+Math.PI/2)%(Math.PI/2);if (d<part*2) {sum+=d*l;n+=l;}}
  return k*part+(n?sum/n:0);
}
/** The wings of a big flat roof as the picture shows them: [{ring,colour}], or null for one covering. */
export function roofWings(p,tile) {
  const im=tile.imagery,A=p.b.area;
  if (!im || A<3500) return null;
  const f=makeFrame(p.reg.frame.cx,p.reg.frame.cz,grain(p.reg.ring)),local=p.reg.ring.map(q=>f.local(...q)),us=local.map(q=>q[0]),vs=local.map(q=>q[1]),[u0,v0,u1,v1]=[Math.min(...us),Math.min(...vs),Math.max(...us),Math.max(...vs)];
  const step=Math.max(2.5,Math.min(7,Math.sqrt(A/900))),cols=Math.ceil((u1-u0)/step),rows=Math.ceil((v1-v0)/step),holes=[...(p.b.holes ?? []),...(p.mall?.blocks ?? []).map(b=>b.ring)];
  const on=(x,z)=>inside(x,z,p.reg.ring) && !holes.some(h=>inside(x,z,h));
  const boxes=cutTones(cols,rows,(i,j)=>{
    const [x,z]=f.world(u0+(i+.5)*step,v0+(j+.5)*step),c=on(x,z) && im.color(x,z);
    return c?(c[0]*.3+c[1]*.59+c[2]*.11)/255:null;
  },Math.max(2,Math.ceil(LEAST/step)));
  if (boxes.length<2) return null;
  const out=[];
  for (const [i0,j0,i1,j1] of boxes) {
    const ring=[[i0,j0],[i1,j0],[i1,j1],[i0,j1]].map(([i,j])=>f.world(i===cols?u1+1:i?u0+i*step:u0-1,j===rows?v1+1:j?v0+j*step:v0-1)),xs=ring.map(q=>q[0]),zs=ring.map(q=>q[1]);
    const colour=deckTone(roofSample(tile,ring,(x,z)=>inside(x,z,ring) && on(x,z),[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]));
    // null: the picture saw nothing there, the building's own colour stays.
    out.push({ring,colour});
  }
  return out.some(w=>w.colour)?out:null;
}
/** A deck in its coverings: [{outer,holes,colour}]. What no wing covers keeps the building's own colour. */
export function laid(wings,outer,holes,colour) {
  if (!wings) return [{outer,holes,colour}];
  const whole=polygonRegion([{outer,holes}]),out=[];
  let got=0;
  for (const w of wings) for (const q of toPolygons(intersect(whole,polygonRegion([{outer:w.ring}])))) {
    const k={outer:fromRing(q.outer),holes:q.holes.map(fromRing),colour:w.colour ?? colour,seen:Boolean(w.colour)};
    got+=Math.abs(area(k.outer))-k.holes.reduce((s,h)=>s+Math.abs(area(h)),0);out.push(k);
  }
  const want=Math.abs(area(outer))-(holes ?? []).reduce((s,h)=>s+Math.abs(area(h)),0);
  // A wing the picture did not show would leave a gap in the deck.
  return got>want*.995?out:[{outer,holes,colour}];
}
