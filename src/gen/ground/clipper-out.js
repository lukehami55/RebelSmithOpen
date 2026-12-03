// Clipper's output rings (see clipper.js): linked points, the records of the rings they make, and the joins to be made of them.

// One point: x, y, next, prev, record. One record: the index it goes by now, hole or not, the ring to its left, its points.
export let P=new Int32Array(5*8192);
let points=0,records=0;
export const R={idx:new Int32Array(256),hole:new Int32Array(256),left:new Int32Array(256),pts:new Int32Array(256),bottom:new Int32Array(256),node:new Int32Array(256)};
export let J=new Int32Array(4*1024);
export let joins=0;
let G=new Int32Array(3*64),ghostCount=0;

const twice=a=>{const b=new Int32Array(a.length*2);b.set(a);return b;};
export const recs=()=>records;
export function resetOut() {points=0;records=0;joins=0;ghostCount=0;}
export function newRec() {
  if (records===R.idx.length) for (const k in R) R[k]=twice(R[k]);
  const r=records++;
  R.idx[r]=r;R.hole[r]=0;R.left[r]=R.pts[r]=R.bottom[r]=R.node[r]=-1;
  return r;
}
function point(x,y,idx) {
  if (points+5>P.length) P=twice(P);
  const o=points;
  points+=5;
  P[o]=x;P[o+1]=y;P[o+4]=idx;
  return o;
}
/** A new point of a record before op, or the first. */
export function insertPt(r,op,x,y) {
  const o=point(x,y,R.idx[r]);
  if (op<0) {P[o+2]=P[o+3]=o;return o;}
  const p=P[op+3];
  P[o+2]=op;P[o+3]=p;P[p+2]=o;P[op+3]=o;
  return o;
}
export function duplicate(o,after) {
  const q=point(P[o],P[o+1],P[o+4]);
  if (after) {const n=P[o+2];P[q+2]=n;P[q+3]=o;P[n+3]=q;P[o+2]=q;}
  else {const p=P[o+3];P[q+3]=p;P[q+2]=o;P[p+2]=q;P[o+3]=q;}
  return q;
}
export function addJoin(a,b,x,y) {
  if (joins*4===J.length) J=twice(J);
  const o=joins++*4;
  J[o]=a;J[o+1]=b;J[o+2]=x;J[o+3]=y;
}
export function addGhost(op,x,y) {
  if (ghostCount*3===G.length) G=twice(G);
  const o=ghostCount++*3;
  G[o]=op;G[o+1]=x;G[o+2]=y;
}
export const ghosts=()=>ghostCount;
export const clearGhosts=()=>{ghostCount=0;};
export const ghostPt=k=>G[k*3],ghostX=k=>G[k*3+1],ghostY=k=>G[k*3+2];

export function reverseLinks(o) {
  const p0=P;
  let p=o;
  do {
    const n=p0[p+2];
    p0[p+2]=p0[p+3];p0[p+3]=n;
    p=n;
  } while (p!==o);
}
export function area(o) {
  if (o<0) return 0;
  const p0=P;
  let a=0,p=o;
  do {
    const q=p0[p+3];
    a+=(p0[q]+p0[p])*(p0[q+1]-p0[p+1]);
    p=p0[p+2];
  } while (p!==o);
  return a*.5;
}

const slope=(a,b)=>P[a+1]===P[b+1]?-9007199254740992:(P[b]-P[a])/(P[b+1]-P[a+1]);
const same=(a,b)=>P[a]===P[b] && P[a+1]===P[b+1];
function firstIsBottom(a,b) {
  const lean=(o,k)=>{let p=P[o+k];while (same(p,o) && p!==o) p=P[p+k];return Math.abs(slope(o,p));};
  const ap=lean(a,3),an=lean(a,2),bp=lean(b,3),bn=lean(b,2);
  if (Math.max(ap,an)===Math.max(bp,bn) && Math.min(ap,an)===Math.min(bp,bn)) return area(a)>0;
  return ap>=bp && ap>=bn || an>=bp && an>=bn;
}
function bottomOf(o) {
  let dups=-1,p=P[o+2];
  while (p!==o) {
    if (P[p+1]>P[o+1]) {o=p;dups=-1;}
    else if (P[p+1]===P[o+1] && P[p]<=P[o]) {
      if (P[p]<P[o]) {dups=-1;o=p;}
      else if (P[p+2]!==o && P[p+3]!==o) dups=p;
    }
    p=P[p+2];
  }
  if (dups>=0) while (dups!==p) {
    if (!firstIsBottom(p,dups)) o=dups;
    dups=P[dups+2];
    while (!same(dups,o)) dups=P[dups+2];
  }
  return o;
}
export function lowermost(a,b) {
  if (R.bottom[a]<0) R.bottom[a]=bottomOf(R.pts[a]);
  if (R.bottom[b]<0) R.bottom[b]=bottomOf(R.pts[b]);
  const p=R.bottom[a],q=R.bottom[b];
  if (P[p+1]!==P[q+1]) return P[p+1]>P[q+1]?a:b;
  if (P[p]!==P[q]) return P[p]<P[q]?a:b;
  if (P[p+2]===p) return b;
  if (P[q+2]===q) return a;
  return firstIsBottom(p,q)?a:b;
}

/** Drops points that repeat or lie on the line through their neighbours. */
export function fixPolygons() {
  const p0=P;
  for (let r=0;r<records;r++) {
    let o=R.pts[r],ok=-1;
    if (o<0) continue;
    R.bottom[r]=-1;
    for (;;) {
      const p=p0[o+3],n=p0[o+2];
      if (p===o || p===n) {o=-1;break;}
      const x=p0[o],y=p0[o+1],a=p0[p],b=p0[p+1],c=p0[n],d=p0[n+1];
      if (x===c && y===d || x===a && y===b || (b-y)*(x-c)-(a-x)*(y-d)===0) {
        ok=-1;
        p0[p+2]=n;p0[n+3]=p;
        o=p;
      } else if (o===ok) break;
      else {
        if (ok<0) ok=o;
        o=n;
      }
    }
    R.pts[r]=o;
  }
}
function ring(o,least) {
  const p0=P;
  let count=0,p=o;
  do {count++;p=p0[p+2];} while (p!==o);
  if (count<least) return null;
  const out=new Array(count);
  p=p0[o+3];
  for (let i=0;i<count;i++) {out[i]={X:p0[p],Y:p0[p+1]};p=p0[p+3];}
  return out;
}
/** The rings of a run. */
export function rings() {
  const out=[];
  for (let r=0;r<records;r++) {
    const list=R.pts[r]<0?null:ring(R.pts[r],2);
    if (list) out.push(list);
  }
  return out;
}
/** Outer rings with the holes in them, islands in holes after the outline they lie in. */
export function polygons() {
  const list=[],childs=[],top=[];
  for (let r=0;r<records;r++) {
    const contour=R.pts[r]<0?null:ring(R.pts[r],3);
    if (!contour) continue;
    let l=R.left[r];
    if (l>=0 && (R.hole[r]===R.hole[l] || R.pts[l]<0)) {
      while (l>=0 && (R.hole[l]===R.hole[r] || R.pts[l]<0)) l=R.left[l];
      R.left[r]=l;
    }
    R.node[r]=list.length;
    list.push(contour);childs.push([]);
  }
  for (let r=0;r<records;r++) {
    if (R.node[r]<0) continue;
    const l=R.left[r];
    (l>=0 && R.node[l]>=0?childs[R.node[l]]:top).push(R.node[r]);
  }
  const out=[],visit=nodes=>{
    for (const k of nodes) {
      out.push({outer:list[k],holes:childs[k].map(h=>list[h])});
      for (const h of childs[k]) visit(childs[h]);
    }
  };
  visit(top);
  return out;
}
