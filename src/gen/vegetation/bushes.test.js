import test from 'node:test';
import assert from 'node:assert/strict';
import {BUSHES,BUSH_NAMES,growBush} from './bushes.js';
import {FLAG,SPRAY_LAST} from './model.js';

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
      if (oval && ((u-.5)/.42)**2+((v-.52)/.44)**2>1) continue;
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

/** The cards as they are drawn (materials.js vegShare) of a plant `size` times its form, with `keep` of the order left: leaves are no larger on a tall one, a short one has fewer. */
function drawn(quads,size,keep) {
  const k=size<1?1/Math.max(size,.45):1/Math.sqrt(Math.min(size,1.7)),few=size<1?Math.max(size*size,.2):1;
  return quads.filter(q=>q.rank<=SPRAY_LAST+(1-SPRAY_LAST)*Math.min(keep,q.flags&FLAG.leaf?few:1)).map(q=>q.flags&FLAG.leaf?{...q,corners:q.corners.map(c=>({p:c.p.map((v,i)=>c.root[i]+(v-c.root[i])*k)}))}:q);
}

test('no leaves of a bush hang in the air: short or tall, near, thinned by the distance, or as far cards', () => {
  for (const form of BUSH_NAMES) {
    if (/tuft|leaves|stalks/.test(BUSHES[form].make)) continue;
    let sum=0,n=0;
    for (let variant=0;variant<BUSHES[form].variants;variant++) {
      const quads=growBush(form,variant).quads.filter(q=>!(q.flags&FLAG.bloom)),near=quads.filter(q=>!(q.flags&FLAG.bough));
      [()=>drawn(near,1.6,.55),()=>drawn(near,.7,1),()=>drawn(near,1.6,1),()=>quads.filter(q=>q.flags&FLAG.bough),()=>drawn(near,1.3,.7),()=>near].forEach((state,k)=>{
        // (Each individual in two of its states: all of them for all takes a minute.)
        if (k%3!==variant%3) return;
        const v=loose(state(),k+variant);
        assert.ok(v<.03,`${form} ${variant}, state ${k}: ${(v*100).toFixed(1)} % of its outline hangs loose`);
        sum+=v;n++;
      });
    }
    assert.ok(sum/n<.004,`${form}: ${(sum/n*100).toFixed(2)} % of its outline hangs loose`);
  }
});
