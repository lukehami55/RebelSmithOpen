import {contains,insidePolygon} from './geography.js';

// Directional paint detection adapted from GoAnywhere's measured parallel
// parking-stroke admission. A bright vehicle or isolated line earns no row.
const acrossStep=.52;
const depthStep=.79;
const luma=rgb=>.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)];

function alignedAxes(lot) {
  const edges=lot.outer.flatMap(([x,z],i)=>{
    const [a,b]=lot.outer[(i+1)%lot.outer.length],len=Math.hypot(a-x,b-z);
    if (len<6) return [];
    return [{x:(a-x)/len,z:(b-z)/len,len}];
  }).sort((a,b)=>b.len-a.len);
  const axes=[];
  for (const edge of edges) {
    for (const [x,z] of [[edge.x,edge.z],[-edge.z,edge.x]]) {
      if (axes.every(axis=>Math.abs(x*axis[0]+z*axis[1])<.993)) axes.push([x,z]);
    }
    if (axes.length>=4) break;
  }
  return axes.slice(0,4);
}

function repeatedStrokes(lot,bounds,axis,sample,blocked) {
  const [ux,uz]=axis,vx=-uz,vz=ux;
  const local=([x,z])=>[x*ux+z*uz,x*vx+z*vz];
  const world=(u,v)=>[u*ux+v*vx,u*uz+v*vz];
  const ring=lot.outer.map(local),u=ring.map(p=>p[0]),v=ring.map(p=>p[1]);
  const left=Math.min(...u),right=Math.max(...u),top=Math.min(...v),bottom=Math.max(...v);
  const candidates=[];
  for (let a=left+.7;a<right-.7;a+=acrossStep) {
    let first=0,last=0,hits=0,contrast=0;
    const closeRun=()=>{
      if (hits>=4) {
        const length=last-first+depthStep*.72;
        if (length>=2.8 && length<=12.6 && hits*depthStep/length>=.65) {
          const p=world(a,first-.18),q=world(a,last+.18);
          if (insidePolygon(...p,lot) && insidePolygon(...q,lot)) {
            candidates.push({a,b:(first+last)*.5,first:first-.18,last:last+.18,length,p,q,score:contrast/hits});
          }
        }
      }
      hits=0;
      contrast=0;
    };
    for (let b=top+.56;b<bottom-.56;b+=depthStep) {
      if (hits && b-last>depthStep*2.05) closeRun();
      const p=world(a,b);
      if (!contains(bounds,...p) || !insidePolygon(...p,lot) || blocked(...p)) continue;
      const rgb=sample(...p),left=sample(...world(a-.98,b)),right=sample(...world(a+.98,b));
      if (!rgb || !left || !right || luma(rgb)<105 || Math.max(...rgb)-Math.min(...rgb)>35) continue;
      const ridge=luma(rgb)-(luma(left)+luma(right))*.5;
      if (ridge<7.5 || luma(rgb)-Math.min(luma(left),luma(right))<10) continue;
      if (!hits) first=b;
      last=b;
      hits++;
      contrast+=ridge;
    }
    closeRun();
  }
  const selected=[];
  for (const c of candidates.sort((a,b)=>b.score-a.score)) {
    if (selected.every(p=>Math.abs(p.a-c.a)>.96 || Math.abs(p.b-c.b)>1.32)) selected.push(c);
  }
  const ordered=selected.sort((a,b)=>a.a-b.a);
  const runs=[];
  for (const [i,first] of ordered.entries()) {
    const run=[first], gaps=[];
    let last=first,j=i+1;
    while (j<ordered.length && ordered[j].a-last.a<3.55) {
      const next=ordered[j++],gap=next.a-last.a;
      if (gap<1.8 || Math.abs(next.b-first.b)>1.42 || Math.abs(next.length-first.length)>Math.max(2.0,first.length*.24)) continue;
      if (gaps.length && Math.abs(gap-gaps[0])>.73) continue;
      gaps.push(gap);run.push(next);last=next;
    }
    if (run.length>=4) runs.push(run);
  }
  const admitted=new Set(),lines=[];
  for (const run of runs.sort((a,b)=>b.length-a.length)) {
    const first=median(run.map(line=>line.first)),last=median(run.map(line=>line.last));
    for (const line of run) {
      if (admitted.has(line)) continue;
      admitted.add(line);
      // Regularize the common ends of a supported row. Keep the original
      // stroke where an extension crosses a curb or would exceed one sample.
      const adjust=(value,target)=>value+Math.max(-depthStep,Math.min(depthStep,target-value));
      const a=adjust(line.first,first),b=adjust(line.last,last);
      const usable=t=>{
        const p=world(line.a,a+(b-a)*t);
        return contains(bounds,...p) && insidePolygon(...p,lot) && !blocked(...p);
      };
      const safe=[0,.25,.5,.75,1].every(usable);
      const p=safe?world(line.a,a):line.p,q=safe?world(line.a,b):line.q;
      lines.push([...p,...q,Math.min(.96,.64+line.score*.008)]);
    }
  }
  return lines;
}

export function inferParkingMarkings(vectors,bounds,sample,islands=[]) {
  const accepted=[];
  for (const lot of vectors.parking ?? []) {
    const [w,n,e,s]=lot.box;
    if ((e-w)*(s-n)<96 || (e-w)*(s-n)>60000) continue;
    const obstacles=islands.filter(island=>island.outer);
    const blocked=(x,z)=>obstacles.some(p=>contains(p.box,x,z) && insidePolygon(x,z,p));
    const groups=alignedAxes(lot).map(axis=>repeatedStrokes(lot,bounds,axis,sample,blocked));
    const best=groups.sort((a,b)=>b.length-a.length)[0] ?? [];
    for (const line of best) {
      const [ax,az,bx,bz]=line;
      if (!accepted.some(([x,z,u,v])=>Math.hypot((x+u-ax-bx)*.5,(z+v-az-bz)*.5)<1)) accepted.push(line);
    }
  }
  return accepted.slice(0,512);
}
