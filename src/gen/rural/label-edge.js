// The outline of a crop from its 16 m survey cells. A union of cells ends in stair steps; a field ends in a line. The share of
// planted cells round each point is cut at one half: a straight side of cells stays exactly where it is, a slanting one runs
// straight through its steps. Every value reads cells within two of it, so two tiles draw one edge.
import {open,polygonRegion,rectRegion,union} from '../ground/clip.js';

const KERNEL=[1,4,6,4,1];
/** on(i,j): is the cell planted? -> region over the cells [i0,i1) x [j0,j1); x, z: west and north side of cell 0,0. */
export function smoothCells(on,[i0,j0,i1,j1],x,z,step) {
  const cols=i1-i0+1,rows=j1-j0+1,share=new Float32Array(cols*rows),rects=[],bits=[];
  let any=false;
  for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {
    let sum=0;
    for (let b=-2;b<=2;b++) for (let a=-2;a<=2;a++) if (on(i0+c+a,j0+r+b)) sum+=KERNEL[a+2]*KERNEL[b+2];
    share[r*cols+c]=sum/256;
    if (sum>128) any=true;
  }
  if (!any) return [];
  // Squares between four cell centres: whole ones as runs, the others cut where the share passes one half.
  const px=c=>x+(i0+c+.5)*step,pz=r=>z+(j0+r+.5)*step;
  for (let r=0;r<rows-1;r++) {
    let run=-1;
    const flush=c=>{if (run>=0) rects.push([px(run),pz(r),px(c),pz(r+1)]);run=-1;};
    for (let c=0;c<cols-1;c++) {
      const v=[share[r*cols+c],share[r*cols+c+1],share[(r+1)*cols+c+1],share[(r+1)*cols+c]],n=v.filter(q=>q>=.5).length;
      if (n===4) {if (run<0) run=c;continue;}
      flush(c);
      if (!n) continue;
      const at=[[px(c),pz(r)],[px(c+1),pz(r)],[px(c+1),pz(r+1)],[px(c),pz(r+1)]],ring=[];
      for (let k=0;k<4;k++) {
        const a=v[k],b=v[(k+1)%4],p=at[k],q=at[(k+1)%4];
        if (a>=.5) ring.push(p);
        if (a>=.5!==b>=.5) {const t=(.5-a)/(b-a);ring.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}
      }
      if (ring.length>2) bits.push({outer:ring});
    }
    flush(cols-1);
  }
  return union(rects.map(rectRegion).flat(),bits.length?polygonRegion(bits):[]);
}

const STEP=16,KNOWN=4,WIDE=20;
/** Ground the crop survey calls built up (NLCD classes 21 to 24), wherever it is wider than a road and its verges: outlines of farmland
 *  drawn before the streets came are not planted there, though no house on them is mapped yet. */
export function builtUp({bounds:[w,n,e,s],cdl}) {
  if (!cdl?.code) return [];
  const cols=(e-w)/STEP,rows=(s-n)/STEP,seen=new Map(),fit=(q,most)=>Math.max(-KNOWN,Math.min(most+KNOWN-1,q));
  const on=(i,j)=>{
    const a=fit(i,cols),b=fit(j,rows),key=b*4096+a;
    if (!seen.has(key)) {const c=cdl.code(w+(a+.5)*STEP,n+(b+.5)*STEP);seen.set(key,c>=121 && c<=124);}
    return seen.get(key);
  };
  const region=smoothCells(on,[-5,-5,cols+5,rows+5],w,n,STEP);
  return region.length?open(region,WIDE):[];
}
