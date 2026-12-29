import test from 'node:test';
import assert from 'node:assert/strict';
import {BUSHES,BUSH_NAMES,growBush} from './bushes.js';
import {boughOf,growOf} from './calibration.js';
import {FLAG,SPRAY_LAST} from './model.js';
import {smooth} from './shape.js';

const CELL=.08,ACROSS=106;
/** A bush seen from the side as cells of eight centimetres, leaves as ovals in their cards, wood where a pixel would see it: the share of it that
 *  hangs clear of the largest part. */
function loose(quads,turn) {
  const c=Math.cos(turn),s=Math.sin(turn),high=120,grid=new Uint8Array(ACROSS*high),parts=[];
  for (const q of quads) {
    const [a,b,d,e]=q.corners.map(({p})=>[p[0]*c+p[2]*s,p[1]]),leaf=q.flags&FLAG.leaf,oval=leaf && !(q.flags&FLAG.ribbon),[f,g]=q.corners;
    if (!leaf && Math.hypot(...f.p.map((v,k)=>v-g.p[k]))<.009) continue;
    const n=Math.max(2,Math.ceil(Math.max(Math.hypot(e[0]-a[0],e[1]-a[1]),Math.hypot(b[0]-a[0],b[1]-a[1]))/CELL*1.2));
    for (let j=0;j<=n;j++) for (let i=0;i<=n;i++) {
      const u=i/n,v=j/n;
      if (oval && ((u-.5)/.37)**2+((v-.52)/.42)**2>1) continue;
      const [x,y]=[0,1].map(k=>(a[k]*(1-u)+b[k]*u)*(1-v)+(e[k]*(1-u)+d[k]*u)*v),p=Math.floor(x/CELL+ACROSS/2),r=Math.max(0,Math.floor(y/CELL));
      if (p>=0 && p<ACROSS && r<high) grid[r*ACROSS+p]=1;
    }
  }
  for (let k=0;k<grid.length;k++) if (grid[k]) {
    const stack=[k];let n=0;grid[k]=0;
    while (stack.length) {const o=stack.pop();n++;for (const step of [-ACROSS-1,-ACROSS,-ACROSS+1,-1,1,ACROSS-1,ACROSS,ACROSS+1]) if (grid[o+step]) {grid[o+step]=0;stack.push(o+step);}}
    parts.push(n);
  }
  const all=parts.reduce((x,y)=>x+y,0);
  return all?1-Math.max(...parts)/all:0;
}

/** The cards as the shaders draw them (glsl.js vegGrown, materials.js vegShare, grove.js vegAbout) of a plant `size` times its form, `keep` of it left by the distance. */
function drawn(quads,form,size,keep) {
  const k=keep*1.28,out=[];
  for (const q of quads) {
    const stays=smooth(0,1,(k-q.rank)/(k*.22+.002)),far=q.flags&FLAG.bough;
    if (q.flags&FLAG.bloom || stays<=0) continue;
    if (!(q.flags&FLAG.leaf)) {out.push(q);continue;}
    const made=1.1*(far?(1-smooth(.16,.5,keep))*boughOf(form):size<1?smooth(-.02,.02,Math.max(size*size,.2)-(q.rank-SPRAY_LAST)/(1-SPRAY_LAST))/Math.max(size,.45):1/Math.sqrt(Math.min(size,1.7)));
    const s=far?1:stays*keep**-growOf(form);
    if (made*s<.05) continue;
    const [a,,,b]=q.corners,middle=c=>c.root.map((v,i)=>v+(far?0:(b.p[i]-a.p[i])*.5*made));
    out.push({...q,corners:q.corners.map(c=>{const m=middle(c);return {p:c.p.map((v,i)=>m[i]+(c.root[i]+(v-c.root[i])*made-m[i])*s)};})});
  }
  return out;
}

test('no leaves of a bush hang in the air, tall or short, at any share of them the distance leaves',()=>{
  const states=[[1.3,1],[1.2,.5],[.7,1],[1.3,.8],[1.2,.35],[1,.2]];
  for (const form of BUSH_NAMES) {
    if (/tuft|leaves|stalks/.test(BUSHES[form].make)) continue;
    let sum=0,n=0;
    for (let variant=0;variant<BUSHES[form].variants;variant++) {
      const {quads}=growBush(form,variant);
      // (Each individual in two of the states: all of them for all takes a minute.)
      states.forEach(([size,keep],k)=>{if (k%3===variant%3) {sum+=loose(drawn(quads,form,size,keep),k+variant);n++;}});
    }
    assert.ok(sum/n<.007,`${form}: ${(sum/n*100).toFixed(2)} % of its outline hangs loose`);
  }
});
