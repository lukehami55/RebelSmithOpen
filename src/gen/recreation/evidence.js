// Read: shared imagery measurements. Nothing here knows about pieces.
import {colourClass,lightness} from './palette.js';
import {pixelReader} from '../ground/pixels.js';

const median=list=>{
  if (!list.length) return 0;
  // Numbers sort fastest as numbers.
  const s=list.length>24?Float64Array.from(list).sort():list.slice().sort((a,b)=>a-b);
  return s[s.length>>1];
};
export {median};

/**
 * Samples imagery on a local grid: rgb, lightness and ndvi per cell. Null without imagery.
 * share {store, shift, ci, cj}: the grid of world cell (ci,cj) of a search whose cells lie `shift` samples apart, axis-aligned. Its
 * samples are kept in `store` by their place in the search's world grid, with the very point read: a neighbour cell that reads the
 * same point (to the last bit) copies what was read there instead of reading the picture again.
 */
export function patch(tile,frame,hu,hv,step=.5,share=null) {
  if (!tile.imagery) return null;
  const cols=Math.max(1,Math.round(hu*2/step)),rows=Math.max(1,Math.round(hv*2/step)),n=cols*rows;
  const rgb=new Float32Array(n*3),lum=new Float32Array(n),ndvi=new Float32Array(n),c=[0,0,0],px=pixelReader(tile.imagery),{x:fx,z:fz,ux,uz}=frame;
  let seen=0;
  if (share) seen=sharedSamples(px,share,cols,rows,fx,fz,ux,uz,hu,hv,step,rgb,lum,ndvi);
  else for (let j=0,o=0;j<rows;j++) for (let i=0,v=-hv+(j+.5)*step;i<cols;i++,o++) {
    // (frame.at, without a list for each cell)
    const u=-hu+(i+.5)*step;
    if (!px.at(fx+ux*u-uz*v,fz+uz*u+ux*v)) {lum[o]=NaN;ndvi[o]=0;continue;}
    seen++;
    rgb[o*3]=c[0]=px.r;rgb[o*3+1]=c[1]=px.g;rgb[o*3+2]=c[2]=px.b;
    lum[o]=lightness(c);
    ndvi[o]=px.v===px.v?px.v:0;
  }
  if (seen<n*.9) return null;
  const cell=(u,v)=>{
    const i=Math.floor((u+hu)/step),j=Math.floor((v+hv)/step);
    return i<0 || j<0 || i>=cols || j>=rows?-1:j*cols+i;
  };
  return {frame,hu,hv,step,cols,rows,n,rgb,lum,ndvi,cell,
    u:i=>-hu+(i+.5)*step,v:j=>-hv+(j+.5)*step,
    /** Median colour, lightness and ndvi over cells passing test(u,v,index). */
    tone(test) {
      const r=[],g=[],b=[],l=[],v=[];
      for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
        const o=j*cols+i;
        if (!test(-hu+(i+.5)*step,-hv+(j+.5)*step,o) || Number.isNaN(lum[o])) continue;
        r.push(rgb[o*3]);g.push(rgb[o*3+1]);b.push(rgb[o*3+2]);l.push(lum[o]);v.push(ndvi[o]);
      }
      if (!r.length) return null;
      const c=[median(r),median(g),median(b)];
      return {rgb:c,cls:colourClass(c),l:median(l),ndvi:median(v),n:r.length};
    }};
}

/** patch's sample loop for a world cell, through the store of its search. Returns how many samples were seen. */
function sharedSamples(px,{store,shift:S,ci,cj},cols,rows,fx,fz,ux,uz,hu,hv,step,rgb,lum,ndvi) {
  if (cols>2*S || rows>2*S) throw new Error('patch: a shared grid spans more than two cells');
  // Sample (i,j) of cell (ci,cj) is (ci*S+i, cj*S+j) of the search's grid: in this cell's block or the next one along.
  const blocks=[0,1,2,3].map(k=>{
    const key=(ci+(k&1))*65536+cj+(k>>1);
    let b=store.get(key);
    if (!b) store.set(key,b={x:new Float64Array(S*S).fill(NaN),z:new Float64Array(S*S),rgb:new Float32Array(S*S*3),lum:new Float32Array(S*S),ndvi:new Float32Array(S*S),known:new Uint8Array(S*S)});
    return b;
  });
  const c=[0,0,0];
  let seen=0;
  for (let j=0,o=0;j<rows;j++) for (let i=0,v=-hv+(j+.5)*step;i<cols;i++,o++) {
    const u=-hu+(i+.5)*step,x=fx+ux*u-uz*v,z=fz+uz*u+ux*v,b=blocks[(i<S?0:1)+(j<S?0:2)],q=(j<S?j:j-S)*S+(i<S?i:i-S);
    if (b.x[q]===x && b.z[q]===z) {
      // The same point, read before: what patch would read again.
      if (!b.known[q]) {lum[o]=NaN;ndvi[o]=0;continue;}
      seen++;
      rgb[o*3]=b.rgb[q*3];rgb[o*3+1]=b.rgb[q*3+1];rgb[o*3+2]=b.rgb[q*3+2];
      lum[o]=b.lum[q];ndvi[o]=b.ndvi[q];
      continue;
    }
    b.x[q]=x;b.z[q]=z;
    if (!px.at(x,z)) {lum[o]=NaN;ndvi[o]=0;b.known[q]=0;continue;}
    seen++;
    rgb[o*3]=c[0]=px.r;rgb[o*3+1]=c[1]=px.g;rgb[o*3+2]=c[2]=px.b;
    lum[o]=lightness(c);
    ndvi[o]=px.v===px.v?px.v:0;
    b.known[q]=1;b.rgb[q*3]=rgb[o*3];b.rgb[q*3+1]=rgb[o*3+1];b.rgb[q*3+2]=rgb[o*3+2];b.lum[q]=lum[o];b.ndvi[q]=ndvi[o];
  }
  return seen;
}

/** Median tone of a rectangle in a frame, straight from the tile. */
export function rectTone(tile,frame,u0,v0,u1,v1,step=.8) {
  const p=patch(tile,frame.shift((u0+u1)/2,(v0+v1)/2),(u1-u0)/2,(v1-v0)/2,step);
  return p && p.tone(()=>true);
}

const scratch=[0,0,0],lumAt=(px,x,z)=>{
  if (!px.colour(x,z)) return NaN;
  scratch[0]=px.r;scratch[1]=px.g;scratch[2]=px.b;
  return lightness(scratch);
};

/** How much brighter a segment is than both its sides, in grey levels. A 5 cm line reads about 3..12. */
export function ridge(tile,a,b,{side=1.15,step=.8,trim=0}={}) {
  if (!tile.imagery) return 0;
  const px=pixelReader(tile.imagery),l=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,n=Math.max(3,Math.round((l-2*trim)/step));
  let sum=0,count=0;
  for (let k=0;k<n;k++) {
    const t=trim+(l-2*trim)*(k+.5)/n,x=a[0]+dx*t,z=a[1]+dz*t;
    const m=lumAt(px,x,z),p=lumAt(px,x-dz*side,z+dx*side),q=lumAt(px,x+dz*side,z-dx*side);
    if (Number.isNaN(m+p+q)) continue;
    sum+=Math.max(-14,Math.min(14,m-(p+q)/2));count++;
  }
  return count?sum/count:0;
}

/** Colour difference between two tones, 0 = same. */
export const contrast=(a,b)=>a && b?Math.hypot(a.rgb[0]-b.rgb[0],a.rgb[1]-b.rgb[1],a.rgb[2]-b.rgb[2]):0;

/**
 * Connected cells of a boolean grid: [{cells, area, u, v, ux, uz, long, short, fill}] largest first.
 * max: parts of more cells than this are left out unmeasured (a caller that would turn them down by their size anyway).
 */
export function components(mask,cols,rows,step,{min=4,max=Infinity,diagonal=true,origin=[0,0]}={}) {
  const seen=new Uint8Array(mask.length),out=[],stack=[];
  for (let s=0;s<mask.length;s++) {
    if (!mask[s] || seen[s]) continue;
    const cells=[];
    let count=0;
    stack.push(s);seen[s]=1;
    while (stack.length) {
      const o=stack.pop(),i=o%cols,j=(o-i)/cols;
      if (++count<=max) cells.push(o);
      // Neighbours row by row, west to east, as they have always been taken: the order the cells are summed in.
      const w=i>0,e=i<cols-1;
      if (j>0) {
        const q=o-cols;
        if (diagonal && w && mask[q-1] && !seen[q-1]) {seen[q-1]=1;stack.push(q-1);}
        if (mask[q] && !seen[q]) {seen[q]=1;stack.push(q);}
        if (diagonal && e && mask[q+1] && !seen[q+1]) {seen[q+1]=1;stack.push(q+1);}
      }
      if (w && mask[o-1] && !seen[o-1]) {seen[o-1]=1;stack.push(o-1);}
      if (e && mask[o+1] && !seen[o+1]) {seen[o+1]=1;stack.push(o+1);}
      if (j<rows-1) {
        const q=o+cols;
        if (diagonal && w && mask[q-1] && !seen[q-1]) {seen[q-1]=1;stack.push(q-1);}
        if (mask[q] && !seen[q]) {seen[q]=1;stack.push(q);}
        if (diagonal && e && mask[q+1] && !seen[q+1]) {seen[q+1]=1;stack.push(q+1);}
      }
    }
    if (count<min || count>max) continue;
    out.push(describe(cells,cols,step,origin));
  }
  return out.sort((a,b)=>b.area-a.area);
}
export function describe(cells,cols,step,origin=[0,0]) {
  let u=0,v=0,uu=0,vv=0,uv=0;
  // A cell's middle, a=ox+(o%cols+.5)*step, b=oz+(floor(o/cols)+.5)*step, worked out where it is used: no pair a cell.
  const ox=origin[0],oz=origin[1];
  for (const o of cells) {u+=ox+(o%cols+.5)*step;v+=oz+(Math.floor(o/cols)+.5)*step;}
  u/=cells.length;v/=cells.length;
  for (const o of cells) {const a=ox+(o%cols+.5)*step,b=oz+(Math.floor(o/cols)+.5)*step;uu+=(a-u)**2;vv+=(b-v)**2;uv+=(a-u)*(b-v);}
  const t=.5*Math.atan2(2*uv,uu-vv),ux=Math.cos(t),uz=Math.sin(t);
  let l0=Infinity,l1=-Infinity,s0=Infinity,s1=-Infinity;
  for (const o of cells) {
    const a=ox+(o%cols+.5)*step,b=oz+(Math.floor(o/cols)+.5)*step,p=(a-u)*ux+(b-v)*uz,q=(b-v)*ux-(a-u)*uz;
    l0=Math.min(l0,p);l1=Math.max(l1,p);s0=Math.min(s0,q);s1=Math.max(s1,q);
  }
  const long=l1-l0+step,short=s1-s0+step,area=cells.length*step*step;
  // Recentre on the box: an irregular blob's bounding box is what a piece must match.
  const cl=(l0+l1)/2,cs=(s0+s1)/2;
  return {cells,area,u:u+ux*cl-uz*cs,v:v+uz*cl+ux*cs,ux,uz,long,short,fill:area/(long*short)};
}
