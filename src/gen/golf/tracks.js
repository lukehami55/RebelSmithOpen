// Read: cart paths nobody mapped. A track is a thin seam with less leaf than the turf on both sides, straight over a few
// metres and continued over many. Seams are thinned to centre lines; the track is then a ribbon of true width.

const DIRS=12,REACH=6,SIDE=3;

/**
 * veg, lum: rasters (NaN outside), low(o) true where a cell may be paved. -> polylines in raster units [[i,j],...].
 * `least` is the shortest line kept, in cells.
 */
export function thinSeams({cols,rows,veg,lum,low,least=34}) {
  const strong=new Uint8Array(cols*rows),taps=[];
  for (let d=0;d<DIRS;d++) {
    const t=d/DIRS*Math.PI,c=Math.cos(t),s=Math.sin(t),list=[];
    for (let k=-REACH;k<=REACH;k+=2) list.push([Math.round(c*k),Math.round(s*k),Math.round(c*k-s*SIDE),Math.round(s*k+c*SIDE),Math.round(c*k+s*SIDE),Math.round(s*k-c*SIDE)]);
    taps.push(list);
  }
  const edge=REACH+SIDE+1;
  for (let j=edge;j<rows-edge;j++) for (let i=edge;i<cols-edge;i++) {
    const o=j*cols+i;
    if (!low(o)) continue;
    let best=0;
    for (const list of taps) {
      let m=0,a=0,b=0,lm=0,la=0,lb=0;
      for (const [x,z,px,pz,qx,qz] of list) {
        const u=o+z*cols+x,p=o+pz*cols+px,q=o+qz*cols+qx;
        m+=veg[u];a+=veg[p];b+=veg[q];lm+=lum[u];la+=lum[p];lb+=lum[q];
      }
      const n=list.length,leaf=Math.min(a,b)/n-m/n,light=lm/n-Math.max(la,lb)/n;
      // Paving is at least as bright as the turf beside it: a shadow or a ditch is not.
      if (leaf>best && light>-9) best=leaf;
    }
    if (best>.055) strong[o]=best>.085?2:1;
  }
  return centreLines(strong,cols,rows,least);
}

/** Longest lines through each blob of a mask (2 = sure, 1 = only beside sure). */
export function centreLines(mask,cols,rows,least) {
  const label=new Int32Array(mask.length),out=[],around=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1],[2,0],[-2,0],[0,2],[0,-2]];
  let blob=0;
  for (let s=0;s<mask.length;s++) {
    if (mask[s]!==2 || label[s]) continue;
    const cells=[s];
    label[s]=++blob;
    for (let k=0;k<cells.length;k++) for (const q of near(cells[k])) if (mask[q] && !label[q]) {label[q]=blob;cells.push(q);}
    if (cells.length<least) continue;
    // The longest shortest-path, then what is left over, until nothing long remains.
    let left=new Set(cells);
    for (let guard=0;guard<6 && left.size>=least;guard++) {
      const start=farthest(left,left.values().next().value).at,{at,from}=farthest(left,start),path=[];
      for (let o=at;o!==undefined;o=from.get(o)) path.push(o);
      const ends=Math.hypot(path[0]%cols-path.at(-1)%cols,(path[0]-path.at(-1))/cols);
      if (path.length>=least*.6 && ends>=least*.55 || path.length>=least*2) out.push(smooth(path.map(o=>[o%cols+.5,Math.floor(o/cols)+.5])));
      const gone=new Set(path),next=new Set();
      for (const o of left) {
        let close=false;
        for (let b=-4;b<=4 && !close;b++) for (let a=-4;a<=4;a++) if (gone.has(o+b*cols+a)) {close=true;break;}
        if (!close) next.add(o);
      }
      if (next.size===left.size) break;
      left=next;
    }
  }
  return out;

  function near(o) {
    const i=o%cols,list=[];
    for (const [a,b] of around) {const x=i+a,q=o+b*cols+a;if (x>=0 && x<cols && q>=0 && q<mask.length) list.push(q);}
    return list;
  }
  function farthest(set,start) {
    const from=new Map([[start,undefined]]),queue=[start];
    for (let k=0;k<queue.length;k++) for (const q of near(queue[k])) if (set.has(q) && !from.has(q)) {from.set(q,queue[k]);queue.push(q);}
    return {at:queue.at(-1),from};
  }
}
function smooth(path) {
  let out=path;
  for (let pass=0;pass<3;pass++) out=out.map((p,i)=>{
    const r=Math.min(3,i,out.length-1-i);
    let x=0,z=0;
    for (let k=-r;k<=r;k++) {x+=out[i+k][0];z+=out[i+k][1];}
    return [x/(2*r+1),z/(2*r+1)];
  });
  // Open line: simplify both halves as a degenerate ring would not.
  const keep=[],step=(a,b)=>{
    const p=out[a],q=out[b],l=Math.hypot(q[0]-p[0],q[1]-p[1]) || 1;
    let best=-1,far=.35;
    for (let i=a+1;i<b;i++) {const d=Math.abs((q[0]-p[0])*(out[i][1]-p[1])-(q[1]-p[1])*(out[i][0]-p[0]))/l;if (d>far) {far=d;best=i;}}
    if (best>=0) {step(a,best);step(best,b);} else keep.push(p);
  };
  step(0,out.length-1);
  keep.push(out.at(-1));
  return keep;
}
