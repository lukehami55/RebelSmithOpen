// Rows read whole. Each world-fixed cell looks at the ground round it, finds which ways its rows run, and fits every row
// as one thing: a straight line, one pitch, one phase, both halves of a double row together. A row belongs to the cell that
// holds its middle, so tiles that share it get the same stalls.
import {CHUNK,STEP} from './field.js';
import {decoded} from '../../../data/decode-log.js';

export const CELL=96,REACH=64;
const SIZE=CELL+REACH*2,WAVES=[2.48,2.62,2.76,2.9,3.05],SPAN=11,DEPTH=5.5,TURNS=24,SHEARS=[-1,-.78,-.58,-.36,.36,.58,.78,1];
const solved=new Map(),KEEP=900;
// A cell is one answer for everyone: what one worker has solved the others need not.
const news=globalThis.BroadcastChannel && globalThis.WorkerGlobalScope?new BroadcastChannel('rebelsmith-rows'):null;
if (news) news.onmessage=({data})=>{if (!solved.has(data.key)) remember(data.key,data.rows);};
function remember(key,rows) {
  if (solved.size>KEEP) solved.delete(solved.keys().next().value);
  solved.set(key,rows);
}

/** Rows whose middle lies within `pad` of bounds: [{x,z (middle),ux,uz,fx,fz,pitch,depth,lo,hi (stall numbers seen),phase,score}]. */
export function solveRows(tile,field,bounds,pad=52) {
  const steps=solveSteps(tile,field,bounds,pad);
  for (;;) {const {done,value}=steps.next();if (done) return value;}
}
/** The same, yielding after each cell it had to solve (pavement.js; world/turns.js). */
export function* solveSteps(tile,field,bounds,pad=52) {
  const out=[],{place}=field;
  for (let j=Math.floor((bounds[1]-pad)/CELL);j*CELL<bounds[3]+pad;j++) for (let i=Math.floor((bounds[0]-pad)/CELL);i*CELL<bounds[2]+pad;i++) {
    const key=`${place}|${field.sourceAt?.(Math.floor(i*CELL/CHUNK),Math.floor(j*CELL/CHUNK))}|${i},${j}`;
    let rows=place?solved.get(key):null;
    if (!rows) {
      field.partial=false;
      const t=performance.now();
      rows=solveCell(field,i,j);
      decoded('lots',key,performance.now()-t); // the tools count cells solved twice
      if (place && !field.partial) {
        remember(key,rows);
        news?.postMessage({key,rows});
      }
      yield;
    }
    for (const r of rows) out.push({...r});
  }
  return out;
}

export function solveCell(field,ci,cj) {
  const cell=[ci*CELL,cj*CELL,(ci+1)*CELL,(cj+1)*CELL],w=cell[0]-REACH,n=cell[1]-REACH;
  // Nothing hard in the cell itself: nothing of its own to find.
  let hard=0;
  for (let z=cell[1]+4;z<cell[3];z+=8) for (let x=cell[0]+4;x<cell[2];x+=8) hard+=field.hard(x,z);
  if (hard<8) return [];
  // A row and its lane are eleven metres of hard ground: walks, alleys and forecourts are not.
  let broad=0;
  for (let z=cell[1]+4;z<cell[3];z+=6) for (let x=cell[0]+4;x<cell[2];x+=6) if (field.hard(x,z) && (field.hard(x+5.5,z) && field.hard(x-5.5,z) && field.hard(x,z+4) && field.hard(x,z-4) || field.hard(x,z+5.5) && field.hard(x,z-5.5) && field.hard(x+4,z) && field.hard(x-4,z))) broad++;
  if (broad<7) return [];
  const raster=field.window(w,n,SIZE);
  if (raster.any<2000) return [];
  lined=0;
  const centre=[w+SIZE/2,n+SIZE/2],rows=[],lines=field.lines?.(centre,SIZE/2) ?? [];
  for (const theta of withSlants(directions(raster),lines)) {
    let turn=theta,found=null;
    for (let pass=0;pass<2;pass++) {
      const sheet=unroll(raster,centre,turn);
      found=tracks(sheet);
      if (!found.length) break;
      // The rows themselves say how far off the direction was.
      const slope=median(found.filter(t=>t.length>14).map(t=>t.slope));
      if (pass || !Number.isFinite(slope) || Math.abs(slope)<.012 || Math.abs(slope)>.15) {found.sheet=sheet;break;}
      turn+=Math.atan(slope);
    }
    if (!found?.length) continue;
    const sheet=found.sheet ?? unroll(raster,centre,turn);
    const here=[];
    for (const t of found) {
      // Only rows that could have their middle here are worth fitting.
      const um=(t.u0+t.u1)/2,vm=t.v0+t.slope*um,mx=centre[0]+um*sheet.c-vm*sheet.s,mz=centre[1]+um*sheet.s+vm*sheet.c;
      if (Math.abs(mx-centre[0])<CELL/2+14 && Math.abs(mz-centre[1])<CELL/2+14) here.push(t);
    }
    // One lot, one direction: every row says which way it thinks the lines run, long sure ones loudest, and the map has a say.
    const votes=here.map(t=>fit(sheet,t,turn,null,null,9)).flat().filter(r=>r.side!==-1 && !r.shear && r.score>=.07 && r.weight>=.75 && standing(r,field)).map(r=>[Math.atan(r.slope),(r.score*r.count)**2*r.count]);
    const said=votes.slice().sort((a,b)=>b[1]-a[1])[0]?.[0] ?? 0,kin=votes.filter(q=>Math.abs(q[0]-said)<.05),total=kin.reduce((q,v)=>q+v[1],0) || 1;
    let lean=kin.reduce((q,v)=>q+v[0]*v[1],0)/total;
    for (const a of lines) {
      let d=(a.angle-turn-lean)%(Math.PI/2);
      if (d>Math.PI/4) d-=Math.PI/2;else if (d<-Math.PI/4) d+=Math.PI/2;
      if (Math.abs(d)<.03) {lean+=d*Math.min(.6,a.weight);break;}
    }
    const good=r=>r.pitch>2.36 && r.pitch<3.14 && standing(r,field),sure=r=>r.score>=.07 && r.weight>=.75,load=list=>list.reduce((q,r)=>q+r.score*r.count,0);
    let read=here.map(t=>fit(sheet,t,turn,Math.tan(lean))).flat().filter(good);
    // Stalls slant all over a lot or not at all: once most of it speaks, the rest is read that way.
    const slants=load(read.filter(r=>sure(r) && r.shear)),square=load(read.filter(r=>sure(r) && !r.shear));
    if (slants>0 && square>0) read=here.map(t=>fit(sheet,t,turn,Math.tan(lean),null,slants>square*.8?.92:9)).flat().filter(good);
    // Faint rows count where they keep the pitch of the sure ones.
    const usual=median(read.filter(sure).map(r=>r.pitch));
    rows.push(...read.filter(r=>sure(r) || Math.abs(r.pitch/usual-1)<.014 && r.weight>.4));
  }
  // The same ground read two ways: the surer reading stands.
  rows.sort((a,b)=>b.weight-a.weight || a.x-b.x || a.z-b.z);
  const kept=[];
  for (const r of rows) if (!kept.some(k=>clash(k,r))) kept.push(r);
  agree(kept);
  return kept.filter(r=>r.mx>=cell[0] && r.mx<cell[2] && r.mz>=cell[1] && r.mz<cell[3]);
}
/** Rows that are pieces of one, or halves of one module, share a line and a set of marks: the surer one's. Strongest first. */
export function agree(rows) {
  rows.forEach((b,i)=>{
    for (const a of rows.slice(0,i)) {
      if (Math.abs(a.ux*b.ux+a.uz*b.uz)<.9995 || Math.abs(a.pitch/b.pitch-1)>.012 || a.module===b.module) continue;
      const dx=b.x-a.x,dz=b.z-a.z,v=-dx*a.uz+dz*a.ux,u=dx*a.ux+dz*a.uz,gap=Math.abs(u)-(a.count*a.pitch+b.count*b.pitch)/2,same=Math.abs(v)<1.3 && gap<16,back=Math.abs(Math.abs(v)-DEPTH)<1 && gap<-3 && !a.shear && !b.shear;
      if (!same && !back) continue;
      // Along: the nearest of a's marks for b's middle. Across: a's line, or a stall's depth from it.
      const at=(u/a.pitch-(a.count+b.count)%2/2),off=(Math.round(at)-at)*a.pitch,side=back?Math.sign(v)*DEPTH-v:-v;
      if (Math.abs(off)>a.pitch*.36) continue;
      const move=r=>{
        for (const [x,z] of [['x','z'],['mx','mz']]) {r[x]+=a.ux*off-a.uz*side;r[z]+=a.uz*off+a.ux*side;}
      };
      const halves=rows.filter(r=>r.module===b.module);
      if (halves.some(r=>r.held)) break;
      for (const r of halves) {move(r);r.pitch=a.pitch;r.held=true;}
      break;
    }
  });
}
/** Slanted stalls answer along their own lines, not along the row: a mapped edge or lane a good lean away is where the row runs. */
function withSlants(list,lines) {
  const out=list.slice(),off=(a,b)=>{const d=((a-b)%Math.PI+Math.PI*1.5)%Math.PI-Math.PI/2;return Math.abs(d);};
  for (const l of lines.slice(0,2)) for (const a of [l.angle,l.angle+Math.PI/2]) {
    if (l.weight<.35 || out.length>3 || out.some(b=>off(a,b)<.15)) continue;
    if (list.some(b=>off(a,b)>.3 && off(a,b)<.85)) out.push(a);
  }
  return out;
}
/** Share of a row that stands on hard ground. */
function standing(r,field) {
  let on=0,all=0;
  for (let k=0;k<r.count;k++) for (const v of [-1.7,0,1.7]) {
    const s=(k+.5-r.count/2)*r.pitch;
    all++;on+=field.hard(r.x+r.ux*s-r.uz*v,r.z+r.uz*s+r.ux*v);
  }
  if (on<all*.72) return false;
  // An aisle runs along the open side.
  const open=k=>{
    let n=0,m=0;
    for (let i=0;i<r.count;i+=2) for (const d of [1.2,3,4.6]) {const s=(i+.5-r.count/2)*r.pitch,v=k*(2.75+d);m++;n+=field.hard(r.x+r.ux*s-r.uz*v,r.z+r.uz*s+r.ux*v);}
    return n/m;
  };
  return r.side?open(-r.side)>.55:Math.max(open(1),open(-1))>.6;
}
const median=list=>list.length?list.sort((a,b)=>a-b)[list.length>>1]:NaN;

/** Directions waves run in, strongest first: at most three. */
const combs=new Map();
function combOf(cols) {
  if (combs.has(cols)) return combs.get(cols);
  const R=14,list=Array.from({length:TURNS},(_,k)=>{
    const t=k/TURNS*Math.PI,c=Math.cos(t),s=Math.sin(t),d=[],re=[],im=[],g=[];
    let full=0;
    for (let u=-R;u<=R;u++) for (const v of [-3,-1,1,3]) {
      const w=Math.exp(-(u*u)/90-(v*v)/9),a=Math.PI*2*u*STEP/2.76,x=Math.round(u*c-v*s),y=Math.round(u*s+v*c);
      d.push(x+y*cols);re.push(w*Math.cos(a));im.push(w*Math.sin(a));g.push(w);
    }
    const G=Float32Array.from(g);
    // The whole of the weights, summed as they are summed one by one.
    for (const w of G) full+=w;
    return {d:Int32Array.from(d),w:Float32Array.from({length:d.length*3},(_,i)=>[re,im,g][i%3][i/3|0]),n:d.length,full};
  });
  combs.set(cols,list);
  return list;
}
let knownSum=new Int32Array(0),ZEROED=new Float32Array(0),KNOWN=new Uint8Array(0);
/** One comb over a row of places: at each, the strongest answer so far and whose it was. */
function answer(data,K,k,spots,whole,from,to,best,at,zeroed,known) {
  const {d,w,n,full}=K,least=n*.22;
  // Four places at a time against one comb, each summed alone and in its own order. Read through the zeroed copy every
  // place is summed as a partial one; where all is known that is the very sum of the whole path and its total is full
  // (combOf sums full the same way), so either reading gives the same answer.
  let s=from;
  for (;s+3<to;s+=4) {
    const o0=spots[s],o1=spots[s+1],o2=spots[s+2],o3=spots[s+3];
    let r0=0,m0=0,t0=0,r1=0,m1=0,t1=0,r2=0,m2=0,t2=0,r3=0,m3=0,t3=0;
    for (let i=0,j=0;i<n;i++,j+=3) {
      const e=d[i],x=w[j],y=w[j+1],g=w[j+2],a=o0+e,b=o1+e,c=o2+e,f=o3+e,v0=zeroed[a],v1=zeroed[b],v2=zeroed[c],v3=zeroed[f];
      r0+=v0*x;m0+=v0*y;t0+=known[a]*g;
      r1+=v1*x;m1+=v1*y;t1+=known[b]*g;
      r2+=v2*x;m2+=v2*y;t2+=known[c]*g;
      r3+=v3*x;m3+=v3*y;t3+=known[f]*g;
    }
    if (t0>=least) {const q=(r0*r0+m0*m0)/(t0*t0);if (q>best[s]) {best[s]=q;at[s]=k;}}
    if (t1>=least) {const q=(r1*r1+m1*m1)/(t1*t1);if (q>best[s+1]) {best[s+1]=q;at[s+1]=k;}}
    if (t2>=least) {const q=(r2*r2+m2*m2)/(t2*t2);if (q>best[s+2]) {best[s+2]=q;at[s+2]=k;}}
    if (t3>=least) {const q=(r3*r3+m3*m3)/(t3*t3);if (q>best[s+3]) {best[s+3]=q;at[s+3]=k;}}
  }
  for (;s<to;s++) {
    const o=spots[s];
    let re=0,im=0,total=full;
    if (whole[s]) for (let i=0,j=0;i<n;i++,j+=3) {const v=data[o+d[i]];re+=v*w[j];im+=v*w[j+1];}
    else {
      // Unknown cells read as 0 and weigh 0: adding a zero leaves a sum as it was (none here is ever -0), so this is the
      // sum of the known ones alone, without a branch on every sample.
      total=0;
      for (let i=0,j=0;i<n;i++,j+=3) {const q=o+d[i],v=zeroed[q];re+=v*w[j];im+=v*w[j+1];total+=known[q]*w[j+2];}
    }
    if (total<least) continue;
    const a=(re*re+im*im)/(total*total);
    if (a>best[s]) {best[s]=a;at[s]=k;}
  }
}
const SPOTS=new Int32Array(2500),WHOLE=new Uint8Array(2500),BEST=new Float64Array(2500),AT=new Int8Array(2500);
export function directions(raster) {
  const {cols,data}=raster,energy=new Float64Array(TURNS),kernels=combOf(cols),m=18,W=cols+1;
  // How many cells are known in any box: where all are, no weights need summing.
  if (knownSum.length!==W*W) knownSum=new Int32Array(W*W);
  if (ZEROED.length!==data.length) {ZEROED=new Float32Array(data.length);KNOWN=new Uint8Array(data.length);}
  for (let r=0,o=0;r<cols;r++) for (let q=0,run=0;q<cols;q++,o++) {
    const v=data[o];
    if (v===v) {run++;ZEROED[o]=v;KNOWN[o]=1;}
    else {ZEROED[o]=0;KNOWN[o]=0;}
    knownSum[(r+1)*W+q+1]=knownSum[r*W+q+1]+run;
  }
  let count=0;
  for (let r=m;r<cols-m;r+=10) {
    const from=count;
    for (let q=m;q<cols-m;q+=10) {
      const o=r*cols+q;
      if (data[o]!==data[o]) continue;
      WHOLE[count]=knownSum[(r+16)*W+q+16]-knownSum[(r-15)*W+q+16]-knownSum[(r+16)*W+q-15]+knownSum[(r-15)*W+q-15]===961?1:0;
      BEST[count]=0;
      SPOTS[count++]=o;
    }
    // One comb after another along the row: both the comb and the ground under it stay close at hand.
    for (let k=0;k<TURNS;k++) answer(data,kernels[k],k,SPOTS,WHOLE,from,count,BEST,AT,ZEROED,KNOWN);
  }
  for (let s=0;s<count;s++) if (BEST[s]>.029) energy[AT[s]]+=BEST[s];
  const smooth=energy.map((_,k)=>energy[k]*.5+(energy[(k+1)%TURNS]+energy[(k+TURNS-1)%TURNS])*.35),out=[];
  const top=Math.max(...smooth);
  if (top<.08) return [];
  for (let k=0;k<TURNS;k++) {
    const a=smooth[(k+TURNS-1)%TURNS],b=smooth[k],c=smooth[(k+1)%TURNS];
    if (b>=a && b>c && b>top*.22) out.push({b,angle:(k+(a-c)/(2*(a-2*b+c) || 1))*Math.PI/TURNS});
  }
  return out.sort((p,q)=>q.b-p.b).slice(0,3).map(q=>q.angle);
}

/** The first and one past the last step at which x+i*d can lie in [0,end), with a step to spare. */
const firstInside=(x,d,end)=>Math.max(0,Math.floor(Math.abs(d)<1e-9?0:d>0?-x/d:(end-x)/d)-2);
const lastInside=(x,d,end)=>Math.abs(d)<1e-9?Infinity:Math.ceil(d>0?(end-x)/d:-x/d)+2;
/** The window turned so rows run along u: contrast on half metres along u, whole metres across v. Only as far across as a row of this cell could lie. */
const FAR=Math.ceil((CELL/2+18)*1.42);
// One sheet is in hand at a time.
const SHEET=new Float32Array(SIZE/STEP*SIZE),SEEN=new Uint8Array(SIZE/STEP*SIZE);
function unroll(raster,[cx,cz],turn) {
  const n=SIZE/STEP,rows=SIZE,c=Math.cos(turn),s=Math.sin(turn),I=SHEET.fill(0),on=SEEN.fill(0),{cols,data,bounds}=raster,H=SIZE/2;
  const from=Math.max(0,H-FAR-4),to=Math.min(rows,H+FAR+4),du=c,dv=s,k=1/STEP;
  for (let j=from;j<to;j++) {
    const v=j+.5-H;
    let x=(cx+(.5*STEP-H)*c-v*s-bounds[0])*k,y=(cz+(.5*STEP-H)*s+v*c-bounds[1])*k;
    // Steps that lie off the window are only counted off.
    const i1=Math.min(n,lastInside(x,du,cols-1),lastInside(y,dv,cols-1)),i0=Math.max(firstInside(x,du,cols-1),firstInside(y,dv,cols-1));
    let i=0;
    for (;i<i0 && i<n;i++) {x+=du;y+=dv;}
    for (let o=j*n+i;i<i1;i++,o++,x+=du,y+=dv) {
      if (x<0 || y<0 || x>=cols-1 || y>=cols-1) continue;
      const q=(y|0)*cols+(x|0),a=data[q];
      if (a!==a) continue;
      const b=data[q+1],e=data[q+cols];
      I[o]=(a+(b===b?b:a)+(e===e?e:a))/3;on[o]=1;
    }
  }
  return {I,on,n,rows,H,cx,cz,c,s,raster};
}

const trig=new Map();
function turns(n) {
  if (!trig.has(n)) trig.set(n,WAVES.map(p=>({ck:Float32Array.from({length:n},(_,i)=>Math.cos(Math.PI*2*i*STEP/p)),sk:Float32Array.from({length:n},(_,i)=>Math.sin(Math.PI*2*i*STEP/p))})));
  return trig.get(n);
}
// Ridges begin at .13 and are followed down to .105.
const FAINT=.1;
let space=null;
function workspace(cells,line) {
  if (space?.B.length!==cells || space.pr.length!==line) space={B:new Float32Array(cells),P:new Uint8Array(cells),re:new Float32Array(cells),im:new Float32Array(cells),cnt:new Float32Array(cells),pr:new Float64Array(line),pi:new Float64Array(line),place:new Int32Array(cells),least:new Float64Array(cells)};
  else {space.B.fill(0);space.P.fill(0);space.re.fill(0);space.im.fill(0);space.cnt.fill(0);}
  return space;
}
/** Running sums of a row against one wave, from its first known cell to its last. */
function waveSums(I,base,i0,i1,ck,sk,pr,pi) {
  let x=0,y=0;
  pr[i0]=pi[i0]=0;
  for (let i=i0,o=base+i0;i<=i1;i++,o++) {const v=I[o];x+=v*ck[i];y+=v*sk[i];pr[i+1]=x;pi[i+1]=y;}
}
/** Five rows together, at each place: the strongest wave so far. */
function strongest(re,im,place,least,places,nu,w,B,P) {
  for (let c=0;c<places;c++) {
    const o=place[c],x=re[o-2*nu]+re[o-nu]+re[o]+re[o+nu]+re[o+2*nu],y=im[o-2*nu]+im[o-nu]+im[o]+im[o+nu]+im[o+2*nu],t=least[c],b=B[o],bar=t*(b>FAINT?b:FAINT);
    // What is fainter than any ridge is left at nothing.
    if (x*x+y*y<bar*bar*.999999) continue;
    const m=Math.sqrt(x*x+y*y)/t;
    if (m>b) {B[o]=m;P[o]=w;}
  }
}
/** Ridges of comb strength: strips a stall deep that answer one pitch along their length. */
function tracks(sheet) {
  const {I,on,n,rows}=sheet,hop=4,nu=Math.floor(n/hop),W=SPAN/STEP,{B,P,re,im,cnt,pr,pi,place,least}=workspace(nu*rows,n+1),near=FAR;
  const from=Math.max(0,rows/2-near),to=Math.min(rows,rows/2+near),some=new Uint8Array(rows),first=new Int32Array(rows),last=new Int32Array(rows).fill(-1),wanted=new Uint8Array(rows);
  for (let j=from;j<to;j++) {
    let t=0;
    pr[0]=0;
    for (let i=0,o=j*n;i<n;i++,o++) {if (on[o]) {if (!t) first[j]=i;last[j]=i;t++;}pr[i+1]=t;}
    some[j]=t>14?1:0;
    if (some[j]) for (let a=0;a<nu;a++) {const i=a*hop+2;cnt[j*nu+a]=pr[Math.min(n,i+W)]-pr[Math.max(0,i-W)];}
  }
  // Where a strip has enough to go on, and how much.
  let places=0;
  for (let j=from+2;j<to-2;j++) if (some[j]) for (let a=0,o=j*nu;a<nu;a++,o++) {
    if (!on[j*n+a*hop+2]) continue;
    const t=cnt[o-2*nu]+cnt[o-nu]+cnt[o]+cnt[o+nu]+cnt[o+2*nu];
    if (t>=W*4) {place[places]=o;least[places++]=Math.max(t,W*5);wanted[j-2]=wanted[j-1]=wanted[j]=wanted[j+1]=wanted[j+2]=1;}
  }
  if (!places) return [];
  pr[0]=pi[0]=0;
  for (let w=0;w<WAVES.length;w++) {
    const {ck,sk}=turns(n)[w];
    for (let j=from;j<to;j++) {
      if (!some[j] || !wanted[j]) continue;
      waveSums(I,j*n,first[j],last[j],ck,sk,pr,pi);
      // Beyond what is known the sums stand still.
      const i0=first[j],i1=last[j]+1;
      for (let a=0,i=2,o=j*nu;a<nu;a++,i+=hop,o++) {
        const lo=i-W<i0?i0:i-W>i1?i1:i-W,hi=i+W>i1?i1:i+W<i0?i0:i+W;
        re[o]=pr[hi]-pr[lo];im[o]=pi[hi]-pi[lo];
      }
    }
    strongest(re,im,place,least,places,nu,w,B,P);
  }
  // Ridge points, strongest first, followed both ways.
  const seeds=[];
  for (let j=3;j<rows-3;j++) for (let a=0;a<nu;a++) {
    const b=B[j*nu+a];
    if (b<.13) continue;
    if (b>=B[(j-1)*nu+a] && b>B[(j+1)*nu+a] && b>=B[(j-2)*nu+a] && b>B[(j+2)*nu+a]) seeds.push([b,j,a]);
  }
  seeds.sort((p,q)=>q[0]-p[0] || p[1]-q[1] || p[2]-q[2]);
  const taken=new Uint8Array(nu*rows),out=[];
  for (const [b,j0,a0] of seeds) {
    if (b<.145 || taken[j0*nu+a0]) continue;
    const pts=[[a0,j0,b]];
    for (const dir of [1,-1]) {
      let j=j0,miss=0;
      for (let a=a0+dir;a>=0 && a<nu && miss<4;a+=dir) {
        let best=0,at=-1;
        for (let d=-1;d<=1;d++) {const k=j+d;if (k<2 || k>=rows-2 || taken[k*nu+a]) continue;const v=B[k*nu+a]*(d?.96:1);if (v>best) {best=v;at=k;}}
        if (best<.105) {miss++;continue;}
        miss=0;j=at;pts.push([a,j,best]);
      }
    }
    for (const [a,j] of pts) for (let d=-2;d<=2;d++) if (j+d>=0 && j+d<rows) taken[(j+d)*nu+a]=1;
    if (pts.length<4 || pts.length<6 && b<.2) continue;
    // A straight line through them.
    let sw=0,su=0,sv=0,suu=0,suv=0;
    for (const [a,j,v] of pts) {const u=(a*hop+2)*STEP-sheet.H,y=j+.5-sheet.H,g=v*v;sw+=g;su+=u*g;sv+=y*g;suu+=u*u*g;suv+=u*y*g;}
    const den=sw*suu-su*su,slope=den>1e-6?(sw*suv-su*sv)/den:0,v0=(sv-slope*su)/sw,us=pts.map(p=>(p[0]*hop+2)*STEP-sheet.H);
    const votes=new Float32Array(WAVES.length);
    for (const [a,j,v] of pts) votes[P[j*nu+a]]+=v;
    out.push({slope,v0,u0:Math.min(...us),u1:Math.max(...us),length:Math.max(...us)-Math.min(...us),wave:WAVES[votes.indexOf(Math.max(...votes))],peak:b});
  }
  return out;
}

const ACROSS=[-1.6,-.8,0,.8,1.6];
// cos and sin of whole steps along a pitch, by turning: the same pitch is asked of many lines.
const tables=Array.from({length:64},()=>({p:0,hop:0,n:0,c:new Float64Array(512),s:new Float64Array(512)}));
function turning(p,hop,count) {
  const t=tables[(Math.round(p*4096)*2+hop)&63];
  if (t.p===p && t.hop===hop && t.n>=count) return t;
  const n=Math.max(64,count),w=Math.PI*2/p,rc=Math.cos(w*STEP*hop),rs=Math.sin(w*STEP*hop);
  if (t.c.length<n) {t.c=new Float64Array(n*2);t.s=new Float64Array(n*2);}
  const {c,s}=t;
  // Four steps at a time, each from the one four before.
  for (let i=0,x=1,y=0;i<4;i++) {c[i]=x;s[i]=y;const q=x*rc-y*rs;y=x*rs+y*rc;x=q;}
  const c4=Math.cos(w*STEP*hop*4),s4=Math.sin(w*STEP*hop*4);
  for (let i=4;i<n;i++) {const x=c[i-4],y=s[i-4];c[i]=x*c4-y*s4;s[i]=x*s4+y*c4;}
  t.p=p;t.hop=hop;t.n=n;
  return t;
}
const wave={re:0,im:0,k:0};
/** A line against a wave that begins at its first sample. */
function waveOn(o,C,S,i0,i1,hop) {
  const value=VALUE,upto=UPTO;
  let re=0,im=0,k=0;
  for (let i=o+i0,end=o+i1,j=0;i<end;i+=hop,j++) {const v=value[i];re+=v*C[j];im+=v*S[j];k+=upto[i+1]-upto[i];}
  wave.re=re;wave.im=im;wave.k=k;
}
/** The sheet along a line: half metres along it (which begin on a half metre of the sheet), whole metres across. */
function readLine({I,on,n,rows,H},from0,length,base,slope) {
  const a0=Math.floor((from0+STEP/2+H)*2),at=lined;
  lined+=length+1;
  if (lined>VALUE.length) {
    const v=new Float32Array(lined*2),u=new Int32Array(lined*2);
    v.set(VALUE);u.set(UPTO);
    VALUE=v;UPTO=u;
  }
  const value=VALUE,upto=UPTO;
  let count=0;
  upto[at]=0;
  for (let i=0;i<length;i++) {
    const a=a0+i,b=Math.floor(base+slope*(from0+i*STEP+STEP/2)+H);
    let v=0;
    if (a>=0 && b>=0 && a<n && b<rows) {
      const o=b*n+a;
      if (on[o]) {v=I[o];count++;}
    }
    value[at+i]=v;upto[at+i+1]=count;
  }
  return at;
}
// Lines read in this cell, end to end: what they show, and how much of each is known up to every sample.
let VALUE=new Float32Array(1<<18),UPTO=new Int32Array(1<<18),lined=0;
const knownOn=(o,i0,i1)=>UPTO[o+i1]-UPTO[o+i0];
function before(done,p,hop,i0,i1) {
  for (let i=0;i<done.length;i++) {const q=done[i];if (q.p===p && q.i0===i0 && q.i1===i1 && q.hop===hop) return q;}
  return null;
}
const FIVE=new Float64Array(10);
/** Five lines against one wave. */
function fiveOn(a,b,c,d,e,C,S,i0,i1) {
  const value=VALUE;
  let ax=0,ay=0,bx=0,by=0,cx=0,cy=0,dx=0,dy=0,ex=0,ey=0;
  for (let i=i0,j=0;i<i1;i++,j++) {
    const x=C[j],y=S[j],p=value[a+i],q=value[b+i],r=value[c+i],s=value[d+i],t=value[e+i];
    ax+=p*x;ay+=p*y;bx+=q*x;by+=q*y;cx+=r*x;cy+=r*y;dx+=s*x;dy+=s*y;ex+=t*x;ey+=t*y;
  }
  FIVE[0]=ax;FIVE[1]=ay;FIVE[2]=bx;FIVE[3]=by;FIVE[4]=cx;FIVE[5]=cy;FIVE[6]=dx;FIVE[7]=dy;FIVE[8]=ex;FIVE[9]=ey;
}
/** Along a line of the sheet, what is known against one wave: {re,k}. */
function stripe({I,on,n,rows,H},from,to,shift,base,slope,plus,ca,sa,C,S) {
  let x=0,k=0;
  for (let u=from,i=0;u<to;u+=STEP,i++) {
    const a=Math.floor((u-shift+H)/STEP),b=Math.floor(base+slope*u+plus+H);
    if (a<0 || b<0 || a>=n || b>=rows) continue;
    const o=b*n+a;
    if (on[o]) {x+=I[o]*(ca*C[i]-sa*S[i]);k++;}
  }
  wave.re=x;wave.k=k;
}
/** One track to rows: exact direction, pitch, phase, depth and ends; a double strip gives two halves. */
function fit(sheet,t,turn,held=null,twin=null,bar=1.25) {
  const half=SPAN*.35,u0=t.u0-half,u1=t.u1+half,mid=(u0+u1)/2;
  // Lines of samples along the track: the sheet knows half metres across, so few are ever read.
  const from0=Math.floor(u0/STEP)*STEP,length=Math.max(1,Math.round((u1-from0)/STEP)),lines=new Map(),read_=t.lines ??=new Map();
  const lineAt=(slope,w)=>{
    const q=Math.round(w*2),key=Math.round(slope*4000)*512+q+256;
    let l=lines.get(key);
    if (l) return l;
    // A track is fitted several times: what was read along this very line is kept with it.
    let shelf=read_.get(slope);
    if (!shelf) read_.set(slope,shelf=new Map());
    if (!(l=shelf.get(q))) {
      shelf.set(q,l={o:readLine(sheet,from0,length,q/2,slope),done:[]});
    }
    lines.set(key,l);
    return l;
  };
  // With a shear the lines lean: what stands dv across the row answers for a place shear*dv further along.
  const sum=(p,slope,v0,a,b,vs,shear=0,hop=1)=>{
    let re=0,im=0,k=0;
    const w=Math.PI*2/p,i0=Math.max(0,Math.round((a-from0)/STEP)),i1=Math.min(length,Math.round((b-from0)/STEP));
    const {c:C,s:S}=turning(p,hop,Math.ceil((i1-i0)/hop)+1);
    if (vs.length===5 && hop===1 && !shear) {
      // All five lines at one go.
      const a=lineAt(slope,v0+vs[0]),b=lineAt(slope,v0+vs[1]),c=lineAt(slope,v0+vs[2]),d=lineAt(slope,v0+vs[3]),e=lineAt(slope,v0+vs[4]);
      fiveOn(a.o,b.o,c.o,d.o,e.o,C,S,i0,i1);
      for (let q=0;q<5;q++) {
        const at=w*(from0+i0*STEP+STEP/2+slope*vs[q]),cos=Math.cos(at),sin=Math.sin(at),x=FIVE[q*2],y=FIVE[q*2+1];
        re+=x*cos-y*sin;im+=x*sin+y*cos;
      }
      if (i1>i0) k=knownOn(a.o,i0,i1)+knownOn(b.o,i0,i1)+knownOn(c.o,i0,i1)+knownOn(d.o,i0,i1)+knownOn(e.o,i0,i1);
      return k>20?{a:Math.hypot(re,im)/k,re:re/k,im:im/k,k}:{a:0,re:0,im:0,k};
    }
    for (const dv of vs) {
      const l=lineAt(slope,v0+dv),at=w*(from0+i0*STEP+STEP/2+(slope-shear)*dv),c=Math.cos(at),s=Math.sin(at);
      let x=0,y=0;
      // Where a wave begins is a turn of the answer: leans of one pitch are all one sum.
      const held=shear || hop>1?before(l.done,p,hop,i0,i1):null;
      if (held) {x=held.x;y=held.y;k+=held.k;}
      else {
        waveOn(l.o,C,S,i0,i1,hop);
        x=wave.re;y=wave.im;k+=wave.k;
        if (shear || hop>1) l.done.push({p,hop,i0,i1,x,y,k:wave.k});
      }
      re+=x*c-y*s;im+=x*s+y*c;
    }
    return k*hop>20?{a:Math.hypot(re,im)/k,re:re/k,im:im/k,k}:{a:0,re:0,im:0,k};
  };
  const VS=[-1.75,-.9,0,.9,1.75];
  let best={a:0};
  const attempt=(p,slope,v0)=>{const q=sum(p,slope,v0,u0,u1,VS);if (q.a>best.a) best={...q,p,slope,v0};};
  const step=Math.max(.01,Math.min(.05,2.2/(u1-u0)*.35));
  // A direction that is known turns the track about its own middle.
  const tilt=held!==null && Math.abs(held-t.slope)<.075?held:t.slope,v00=t.v0+(t.slope-tilt)*mid,fixed=tilt===held;
  for (let p=t.wave-.16;p<=t.wave+.16;p+=step) attempt(p,tilt,v00);
  if (!best.a) return [];
  if (!fixed) for (const d of [-.036,-.024,-.012,.012,.024,.036]) attempt(best.p,tilt+d,v00-d*mid);
  for (const d of [-1,-.5,.5,1]) attempt(best.p,best.slope,best.v0+d);
  for (const d of [-.6,-.3,.3,.6]) attempt(best.p+d*step,best.slope,best.v0);
  if (!fixed) for (const d of [-.006,.006]) attempt(best.p,best.slope+d,best.v0-d*mid);
  // Slanted stalls: a leaning comb over one half of the strip says more than a square one over any of it.
  const lean=bar>2 || t.peak<.18 && t.length<24?null:twin?slanted(twin,[-.8,0,.8],.12):slanted();
  if (twin && !lean) return [];
  if (lean) best=lean;
  const {p,slope}=best,shear=best.shear ?? 0,phase=Math.atan2(best.im,best.re);
  // Depth: which lines across answer the same comb.
  function slanted(around=best.v0,offsets=[-4.5,-3,-1.5,0,1.5,3,4.5],least=.15) {
    const c=(u0+u1)/2,a=Math.max(u0,c-12),b=Math.min(u1,c+12),top={0:{a:0}},look=(k,d,p)=>{
      const q=sum(p,best.slope,around+d,a,b,[-1.5,0,1.5],k,2);
      if (!top[k] || q.a>top[k].a) top[k]={...q,p,slope:best.slope,v0:around+d,shear:k};
    };
    for (const d of offsets) for (let p=t.wave-.12;p<=t.wave+.13;p+=.08) look(0,d,p);
    if (top[0].a>.33 && bar>1) return null;
    for (const k of SHEARS) for (const d of offsets) for (let p=t.wave-.12;p<=t.wave+.13;p+=.08) look(k,d,p);
    const win=SHEARS.map(k=>top[k]).reduce((x,y)=>y.a>x.a?y:x);
    if (win.a<least || win.a<top[0].a*bar) return null;
    let fine={a:0};
    const finer=Math.max(step,.02);
    for (const k of [win.shear-.1,win.shear,win.shear+.1]) for (let p=win.p-.08;p<=win.p+.081;p+=finer) for (const d of [-.6,0,.6]) {
      const q=sum(p,win.slope,win.v0+d,u0,u1,VS,k);
      if (q.a>fine.a) fine={...q,p,slope:win.slope,v0:win.v0+d,shear:k};
    }
    return fine.a>.07?fine:null;
  }
  const depth=[];
  const {c:TC,s:TS}=turning(p,1,Math.ceil((u1-u0)/STEP)+8),w0=Math.PI*2/p;
  for (let d=-10;d<=10;d+=.5) {
    const a=w0*(u0-shear*d)-phase;
    stripe(sheet,u0,u1,slope*d,best.v0,slope,d,Math.cos(a),Math.sin(a),TC,TS);
    depth.push(wave.k>12?wave.re/wave.k:0);
  }
  const soft=depth.map((v,i)=>(v*2+(depth[i-1] ?? 0)+(depth[i+1] ?? 0))/4),peak=Math.max(...soft.slice(17,24)),cut=Math.max(.06,peak*.42);
  let lo=20,hi=20;
  for (let k=17;k<24;k++) if (soft[k]===peak) lo=hi=k;
  while (lo>0 && (soft[lo-1]>cut || soft[lo-2]>cut)) lo--;
  while (hi<40 && (soft[hi+1]>cut || soft[hi+2]>cut)) hi++;
  const width=(hi-lo+1)*.5,centre=((lo+hi)/2-20)*.5;
  if (width<3 || width>14) return [];
  const double=width>8.2 && !shear,v0=best.v0+centre,strips=double?[v0-DEPTH/2,v0+DEPTH/2]:[v0];
  const bins=[],len=3;
  for (let u=u0;u<u1;u+=len) {
    let x=0,k=0;
    for (const c of strips) for (const dv of ACROSS) {
      const a=w0*(u-shear*(c-best.v0+dv))-phase;
      stripe(sheet,u,u+len,slope*(c-v0+dv),c,slope,dv,Math.cos(a),Math.sin(a),TC,TS);
      x+=wave.re;k+=wave.k;
    }
    bins.push(k>8?x/k:NaN);
  }
  const strength=bins.map((_,i)=>{let a=0,c=0;for (let d=-2;d<=2;d++) {const v=bins[i+d];if (Number.isFinite(v)) {a+=v;c++;}}return c?a/c:0;});
  const level=Math.max(...strength),runs=[];
  for (let i=0;i<bins.length;i++) {
    const good=bins[i]===bins[i] && strength[i]>level*.3 && strength[i]>.05;
    if (!good) continue;
    const r=runs.at(-1);
    if (r && i-r[1]<=1) r[1]=i;else runs.push([i,i]);
  }
  const out=[],cos=Math.cos(Math.atan(slope)),base=turn+Math.atan(slope),ux=Math.cos(base),uz=Math.sin(base);
  for (const run of runs) {
    // The smoothed strength smears past the ends: pull each in to where the comb itself is.
    let [a,b]=run;
    const inside=bins.slice(a,b+1).filter(Number.isFinite).sort((x,y)=>x-y),usual=inside[inside.length>>1]*.42,here=i=>Number.isFinite(bins[i])?bins[i]:-1;
    while (b>a && here(a)<usual && (here(a)+here(a+1))/2<usual*1.3) a++;
    while (b>a && here(b)<usual && (here(b)+here(b-1))/2<usual*1.3) b--;
    const from=u0+a*len,to=Math.min(u1,u0+(b+1)*len);
    if (to-from<9) continue;
    // Lines stand where cos(2 pi u/p - phase) is greatest.
    const first=phase/(Math.PI*2)*p+shear*(v0-best.v0),k0=Math.round((from-first)/p),k1=Math.round((to-first)/p);
    if (k1-k0<3) continue;
    const um=first+(k0+k1)/2*p,vm=v0+slope*um,mx=sheet.cx+um*sheet.c-vm*sheet.s,mz=sheet.cz+um*sheet.s+vm*sheet.c;
    // The middle of the pieces, not their mean: a kerb or a wall is one loud piece, a row answers all along.
    const pieces=bins.slice(a,b+1).filter(Number.isFinite).sort((x,y)=>x-y),score=(pieces[pieces.length>>1]+pieces[pieces.length*.3|0])/2,weight=score*Math.sqrt((to-from)*strips.length);
    if (score<.045 || weight<.4) continue;
    const module={};
    strips.forEach((v,s)=>{
      const side=double?(s?-1:1):0,ac=v-v0;
      out.push({x:mx-uz*ac*cos,z:mz+ux*ac*cos,mx,mz,ux,uz,side,pitch:p*(1/cos),count:k1-k0,score,weight,double,slope,shear:shear*(1+slope*slope),module});
    });
  }
  // The other half of a slanted module has its own phase and lean.
  if (shear && !twin) for (const k of [1,-1]) out.push(...fit(sheet,t,turn,held,v0+k*5.2,bar));
  return out;
}

/** Do two rows claim the same ground? Halves of one module do not. */
function clash(a,b) {
  if (a.module===b.module) return false;
  const dx=b.x-a.x,dz=b.z-a.z,L=a.count*a.pitch/2,M=b.count*b.pitch/2,cos=Math.abs(a.ux*b.ux+a.uz*b.uz),sin=Math.abs(a.ux*b.uz-a.uz*b.ux);
  const u=Math.abs(dx*a.ux+dz*a.uz),v=Math.abs(-dx*a.uz+dz*a.ux);
  return u<L+M*cos+DEPTH/2*sin-1.2 && v<DEPTH/2+DEPTH/2*cos+M*sin-1.4 && Math.abs(dx*b.ux+dz*b.uz)<M+L*cos+DEPTH/2*sin-1.2 && Math.abs(-dx*b.uz+dz*b.ux)<DEPTH/2+DEPTH/2*cos+L*sin-1.4;
}
export {CHUNK};
