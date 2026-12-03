// Clipper's last step (see clipper.js): rings that share an edge become one, rings that touch themselves are parted.
import {J,P,R,area,duplicate,joins,lowermost,newRec,recs,reverseLinks} from './clipper-out.js';

const same=(a,b)=>P[a]===P[b] && P[a+1]===P[b+1];
const is=(o,x,y)=>P[o]===x && P[o+1]===y;

function recOf(idx) {
  while (idx!==R.idx[idx]) idx=R.idx[idx];
  return idx;
}
function rightOf(a,b) {
  do {
    a=R.left[a];
    if (a===b) return true;
  } while (a>=0);
  return false;
}
/** 1 inside, 0 outside, -1 on the outline. */
function within(x,y,op) {
  const p0=P;
  let result=0,o=op,ax=p0[o],ay=p0[o+1];
  do {
    o=p0[o+2];
    const bx=p0[o],by=p0[o+1];
    if (by===y && (bx===x || ay===y && (bx>x)===(ax<x))) return -1;
    if ((ay<y)!==(by<y)) {
      if (ax>=x && bx>x) result=1-result;
      else if (ax>=x || bx>x) {
        const d=(ax-x)*(by-y)-(bx-x)*(ay-y);
        if (d===0) return -1;
        if ((d>0)===(by>ay)) result=1-result;
      }
    }
    ax=bx;ay=by;
  } while (o!==op);
  return result;
}
/** Does the ring of b hold the ring of a? */
function holds(a,b) {
  let o=a;
  do {
    const r=within(P[o],P[o+1],b);
    if (r>=0) return r>0;
    o=P[o+2];
  } while (o!==a);
  return true;
}
function left(r) {
  let l=R.left[r];
  while (l>=0 && R.pts[l]<0) l=R.left[l];
  return l;
}
function refit1(old,now) {
  for (let r=0;r<recs();r++) if (R.pts[r]>=0 && left(r)===old && holds(R.pts[r],R.pts[now])) R.left[r]=now;
}
function refit2(inner,outer) {
  const beyond=R.left[outer];
  for (let r=0;r<recs();r++) {
    if (R.pts[r]<0 || r===outer || r===inner) continue;
    const l=left(r);
    if (l!==beyond && l!==inner && l!==outer) continue;
    if (holds(R.pts[r],R.pts[inner])) R.left[r]=inner;
    else if (holds(R.pts[r],R.pts[outer])) R.left[r]=outer;
    else if (R.left[r]===inner || R.left[r]===outer) R.left[r]=beyond;
  }
}
function refit3(old,now) {
  for (let r=0;r<recs();r++) if (R.pts[r]>=0 && left(r)===old) R.left[r]=now;
}

/** Moves along a flat run to where it is to be cut: the two ends of the cut. */
const cut=[0,0];
function cutAt(o,right,x,y,discard) {
  if (right) {
    while (P[P[o+2]]<=x && P[P[o+2]]>=P[o] && P[P[o+2]+1]===y) o=P[o+2];
    if (discard && P[o]!==x) o=P[o+2];
  } else {
    while (P[P[o+2]]>=x && P[P[o+2]]<=P[o] && P[P[o+2]+1]===y) o=P[o+2];
    if (!discard && P[o]!==x) o=P[o+2];
  }
  const after=right?!discard:discard;
  let b=duplicate(o,after);
  if (!is(b,x,y)) {
    o=b;
    P[o]=x;P[o+1]=y;
    b=duplicate(o,after);
  }
  cut[0]=o;cut[1]=b;
}
function joinFlat(o1,o1b,o2,o2b,x,y,discard) {
  const r1=P[o1]<=P[o1b],r2=P[o2]<=P[o2b];
  if (r1===r2) return false;
  cutAt(o1,r1,x,y,discard);
  o1=cut[0];o1b=cut[1];
  cutAt(o2,r2,x,y,discard);
  o2=cut[0];o2b=cut[1];
  if (r1===discard) {P[o1+3]=o2;P[o2+2]=o1;P[o1b+2]=o2b;P[o2b+3]=o1b;}
  else {P[o1+2]=o2;P[o2+3]=o1;P[o1b+3]=o2b;P[o2b+2]=o1b;}
  return true;
}
function link(j,o1,o2,backward) {
  const a=duplicate(o1,!backward),b=duplicate(o2,backward);
  if (backward) {P[o1+3]=o2;P[o2+2]=o1;P[a+2]=b;P[b+3]=a;}
  else {P[o1+2]=o2;P[o2+3]=o1;P[a+3]=b;P[b+2]=a;}
  J[j]=o1;J[j+1]=a;
  return true;
}
const along=(a,b,x,y)=>(P[a+1]-P[b+1])*(P[b]-x)-(P[a]-P[b])*(P[b+1]-y)===0;
function joinPoints(j,r1,r2) {
  let o1=J[j],o2=J[j+1],b1,b2;
  const x=J[j+2],y=J[j+3],flat=P[o1+1]===y;
  if (flat && is(o1,x,y) && is(o2,x,y)) {
    if (r1!==r2) return false;
    b1=P[o1+2];
    while (b1!==o1 && is(b1,x,y)) b1=P[b1+2];
    b2=P[o2+2];
    while (b2!==o2 && is(b2,x,y)) b2=P[b2+2];
    const v1=P[b1+1]>y,v2=P[b2+1]>y;
    return v1===v2?false:link(j,o1,o2,v1);
  }
  if (flat) {
    b1=o1;
    while (P[P[o1+3]+1]===P[o1+1] && P[o1+3]!==b1 && P[o1+3]!==o2) o1=P[o1+3];
    while (P[P[b1+2]+1]===P[b1+1] && P[b1+2]!==o1 && P[b1+2]!==o2) b1=P[b1+2];
    if (P[b1+2]===o1 || P[b1+2]===o2) return false;
    b2=o2;
    while (P[P[o2+3]+1]===P[o2+1] && P[o2+3]!==b2 && P[o2+3]!==b1) o2=P[o2+3];
    while (P[P[b2+2]+1]===P[b2+1] && P[b2+2]!==o2 && P[b2+2]!==o1) b2=P[b2+2];
    if (P[b2+2]===o2 || P[b2+2]===o1) return false;
    const lo=Math.max(Math.min(P[o1],P[b1]),Math.min(P[o2],P[b2])),hi=Math.min(Math.max(P[o1],P[b1]),Math.max(P[o2],P[b2]));
    if (lo>=hi) return false;
    let at,discard;
    if (P[o1]>=lo && P[o1]<=hi) {at=o1;discard=P[o1]>P[b1];}
    else if (P[o2]>=lo && P[o2]<=hi) {at=o2;discard=P[o2]>P[b2];}
    else if (P[b1]>=lo && P[b1]<=hi) {at=b1;discard=P[b1]>P[o1];}
    else {at=b2;discard=P[b2]>P[o2];}
    J[j]=o1;J[j+1]=o2;
    return joinFlat(o1,b1,o2,b2,P[at],P[at+1],discard);
  }
  b1=P[o1+2];
  while (same(b1,o1) && b1!==o1) b1=P[b1+2];
  const v1=P[b1+1]>P[o1+1] || !along(o1,b1,x,y);
  if (v1) {
    b1=P[o1+3];
    while (same(b1,o1) && b1!==o1) b1=P[b1+3];
    if (P[b1+1]>P[o1+1] || !along(o1,b1,x,y)) return false;
  }
  b2=P[o2+2];
  while (same(b2,o2) && b2!==o2) b2=P[b2+2];
  const v2=P[b2+1]>P[o2+1] || !along(o2,b2,x,y);
  if (v2) {
    b2=P[o2+3];
    while (same(b2,o2) && b2!==o2) b2=P[b2+3];
    if (P[b2+1]>P[o2+1] || !along(o2,b2,x,y)) return false;
  }
  if (b1===o1 || b2===o2 || b1===b2 || r1===r2 && v1===v2) return false;
  return link(j,o1,o2,v1);
}

export function joinCommonEdges(tree,reverse) {
  for (let i=0;i<joins;i++) {
    const j=i*4,r1=recOf(P[J[j]+4]);
    let r2=recOf(P[J[j+1]+4]);
    if (R.pts[r1]<0 || R.pts[r2]<0) continue;
    const state=r1===r2?r1:rightOf(r1,r2)?r2:rightOf(r2,r1)?r1:lowermost(r1,r2);
    if (!joinPoints(j,r1,r2)) continue;
    if (r1!==r2) {
      R.pts[r2]=R.bottom[r2]=-1;
      R.idx[r2]=R.idx[r1];
      R.hole[r1]=R.hole[state];
      if (state===r2) R.left[r1]=R.left[r2];
      R.left[r2]=r1;
      if (tree) refit3(r2,r1);
      continue;
    }
    R.pts[r1]=J[j];R.bottom[r1]=-1;
    r2=newRec();
    R.pts[r2]=J[j+1];
    let o=R.pts[r2];
    do {P[o+4]=R.idx[r2];o=P[o+3];} while (o!==R.pts[r2]);
    const turn=r=>{if ((R.hole[r]!==(reverse?1:0))===(area(R.pts[r])>0)) reverseLinks(R.pts[r]);};
    if (holds(R.pts[r2],R.pts[r1])) {
      R.hole[r2]=R.hole[r1]?0:1;R.left[r2]=r1;
      if (tree) refit2(r2,r1);
      turn(r2);
    } else if (holds(R.pts[r1],R.pts[r2])) {
      R.hole[r2]=R.hole[r1];R.hole[r1]=R.hole[r2]?0:1;
      R.left[r2]=R.left[r1];R.left[r1]=r2;
      if (tree) refit2(r1,r2);
      turn(r1);
    } else {
      R.hole[r2]=R.hole[r1];R.left[r2]=R.left[r1];
      if (tree) refit1(r1,r2);
    }
  }
}
