// Read: painted lines on grass. Rectangles in a given frame, and how strongly a drawn layout agrees with the picture.
import {patch,ridge} from './evidence.js';
import {arc,boundsOf} from './geometry.js';
import {oncePerPicture} from '../ground/pixels.js';

const O=2,clamp=x=>x!==x?0:Math.max(-12,Math.min(12,x));

/** Sums of line response over a patch, so any straight stretch along either axis costs one subtraction. */
function responses({cols,rows,lum}) {
  const ru=new Float32Array((cols+1)*rows),rv=new Float32Array(cols*(rows+1));
  for (let j=O;j<rows-O;j++) for (let i=0;i<cols;i++) ru[j*(cols+1)+i+1]=ru[j*(cols+1)+i]+clamp(lum[j*cols+i]-(lum[(j-O)*cols+i]+lum[(j+O)*cols+i])/2);
  for (let i=O;i<cols-O;i++) for (let j=0;j<rows;j++) rv[(j+1)*cols+i]=rv[j*cols+i]+clamp(lum[j*cols+i]-(lum[j*cols+i-O]+lum[j*cols+i+O])/2);
  return {alongU:(j,a,b)=>b>a?(ru[j*(cols+1)+b]-ru[j*(cols+1)+a])/(b-a):0,alongV:(i,a,b)=>b>a?(rv[b*cols+i]-rv[a*cols+i])/(b-a):0};
}

/**
 * Painted rectangles in a frame, strongest first and not overlapping: [{u0,v0,u1,v1,strength,mid,weak,mean}].
 * `most` how many, `least` [long, wide] smallest sizes, `pad` metres searched past the frame, `across` also look for
 * fields played along v, `floor` the least a side may stand out, `bar` the least total,
 * `size` the area that counts as whole, `keep` how many lines each stretch may offer,
 * `overlapping` lets different readings of one place through, `largest` the longest side.
 */
export function paintedRectangles(tile,f,options={}) {
  if (!tile.imagery) return [];
  const pad=(options.pad ?? 4)+2,box=boundsOf(f.rect(-f.hu-pad,-f.hv-pad,f.hu+pad,f.hv+pad));
  return oncePerPicture(tile.imagery,`painted ${f.x},${f.z},${f.ux},${f.uz},${f.hu},${f.hv},${JSON.stringify(options)}`,box,()=>rectanglesIn(tile,f,options));
}
function rectanglesIn(tile,f,{most=1,least=null,pad=4,across=false,floor=1.4,bar=5.5,size=f.hu*f.hv*4,keep=9,overlapping=false,largest=Infinity}={}) {
  const step=.5,p=patch(tile,f,f.hu+pad,f.hv+pad,step);
  if (!p) return [];
  const {cols,rows}=p,{alongU,alongV}=responses(p),[minL,minW]=least ?? [Math.max(20,f.hu*.75),Math.max(13,f.hv*.75)];
  const peaks=(n,score)=>{
    const v=Array.from({length:n},(_,k)=>k<O || k>=n-O?0:score(k)),out=[];
    for (let k=1;k<n-1;k++) if (v[k]>.6 && v[k]>=v[k-1] && v[k]>v[k+1]) out.push([k,v[k]]);
    return out.sort((a,b)=>b[1]-a[1]).slice(0,keep).map(q=>q[0]);
  };
  // Lines may cover only part of the polygon: look at stretches as well as the middle.
  const bands=n=>[[.15,.85],[.05,.45],[.55,.95],[.3,.7]].map(([a,b])=>[Math.floor(n*a),Math.floor(n*b)]);
  const gather=(n,other,fn)=>[...new Set(bands(other).flatMap(([a,b])=>peaks(n,k=>fn(k,a,b))))].sort((a,b)=>a-b);
  const js=gather(rows,cols,alongU),is=gather(cols,rows,alongV),all=[];
  for (const j0 of js) for (const j1 of js) {
    const dj=(j1-j0)*step;
    if (dj<Math.min(minL,minW)) continue;
    for (const i0 of is) for (const i1 of is) {
      const di=(i1-i0)*step,flip=across && dj>di,long=flip?dj:di,wide=flip?di:dj;
      if (long<minL || long>largest || wide<minW || long<wide*1.12 || long>wide*2.3) continue;
      const sides=[alongU(j0,i0,i1),alongU(j1,i0,i1),alongV(i0,j0,j1),alongV(i1,j0,j1)],weak=Math.min(...sides);
      if (weak<floor) continue;
      const mean=sides.reduce((a,b)=>a+b)/4,mid=flip?alongU((j0+j1)>>1,i0,i1):alongV((i0+i1)>>1,j0,j1);
      // Past a point a stronger line is no better evidence: the outer rectangle must win over penalty boxes.
      const strength=Math.min(mean,5)*.6+Math.min(weak,3.5)*.9+Math.max(0,Math.min(3,mid))*.5+Math.sqrt(Math.min(1.5,di*dj/size))*4.5;
      if (strength>bar) all.push({u0:p.u(i0),u1:p.u(i1),v0:p.v(j0),v1:p.v(j1),strength,mid,weak,mean});
    }
  }
  all.sort((a,b)=>b.strength-a.strength || a.u0-b.u0 || a.v0-b.v0);
  const out=[];
  for (const q of all) {
    if (out.length>=most) break;
    if (overlapping?out.every(k=>Math.abs(q.u0-k.u0)+Math.abs(q.u1-k.u1)+Math.abs(q.v0-k.v0)+Math.abs(q.v1-k.v1)>6):out.every(k=>q.u0>k.u1-2 || q.u1<k.u0+2 || q.v0>k.v1-2 || q.v1<k.v0+2)) out.push(q);
  }
  return out;
}

/** Mean line strength of a frame's own border, its half-way line and its centre circle: {border, weak, mid, circle}. */
export function layoutEvidence(tile,f,radius) {
  const {hu:L,hv:W}=f,side=(u0,v0,u1,v1)=>ridge(tile,f.at(u0,v0),f.at(u1,v1),{trim:1});
  const sides=[side(-L,-W,L,-W),side(-L,W,L,W),side(-L,-W,-L,W),side(L,-W,L,W)];
  // Circles are marked by hand: the radius and the middle are rarely exact.
  let circle=0;
  if (radius) for (const r of [radius,radius-.5,radius-1]) for (const [a,b] of [[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5]]) {
    const ring=arc(...f.at(a,b),r,0,Math.PI*2,2.4);
    let sum=0;
    for (let k=1;k<ring.length;k++) sum+=ridge(tile,ring[k-1],ring[k]);
    circle=Math.max(circle,sum/(ring.length-1));
  }
  return {border:sides.reduce((a,b)=>a+b)/4,weak:Math.min(...sides),mid:side(0,-W,0,W),circle};
}
