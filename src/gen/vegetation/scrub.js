import {Near} from './near.js';

// Half-metre photo samples. Isolated points of foliage on pale soil can
// be too small to register in the crown mask. Keep a faint point only if
// two more repeat on the same bearing with comparable spacing.
export function scrubRows({grid,layers,seg}) {
  const {luma,veg,valid,rgb}=layers,{width:w,height:h}=grid;
  const candidates=[],ring=[3,-3,3*w,-3*w,2*w+2,2*w-2,-2*w+2,-2*w-2];
  for (let j=3;j<h-3;j++) for (let i=3,k=j*w+3;i<w-3;i++,k++) {
    const light=luma[k];
    if (!valid[k] || seg.mask[k] || light<58 || light>158 || veg[k]<.012 || rgb[k*3+1]<rgb[k*3]*.91) continue;
    if (light>=luma[k-1] || light>luma[k+1] || light>=luma[k-w] || light>luma[k+w]) continue;
    let soil=0;
    for (const d of ring) if (valid[k+d] && luma[k+d]>light+15 && veg[k+d]<.09 && veg[k+d]<veg[k]+.01) soil++;
    if (soil>=5) candidates.push({x:grid.x(i),z:grid.z(j)});
  }
  const nearby=new Near(candidates);
  return candidates.filter(p=>nearby.some(p.x,p.z,(other,d)=>{
    if (d<1.3 || d>5) return false;
    const opposite=nearby.nearest(2*p.x-other.x,2*p.z-other.z,Math.min(.85,d*.28));
    return !!opposite;
  }));
}
