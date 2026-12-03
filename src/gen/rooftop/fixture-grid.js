import {fits} from './geometry.js';

const median=a=>a.sort((p,q)=>p-q)[a.length>>1];
function lattice(points,key,cross) {
  const votes=new Map();
  for (let i=0;i<points.length;i++) for (let j=i+1;j<points.length;j++) {
    const a=points[i],b=points[j],gap=Math.abs(a[key]-b[key]);
    if (Math.abs(a[cross]-b[cross])>1.8 || gap<6 || gap>29) continue;
    const k=Math.round(gap);if (!votes.has(k)) votes.set(k,[]);votes.get(k).push(gap);
  }
  const best=[...votes.values()].sort((a,b)=>b.length-a.length)[0];
  if (!best || best.length<3) return null;
  const pitch=median(best),phase=points.map(q=>q[key]).sort((a,b)=>a-b);
  const near=(x,p)=>Math.abs((x-p)/pitch-Math.round((x-p)/pitch))*pitch<1.65;
  let origin=phase[0],count=0;
  for (const p of phase) {
    const n=phase.filter(x=>near(x,p)).length;
    if (n>count) {count=n;origin=p;}
  }
  return count>=6?{pitch,origin,near:x=>near(x,origin)}:null;
}
// Complete interior holes of a two-dimensional lattice only where both axes
// recur and a weak local tone change corroborates the predicted fixture.
export function completeGrid(points,out,im,f,local,holes) {
  if (points.length<8 || points.length>500) return;
  for (const bright of [true,false]) {
    const group=points.filter(q=>q.bright===bright && !q.bump && q.w*q.d<27);
    if (group.length<8) continue;
    const a=lattice(group,'u','v'),b=lattice(group,'v','u');if (!a || !b) continue;
    const grid=group.filter(q=>a.near(q.u) && b.near(q.v));if (grid.length<7) continue;
    const w=median(grid.map(q=>q.w)),d=median(grid.map(q=>q.d));
    const type=w*d<7 && (bright || grid.filter(q=>q.pearl).length>grid.length/2)?'skylight':'hvac';
    const cell=q=>[Math.round((q.u-a.origin)/a.pitch),Math.round((q.v-b.origin)/b.pitch)];
    const cells=grid.map(cell),key=(i,j)=>i+','+j,have=new Set(cells.map(c=>key(...c)));
    const tone=(u,v)=>{const c=im.color(...f.world(u,v));return c?(c[0]+2*c[1]+c[2])/4:null;};
    for (const q of grid) if (!out.some(p=>p.x===q.x && p.z===q.z)) out.push({...q,type});
    for (const [i,j] of cells) for (const [di,dj] of [[1,0],[0,1]]) {
      const I=i+di,J=j+dj;
      if (have.has(key(I,J)) || !have.has(key(I+di,J+dj))) continue;
      const u=a.origin+I*a.pitch,v=b.origin+J*b.pitch;
      if (!fits(u,v,w,d,0,local,holes,1)) continue;
      const mid=tone(u,v),edge=[tone(u-w/2-1,v),tone(u+w/2+1,v),tone(u,v+d/2+1),tone(u,v-d/2-1)];
      if (mid==null || edge.some(c=>c==null) || (mid-median(edge))*(bright?1:-1)<4) continue;
      const [x,z]=f.world(u,v);out.push({type,x,z,u,v,w,d,angle:f.angle,bright,confidence:.83});have.add(key(I,J));
    }
  }
}
