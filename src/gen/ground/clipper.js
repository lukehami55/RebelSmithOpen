// Polygon booleans and offsets: Clipper 6.4.2 (Angus Johnson 2010-2017, JavaScript by Timo 2012-2017, Boost Software License 1.0,
// see public/Third-Party-Licenses.txt), rewritten over flat arrays. Same algorithm, same results to the last point and in the
// same order (clipper.test.js compares it with clipper-lib); closed paths only. A third of a tile's work was spent in the original:
// every edge was five objects, every beam walked lists, sorted by insertion, and measured every edge three times.
import {joinCommonEdges} from './clipper-join.js';
import {P,R,addGhost,addJoin,area,clearGhosts,fixPolygons,ghostPt,ghostX,ghostY,ghosts,insertPt,lowermost,newRec,recs,resetOut,reverseLinks} from './clipper-out.js';

export const INTERSECTION=0,UNION=1,DIFFERENCE=2;
export const NONZERO=1,POSITIVE=2,NEGATIVE=3;
/** Beyond this, products of differences no longer fit a double: the library's wide arithmetic is needed (clip.js). */
export const RANGE=47453132;
// The products are of coordinate differences. Keep all operands of a cut
// inside one window of width 2*RANGE, without translating or rounding any
// vertices. Leave room for the window on either side in signed Int32 storage.
export function windowCentre(mm) {
  return Math.abs(mm)<=RANGE?0:Math.max(-2000000000,Math.min(2000000000,mm));
}
const HORIZONTAL=-9007199254740992;

// One edge: 32 ints. What every beam reads lies in the first sixteen; slots 14 and 15 are the slope, read as a double.
const BOTX=0,BOTY=1,CURX=2,TOPX=3,TOPY=4,NAEL=5,PAEL=6,NSEL=7,PSEL=8,LML=9,OUT=10,WD=11,SIDE=12,TYP=13,WC=16,WC2=17,NEXT=18,PREV=19,DELTAX=20,DELTAY=21,CURY=22;
let cap=4096,E=new Int32Array(cap*32),D=new Float64Array(E.buffer),used=0;
function grow(edges) {
  if (edges<=cap) return;
  while (cap<edges) cap*=2;
  const next=new Int32Array(cap*32);
  next.set(E.subarray(0,used*32));
  E=next;D=new Float64Array(E.buffer);
}
const dx=e=>D[(e>>1)+7];
const round=a=>a<0?Math.ceil(a-.5):Math.floor(a+.5);

let minima=0,lmY=new Int32Array(256),lmL=new Int32Array(256),lmR=new Int32Array(256),order=new Float64Array(256),at=0;
let heap=new Int32Array(1024),beams=0;
let active=-1,sorted=-1,beamY=0,type=0,subjFill=0,clipFill=0,reverse=false,tree=false;

export function begin() {used=0;minima=0;}

// ---- paths in ----
/** Adds a closed path, count points of xy (x,y pairs) from `from`. */
export function addPath(xy,from,count,typ) {
  let high=count-1;
  while (high>0 && xy[from+high*2]===xy[from] && xy[from+high*2+1]===xy[from+1]) high--;
  while (high>0 && xy[from+high*2]===xy[from+high*2-2] && xy[from+high*2+1]===xy[from+high*2-1]) high--;
  if (high<2) return;
  grow(used+high+1);
  const base=used*32,last=base+high*32,e0=E;
  for (let i=0,e=base;i<=high;i++,e+=32) {
    e0.fill(0,e,e+32);
    e0[e+CURX]=xy[from+i*2];e0[e+CURY]=xy[from+i*2+1];
    e0[e+NEXT]=i===high?base:e+32;e0[e+PREV]=i?e-32:last;
    e0[e+OUT]=e0[e+NAEL]=e0[e+PAEL]=e0[e+NSEL]=e0[e+PSEL]=e0[e+LML]=-1;
  }
  let start=base,e=base,stop=base;
  for (;;) {
    const p=e0[e+PREV],n=e0[e+NEXT];
    if (p===n) break;
    const x=e0[e+CURX],y=e0[e+CURY];
    if ((e0[p+CURY]-y)*(x-e0[n+CURX])-(e0[p+CURX]-x)*(y-e0[n+CURY])===0) {
      if (e===start) start=n;
      e0[p+NEXT]=n;e0[n+PREV]=p;
      e=p;stop=p;
      // (the library steps to the edge after, then back)
      continue;
    }
    e=n;
    if (e===stop) break;
  }
  if (e0[e+PREV]===e0[e+NEXT]) return;
  let flat=true;
  e=start;
  do {
    const n=e0[e+NEXT],x=e0[e+CURX],y=e0[e+CURY],u=e0[n+CURX],v=e0[n+CURY];
    if (y>=v) {e0[e+BOTX]=x;e0[e+BOTY]=y;e0[e+TOPX]=u;e0[e+TOPY]=v;} else {e0[e+TOPX]=x;e0[e+TOPY]=y;e0[e+BOTX]=u;e0[e+BOTY]=v;}
    const a=e0[e+TOPX]-e0[e+BOTX],b=e0[e+TOPY]-e0[e+BOTY];
    e0[e+DELTAX]=a;e0[e+DELTAY]=b;
    D[(e>>1)+7]=b===0?HORIZONTAL:a/b;
    e0[e+TYP]=typ;
    e=n;
    if (flat && e0[e+CURY]!==e0[start+CURY]) flat=false;
  } while (e!==start);
  if (flat) return;
  used+=high+1;
  const before=e0[e+PREV];
  if (e0[before+BOTX]===e0[before+TOPX] && e0[before+BOTY]===e0[before+TOPY]) e=e0[e+NEXT];
  let first=-1;
  for (;;) {
    e=nextMinimum(e);
    if (e===first) break;
    if (first<0) first=e;
    const p=e0[e+PREV],forward=!(dx(e)<dx(p)),left=forward?e:p,right=forward?p:e;
    e0[left+SIDE]=0;e0[right+SIDE]=1;
    e0[left+WD]=e0[left+NEXT]===right?-1:1;
    e0[right+WD]=-e0[left+WD];
    if (minima===lmY.length) {lmY=wider(lmY);lmL=wider(lmL);lmR=wider(lmR);order=new Float64Array(lmY.length);}
    lmY[minima]=e0[e+BOTY];lmL[minima]=left;lmR[minima]=right;minima++;
    e=bound(left,forward);
    const other=bound(right,!forward);
    if (!forward) e=other;
  }
}
const wider=a=>{const b=new Int32Array(a.length*2);b.set(a);return b;};
function nextMinimum(e) {
  const e0=E;
  for (;;) {
    for (;;) {
      const p=e0[e+PREV];
      if (e0[e+BOTX]===e0[p+BOTX] && e0[e+BOTY]===e0[p+BOTY] && !(e0[e+CURX]===e0[e+TOPX] && e0[e+CURY]===e0[e+TOPY])) break;
      e=e0[e+NEXT];
    }
    if (dx(e)!==HORIZONTAL && dx(e0[e+PREV])!==HORIZONTAL) break;
    while (dx(e0[e+PREV])===HORIZONTAL) e=e0[e+PREV];
    const e2=e;
    while (dx(e)===HORIZONTAL) e=e0[e+NEXT];
    if (e0[e+TOPY]===e0[e0[e+PREV]+BOTY]) continue;
    if (e0[e0[e2+PREV]+BOTX]<e0[e+BOTX]) e=e2;
    break;
  }
  return e;
}
const turnAbout=e=>{const t=E[e+TOPX];E[e+TOPX]=E[e+BOTX];E[e+BOTX]=t;};
/** Links the edges of one bound, bottom to top, and returns the edge past it. */
function bound(e,forward) {
  const e0=E,F=forward?NEXT:PREV,B=forward?PREV:NEXT;
  let result=e;
  if (dx(e)===HORIZONTAL) {
    const s=e0[e+B];
    if (dx(s)===HORIZONTAL) {if (e0[s+BOTX]!==e0[e+BOTX] && e0[s+TOPX]!==e0[e+BOTX]) turnAbout(e);}
    else if (e0[s+BOTX]!==e0[e+BOTX]) turnAbout(e);
  }
  const start=e;
  while (e0[result+TOPY]===e0[e0[result+F]+BOTY]) result=e0[result+F];
  if (dx(result)===HORIZONTAL) {
    let h=result;
    while (dx(e0[h+B])===HORIZONTAL) h=e0[h+B];
    const a=e0[e0[h+B]+TOPX],b=e0[e0[result+F]+TOPX];
    if (a>b || !forward && a===b) result=e0[h+B];
  }
  while (e!==result) {
    e0[e+LML]=e0[e+F];
    if (dx(e)===HORIZONTAL && e!==start && e0[e+BOTX]!==e0[e0[e+B]+TOPX]) turnAbout(e);
    e=e0[e+F];
  }
  if (dx(e)===HORIZONTAL && e!==start && e0[e+BOTX]!==e0[e0[e+B]+TOPX]) turnAbout(e);
  return e0[result+F];
}

// ---- beams: a heap of heights, highest first ----
function pushBeam(y) {
  if (beams===heap.length) heap=wider(heap);
  let i=beams++;
  while (i>0) {
    const p=(i-1)>>1;
    if (heap[p]>=y) break;
    heap[i]=heap[p];i=p;
  }
  heap[i]=y;
}
function popBeam() {
  const top=heap[0];
  do {
    const y=heap[--beams];
    let i=0;
    for (;;) {
      let c=i*2+1;
      if (c>=beams) break;
      if (c+1<beams && heap[c+1]>heap[c]) c++;
      if (heap[c]<=y) break;
      heap[i]=heap[c];i=c;
    }
    heap[i]=y;
  } while (beams>0 && heap[0]===top);
  return top;
}

// ---- the run ----
/** Runs one operation over the added paths; afterwards finish() reads the rings. */
export function execute(clipType,subject,clip,{reversed=false,asTree=false}={}) {
  type=clipType;subjFill=subject;clipFill=clip;reverse=reversed;tree=asTree;
  resetOut();
  active=sorted=-1;beams=0;at=0;
  if (!minima) return;
  for (let i=0;i<minima;i++) order[i]=-(lmY[i]*1048576+i);
  order.subarray(0,minima).sort();
  for (let i=0;i<minima;i++) {
    const l=lmL[i],r=lmR[i];
    pushBeam(lmY[i]);
    E[l+CURX]=E[l+BOTX];E[l+OUT]=-1;E[r+CURX]=E[r+BOTX];E[r+OUT]=-1;
  }
  let bottom=popBeam();
  insertMinima(bottom);
  while (beams>0 || at<minima) {
    const top=beams>0?popBeam():0;
    horizontals();
    clearGhosts();
    if (!crossings(top)) {resetOut();return;}
    topOfBeam(top);
    bottom=top;
    insertMinima(bottom);
  }
  for (let r=0;r<recs();r++) if (R.pts[r]>=0 && (R.hole[r]!==(reverse?1:0))===(area(R.pts[r])>0)) reverseLinks(R.pts[r]);
  joinCommonEdges(tree,reverse);
  fixPolygons();
}

function insertMinima(y) {
  beamY=y;
  const e0=E;
  while (at<minima) {
    const key=-order[at],i=key-Math.floor(key/1048576)*1048576;
    if (lmY[i]!==y) break;
    at++;
    const lb=lmL[i],rb=lmR[i];
    let op1=-1;
    insertActive(lb,-1);
    insertActive(rb,lb);
    setWinding(lb);
    e0[rb+WC]=e0[lb+WC];e0[rb+WC2]=e0[lb+WC2];
    if (contributing(lb)) op1=localMin(lb,rb,e0[lb+BOTX],e0[lb+BOTY]);
    pushBeam(e0[lb+TOPY]);
    const flat=e0[rb+DELTAY]===0;
    if (flat) {
      if (e0[rb+LML]>=0) pushBeam(e0[e0[rb+LML]+TOPY]);
      pushSorted(rb);
    } else pushBeam(e0[rb+TOPY]);
    if (op1>=0 && flat) for (let k=0,n=ghosts();k<n;k++) if (overlap(P[ghostPt(k)],ghostX(k),e0[rb+BOTX],e0[rb+TOPX])) addJoin(ghostPt(k),op1,ghostX(k),ghostY(k));
    const p=e0[lb+PAEL];
    if (e0[lb+OUT]>=0 && p>=0 && e0[p+CURX]===e0[lb+BOTX] && e0[p+OUT]>=0 && alike(p,lb)) {
      const op2=addPt(p,e0[lb+BOTX],e0[lb+BOTY]);
      addJoin(op1,op2,e0[lb+TOPX],e0[lb+TOPY]);
    }
    if (e0[lb+NAEL]!==rb) {
      const q=e0[rb+PAEL];
      if (e0[rb+OUT]>=0 && e0[q+OUT]>=0 && alike(q,rb)) {
        const op2=addPt(q,e0[rb+BOTX],e0[rb+BOTY]);
        addJoin(op1,op2,e0[rb+TOPX],e0[rb+TOPY]);
      }
      for (let e=e0[lb+NAEL];e>=0 && e!==rb;e=e0[e+NAEL]) cross(rb,e,e0[lb+CURX],beamY);
    }
  }
}
/** Same slope from where two edges stand now to their tops. Every active edge stands at the height of the beam. */
const alike=(a,b)=>(beamY-E[a+TOPY])*(E[b+CURX]-E[b+TOPX])-(E[a+CURX]-E[a+TOPX])*(beamY-E[b+TOPY])===0;
const overlap=(a,b,c,d)=>{
  if (a>b) {const t=a;a=b;b=t;}
  if (c>d) {const t=c;c=d;d=t;}
  return a<d && c<b;
};

function insertActive(e,from) {
  const e0=E;
  if (active<0) {
    e0[e+PAEL]=e0[e+NAEL]=-1;
    active=e;
  } else if (from<0 && before(active,e)) {
    e0[e+PAEL]=-1;e0[e+NAEL]=active;
    e0[active+PAEL]=e;
    active=e;
  } else {
    if (from<0) from=active;
    // Most are told apart by where they stand.
    const x=e0[e+CURX];
    for (;;) {
      const n=e0[from+NAEL];
      if (n<0) break;
      const c=e0[n+CURX];
      if (c===x?before(n,e):x<c) break;
      from=n;
    }
    const n=e0[from+NAEL];
    e0[e+NAEL]=n;
    if (n>=0) e0[n+PAEL]=e;
    e0[e+PAEL]=from;
    e0[from+NAEL]=e;
  }
}
const topX=(e,y)=>y===E[e+TOPY]?E[e+TOPX]:E[e+BOTX]+round(dx(e)*(y-E[e+BOTY]));
function before(e1,e2) {
  const e0=E;
  if (e0[e2+CURX]!==e0[e1+CURX]) return e0[e2+CURX]<e0[e1+CURX];
  if (e0[e2+TOPY]>e0[e1+TOPY]) return e0[e2+TOPX]<topX(e1,e0[e2+TOPY]);
  return e0[e1+TOPX]>topX(e2,e0[e1+TOPY]);
}
function contributing(e) {
  const wc=E[e+WC],w2=E[e+WC2],subject=E[e+TYP]===0,fill=subject?subjFill:clipFill,other=subject?clipFill:subjFill;
  if (fill===NONZERO?wc!==1 && wc!==-1:fill===POSITIVE?wc!==1:wc!==-1) return false;
  const inside=other===NONZERO?w2!==0:other===POSITIVE?w2>0:w2<0;
  return type===INTERSECTION || type===DIFFERENCE && !subject?inside:!inside;
}
function setWinding(edge) {
  const e0=E,typ=e0[edge+TYP],wd=e0[edge+WD];
  let e=e0[edge+PAEL];
  while (e>=0 && e0[e+TYP]!==typ) e=e0[e+PAEL];
  let w2=0;
  if (e<0) {
    e0[edge+WC]=wd;
    e=active;
  } else {
    const wc=e0[e+WC],d=e0[e+WD];
    if (wc*d<0) e0[edge+WC]=wc>1 || wc<-1?d*wd<0?wc:wc+wd:wd;
    else e0[edge+WC]=d*wd<0?wc:wc+wd;
    w2=e0[e+WC2];
    e=e0[e+NAEL];
  }
  while (e!==edge) {w2+=e0[e+WD];e=e0[e+NAEL];}
  e0[edge+WC2]=w2;
}

function pushSorted(e) {
  E[e+NSEL]=sorted;E[e+PSEL]=-1;
  if (sorted>=0) E[sorted+PSEL]=e;
  sorted=e;
}
function remove(e) {
  const e0=E,p=e0[e+PAEL],n=e0[e+NAEL];
  if (p<0 && n<0 && e!==active) return;
  if (p>=0) e0[p+NAEL]=n;else active=n;
  if (n>=0) e0[n+PAEL]=p;
  e0[e+NAEL]=e0[e+PAEL]=-1;
}
/** The next edge of a bound takes the place of the one that ended. */
function advance(e) {
  const e0=E,l=e0[e+LML],p=e0[e+PAEL],n=e0[e+NAEL];
  if (l<0) throw new Error('clipper: a bound ended early');
  e0[l+OUT]=e0[e+OUT];
  if (p>=0) e0[p+NAEL]=l;else active=l;
  if (n>=0) e0[n+PAEL]=l;
  e0[l+SIDE]=e0[e+SIDE];e0[l+WD]=e0[e+WD];e0[l+WC]=e0[e+WC];e0[l+WC2]=e0[e+WC2];
  e0[l+CURX]=e0[l+BOTX];
  e0[l+PAEL]=p;e0[l+NAEL]=n;
  if (e0[l+DELTAY]!==0) pushBeam(e0[l+TOPY]);
  return l;
}
function swapActive(a,b) {
  const e0=E;
  if (e0[a+NAEL]===e0[a+PAEL] || e0[b+NAEL]===e0[b+PAEL]) return;
  swap(a,b,NAEL,PAEL);
  if (e0[a+PAEL]<0) active=a;else if (e0[b+PAEL]<0) active=b;
}
function swapSorted(a,b) {
  const e0=E;
  if (e0[a+NSEL]<0 && e0[a+PSEL]<0 || e0[b+NSEL]<0 && e0[b+PSEL]<0) return;
  swap(a,b,NSEL,PSEL);
  if (e0[a+PSEL]<0) sorted=a;else if (e0[b+PSEL]<0) sorted=b;
}
function swap(a,b,N,Q) {
  const e0=E;
  if (e0[b+N]===a) {const t=a;a=b;b=t;}
  if (e0[a+N]===b) {
    const n=e0[b+N],p=e0[a+Q];
    if (n>=0) e0[n+Q]=a;
    if (p>=0) e0[p+N]=b;
    e0[b+Q]=p;e0[b+N]=a;
    e0[a+Q]=b;e0[a+N]=n;
    return;
  }
  const n=e0[a+N],p=e0[a+Q];
  e0[a+N]=e0[b+N];
  if (e0[a+N]>=0) e0[e0[a+N]+Q]=a;
  e0[a+Q]=e0[b+Q];
  if (e0[a+Q]>=0) e0[e0[a+Q]+N]=a;
  e0[b+N]=n;
  if (n>=0) e0[n+Q]=b;
  e0[b+Q]=p;
  if (p>=0) e0[p+N]=b;
}

// ---- output points ----
function addPt(e,x,y) {
  const e0=E,r=e0[e+OUT];
  if (r<0) {
    const q=newRec(),o=insertPt(q,-1,x,y);
    R.pts[q]=o;
    holeState(e,q);
    e0[e+OUT]=q;
    return o;
  }
  const op=R.pts[r],front=e0[e+SIDE]===0,near=front?op:P[op+3];
  if (P[near]===x && P[near+1]===y) return near;
  const o=insertPt(r,op,x,y);
  if (front) R.pts[r]=o;
  return o;
}
const lastPt=e=>{const op=R.pts[E[e+OUT]];return E[e+SIDE]===0?op:P[op+3];};
function holeState(edge,rec) {
  const e0=E;
  let e=e0[edge+PAEL],left=-1;
  while (e>=0) {
    const o=e0[e+OUT];
    if (o>=0) {
      if (left<0) left=e;
      else if (e0[left+OUT]===o) left=-1;
    }
    e=e0[e+PAEL];
  }
  if (left<0) {R.left[rec]=-1;R.hole[rec]=0;}
  else {const q=e0[left+OUT];R.left[rec]=q;R.hole[rec]=R.hole[q]?0:1;}
}
function localMax(e1,e2,x,y) {
  addPt(e1,x,y);
  const e0=E;
  if (e0[e1+OUT]===e0[e2+OUT]) {e0[e1+OUT]=-1;e0[e2+OUT]=-1;}
  else if (e0[e1+OUT]<e0[e2+OUT]) append(e1,e2);
  else append(e2,e1);
}
function localMin(e1,e2,x,y) {
  const e0=E;
  let result,e,p;
  if (e0[e2+DELTAY]===0 || dx(e1)>dx(e2)) {
    result=addPt(e1,x,y);
    e0[e2+OUT]=e0[e1+OUT];
    e0[e1+SIDE]=0;e0[e2+SIDE]=1;
    e=e1;
    p=e0[e+PAEL]===e2?e0[e2+PAEL]:e0[e+PAEL];
  } else {
    result=addPt(e2,x,y);
    e0[e1+OUT]=e0[e2+OUT];
    e0[e1+SIDE]=1;e0[e2+SIDE]=0;
    e=e2;
    p=e0[e+PAEL]===e1?e0[e1+PAEL]:e0[e+PAEL];
  }
  if (p>=0 && e0[p+OUT]>=0 && e0[p+TOPY]<y && e0[e+TOPY]<y) {
    const a=topX(p,y),b=topX(e,y);
    if (a===b && (y-e0[p+TOPY])*(b-e0[e+TOPX])-(a-e0[p+TOPX])*(y-e0[e+TOPY])===0) addJoin(result,addPt(p,x,y),e0[e+TOPX],e0[e+TOPY]);
  }
  return result;
}
function rightOf(a,b) {
  do {
    a=R.left[a];
    if (a===b) return true;
  } while (a>=0);
  return false;
}
function append(e1,e2) {
  const e0=E,r1=e0[e1+OUT],r2=e0[e2+OUT],state=rightOf(r1,r2)?r2:rightOf(r2,r1)?r1:lowermost(r1,r2);
  const l1=R.pts[r1],t1=P[l1+3],l2=R.pts[r2],t2=P[l2+3];
  if (e0[e1+SIDE]===0) {
    if (e0[e2+SIDE]===0) {
      reverseLinks(l2);
      P[l2+2]=l1;P[l1+3]=l2;P[t1+2]=t2;P[t2+3]=t1;
      R.pts[r1]=t2;
    } else {
      P[t2+2]=l1;P[l1+3]=t2;P[l2+3]=t1;P[t1+2]=l2;
      R.pts[r1]=l2;
    }
  } else if (e0[e2+SIDE]===1) {
    reverseLinks(l2);
    P[t1+2]=t2;P[t2+3]=t1;P[l2+2]=l1;P[l1+3]=l2;
  } else {
    P[t1+2]=l2;P[l2+3]=t1;P[l1+3]=t2;P[t2+2]=l1;
  }
  R.bottom[r1]=-1;
  if (state===r2) {
    if (R.left[r2]!==r1) R.left[r1]=R.left[r2];
    R.hole[r1]=R.hole[r2];
  }
  R.pts[r2]=R.bottom[r2]=-1;
  R.left[r2]=r1;
  e0[e1+OUT]=e0[e2+OUT]=-1;
  for (let e=active;e>=0;e=e0[e+NAEL]) if (e0[e+OUT]===r2) {
    e0[e+OUT]=r1;e0[e+SIDE]=e0[e1+SIDE];
    break;
  }
  R.idx[r2]=R.idx[r1];
}

/** Two edges cross (or meet) at a point. */
function cross(e1,e2,x,y) {
  const e0=E,in1=e0[e1+OUT]>=0,in2=e0[e2+OUT]>=0,t1=e0[e1+TYP],t2=e0[e2+TYP],d1=e0[e1+WD],d2=e0[e2+WD];
  if (t1===t2) {
    e0[e1+WC]=e0[e1+WC]+d2===0?-e0[e1+WC]:e0[e1+WC]+d2;
    e0[e2+WC]=e0[e2+WC]-d1===0?-e0[e2+WC]:e0[e2+WC]-d1;
  } else {
    e0[e1+WC2]+=d2;
    e0[e2+WC2]-=d1;
  }
  const f1=t1===0?subjFill:clipFill,f2=t2===0?subjFill:clipFill,c1=e0[e1+WC],c2=e0[e2+WC];
  const w1=f1===POSITIVE?c1:f1===NEGATIVE?-c1:c1<0?-c1:c1,w2=f2===POSITIVE?c2:f2===NEGATIVE?-c2:c2<0?-c2:c2,edge1=w1===0 || w1===1,edge2=w2===0 || w2===1;
  if (in1 && in2) {
    if (!edge1 || !edge2 || t1!==t2) localMax(e1,e2,x,y);
    else {addPt(e1,x,y);addPt(e2,x,y);trade(e1,e2);}
  } else if (in1) {
    if (edge2) {addPt(e1,x,y);trade(e1,e2);}
  } else if (in2) {
    if (edge1) {addPt(e2,x,y);trade(e1,e2);}
  } else if (edge1 && edge2) {
    if (t1!==t2) {localMin(e1,e2,x,y);return;}
    if (w1!==1 || w2!==1) {
      const s=e0[e1+SIDE];e0[e1+SIDE]=e0[e2+SIDE];e0[e2+SIDE]=s;
      return;
    }
    const o1=t1===0?clipFill:subjFill,o2=t2===0?clipFill:subjFill,a=e0[e1+WC2],b=e0[e2+WC2];
    const u1=o1===POSITIVE?a:o1===NEGATIVE?-a:a<0?-a:a,u2=o2===POSITIVE?b:o2===NEGATIVE?-b:b<0?-b:b;
    if (type===INTERSECTION?u1>0 && u2>0:type===UNION?u1<=0 && u2<=0:t1===1?u1>0 && u2>0:u1<=0 && u2<=0) localMin(e1,e2,x,y);
  }
}
function trade(a,b) {
  const e0=E,s=e0[a+SIDE],o=e0[a+OUT];
  e0[a+SIDE]=e0[b+SIDE];e0[b+SIDE]=s;
  e0[a+OUT]=e0[b+OUT];e0[b+OUT]=o;
}

// ---- horizontals ----
function horizontals() {
  while (sorted>=0) {
    const e=sorted;
    sorted=E[e+NSEL];
    if (sorted>=0) E[sorted+PSEL]=-1;
    E[e+NSEL]=E[e+PSEL]=-1;
    horizontal(e);
  }
}
function maximaPair(e) {
  const e0=E,n=e0[e+NEXT],p=e0[e+PREV];
  if (e0[n+TOPX]===e0[e+TOPX] && e0[n+TOPY]===e0[e+TOPY] && e0[n+LML]<0) return n;
  return e0[p+TOPX]===e0[e+TOPX] && e0[p+TOPY]===e0[e+TOPY] && e0[p+LML]<0?p:-1;
}
function joinFlats(h,op) {
  const e0=E;
  for (let q=sorted;q>=0;q=e0[q+NSEL]) if (e0[q+OUT]>=0 && overlap(e0[h+BOTX],e0[h+TOPX],e0[q+BOTX],e0[q+TOPX])) addJoin(lastPt(q),op,e0[q+TOPX],e0[q+TOPY]);
}
function horizontal(h) {
  const e0=E;
  let right=e0[h+BOTX]<e0[h+TOPX],lo=right?e0[h+BOTX]:e0[h+TOPX],hi=right?e0[h+TOPX]:e0[h+BOTX],last=h,pair=-1,op1=-1;
  while (e0[last+LML]>=0 && e0[e0[last+LML]+DELTAY]===0) last=e0[last+LML];
  if (e0[last+LML]<0) pair=maximaPair(last);
  for (;;) {
    const end=h===last;
    let e=right?e0[h+NAEL]:e0[h+PAEL];
    while (e>=0) {
      const x=e0[e+CURX];
      if (right?x>hi:x<lo) break;
      if (x===e0[h+TOPX] && e0[h+LML]>=0 && dx(e)<dx(e0[h+LML])) break;
      if (e0[h+OUT]>=0) {
        op1=addPt(h,x,beamY);
        joinFlats(h,op1);
        addGhost(op1,e0[h+BOTX],e0[h+BOTY]);
      }
      if (e===pair && end) {
        if (e0[h+OUT]>=0) localMax(h,pair,e0[h+TOPX],e0[h+TOPY]);
        remove(h);remove(pair);
        return;
      }
      if (right) cross(h,e,x,beamY);else cross(e,h,x,beamY);
      const n=right?e0[e+NAEL]:e0[e+PAEL];
      swapActive(h,e);
      e=n;
    }
    if (e0[h+LML]<0 || e0[e0[h+LML]+DELTAY]!==0) break;
    h=advance(h);
    if (e0[h+OUT]>=0) addPt(h,e0[h+BOTX],e0[h+BOTY]);
    right=e0[h+BOTX]<e0[h+TOPX];lo=right?e0[h+BOTX]:e0[h+TOPX];hi=right?e0[h+TOPX]:e0[h+BOTX];
  }
  if (e0[h+OUT]>=0 && op1<0) {
    op1=lastPt(h);
    joinFlats(h,op1);
    addGhost(op1,e0[h+TOPX],e0[h+TOPY]);
  }
  if (e0[h+LML]<0) {
    if (e0[h+OUT]>=0) addPt(h,e0[h+TOPX],e0[h+TOPY]);
    remove(h);
  } else if (e0[h+OUT]>=0) {
    op1=addPt(h,e0[h+TOPX],e0[h+TOPY]);
    h=advance(h);
    const n=e0[h+NAEL];
    // (the library asks the edge before only when it is open, which none is here)
    if (n>=0 && e0[n+CURX]===e0[h+BOTX] && beamY===e0[h+BOTY] && e0[n+OUT]>=0 && beamY>e0[n+TOPY] && e0[h+DELTAY]*e0[n+DELTAX]===e0[h+DELTAX]*e0[n+DELTAY])
      addJoin(op1,addPt(n,e0[h+BOTX],e0[h+BOTY]),e0[h+TOPX],e0[h+TOPY]);
  } else advance(h);
}

// ---- crossings within a beam ----
// Remember a lone endpoint during the compulsory X update. Most surveyed
// bends end just one edge at this height. -1 means none, -2 means several.
let ending=-1;
let nodes=0,nodeA=new Int32Array(256),nodeB=new Int32Array(256),nodeX=new Int32Array(256),nodeY=new Int32Array(256),rank=new Int32Array(256),keys=new Float64Array(256);
function crossings(top) {
  ending=-1;
  if (active<0) return true;
  const e0=E;
  let straight=true,last=-Infinity;
  // Where each edge leaves the beam. Nearly always they leave in the order they came.
  for (let e=active;e>=0;e=e0[e+NAEL]) {
    let x;
    if (e0[e+TOPY]===top) {
      ending=ending===-1?e:-2;
      x=e0[e+TOPX];
    } else {
      // The scanline is between this edge's two endpoints. Its offset
      // fits in a signed word (at most 2*RANGE), even after rounding.
      const dx=D[(e>>1)+7]*(top-e0[e+BOTY]);
      x=e0[e+BOTX]+((dx+(dx<0?-.5:.5))|0);
    }
    e0[e+CURX]=x;
    if (x<last) straight=false;
    last=x;
  }
  if (straight) return true;
  nodes=0;
  copySorted();
  let changed=true;
  while (changed && sorted>=0) {
    changed=false;
    let e=sorted;
    while (e0[e+NSEL]>=0) {
      const n=e0[e+NSEL];
      if (e0[e+CURX]>e0[n+CURX]) {
        meet(e,n,top);
        swapSorted(e,n);
        changed=true;
      } else e=n;
    }
    if (e0[e+PSEL]<0) break;
    e0[e0[e+PSEL]+NSEL]=-1;
  }
  sorted=-1;
  if (nodes>1 && !settle()) return false;
  if (nodes===1) {
    cross(nodeA[0],nodeB[0],nodeX[0],nodeY[0]);
    swapActive(nodeA[0],nodeB[0]);
  } else for (let i=0;i<nodes;i++) {
    const k=rank[i];
    cross(nodeA[k],nodeB[k],nodeX[k],nodeY[k]);
    swapActive(nodeA[k],nodeB[k]);
  }
  nodes=0;
  sorted=-1;
  return true;
}
function copySorted() {
  const e0=E;
  sorted=active;
  for (let e=active;e>=0;e=e0[e+NAEL]) {e0[e+PSEL]=e0[e+PAEL];e0[e+NSEL]=e0[e+NAEL];}
}
/** Crossings in order of height, put so that each is between neighbours. */
function settle() {
  const e0=E;
  if (rank.length<nodes) rank=new Int32Array(nodes*2);
  for (let i=0;i<nodes;i++) rank[i]=i;
  if (nodes<40) for (let i=1;i<nodes;i++) {
    const y=nodeY[i];
    let j=i-1;
    for (;j>=0 && nodeY[rank[j]]<y;j--) rank[j+1]=rank[j];
    rank[j+1]=i;
  } else {
    if (keys.length<nodes) keys=new Float64Array(nodes*2);
    for (let i=0;i<nodes;i++) keys[i]=-nodeY[i]*1048576+i;
    const list=keys.subarray(0,nodes).sort();
    for (let i=0;i<nodes;i++) rank[i]=list[i]-Math.floor(list[i]/1048576)*1048576;
  }
  copySorted();
  const beside=k=>e0[nodeA[k]+NSEL]===nodeB[k] || e0[nodeA[k]+PSEL]===nodeB[k];
  for (let i=0;i<nodes;i++) {
    if (!beside(rank[i])) {
      let j=i+1;
      while (j<nodes && !beside(rank[j])) j++;
      if (j===nodes) return false;
      const t=rank[i];rank[i]=rank[j];rank[j]=t;
    }
    swapSorted(nodeA[rank[i]],nodeB[rank[i]]);
  }
  return true;
}
/** Records where two edges cross in this beam (Curr.X is already at its top; Curr.Y, the beam's bottom). */
function meet(a,b,top) {
  const e0=E,da=dx(a),db=dx(b);
  let x=0,y=0;
  if (da===db) {
    y=beamY;x=topX(a,y);
  } else {
    if (e0[a+DELTAX]===0) {
      x=e0[a+BOTX];
      y=e0[b+DELTAY]===0?e0[b+BOTY]:round(x/db+(e0[b+BOTY]-e0[b+BOTX]/db));
    } else if (e0[b+DELTAX]===0) {
      x=e0[b+BOTX];
      y=e0[a+DELTAY]===0?e0[a+BOTY]:round(x/da+(e0[a+BOTY]-e0[a+BOTX]/da));
    } else {
      const p=e0[a+BOTX]-e0[a+BOTY]*da,r=e0[b+BOTX]-e0[b+BOTY]*db,q=(r-p)/(da-db);
      y=round(q);
      x=Math.abs(da)<Math.abs(db)?round(da*q+p):round(db*q+r);
    }
    let done=false;
    if (y<e0[a+TOPY] || y<e0[b+TOPY]) {
      if (e0[a+TOPY]>e0[b+TOPY]) {y=e0[a+TOPY];x=topX(b,y);done=true;}
      else {y=e0[b+TOPY];x=Math.abs(da)<Math.abs(db)?topX(a,y):topX(b,y);}
    }
    if (!done && y>beamY) {
      y=beamY;
      x=Math.abs(da)>Math.abs(db)?topX(b,y):topX(a,y);
    }
  }
  if (y<top) {x=topX(a,top);y=top;}
  if (nodes===nodeA.length) {nodeA=wider(nodeA);nodeB=wider(nodeB);nodeX=wider(nodeX);nodeY=wider(nodeY);}
  nodeA[nodes]=a;nodeB[nodes]=b;nodeX[nodes]=x;nodeY[nodes]=y;nodes++;
}

// ---- top of a beam ----
function topOfBeam(top) {
  const e0=E;
  // Crossings only reorder the active edges. With one ordinary bend there
  // can be no other ending neighbour to join, nor a horizontal to process.
  // Peaks, horizontal continuations and ties retain the ordered scans below.
  if (ending===-1) {beamY=top;return;}
  if (ending>=0 && e0[ending+LML]>=0 && e0[e0[ending+LML]+DELTAY]!==0) {
    beamY=top;
    if (e0[ending+OUT]>=0) addPt(ending,e0[ending+TOPX],top);
    advance(ending);
    return;
  }
  let e=active;
  while (e>=0) {
    if (e0[e+TOPY]!==top) {e=e0[e+NAEL];continue;}
    const l=e0[e+LML];
    let peak=l<0;
    if (peak) {const q=pairEx(e);peak=q<0 || e0[q+DELTAY]!==0;}
    if (peak) {
      const p=e0[e+PAEL];
      maxima(e);
      e=p<0?active:e0[p+NAEL];
      continue;
    }
    if (l>=0 && e0[l+DELTAY]===0) {
      e=advance(e);
      if (e0[e+OUT]>=0) addPt(e,e0[e+BOTX],e0[e+BOTY]);
      pushSorted(e);
    } else e0[e+CURX]=e0[e+TOPX];
    e=e0[e+NAEL];
  }
  beamY=top;
  horizontals();
  e=active;
  while (e>=0) {
    if (e0[e+TOPY]===top && e0[e+LML]>=0) {
      const op=e0[e+OUT]>=0?addPt(e,e0[e+TOPX],e0[e+TOPY]):-1;
      e=advance(e);
      if (op>=0) {
        const p=e0[e+PAEL],n=e0[e+NAEL],x=e0[e+BOTX],y=e0[e+BOTY];
        if (p>=0 && e0[p+CURX]===x && top===y && e0[p+OUT]>=0 && e0[p+TOPY]===top && alike(e,p)) addJoin(op,addPt(p,x,y),e0[e+TOPX],e0[e+TOPY]);
        else if (n>=0 && e0[n+CURX]===x && top===y && e0[n+OUT]>=0 && e0[n+TOPY]===top && alike(e,n)) addJoin(op,addPt(n,x,y),e0[e+TOPX],e0[e+TOPY]);
      }
    }
    e=e0[e+NAEL];
  }
}
function pairEx(e) {
  const q=maximaPair(e);
  return q<0 || E[q+NAEL]===E[q+PAEL] && E[q+DELTAY]!==0?-1:q;
}
function maxima(e) {
  const e0=E,pair=pairEx(e),x=e0[e+TOPX],y=e0[e+TOPY];
  if (pair<0) {
    if (e0[e+OUT]>=0) addPt(e,x,y);
    remove(e);
    return;
  }
  for (let n=e0[e+NAEL];n>=0 && n!==pair;n=e0[e+NAEL]) {cross(e,n,x,y);swapActive(e,n);}
  if (e0[e+OUT]>=0 && e0[pair+OUT]>=0) localMax(e,pair,x,y);
  else if (e0[e+OUT]!==-1 || e0[pair+OUT]!==-1) throw new Error('clipper: a ring did not close');
  remove(e);remove(pair);
}
