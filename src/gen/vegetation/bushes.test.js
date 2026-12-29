import test from 'node:test';
import assert from 'node:assert/strict';
import {BUSHES,BUSH_NAMES,growBush} from './bushes.js';
import {FLAG} from './model.js';

const CELL=.08,ACROSS=106;
/** A bush seen from the side as cells of eight centimetres, leaves as ovals in their cards, wood where a pixel would see it: the share of it that
 *  hangs clear of the largest part. */
function loose(quads,turn) {
  const c=Math.cos(turn),s=Math.sin(turn),high=120,grid=new Uint8Array(ACROSS*high),parts=[];
  for (const q of quads) {
    const [a,b,d,e]=q.corners.map(({p})=>[p[0]*c+p[2]*s,p[1]]),leaf=q.flags&FLAG.leaf,oval=leaf && !(q.flags&FLAG.ribbon),[f,g]=q.corners;
    if (!leaf && Math.hypot(...f.p.map((v,k)=>v-g.p[k]))<.009) continue;
    const n=Math.max(2,Math.ceil(Math.max(Math.hypot(e[0]-a[0],e[1]-a[1]),Math.hypot(b[0]-a[0],b[1]-a[1]))/CELL*1.5));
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

test('no leaves of a bush hang in the air, from any side, near, thinned by the distance, or as far cards', () => {
  for (const form of BUSH_NAMES) {
    let worst=0,sum=0,n=0;
    for (let variant=0;variant<BUSHES[form].variants;variant++) {
      const {quads}=growBush(form,variant),near=quads.filter(q=>!(q.flags&FLAG.bough)),far=quads.filter(q=>q.flags&FLAG.bough),ranks=near.filter(q=>q.flags&FLAG.leaf).map(q=>q.rank).sort((a,b)=>a-b);
      for (const list of [near,...[.8,.6].map(k=>near.filter(q=>q.rank<=ranks[Math.floor((ranks.length-1)*k)])),far]) for (let k=0;k<3;k++) {const v=loose(list,k*Math.PI/3);worst=Math.max(worst,v);sum+=v;n++;}
    }
    assert.ok(sum/n<.005,`${form}: ${(sum/n*100).toFixed(2)} % of its outline hangs loose`);
    assert.ok(worst<.04,`${form}: ${(worst*100).toFixed(1)} % of its outline hangs loose from one side`);
  }
});
